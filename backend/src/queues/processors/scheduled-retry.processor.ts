import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Job } from 'bullmq';
import { QueueFactory } from '../queue.factory';
import { SCHEDULED_RETRY_QUEUE } from '../queue.constants';
import { ScheduledRetryJobPayload, JobExecutionResult } from '../queue.types';
import { PrismaService } from '../../common/prisma/prisma.service';
import { PolicyGuardService } from '../../modules/policy-guard/policy-guard.service';
import { RecoveryStateMachine } from '../../modules/recovery/state-machine/recovery-state-machine.service';
import { RecoveryStage, PolicyVerdict } from '@prisma/client';

@Injectable()
export class ScheduledRetryProcessor implements OnModuleInit {
  private readonly logger = new Logger(ScheduledRetryProcessor.name);

  constructor(
    private readonly queueFactory: QueueFactory,
    private readonly prisma: PrismaService,
    private readonly policyGuardService: PolicyGuardService,
    private readonly stateMachine: RecoveryStateMachine,
  ) {}

  onModuleInit() {
    this.queueFactory.createWorker<
      ScheduledRetryJobPayload,
      JobExecutionResult
    >(
      SCHEDULED_RETRY_QUEUE,
      async (job: Job<ScheduledRetryJobPayload>) => this.process(job),
      5,
    );
    this.logger.log('ScheduledRetryProcessor worker initialized');
  }

  async process(job: Job<ScheduledRetryJobPayload>): Promise<JobExecutionResult> {
    const { caseId, organizationId, proposedAction, proposedAmountInPaise } = job.data;
    this.logger.log(
      `[ScheduledRetry] Processing scheduled retry job ${job.id} for Case '${caseId}'`,
    );

    // 1. Load recovery case and check for stale conditions
    const recoveryCase = await this.prisma.recoveryCase.findFirst({
      where: { id: caseId, organizationId },
      include: { payment: true },
    });

    if (!recoveryCase) {
      this.logger.warn(`[ScheduledRetry] Case '${caseId}' not found. Discarding stale job.`);
      return {
        success: false,
        caseId,
        actionTaken: 'DISCARDED',
        detail: 'Case not found',
        timestamp: new Date().toISOString(),
        isStaleDiscarded: true,
      };
    }

    // If case was already recovered, stopped, or escalated while waiting in Redis
    if (
      recoveryCase.currentStage === RecoveryStage.RECOVERED ||
      recoveryCase.currentStage === RecoveryStage.ESCALATED ||
      recoveryCase.currentStage === RecoveryStage.STOPPED
    ) {
      this.logger.log(
        `[ScheduledRetry] Stale job: Case '${caseId}' is in terminal stage '${recoveryCase.currentStage}'. Discarding.`,
      );
      return {
        success: true,
        caseId,
        actionTaken: 'DISCARDED',
        detail: `Stale job: Case is already ${recoveryCase.currentStage}`,
        timestamp: new Date().toISOString(),
        isStaleDiscarded: true,
      };
    }

    // 2. CRITICAL: Revalidate Policy Guard before allowing progression toward executor
    const revalidation = await this.policyGuardService.evaluateProposal(
      organizationId,
      {
        recoveryCaseId: caseId,
        proposedAction,
        proposedAmountInPaise: proposedAmountInPaise ?? recoveryCase.payment?.amountInPaise,
      },
    );

    if (revalidation.verdict !== PolicyVerdict.APPROVED) {
      this.logger.warn(
        `[ScheduledRetry] Revalidation BLOCKED for Case '${caseId}' by rules: [${revalidation.blockedRules.join(', ')}]`,
      );

      // Transition to ESCALATED
      const transEsc = this.stateMachine.validateTransition(
        recoveryCase.currentStage,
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
        detail: `Revalidation blocked: [${revalidation.blockedRules.join(', ')}]`,
        timestamp: new Date().toISOString(),
        policyBlocked: true,
      };
    }

    // 3. Prepare execution readiness (Phase 9 Executor will consume authorization token)
    this.logger.log(
      `[ScheduledRetry] Revalidation APPROVED for Case '${caseId}'. Ready for Phase 9 Executor dispatch. (0 live financial debits executed in Phase 8).`,
    );

    return {
      success: true,
      caseId,
      actionTaken: 'READY_FOR_EXECUTION',
      detail: `Revalidation APPROVED. Token: ${revalidation.authorizationToken?.slice(0, 24)}... Ready for Phase 9 Executor.`,
      timestamp: new Date().toISOString(),
    };
  }
}
