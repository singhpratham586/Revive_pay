import { Test, TestingModule } from '@nestjs/testing';
import { RecoveryQueueService } from './recovery-queue.service';
import { QueueFactory } from '../queue.factory';
import {
  RECOVERY_EVALUATION_QUEUE,
  SCHEDULED_RETRY_QUEUE,
  COOLDOWN_TIMER_QUEUE,
  BATCH_PROCESSOR_QUEUE,
} from '../queue.constants';

describe('RecoveryQueueService (Unit Tests)', () => {
  let service: RecoveryQueueService;
  let queueFactory: QueueFactory;

  const mockQueues = new Map<string, any>();

  beforeEach(async () => {
    mockQueues.clear();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RecoveryQueueService,
        {
          provide: QueueFactory,
          useValue: {
            getOrCreateQueue: jest.fn((queueName: string) => {
              if (!mockQueues.has(queueName)) {
                mockQueues.set(queueName, {
                  name: queueName,
                  add: jest.fn(async (jobName, data, opts) => ({
                    id: opts?.jobId || `job_${Date.now()}`,
                    data,
                    opts,
                  })),
                });
              }
              return mockQueues.get(queueName);
            }),
          },
        },
      ],
    }).compile();

    service = module.get<RecoveryQueueService>(RecoveryQueueService);
    queueFactory = module.get<QueueFactory>(QueueFactory);
  });

  it('Req 1-3 & 8: Enqueues recovery-evaluation job with deterministic ID eval:{caseId}', async () => {
    const jobId = await service.enqueueEvaluation({
      caseId: 'case_rec_01',
      organizationId: 'org_acme_01',
      paymentId: 'pay_01',
      correlationId: 'corr_01',
      createdAt: Date.now(),
    });

    expect(jobId).toBe('eval:case_rec_01');
    const queue = mockQueues.get(RECOVERY_EVALUATION_QUEUE);
    expect(queue.add).toHaveBeenCalledWith(
      'evaluate-recovery-case',
      expect.objectContaining({ caseId: 'case_rec_01' }),
      expect.objectContaining({ jobId: 'eval:case_rec_01' }),
    );
  });

  it('Req 4 & 7: Enqueues scheduled-retry job with deterministic ID and delay', async () => {
    const jobId = await service.enqueueScheduledRetry(
      {
        caseId: 'case_rec_01',
        organizationId: 'org_acme_01',
        attemptNumber: 1,
        proposedAction: 'DELAYED_RETRY',
        scheduledFor: Date.now() + 15000,
        correlationId: 'corr_01',
        createdAt: Date.now(),
      },
      15000,
    );

    expect(jobId).toBe('retry:case_rec_01:1');
    const queue = mockQueues.get(SCHEDULED_RETRY_QUEUE);
    expect(queue.add).toHaveBeenCalledWith(
      'execute-scheduled-retry',
      expect.objectContaining({ attemptNumber: 1 }),
      expect.objectContaining({ jobId: 'retry:case_rec_01:1', delay: 15000 }),
    );
  });

  it('Req 5: Enqueues cooldown timer job with deterministic ID', async () => {
    const jobId = await service.enqueueCooldown(
      {
        caseId: 'case_rec_01',
        organizationId: 'org_acme_01',
        attemptNumber: 1,
        cooldownEndsAt: Date.now() + 60000,
        correlationId: 'corr_01',
        createdAt: Date.now(),
      },
      60000,
    );

    expect(jobId).toBe('cooldown:case_rec_01:1');
    const queue = mockQueues.get(COOLDOWN_TIMER_QUEUE);
    expect(queue.add).toHaveBeenCalledWith(
      'expire-cooldown-timer',
      expect.objectContaining({ caseId: 'case_rec_01' }),
      expect.objectContaining({ jobId: 'cooldown:case_rec_01:1', delay: 60000 }),
    );
  });

  it('Req 6: Enqueues batch job with deterministic ID', async () => {
    const jobId = await service.enqueueBatch({
      organizationId: 'org_acme_01',
      caseIds: ['case_01', 'case_02'],
      batchId: 'batch_99',
      correlationId: 'corr_batch_01',
      createdAt: Date.now(),
    });

    expect(jobId).toBe('batch:batch_99');
    const queue = mockQueues.get(BATCH_PROCESSOR_QUEUE);
    expect(queue.add).toHaveBeenCalledWith(
      'process-case-batch',
      expect.objectContaining({ batchId: 'batch_99' }),
      expect.objectContaining({ jobId: 'batch:batch_99' }),
    );
  });
});
