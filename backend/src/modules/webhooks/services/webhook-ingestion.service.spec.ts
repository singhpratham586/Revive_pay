import { Test, TestingModule } from '@nestjs/testing';
import { WebhookIngestionService } from './webhook-ingestion.service';
import { WebhookVerificationService } from './webhook-verification.service';
import { WebhookDeduplicationService } from './webhook-deduplication.service';
import { RecoveryQueueService } from '../../../queues/services/recovery-queue.service';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { ConfigService } from '@nestjs/config';
import { UnauthorizedException } from '@nestjs/common';
import { PaymentStatus, RecoveryStage } from '@prisma/client';

describe('WebhookIngestionService (Unit Tests)', () => {
  let service: WebhookIngestionService;
  let verificationService: WebhookVerificationService;
  let deduplicationService: WebhookDeduplicationService;
  let recoveryQueueService: RecoveryQueueService;
  let prisma: PrismaService;

  const mockOrgId = 'org_acme_01';
  let webhookEventsDb: Map<string, any>;

  beforeEach(async () => {
    webhookEventsDb = new Map();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WebhookIngestionService,
        WebhookVerificationService,
        WebhookDeduplicationService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn().mockReturnValue('test_webhook_secret_123'),
          },
        },
        {
          provide: RecoveryQueueService,
          useValue: {
            enqueueEvaluation: jest.fn().mockResolvedValue('eval:case_rec_01'),
          },
        },
        {
          provide: PrismaService,
          useValue: {
            organization: {
              findFirst: jest.fn().mockResolvedValue({ id: mockOrgId }),
            },
            webhookEvent: {
              findUnique: jest.fn(async ({ where }) => {
                const key = `${where.provider_eventId.provider}_${where.provider_eventId.eventId}`;
                return webhookEventsDb.get(key) || null;
              }),
              create: jest.fn(async ({ data }) => {
                const key = `${data.provider}_${data.eventId}`;
                const record = { id: `wh_${Date.now()}`, ...data };
                webhookEventsDb.set(key, record);
                return record;
              }),
              update: jest.fn(async ({ where, data }) => ({ id: where.id, ...data })),
            },
            payment: {
              findFirst: jest.fn().mockResolvedValue({
                id: 'pay_01',
                organizationId: mockOrgId,
                amountInPaise: 249900,
                status: PaymentStatus.PENDING,
              }),
              update: jest.fn().mockResolvedValue({ id: 'pay_01', status: PaymentStatus.FAILED }),
            },
            recoveryCase: {
              findUnique: jest.fn().mockResolvedValue({
                id: 'case_01',
                paymentId: 'pay_01',
                currentStage: RecoveryStage.DETECTED,
              }),
              create: jest.fn().mockResolvedValue({
                id: 'case_01',
                currentStage: RecoveryStage.DETECTED,
              }),
              update: jest.fn().mockResolvedValue({ id: 'case_01' }),
            },
          },
        },
      ],
    }).compile();

    service = module.get<WebhookIngestionService>(WebhookIngestionService);
    verificationService = module.get<WebhookVerificationService>(WebhookVerificationService);
    deduplicationService = module.get<WebhookDeduplicationService>(WebhookDeduplicationService);
    recoveryQueueService = module.get<RecoveryQueueService>(RecoveryQueueService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('Req 9: Rejects webhooks with invalid HMAC signature', async () => {
    const dto = {
      eventId: 'evt_01',
      eventType: 'payment.failed',
      payload: { paymentId: 'pay_01' },
    };

    await expect(
      service.ingestWebhook('RAZORPAY', dto, 'invalid_sig', JSON.stringify(dto)),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('Req 10 & 14: Ingests valid signed payment.failed webhook and enqueues recovery case', async () => {
    const dto = {
      eventId: 'evt_valid_01',
      eventType: 'payment.failed',
      payload: { paymentId: 'pay_01', errorCode: 'INSUFFICIENT_FUNDS' },
    };
    const rawBody = JSON.stringify(dto);
    const validSignature = verificationService.signPayload(rawBody);

    const res = await service.ingestWebhook('RAZORPAY', dto, validSignature, rawBody);

    expect(res.accepted).toBe(true);
    expect(res.duplicate).toBe(false);
    expect(recoveryQueueService.enqueueEvaluation).toHaveBeenCalled();
  });

  it('Req 11 & 12: Deduplicates same webhook event on (provider, eventId) idempotently', async () => {
    const dto = {
      eventId: 'evt_dedup_01',
      eventType: 'payment.failed',
      payload: { paymentId: 'pay_01' },
    };
    const rawBody = JSON.stringify(dto);
    const validSignature = verificationService.signPayload(rawBody);

    // 1st delivery
    const res1 = await service.ingestWebhook('RAZORPAY', dto, validSignature, rawBody);
    expect(res1.duplicate).toBe(false);

    // 2nd delivery
    const res2 = await service.ingestWebhook('RAZORPAY', dto, validSignature, rawBody);
    expect(res2.accepted).toBe(true);
    expect(res2.duplicate).toBe(true);
  });

  it('Req 13: Safely acknowledges unknown event types without error', async () => {
    const dto = {
      eventId: 'evt_unknown_01',
      eventType: 'custom.telemetry.ping',
      payload: { ping: true },
    };
    const rawBody = JSON.stringify(dto);
    const validSignature = verificationService.signPayload(rawBody);

    const res = await service.ingestWebhook('RAZORPAY', dto, validSignature, rawBody);
    expect(res.accepted).toBe(true);
    expect(res.duplicate).toBe(false);
  });
});
