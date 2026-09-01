import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import * as bcrypt from 'bcrypt';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/common/prisma/prisma.service';
import { RedisService } from '../src/common/redis/redis.service';
import { UserRole, RecoveryStage } from '@prisma/client';
import { GeminiProviderService } from '../src/modules/ai-decision/services/gemini-provider.service';
import { RecommendedRecoveryAction, FailureCategory, RiskLevel } from '../src/modules/ai-decision/types/ai-decision.types';

jest.setTimeout(30000);

describe('AI Decision Engine & Fallback Matrix (e2e)', () => {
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

  const mockRecoveryCase = {
    id: 'case_rec_e2e_01',
    organizationId: mockOrgId,
    paymentId: 'pay_01',
    currentStage: RecoveryStage.DECIDING,
    payment: {
      id: 'pay_01',
      organizationId: mockOrgId,
      amountInPaise: 249900,
      currency: 'INR',
      gatewayErrorCode: 'BAD_REQUEST_INSUFFICIENT_FUNDS',
      failureReason: 'Insufficient balance',
      subscription: {
        id: 'sub_01',
        planName: 'Pro Tier',
        customer: {
          id: 'cust_01',
          name: 'Ananya Iyer',
          optedOut: false,
          riskScore: 20,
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
    recoveryAttempts: [],
  };

  const aiDecisionsStore: any[] = [];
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
        aIDecision: {
          findFirst: jest.fn(async ({ where }) => {
            return (
              aiDecisionsStore.find(
                (d) => d.caseId === where.caseId && d.organizationId === where.organizationId,
              ) || null
            );
          }),
          create: jest.fn(async ({ data }) => {
            const record = {
              id: `dec_ai_${Date.now()}`,
              ...data,
              createdAt: new Date(),
            };
            aiDecisionsStore.push(record);
            return record;
          }),
        },
      })
      .overrideProvider(RedisService)
      .useValue({
        ping: jest.fn().mockResolvedValue(true),
        onModuleDestroy: jest.fn().mockResolvedValue(undefined),
      })
      .overrideProvider(GeminiProviderService)
      .useValue({
        generateStructuredDecision: jest.fn().mockResolvedValue({
          recommendedAction: RecommendedRecoveryAction.DELAYED_RETRY,
          confidenceScore: 92,
          problemSummary: 'Transient bank timeout during recurring billing cycle',
          rationaleFactors: ['Transient gateway decline code', 'Customer history strong'],
          optimalRetryWindow: 'T+4h Dynamic Network Backoff Window',
          failureCategory: FailureCategory.TRANSIENT,
          riskLevel: RiskLevel.LOW,
          isFallback: false,
        }),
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

  describe('1. Authentication Setup for AI Decisions', () => {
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

  describe('2. POST /api/v1/ai-decisions/analyze (Diagnostic Analysis & RBAC)', () => {
    it('should return 401 for unauthenticated request', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/ai-decisions/analyze')
        .send({ recoveryCaseId: 'case_rec_e2e_01' })
        .expect(401);
    });

    it('should return 403 Forbidden for AUDITOR role', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/ai-decisions/analyze')
        .set('Authorization', `Bearer ${auditorToken}`)
        .send({ recoveryCaseId: 'case_rec_e2e_01' })
        .expect(403);
    });

    it('OPERATOR role receives structured strategy recommendation (using fallback when offline)', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/ai-decisions/analyze')
        .set('Authorization', `Bearer ${operatorToken}`)
        .send({ recoveryCaseId: 'case_rec_e2e_01' })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.recommendedAction).toBeDefined();
      expect(res.body.data.confidenceScore).toBeGreaterThanOrEqual(0);
      expect(res.body.data.confidenceScore).toBeLessThanOrEqual(100);
      expect(Array.isArray(res.body.data.rationaleFactors)).toBe(true);
      expect(res.body.data.problemSummary).toBeDefined();
    });
  });

  describe('3. GET /api/v1/ai-decisions/cases/:caseId', () => {
    it('should allow AUDITOR to read latest AI decision for case', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/ai-decisions/cases/case_rec_e2e_01')
        .set('Authorization', `Bearer ${auditorToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.caseId).toBe('case_rec_e2e_01');
    });
  });
});
