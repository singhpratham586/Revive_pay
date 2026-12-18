import { Injectable, Logger } from '@nestjs/common';
import { QueueFactory } from '../queue.factory';
import {
  RECOVERY_EVALUATION_QUEUE,
  SCHEDULED_RETRY_QUEUE,
  COOLDOWN_TIMER_QUEUE,
  BATCH_PROCESSOR_QUEUE,
} from '../queue.constants';
import {
  RecoveryEvaluationJobPayload,
  ScheduledRetryJobPayload,
  CooldownTimerJobPayload,
  BatchProcessJobPayload,
} from '../queue.types';

// BullMQ reserves ':' for Redis keys. Encode each segment before joining so
// two tenants or identifiers containing separators cannot share a job.
function jobKey(kind: string, ...parts: (string | number)[]): string {
  return [kind, ...parts.map(part => encodeURIComponent(part).replace(/-/g, '%2D'))].join('-');
}

@Injectable()
export class RecoveryQueueService {
  private readonly logger = new Logger(RecoveryQueueService.name);

  constructor(private readonly queueFactory: QueueFactory) {}

  /**
   * Enqueues an initial recovery evaluation job with deterministic deduplication key
   */
  async enqueueEvaluation(payload: RecoveryEvaluationJobPayload): Promise<string> {
    const queue = await this.queueFactory.getOrCreateQueue(RECOVERY_EVALUATION_QUEUE);
    const jobId = jobKey('eval', payload.organizationId, payload.caseId);

    const job = await queue.add('evaluate-recovery-case', payload, {
      jobId,
      removeOnComplete: true,
    });

    this.logger.log(
      `[RecoveryQueueService] Enqueued evaluation job '${jobId}' for Case '${payload.caseId}'`,
    );
    return job.id!;
  }

  /**
   * Enqueues a scheduled recovery retry delayed job
   */
  async enqueueScheduledRetry(
    payload: ScheduledRetryJobPayload,
    delayMs: number,
  ): Promise<string> {
    const queue = await this.queueFactory.getOrCreateQueue(SCHEDULED_RETRY_QUEUE);
    const jobId = jobKey('retry', payload.organizationId, payload.caseId, payload.attemptNumber);

    const job = await queue.add('execute-scheduled-retry', payload, {
      jobId,
      delay: Math.max(0, delayMs),
      removeOnComplete: true,
    });

    this.logger.log(
      `[RecoveryQueueService] Scheduled retry job '${jobId}' for Case '${payload.caseId}' with delay ${delayMs}ms`,
    );
    return job.id!;
  }

  /**
   * Enqueues a cooldown timer delayed job
   */
  async enqueueCooldown(
    payload: CooldownTimerJobPayload,
    delayMs: number,
  ): Promise<string> {
    const queue = await this.queueFactory.getOrCreateQueue(COOLDOWN_TIMER_QUEUE);
    const jobId = jobKey('cooldown', payload.organizationId, payload.caseId, payload.attemptNumber);

    const job = await queue.add('expire-cooldown-timer', payload, {
      jobId,
      delay: Math.max(0, delayMs),
      removeOnComplete: true,
    });

    this.logger.log(
      `[RecoveryQueueService] Scheduled cooldown job '${jobId}' for Case '${payload.caseId}' with delay ${delayMs}ms`,
    );
    return job.id!;
  }

  /**
   * Enqueues a batch recovery processing job
   */
  async enqueueBatch(payload: BatchProcessJobPayload): Promise<string> {
    const queue = await this.queueFactory.getOrCreateQueue(BATCH_PROCESSOR_QUEUE);
    const jobId = jobKey('batch', payload.organizationId, payload.batchId);

    const job = await queue.add('process-case-batch', payload, {
      jobId,
      removeOnComplete: true,
    });

    this.logger.log(
      `[RecoveryQueueService] Enqueued batch job '${jobId}' with ${payload.caseIds.length} cases`,
    );
    return job.id!;
  }
}
