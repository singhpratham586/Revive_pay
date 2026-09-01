import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Job } from 'bullmq';
import { QueueFactory } from '../queue.factory';
import { BATCH_PROCESSOR_QUEUE } from '../queue.constants';
import { BatchProcessJobPayload, JobExecutionResult } from '../queue.types';
import { PrismaService } from '../../common/prisma/prisma.service';
import { RecoveryQueueService } from '../services/recovery-queue.service';

@Injectable()
export class BatchProcessorProcessor implements OnModuleInit {
  private readonly logger = new Logger(BatchProcessorProcessor.name);

  constructor(
    private readonly queueFactory: QueueFactory,
    private readonly prisma: PrismaService,
    private readonly queueService: RecoveryQueueService,
  ) {}

  onModuleInit() {
    this.queueFactory.createWorker<
      BatchProcessJobPayload,
      JobExecutionResult
    >(
      BATCH_PROCESSOR_QUEUE,
      async (job: Job<BatchProcessJobPayload>) => this.process(job),
      2, // Bounded batch worker concurrency
    );
    this.logger.log('BatchProcessorProcessor worker initialized');
  }

  async process(job: Job<BatchProcessJobPayload>): Promise<JobExecutionResult> {
    const { organizationId, caseIds, batchId, correlationId } = job.data;
    this.logger.log(
      `[BatchProcessor] Processing batch '${batchId}' with ${caseIds.length} recovery cases for Org '${organizationId}'`,
    );

    let enqueuedCount = 0;
    let skippedCount = 0;

    for (const caseId of caseIds) {
      try {
        const recoveryCase = await this.prisma.recoveryCase.findFirst({
          where: { id: caseId, organizationId },
        });

        if (recoveryCase) {
          await this.queueService.enqueueEvaluation({
            caseId,
            organizationId,
            paymentId: recoveryCase.paymentId,
            correlationId,
            createdAt: Date.now(),
          });
          enqueuedCount++;
        } else {
          skippedCount++;
        }
      } catch (err: any) {
        this.logger.warn(`Failed to enqueue case '${caseId}' in batch: ${err.message}`);
        skippedCount++;
      }
    }

    return {
      success: true,
      actionTaken: 'BATCH_ENQUEUED',
      detail: `Batch '${batchId}' processed: ${enqueuedCount} cases enqueued, ${skippedCount} skipped.`,
      timestamp: new Date().toISOString(),
    };
  }
}
