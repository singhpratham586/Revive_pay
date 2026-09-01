import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import * as bcrypt from 'bcrypt';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/common/prisma/prisma.service';
import { RedisService } from '../src/common/redis/redis.service';
import { UserRole, PaymentStatus, RecoveryStage, RecoveryCaseStatus, RecoveryAttemptStatus } from '@prisma/client';

describe('Recovery Engine & State Machine (e2e)', () => {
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

  const mockFailedPayment = {
    id: 'pay_failed_e2e_01',
    organizationId: mockOrgId,
    subscriptionId: 'sub_01',
    amountInPaise: 249900,
    currency: 'INR',
    status: PaymentStatus.FAILED,
    gatewayErrorCode: 'BAD_REQUEST_INSUFFICIENT_FUNDS',
    failureReason: 'Insufficient balance',
  };

  const casesStore: Map<string, any> = new Map();
  const attemptsStore: Map<string, any> = new Map();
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
        payment: {
          findFirst: jest.fn(async ({ where }) => {
            if (where.id === 'pay_failed_e2e_01' && where.organizationId === mockOrgId) {
              return mockFailedPayment;
            }
            return null;
          }),
        },
        recoveryCase: {
          create: jest.fn(async ({ data }) => {
            const record = {
              id: `case_${Date.now()}_${Math.random().toString(36).substring(7)}`,
              ...data,
              payment: mockFailedPayment,
              recoveryAttempts: [],
              createdAt: new Date(),
              updatedAt: new Date(),
            };
            casesStore.set(record.id, record);
            casesStore.set(`by_pay_${record.paymentId}`, record);
            return record;
          }),
          findUnique: jest.fn(async ({ where }) => {
            if (where.paymentId) {
              return casesStore.get(`by_pay_${where.paymentId}`) || null;
            }
            return casesStore.get(where.id) || null;
          }),
          findFirst: jest.fn(async ({ where }) => {
            for (const c of casesStore.values()) {
              if (c.id === where.id && c.organizationId === where.organizationId) {
                return c;
              }
            }
            return null;
          }),
          findMany: jest.fn(async ({ where }) => {
            const results = [];
            for (const c of casesStore.values()) {
              if (c.organizationId === where.organizationId && !c.id.startsWith('by_pay_')) {
                results.push(c);
              }
            }
            return results;
          }),
          updateMany: jest.fn(async ({ where, data }) => {
            const record = casesStore.get(where.id);
            if (record && record.organizationId === where.organizationId && record.currentStage === where.currentStage) {
              const updated = { ...record, ...data, updatedAt: new Date() };
              casesStore.set(record.id, updated);
              casesStore.set(`by_pay_${record.paymentId}`, updated);
              return { count: 1 };
            }
            return { count: 0 };
          }),
        },
        recoveryAttempt: {
          count: jest.fn(async ({ where }) => {
            let cnt = 0;
            for (const a of attemptsStore.values()) {
              if (a.caseId === where.caseId) cnt++;
            }
            return cnt;
          }),
          create: jest.fn(async ({ data }) => {
            const record = {
              id: `att_${Date.now()}_${Math.random().toString(36).substring(7)}`,
              ...data,
              createdAt: new Date(),
            };
            attemptsStore.set(record.id, record);
            if (record.idempotencyKey) {
              attemptsStore.set(`idemp_${record.idempotencyKey}`, record);
            }
            return record;
          }),
          findUnique: jest.fn(async ({ where }) => {
            if (where.idempotencyKey) {
              return attemptsStore.get(`idemp_${where.idempotencyKey}`) || null;
            }
            return attemptsStore.get(where.id) || null;
          }),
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
  let createdCaseId: string;

  describe('1. Authentication Setup for Recovery', () => {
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

  describe('2. POST /api/v1/recovery/cases (Case Initialization)', () => {
    it('Req 27: Unauthenticated case creation returns 401', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/recovery/cases')
        .send({ paymentId: 'pay_failed_e2e_01' })
        .expect(401);
    });

    it('Req 30: AUDITOR role cannot initialize recovery case (returns 403 Forbidden)', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/recovery/cases')
        .set('Authorization', `Bearer ${auditorToken}`)
        .send({ paymentId: 'pay_failed_e2e_01' })
        .expect(403);
    });

    it('Req 29: OPERATOR role creates recovery case successfully in DETECTED stage', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/recovery/cases')
        .set('Authorization', `Bearer ${operatorToken}`)
        .send({ paymentId: 'pay_failed_e2e_01' })
        .expect(201);

      expect(res.body.id).toBeDefined();
      expect(res.body.paymentId).toBe('pay_failed_e2e_01');
      expect(res.body.currentStage).toBe('DETECTED');
      expect(res.body.status).toBe('AT_RISK');
      expect(res.body.allowedNextStages).toContain('DIAGNOSING');

      createdCaseId = res.body.id;
    });
  });

  describe('3. POST /api/v1/recovery/cases/:id/transition (State Machine Execution)', () => {
    it('should transition DETECTED -> DIAGNOSING successfully', async () => {
      const res = await request(app.getHttpServer())
        .post(`/api/v1/recovery/cases/${createdCaseId}/transition`)
        .set('Authorization', `Bearer ${operatorToken}`)
        .send({ toStage: 'DIAGNOSING', reason: 'Running AI diagnosis' })
        .expect(200);

      expect(res.body.currentStage).toBe('DIAGNOSING');
      expect(res.body.status).toBe('DIAGNOSING');
      expect(res.body.diagnosedAt).toBeDefined();
    });

    it('should reject illegal transition (e.g. DIAGNOSING -> RECOVERED) with 400', async () => {
      await request(app.getHttpServer())
        .post(`/api/v1/recovery/cases/${createdCaseId}/transition`)
        .set('Authorization', `Bearer ${operatorToken}`)
        .send({ toStage: 'RECOVERED' })
        .expect(400);
    });

    it('Req 30: AUDITOR cannot perform state transition (returns 403 Forbidden)', async () => {
      await request(app.getHttpServer())
        .post(`/api/v1/recovery/cases/${createdCaseId}/transition`)
        .set('Authorization', `Bearer ${auditorToken}`)
        .send({ toStage: 'DECIDING' })
        .expect(403);
    });
  });

  describe('4. POST /api/v1/recovery/cases/:id/attempts & Queries', () => {
    it('should record an attempt on active recovery case', async () => {
      const res = await request(app.getHttpServer())
        .post(`/api/v1/recovery/cases/${createdCaseId}/attempts`)
        .set('Authorization', `Bearer ${operatorToken}`)
        .send({ channel: 'UPI_AUTOPAY_SWITCH', idempotencyKey: 'idemp_att_e2e_01' })
        .expect(201);

      expect(res.body.attemptNumber).toBe(1);
      expect(res.body.channel).toBe('UPI_AUTOPAY_SWITCH');
    });

    it('AUDITOR can read case details (returns 200)', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/v1/recovery/cases/${createdCaseId}`)
        .set('Authorization', `Bearer ${auditorToken}`)
        .expect(200);

      expect(res.body.id).toBe(createdCaseId);
      expect(res.body.currentStage).toBe('DIAGNOSING');
    });

    it('AUDITOR can list organization recovery cases (returns 200)', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/recovery/cases')
        .set('Authorization', `Bearer ${auditorToken}`)
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThanOrEqual(1);
    });
  });
});
