import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Job } from 'bullmq';
import { QueueFactory } from '../queue.factory';
import { SCHEDULED_RETRY_QUEUE } from '../queue.constants';
import { ScheduledRetryJobPayload, JobExecutionResult } from '../queue.types';
import { PrismaService } from '../../common/prisma/prisma.service';
import { ExecutorService } from '../../modules/executor/services/executor.service';
import { PolicyGuardService } from '../../modules/policy-guard/policy-guard.service';
import { RecoveryStateMachine } from '../../modules/recovery/state-machine/recovery-state-machine.service';
import { PaymentStatus, RecoveryStage, PolicyVerdict } from '@prisma/client';

@Injectable()
export class ScheduledRetryProcessor implements OnModuleInit {
  private readonly logger = new Logger(ScheduledRetryProcessor.name);

  constructor(
    private readonly queueFactory: QueueFactory,
    private readonly prisma: PrismaService,
    private readonly policyGuardService: PolicyGuardService,
    private readonly stateMachine: RecoveryStateMachine,
    private readonly executor: ExecutorService,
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

    const stale = (): JobExecutionResult => ({
      success: true, caseId, actionTaken: 'DISCARDED', isStaleDiscarded: true,
      detail: 'Payment or case has already advanced', timestamp: new Date().toISOString(),
    });
    if (recoveryCase.payment?.status !== PaymentStatus.FAILED) return stale();
    // A short timer can fire between enqueue and the scheduler's database update.
    if (recoveryCase.currentStage === RecoveryStage.COMPLIANCE_CHECK) {
      throw new Error('Waiting for the scheduled case transition');
    }
    if (recoveryCase.currentStage !== RecoveryStage.ACTION_SCHEDULED) return stale();

    if (!['IMMEDIATE_RETRY', 'DELAYED_RETRY'].includes(proposedAction)) return stale();
    if (proposedAmountInPaise != null && proposedAmountInPaise !== recoveryCase.payment.amountInPaise) {
      return stale();
    }

    // Always authorize the current payment amount at execution time.
    const revalidation = await this.policyGuardService.evaluateProposal(
      organizationId,
      {
        recoveryCaseId: caseId,
        proposedAction,
        proposedAmountInPaise: recoveryCase.payment.amountInPaise,
      },
    );

    if (revalidation.verdict !== PolicyVerdict.APPROVED) {
      this.logger.warn(
        `[ScheduledRetry] Revalidation BLOCKED for Case '${caseId}' by rules: [${revalidation.blockedRules.join(', ')}]`,
      );

      const transition = this.stateMachine.assertValidTransition(
        recoveryCase.currentStage, RecoveryStage.ESCALATED,
      );
      const { count } = await this.prisma.recoveryCase.updateMany({
        where: { id: caseId, organizationId, currentStage: RecoveryStage.ACTION_SCHEDULED },
        data: {
          currentStage: RecoveryStage.ESCALATED,
          status: transition.correspondingStatus,
          outcome: RecoveryStage.ESCALATED,
          resolvedAt: new Date(),
        },
      });
      if (!count) return stale();

      return {
        success: true,
        caseId,
        actionTaken: 'ESCALATED',
        detail: `Revalidation blocked: [${revalidation.blockedRules.join(', ')}]`,
        timestamp: new Date().toISOString(),
        policyBlocked: true,
      };
    }

    // A success webhook or another operator may have resolved the case during validation.
    const scheduled = await this.prisma.recoveryCase.findFirst({
      where: {
        id: caseId, organizationId, currentStage: RecoveryStage.ACTION_SCHEDULED,
        payment: { status: PaymentStatus.FAILED, amountInPaise: recoveryCase.payment.amountInPaise },
      },
      select: { organization: { select: { sandboxMode: true } } },
    });
    if (!scheduled) return stale();
    if (scheduled.organization.sandboxMode === true) {
      if (!revalidation.authorizationToken) throw new Error('Missing retry authorization');
      const execution = await this.executor.executeScheduledSandboxRetry({
        organizationId, recoveryCaseId: caseId, attemptNumber: job.data.attemptNumber,
        authorizationToken: revalidation.authorizationToken,
      });
      if (execution === 'STALE') return stale();
      if (execution !== 'MANUAL') {
        return {
          success: execution.success, caseId,
          actionTaken: execution.success ? 'RECOVERED' : execution.status === 'FAILED' ? 'ESCALATED' : 'VERIFYING',
          detail: execution.message, timestamp: new Date().toISOString(),
        };
      }
    }

    return {
      success: true,
      caseId,
      actionTaken: 'READY_FOR_EXECUTION',
      detail: 'Policy revalidated. Awaiting explicit execution.',
      timestamp: new Date().toISOString(),
    };
  }
}
