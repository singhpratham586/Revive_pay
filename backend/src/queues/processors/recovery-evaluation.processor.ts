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
import { RecommendedRecoveryAction } from '../../modules/ai-decision/types/ai-decision.types';
import { PaymentStatus, RecoveryStage, PolicyVerdict } from '@prisma/client';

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

    // A retry can resume an interrupted evaluation, but must never rewind
    // a scheduled, executing, verified or resolved case.
    let stage = recoveryCase.currentStage;
    const stale = (): JobExecutionResult => ({
      success: true, caseId, actionTaken: 'DISCARDED', isStaleDiscarded: true,
      detail: 'Case has already advanced', timestamp: new Date().toISOString(),
    });
    if (recoveryCase.payment?.status === PaymentStatus.SUCCESS) return stale();
    const advance = async (next: RecoveryStage) => {
      const transition = this.stateMachine.assertValidTransition(stage, next);
      const { count } = await this.prisma.recoveryCase.updateMany({
        where: { id: caseId, organizationId, currentStage: stage },
        data: {
          currentStage: next,
          status: transition.correspondingStatus,
          ...this.stateMachine.getTimestampFieldForStage(next),
          ...(transition.isTerminal ? { outcome: next } : {}),
        },
      });
      if (count === 0) return false;
      stage = next;
      return true;
    };
    if (stage === RecoveryStage.DETECTED && !(await advance(RecoveryStage.DIAGNOSING))) return stale();
    if (stage === RecoveryStage.DIAGNOSING && !(await advance(RecoveryStage.DECIDING))) return stale();
    if (stage !== RecoveryStage.DECIDING && stage !== RecoveryStage.COMPLIANCE_CHECK) return stale();

    // 3. Execute AI Diagnosis / Deterministic Fallback (AI Quota Protected)
    const aiDecision = await this.aiDecisionService.analyzeCase(
      organizationId,
      {
        recoveryCaseId: caseId,
        forceRefresh: forceRefreshAI,
      },
    );

    if (stage === RecoveryStage.DECIDING && !(await advance(RecoveryStage.COMPLIANCE_CHECK))) {
      return stale();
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
    const action = aiDecision.data.recommendedAction;
    const retryable = action === RecommendedRecoveryAction.IMMEDIATE_RETRY ||
      action === RecommendedRecoveryAction.DELAYED_RETRY;
    if (retryable && policyDecision.verdict === PolicyVerdict.APPROVED) {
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
          decisionId: policyDecision.decisionId,
        },
        aiDecision.data.optimalRetryWindow,
      );

      if (!(await advance(RecoveryStage.ACTION_SCHEDULED))) return stale();

      return {
        success: true,
        caseId,
        actionTaken: 'SCHEDULED_RETRY',
        detail: `Policy APPROVED. Retry scheduled for action ${aiDecision.data.recommendedAction}`,
        timestamp: new Date().toISOString(),
      };
    }

    const target = action === RecommendedRecoveryAction.STOP_RECOVERY
      ? RecoveryStage.STOPPED : RecoveryStage.ESCALATED;
    if (!(await advance(target))) return stale();
    return {
      success: true,
      caseId,
      actionTaken: target,
      detail: policyDecision.verdict === PolicyVerdict.BLOCKED
        ? 'Blocked by ' + policyDecision.blockedRules.join(', ')
        : 'No payment retry for ' + action,
      timestamp: new Date().toISOString(),
      policyBlocked: policyDecision.verdict === PolicyVerdict.BLOCKED,
    };
  }
}
