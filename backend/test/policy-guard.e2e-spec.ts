import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import * as bcrypt from 'bcrypt';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/common/prisma/prisma.service';
import { RedisService } from '../src/common/redis/redis.service';
import { UserRole, PolicyVerdict, MandateStatus, RecoveryStage } from '@prisma/client';

describe('Policy Guard & Compliance Safety Engine (e2e)', () => {
  let app: INestApplication;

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

  const mockAuditorUser = {
    id: 'usr_auditor_01',
    organizationId: mockOrgId,
    email: 'auditor@acmesaas.in',
    fullName: 'Auditor Test',
    passwordHash: '',
    role: UserRole.AUDITOR,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockCustomer = {
    id: 'cust_01',
    organizationId: mockOrgId,
    name: 'Ananya Iyer',
    email: 'ananya@example.com',
    optedOut: false,
  };

  const mockMandate = {
    id: 'man_01',
    organizationId: mockOrgId,
    customerId: 'cust_01',
    status: MandateStatus.ACTIVE,
    retryCount: 1,
    maxRetries: 3,
    nextEligibleRetry: null,
    createdAt: new Date(),
  };

  const mockRecoveryCase = {
    id: 'case_rec_e2e_01',
    organizationId: mockOrgId,
    paymentId: 'pay_01',
    currentStage: RecoveryStage.COMPLIANCE_CHECK,
    recoveredAmountInPaise: 0,
    payment: {
      id: 'pay_01',
      organizationId: mockOrgId,
      amountInPaise: 249900,
      subscription: {
        id: 'sub_01',
        customer: {
          ...mockCustomer,
          mandates: [mockMandate],
        },
      },
    },
  };

  const policyChecksStore: any[] = [];
  const sessionsStore: Map<string, any> = new Map();

  beforeAll(async () => {
    mockOperatorUser.passwordHash = await bcrypt.hash('OperatorPass123!', 10);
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
            if (where.email === 'operator@acmesaas.in') return mockOperatorUser;
            if (where.email === 'auditor@acmesaas.in') return mockAuditorUser;
            return null;
          }),
          findFirst: jest.fn(async ({ where }) => {
            if (where.id === mockOperatorUser.id) return mockOperatorUser;
            if (where.id === mockAuditorUser.id) return mockAuditorUser;
            return null;
          }),
        },
        refreshSession: {
          create: jest.fn(async ({ data }) => {
            const record = { id: `sess_${Date.now()}`, ...data, revokedAt: null, createdAt: new Date() };
            sessionsStore.set(data.tokenHash, record);
            return record;
          }),
        },
        recoveryCase: {
          findFirst: jest.fn(async ({ where }) => {
            if (where.id === 'case_rec_e2e_01' && where.organizationId === mockOrgId) {
              return mockRecoveryCase;
            }
            return null;
          }),
        },
        complianceRule: {
          findMany: jest.fn(async () => []),
          updateMany: jest.fn(async () => ({ count: 1 })),
        },
        policyCheck: {
          create: jest.fn(async ({ data }) => {
            const record = { id: `chk_${Date.now()}`, ...data, createdAt: new Date() };
            policyChecksStore.push(record);
            return record;
          }),
          findMany: jest.fn(async ({ where }) =>
            policyChecksStore.filter(
              (c) => c.caseId === where.caseId && c.organizationId === where.organizationId,
            ),
          ),
        },
      })
      .overrideProvider(RedisService)
      .useValue({
        ping: jest.fn().mockResolvedValue(true),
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

  let operatorToken: string;
  let auditorToken: string;

  describe('1. Authentication Setup for Policy Guard', () => {
    it('should log in operator and auditor users', async () => {
      const opRes = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: 'operator@acmesaas.in', password: 'OperatorPass123!' })
        .expect(200);
      operatorToken = opRes.body.accessToken;

      const audRes = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: 'auditor@acmesaas.in', password: 'AuditorPass123!' })
        .expect(200);
      auditorToken = audRes.body.accessToken;
    });
  });

  describe('2. POST /api/v1/policy-guard/evaluate (Policy Evaluation & RBAC)', () => {
    it('Req 40: Unauthenticated evaluation returns 401', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/policy-guard/evaluate')
        .send({
          recoveryCaseId: 'case_rec_e2e_01',
          proposedAction: 'DELAYED_RETRY',
        })
        .expect(401);
    });

    it('Req 41-43: AUDITOR role cannot execute policy evaluation (returns 403 Forbidden)', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/policy-guard/evaluate')
        .set('Authorization', `Bearer ${auditorToken}`)
        .send({
          recoveryCaseId: 'case_rec_e2e_01',
          proposedAction: 'DELAYED_RETRY',
        })
        .expect(403);
    });

    it('Req 44-45: OPERATOR role executes policy evaluation and receives signed token on approval', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/policy-guard/evaluate')
        .set('Authorization', `Bearer ${operatorToken}`)
        .send({
          recoveryCaseId: 'case_rec_e2e_01',
          proposedAction: 'DELAYED_RETRY_PAYDAY_WINDOW',
          proposedAmountInPaise: 249900,
        })
        .expect(200);

      expect(res.body.verdict).toBe(PolicyVerdict.APPROVED);
      expect(res.body.authorizationToken).toBeDefined();
      expect(res.body.authorizationToken).toMatch(/^revive_auth_/);
      expect(res.body.checks.length).toBe(5);
    });
  });

  describe('3. GET /api/v1/policy-guard/cases/:caseId/checks', () => {
    it('should allow AUDITOR to read historical policy checks for case', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/policy-guard/cases/case_rec_e2e_01/checks')
        .set('Authorization', `Bearer ${auditorToken}`)
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThanOrEqual(5);
    });
  });
});
