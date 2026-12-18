import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/common/prisma/prisma.service';
import { RedisService } from '../src/common/redis/redis.service';
import { QueueFactory } from '../src/queues/queue.factory';
import { PolicyGuardService } from '../src/modules/policy-guard/policy-guard.service';
import { WebhookVerificationService } from '../src/modules/webhooks/services/webhook-verification.service';
import { UserRole, PaymentStatus, RecoveryStage, RecoveryAttemptStatus } from '@prisma/client';

describe('Executor & Webhook Pipeline (e2e)', () => {
  let app: INestApplication;
  let policyGuardService: PolicyGuardService;
  let webhookVerificationService: WebhookVerificationService;

  const mockOrgId = 'org_acme_01';

  const mockOperatorUser = {
    id: 'usr_operator_01',
    organizationId: mockOrgId,
    email: 'operator@acmesaas.in',
    fullName: 'Aarav Sharma',
    passwordHash: '',
    role: UserRole.OPERATOR,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockCase = {
    id: 'case_rec_01',
    organizationId: mockOrgId,
    currentStage: RecoveryStage.ACTION_SCHEDULED,
    status: 'ACTIVE',
    payment: {
      id: 'pay_01',
      subscriptionId: 'sub_01',
      amountInPaise: 249900,
      subscription: {
        customerId: 'cust_01',
        customer: {
          id: 'cust_01',
          name: 'Aarav Patel',
          optedOut: false,
          mandates: [
            {
              id: 'man_01',
              status: 'ACTIVE',
              retryCount: 1,
              maxRetries: 3,
              nextEligibleRetry: null,
            },
          ],
        },
      },
    },
  };

  const attemptsDb = new Map<string, any>();
  const webhookEventsDb = new Map<string, any>();

  beforeAll(async () => {
    mockOperatorUser.passwordHash = await bcrypt.hash('OperatorPass123!', 10);

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({
        ping: jest.fn().mockResolvedValue(true),
        $connect: jest.fn().mockResolvedValue(undefined),
        $disconnect: jest.fn().mockResolvedValue(undefined),
        organization: {
          findFirst: jest.fn().mockResolvedValue({ id: mockOrgId }),
        },
        user: {
          findUnique: jest.fn(async ({ where }) => {
            if (where.email === 'operator@acmesaas.in') return mockOperatorUser;
            return null;
          }),
          findFirst: jest.fn(async ({ where }) => {
            if (where.id === mockOperatorUser.id) return mockOperatorUser;
            return null;
          }),
        },
        refreshSession: {
          create: jest.fn(async ({ data }) => ({ id: `sess_${Date.now()}`, ...data })),
        },
        $transaction(work) { return work(this); },
        $queryRaw: jest.fn().mockResolvedValue([{ sandboxMode: true }]),
        recoveryCase: {
          updateMany: jest.fn().mockResolvedValue({ count: 1 }),
          findFirst: jest.fn(async ({ where }) => {
            if (where.id === 'case_rec_01' && where.organizationId === mockOrgId) {
              return mockCase;
            }
            return null;
          }),
          findUnique: jest.fn(async () => mockCase),
          update: jest.fn(async ({ data }) => ({ ...mockCase, ...data })),
        },
        complianceRule: {
          findMany: jest.fn().mockResolvedValue([]),
          updateMany: jest.fn().mockResolvedValue({ count: 0 }),
        },
        policyCheck: {
          create: jest.fn().mockResolvedValue({ id: 'chk_01' }),
        },
        recoveryAttempt: {
          findUnique: jest.fn(async ({ where }) => {
            return attemptsDb.get(where.idempotencyKey) || null;
          }),
          create: jest.fn(async ({ data }) => {
            if (attemptsDb.has(data.idempotencyKey)) {
              const error: any = new Error('Unique constraint violation');
              error.code = 'P2002';
              throw error;
            }
            const record = { id: `att_${Date.now()}`, ...data, createdAt: new Date() };
            attemptsDb.set(data.idempotencyKey, record);
            return record;
          }),
          update: jest.fn(async ({ where, data }) => {
            const found = Array.from(attemptsDb.values()).find((a) => a.id === where.id);
            if (found) {
              Object.assign(found, data);
              return found;
            }
            return { id: where.id, ...data };
          }),
        },
        webhookEvent: {
          findUnique: jest.fn(async ({ where }) => {
            const key = `${where.provider_eventId.provider}_${where.provider_eventId.eventId}`;
            return webhookEventsDb.get(key) || null;
          }),
          findFirst: jest.fn(async ({ where }) => {
            return Array.from(webhookEventsDb.values()).find((v) => v.eventId === where.eventId) || null;
          }),
          create: jest.fn(async ({ data }) => {
            const key = `${data.provider}_${data.eventId}`;
            const record = { id: `whe_${Date.now()}`, ...data };
            webhookEventsDb.set(key, record);
            return record;
          }),
          update: jest.fn(async ({ where, data }) => {
            const event = [...webhookEventsDb.values()].find(event => event.id === where.id);
            return Object.assign(event, data);
          }),
        },
        auditLog: {
          findFirst: jest.fn().mockResolvedValue(null),
          create: jest.fn().mockResolvedValue({ id: 'audit_01' }),
        },
        payment: {
          findFirst: jest.fn().mockResolvedValue({ id: 'pay_01', organizationId: mockOrgId, amountInPaise: 249900 }),
          update: jest.fn().mockResolvedValue({ id: 'pay_01' }),
          updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        },
      })
      .overrideProvider(RedisService)
      .useValue({
        ping: jest.fn().mockResolvedValue(true),
        onModuleDestroy: jest.fn().mockResolvedValue(undefined),
      })
      .overrideProvider(QueueFactory)
      .useValue({
        getOrCreateQueue: jest.fn((name) => ({
          name,
          add: jest.fn(async (jobName, data, opts) => ({
            id: opts?.jobId || `job_${Date.now()}`,
          })),
          close: jest.fn().mockResolvedValue(undefined),
        })),
        createWorker: jest.fn().mockReturnValue({
          on: jest.fn(),
          close: jest.fn().mockResolvedValue(undefined),
        }),
        onModuleDestroy: jest.fn().mockResolvedValue(undefined),
      })
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();

    policyGuardService = app.get<PolicyGuardService>(PolicyGuardService);
    webhookVerificationService = app.get<WebhookVerificationService>(WebhookVerificationService);
  });

  afterAll(async () => {
    await app.close();
  });

  let operatorToken: string;
  let validAuthToken: string;

  describe('1. Setup & Authentication', () => {
    it('logs in operator user and generates valid signed policy authorization token', async () => {
      const opRes = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: 'operator@acmesaas.in', password: 'OperatorPass123!' })
        .expect(200);
      operatorToken = opRes.body.accessToken;

      // Mock policy token generation via PolicyGuard evaluateProposal
      const evalRes = await policyGuardService.evaluateProposal(mockOrgId, {
        recoveryCaseId: 'case_rec_01',
        proposedAction: 'DELAYED_RETRY',
        proposedAmountInPaise: 249900,
      });

      expect(evalRes.authorizationToken).toBeDefined();
      validAuthToken = evalRes.authorizationToken!;
    });
  });

  describe('2. POST /api/v1/executor/execute', () => {
    it('rejects execution with 403 when authorization token is invalid', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/executor/execute')
        .set('Authorization', `Bearer ${operatorToken}`)
        .send({
          recoveryCaseId: 'case_rec_01',
          authorizationToken: 'revive_auth_invalid_signature',
          idempotencyKey: 'idemp_e2e_01',
        })
        .expect(403);
    });

    it('executes authorized recovery with 200 OK and returns execution result', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/executor/execute')
        .set('Authorization', `Bearer ${operatorToken}`)
        .send({
          recoveryCaseId: 'case_rec_01',
          authorizationToken: validAuthToken,
          idempotencyKey: 'idemp_e2e_first_run',
        })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.isDuplicate).toBe(false);
      expect(res.body.recoveredAmountInPaise).toBe(249900);
    });

    it('idempotently returns existing result with isDuplicate: true for repeated key', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/executor/execute')
        .set('Authorization', `Bearer ${operatorToken}`)
        .send({
          recoveryCaseId: 'case_rec_01',
          authorizationToken: validAuthToken,
          idempotencyKey: 'idemp_e2e_first_run',
        })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.isDuplicate).toBe(true);
    });
  });

  describe('3. POST /api/v1/webhooks/:provider', () => {
    it('rejects webhook without signature with 401 Unauthorized', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/webhooks/razorpay')
        .send({
          eventId: 'evt_rzp_01',
          eventType: 'payment.failed',
          payload: { paymentId: 'pay_01' },
        })
        .expect(401);
    });

    it('accepts valid HMAC signed webhook and processes with 200 OK', async () => {
      const body = {
        eventId: 'evt_rzp_01',
        eventType: 'payment.failed',
        payload: { paymentId: 'pay_01' },
      };
      const rawString = JSON.stringify(body);
      const signature = webhookVerificationService.signPayload(rawString);

      const res = await request(app.getHttpServer())
        .post('/api/v1/webhooks/razorpay')
        .set('x-webhook-signature', signature)
        .send(body)
        .expect(200);

      expect(res.body.accepted).toBe(true);
      expect(res.body.duplicate).toBe(false);
    });

    it('deduplicates repeat webhook delivery with accepted: true, duplicate: true', async () => {
      const body = {
        eventId: 'evt_rzp_01',
        eventType: 'payment.failed',
        payload: { paymentId: 'pay_01' },
      };
      const rawString = JSON.stringify(body);
      const signature = webhookVerificationService.signPayload(rawString);

      const res = await request(app.getHttpServer())
        .post('/api/v1/webhooks/razorpay')
        .set('x-webhook-signature', signature)
        .send(body)
        .expect(200);

      expect(res.body.accepted).toBe(true);
      expect(res.body.duplicate).toBe(true);
    });
  });
});
