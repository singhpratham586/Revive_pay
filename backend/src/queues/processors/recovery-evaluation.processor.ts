import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Job } from 'bullmq';
import { QueueFactory } from '../queue.factory';
import { RECOVERY_EVALUATION_QUEUE } from '../queue.constants';
import {
  RecoveryEvaluationJobPayload,
  JobExecutionResult,
} from '../queue.types';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AIDecisionService } from '../../modules/ai-decision/ai-decision.service';
import { PolicyGuardService } from '../../modules/policy-guard/policy-guard.service';
import { RecoveryStateMachine } from '../../modules/recovery/state-machine/recovery-state-machine.service';
import { RetrySchedulerService } from '../services/retry-scheduler.service';
import { RecoveryStage, PolicyVerdict } from '@prisma/client';

@Injectable()
export class RecoveryEvaluationProcessor implements OnModuleInit {
  private readonly logger = new Logger(RecoveryEvaluationProcessor.name);

  constructor(
    private readonly queueFactory: QueueFactory,
    private readonly prisma: PrismaService,
    private readonly aiDecisionService: AIDecisionService,
    private readonly policyGuardService: PolicyGuardService,
    private readonly stateMachine: RecoveryStateMachine,
    private readonly retryScheduler: RetrySchedulerService,
  ) {}

  onModuleInit() {
    this.queueFactory.createWorker<
      RecoveryEvaluationJobPayload,
      JobExecutionResult
    >(
      RECOVERY_EVALUATION_QUEUE,
      async (job: Job<RecoveryEvaluationJobPayload>) => this.process(job),
      5,
    );
    this.logger.log('RecoveryEvaluationProcessor worker initialized');
  }

  async process(
    job: Job<RecoveryEvaluationJobPayload>,
  ): Promise<JobExecutionResult> {
    const { caseId, organizationId, forceRefreshAI } = job.data;
    this.logger.log(
      `[RecoveryEvaluation] Processing job ${job.id} for Case '${caseId}'`,
    );

    // 1. Load recovery case and check for stale job conditions
    const recoveryCase = await this.prisma.recoveryCase.findFirst({
      where: { id: caseId, organizationId },
      include: { payment: true },
    });

    if (!recoveryCase) {
      this.logger.warn(
        `[RecoveryEvaluation] Case '${caseId}' not found in Org '${organizationId}'. Discarding stale job.`,
      );
      return {
        success: false,
        caseId,
        actionTaken: 'DISCARDED',
        detail: 'Case not found within tenant',
        timestamp: new Date().toISOString(),
        isStaleDiscarded: true,
      };
    }

    // Check terminal states
    if (
      recoveryCase.currentStage === RecoveryStage.RECOVERED ||
      recoveryCase.currentStage === RecoveryStage.ESCALATED ||
      recoveryCase.currentStage === RecoveryStage.STOPPED
    ) {
      this.logger.log(
        `[RecoveryEvaluation] Case '${caseId}' is in terminal stage '${recoveryCase.currentStage}'. Discarding job.`,
      );
      return {
        success: true,
        caseId,
        actionTaken: 'DISCARDED',
        detail: `Case already in terminal stage ${recoveryCase.currentStage}`,
        timestamp: new Date().toISOString(),
        isStaleDiscarded: true,
      };
    }

    // 2. Advance state machine to DIAGNOSING -> DECIDING if in DETECTED
    if (recoveryCase.currentStage === RecoveryStage.DETECTED) {
      const transDiag = this.stateMachine.validateTransition(
        RecoveryStage.DETECTED,
        RecoveryStage.DIAGNOSING,
      );
      if (transDiag.allowed) {
        await this.prisma.recoveryCase.update({
          where: { id: caseId },
          data: {
            currentStage: RecoveryStage.DIAGNOSING,
            diagnosedAt: new Date(),
          },
        });
      }
    }

    // Advance to DECIDING
    const transDecide = this.stateMachine.validateTransition(
      RecoveryStage.DIAGNOSING,
      RecoveryStage.DECIDING,
    );
    if (transDecide.allowed) {
      await this.prisma.recoveryCase.update({
        where: { id: caseId },
        data: {
          currentStage: RecoveryStage.DECIDING,
          decidedAt: new Date(),
        },
      });
    }

    // 3. Execute AI Diagnosis / Deterministic Fallback (AI Quota Protected)
    const aiDecision = await this.aiDecisionService.analyzeCase(
      organizationId,
      {
        recoveryCaseId: caseId,
        forceRefresh: forceRefreshAI,
      },
    );

    // 4. Advance to COMPLIANCE_CHECK
    const transComp = this.stateMachine.validateTransition(
      RecoveryStage.DECIDING,
      RecoveryStage.COMPLIANCE_CHECK,
    );
    if (transComp.allowed) {
      await this.prisma.recoveryCase.update({
        where: { id: caseId },
        data: { currentStage: RecoveryStage.COMPLIANCE_CHECK },
      });
    }

    // 5. Deterministic Policy Guard Evaluation
    const policyDecision = await this.policyGuardService.evaluateProposal(
      organizationId,
      {
        recoveryCaseId: caseId,
        proposedAction: aiDecision.data.recommendedAction,
        proposedAmountInPaise: recoveryCase.payment?.amountInPaise,
        confidenceScore: aiDecision.data.confidenceScore,
      },
    );

    // 6. State Progression based on Policy Guard Verdict
    if (policyDecision.verdict === PolicyVerdict.APPROVED) {
      // Schedule delayed retry
      await this.retryScheduler.scheduleRetry(
        {
          caseId,
          organizationId,
          correlationId: job.data.correlationId,
          createdAt: Date.now(),
          attemptNumber: 1,
          proposedAction: aiDecision.data.recommendedAction,
          proposedAmountInPaise: recoveryCase.payment?.amountInPaise,
          scheduledFor: Date.now() + 15000,
          decisionId: policyDecision.decisionId,
        },
        aiDecision.data.optimalRetryWindow,
      );

      // Advance to ACTION_SCHEDULED
      const transSched = this.stateMachine.validateTransition(
        RecoveryStage.COMPLIANCE_CHECK,
        RecoveryStage.ACTION_SCHEDULED,
      );
      if (transSched.allowed) {
        await this.prisma.recoveryCase.update({
          where: { id: caseId },
          data: { currentStage: RecoveryStage.ACTION_SCHEDULED },
        });
      }

      return {
        success: true,
        caseId,
        actionTaken: 'SCHEDULED_RETRY',
        detail: `Policy APPROVED. Retry scheduled for action ${aiDecision.data.recommendedAction}`,
        timestamp: new Date().toISOString(),
      };
    } else {
      // Policy BLOCKED -> Escalate Case
      const transEsc = this.stateMachine.validateTransition(
        RecoveryStage.COMPLIANCE_CHECK,
        RecoveryStage.ESCALATED,
      );
      if (transEsc.allowed) {
        await this.prisma.recoveryCase.update({
          where: { id: caseId },
          data: {
            currentStage: RecoveryStage.ESCALATED,
            outcome: RecoveryStage.ESCALATED,
            resolvedAt: new Date(),
          },
        });
      }

      return {
        success: true,
        caseId,
        actionTaken: 'ESCALATED',
        detail: `Policy BLOCKED by rules: [${policyDecision.blockedRules.join(', ')}]. Case escalated.`,
        timestamp: new Date().toISOString(),
        policyBlocked: true,
      };
    }
  }
}
