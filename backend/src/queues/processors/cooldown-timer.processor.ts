import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Job } from 'bullmq';
import { QueueFactory } from '../queue.factory';
import { COOLDOWN_TIMER_QUEUE } from '../queue.constants';
import { CooldownTimerJobPayload, JobExecutionResult } from '../queue.types';
import { PrismaService } from '../../common/prisma/prisma.service';
import { RecoveryQueueService } from '../services/recovery-queue.service';
import { RecoveryStage } from '@prisma/client';

@Injectable()
export class CooldownTimerProcessor implements OnModuleInit {
  private readonly logger = new Logger(CooldownTimerProcessor.name);

  constructor(
    private readonly queueFactory: QueueFactory,
    private readonly prisma: PrismaService,
    private readonly queueService: RecoveryQueueService,
  ) {}

  onModuleInit() {
    this.queueFactory.createWorker<
      CooldownTimerJobPayload,
      JobExecutionResult
    >(
      COOLDOWN_TIMER_QUEUE,
      async (job: Job<CooldownTimerJobPayload>) => this.process(job),
      5,
    );
    this.logger.log('CooldownTimerProcessor worker initialized');
  }

  async process(job: Job<CooldownTimerJobPayload>): Promise<JobExecutionResult> {
    const { caseId, organizationId, correlationId } = job.data;
    this.logger.log(
      `[CooldownTimer] Cooldown timer elapsed for job ${job.id} on Case '${caseId}'`,
    );

    const recoveryCase = await this.prisma.recoveryCase.findFirst({
      where: { id: caseId, organizationId },
    });

    if (!recoveryCase) {
      return {
        success: false,
        caseId,
        actionTaken: 'DISCARDED',
        detail: 'Case not found',
        timestamp: new Date().toISOString(),
        isStaleDiscarded: true,
      };
    }

    if (
      recoveryCase.currentStage === RecoveryStage.RECOVERED ||
      recoveryCase.currentStage === RecoveryStage.ESCALATED ||
      recoveryCase.currentStage === RecoveryStage.STOPPED
    ) {
      return {
        success: true,
        caseId,
        actionTaken: 'DISCARDED',
        detail: `Case in terminal stage ${recoveryCase.currentStage}`,
        timestamp: new Date().toISOString(),
        isStaleDiscarded: true,
      };
    }

    // Re-enqueue evaluation for fresh diagnosis cycle
    await this.queueService.enqueueEvaluation({
      caseId,
      organizationId,
      paymentId: recoveryCase.paymentId,
      correlationId,
      createdAt: Date.now(),
    });

    return {
      success: true,
      caseId,
      actionTaken: 'EVALUATION_RE_ENQUEUED',
      detail: 'Cooldown elapsed. Recovery evaluation re-enqueued.',
      timestamp: new Date().toISOString(),
    };
  }
}
