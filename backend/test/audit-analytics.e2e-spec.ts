import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import * as bcrypt from 'bcrypt';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/common/prisma/prisma.service';
import { RedisService } from '../src/common/redis/redis.service';
import { QueueFactory } from '../src/queues/queue.factory';
import { GENESIS_HASH } from '../src/modules/audit/audit.constants';
import { computeAuditSignatureHash } from '../src/modules/audit/utils/canonical-json';
import { UserRole, RecoveryStage, PolicyVerdict, RecoveryAttemptStatus } from '@prisma/client';

describe('Audit Ledger & Real-Time Analytics Engine (e2e)', () => {
  let app: INestApplication;

  const mockOrgId = 'org_acme_01';

  const mockAuditorUser = {
    id: 'usr_auditor_01',
    organizationId: mockOrgId,
    email: 'auditor@acmesaas.in',
    fullName: 'Ananya Sharma',
    passwordHash: '',
    role: UserRole.AUDITOR,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const now = new Date('2026-09-01T10:00:00.000Z');
  const sig1 = computeAuditSignatureHash({
    previousHash: GENESIS_HASH,
    organizationId: mockOrgId,
    caseId: 'case_01',
    action: 'PAYMENT_FAILED',
    actor: 'RECOVERY_ENGINE',
    timestamp: now,
    metadata: { amount: 249900 },
  });

  const mockAuditLogs = [
    {
      id: 'aud_01',
      organizationId: mockOrgId,
      caseId: 'case_01',
      action: 'PAYMENT_FAILED',
      actor: 'RECOVERY_ENGINE',
      rationale: 'Inbound failed payment detected',
      metadata: { amount: 249900 },
      previousHash: GENESIS_HASH,
      signatureHash: sig1,
      timestamp: now,
    },
  ];

  const mockCases = [
    {
      id: 'case_01',
      organizationId: mockOrgId,
      currentStage: RecoveryStage.RECOVERED,
      recoveredAmountInPaise: 249900,
      createdAt: now,
      resolvedAt: new Date('2026-09-01T10:15:00.000Z'),
      payment: { amountInPaise: 249900 },
    },
  ];

  beforeAll(async () => {
    mockAuditorUser.passwordHash = await bcrypt.hash('AuditorPass123!', 10);

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({
        ping: jest.fn().mockResolvedValue(true),
        $connect: jest.fn().mockResolvedValue(undefined),
        $disconnect: jest.fn().mockResolvedValue(undefined),
        user: {
          findUnique: jest.fn(async ({ where }) => {
            if (where.email === 'auditor@acmesaas.in') return mockAuditorUser;
            return null;
          }),
          findFirst: jest.fn(async ({ where }) => {
            if (where.id === mockAuditorUser.id) return mockAuditorUser;
            return null;
          }),
        },
        refreshSession: {
          create: jest.fn(async ({ data }) => ({ id: `sess_${Date.now()}`, ...data })),
        },
        auditLog: {
          findMany: jest.fn(async ({ where }) => {
            if (where.organizationId === mockOrgId) return mockAuditLogs;
            return [];
          }),
          findFirst: jest.fn(async ({ where }) => {
            if (where.organizationId === mockOrgId) return mockAuditLogs[0];
            return null;
          }),
          count: jest.fn(async ({ where }) => {
            if (where.organizationId === mockOrgId) return mockAuditLogs.length;
            return 0;
          }),
        },
        payment: {
          count: jest.fn().mockResolvedValue(1),
        },
        recoveryCase: {
          findMany: jest.fn(async ({ where }) => {
            if (where.organizationId === mockOrgId) return mockCases;
            return [];
          }),
        },
        policyCheck: {
          findMany: jest.fn().mockResolvedValue([
            { verdict: PolicyVerdict.APPROVED, ruleCode: 'MAX_RETRY_CAP' },
          ]),
        },
        recoveryAttempt: {
          findMany: jest.fn().mockResolvedValue([
            { status: RecoveryAttemptStatus.SUCCESS },
          ]),
        },
        aIDecision: {
          findMany: jest.fn().mockResolvedValue([
            { isFallback: false, confidenceScore: 92 },
          ]),
        },
      })
      .overrideProvider(RedisService)
      .useValue({
        ping: jest.fn().mockResolvedValue(true),
        onModuleDestroy: jest.fn().mockResolvedValue(undefined),
      })
      .overrideProvider(QueueFactory)
      .useValue({
        getOrCreateQueue: jest.fn(() => ({
          add: jest.fn(),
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
  });

  afterAll(async () => {
    await app.close();
  });

  let auditorToken: string;

  describe('1. Setup & Authentication', () => {
    it('logs in auditor user and receives JWT access token', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: 'auditor@acmesaas.in', password: 'AuditorPass123!' })
        .expect(200);

      auditorToken = res.body.accessToken;
      expect(auditorToken).toBeDefined();
    });
  });

  describe('2. Audit Ledger Endpoints', () => {
    it('GET /api/v1/audit-trail/verify returns 200 with valid: true for untampered hash chain', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/audit-trail/verify')
        .set('Authorization', `Bearer ${auditorToken}`)
        .expect(200);

      expect(res.body.valid).toBe(true);
      expect(res.body.recordsChecked).toBe(1);
      expect(res.body.firstRecordPreviousHash).toBe(GENESIS_HASH);
    });

    it('GET /api/v1/audit-trail returns paginated chronological audit logs', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/audit-trail')
        .set('Authorization', `Bearer ${auditorToken}`)
        .expect(200);

      expect(res.body.items.length).toBe(1);
      expect(res.body.total).toBe(1);
      expect(res.body.items[0].action).toBe('PAYMENT_FAILED');
    });
  });

  describe('3. Analytics Endpoints', () => {
    it('GET /api/v1/analytics/overview returns real-time KPI overview', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/analytics/overview')
        .set('Authorization', `Bearer ${auditorToken}`)
        .expect(200);

      expect(res.body.revenueRecoveredPaise).toBe(249900);
      expect(res.body.recoveryRate).toBe(100);
      expect(res.body.totalRecoveryCases).toBe(1);
      expect(res.body.recoveredCases).toBe(1);
    });

    it('GET /api/v1/analytics/funnel returns 8-stage recovery pipeline', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/analytics/funnel')
        .set('Authorization', `Bearer ${auditorToken}`)
        .expect(200);

      expect(res.body.stages.length).toBe(8);
      expect(res.body.recoveredCases).toBe(1);
    });

    it('GET /api/v1/analytics/policy, /execution, and /ai return respective analytics', async () => {
      const polRes = await request(app.getHttpServer())
        .get('/api/v1/analytics/policy')
        .set('Authorization', `Bearer ${auditorToken}`)
        .expect(200);
      expect(polRes.body.approvalRate).toBe(100);

      const execRes = await request(app.getHttpServer())
        .get('/api/v1/analytics/execution')
        .set('Authorization', `Bearer ${auditorToken}`)
        .expect(200);
      expect(execRes.body.successfulAttempts).toBe(1);

      const aiRes = await request(app.getHttpServer())
        .get('/api/v1/analytics/ai')
        .set('Authorization', `Bearer ${auditorToken}`)
        .expect(200);
      expect(aiRes.body.fallbackRate).toBe(0);
    });
  });
});
