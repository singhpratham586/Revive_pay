import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import * as bcrypt from 'bcrypt';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/common/prisma/prisma.service';
import { RedisService } from '../src/common/redis/redis.service';
import { UserRole, PaymentStatus } from '@prisma/client';
import { SimulationScenario } from '../src/modules/payments/types/payment.types';

describe('Payments & Provider Abstraction (e2e)', () => {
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

  const mockViewerUser = {
    id: 'usr_viewer_01',
    organizationId: mockOrgId,
    email: 'viewer@acmesaas.in',
    fullName: 'Viewer Test',
    passwordHash: '',
    role: UserRole.VIEWER,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockSubscription = {
    id: 'sub_01',
    organizationId: mockOrgId,
    customerId: 'cust_01',
    planName: 'Pro Developer Plan',
    amountInPaise: 99900,
    currency: 'INR',
    status: 'ACTIVE',
  };

  const paymentsStore: Map<string, any> = new Map();
  const sessionsStore: Map<string, any> = new Map();

  beforeAll(async () => {
    mockOperatorUser.passwordHash = await bcrypt.hash('OperatorPass123!', 10);
    mockViewerUser.passwordHash = await bcrypt.hash('ViewerPass123!', 10);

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
            if (where.email === 'viewer@acmesaas.in') return mockViewerUser;
            return null;
          }),
          findFirst: jest.fn(async ({ where }) => {
            if (where.id === mockOperatorUser.id) return mockOperatorUser;
            if (where.id === mockViewerUser.id) return mockViewerUser;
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
        subscription: {
          findFirst: jest.fn(async ({ where }) => {
            if (where.id === 'sub_01' && where.organizationId === mockOrgId) {
              return mockSubscription;
            }
            return null;
          }),
        },
        payment: {
          create: jest.fn(async ({ data }) => {
            const record = {
              id: `pay_${Date.now()}_${Math.random().toString(36).substring(7)}`,
              ...data,
              createdAt: new Date(),
              updatedAt: new Date(),
            };
            paymentsStore.set(record.id, record);
            if (record.idempotencyKey) {
              paymentsStore.set(`idemp_${record.idempotencyKey}`, record);
            }
            return record;
          }),
          findUnique: jest.fn(async ({ where }) => {
            if (where.idempotencyKey) {
              return paymentsStore.get(`idemp_${where.idempotencyKey}`) || null;
            }
            return paymentsStore.get(where.id) || null;
          }),
          findFirst: jest.fn(async ({ where }) => {
            for (const p of paymentsStore.values()) {
              if (p.id === where.id && p.organizationId === where.organizationId) {
                return p;
              }
            }
            return null;
          }),
          findMany: jest.fn(async ({ where }) => {
            const results = [];
            for (const p of paymentsStore.values()) {
              if (p.organizationId === where.organizationId && !p.id.startsWith('idemp_')) {
                results.push(p);
              }
            }
            return results;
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
  let viewerToken: string;
  let createdPaymentId: string;

  describe('1. Authentication Setup for Payments', () => {
    it('should authenticate operator and viewer users', async () => {
      const opRes = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: 'operator@acmesaas.in', password: 'OperatorPass123!' })
        .expect(200);

      operatorToken = opRes.body.accessToken;

      const viewerRes = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: 'viewer@acmesaas.in', password: 'ViewerPass123!' })
        .expect(200);

      viewerToken = viewerRes.body.accessToken;
    });
  });

  describe('2. POST /api/v1/payments (Payment Creation & RBAC)', () => {
    it('Req 18: Unauthenticated payment creation returns 401', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/payments')
        .send({ subscriptionId: 'sub_01', amountInPaise: 99900 })
        .expect(401);
    });

    it('Req 19: VIEWER role cannot create payment (returns 403 Forbidden)', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/payments')
        .set('Authorization', `Bearer ${viewerToken}`)
        .send({ subscriptionId: 'sub_01', amountInPaise: 99900 })
        .expect(403);
    });

    it('Req 20: OPERATOR role creates payment successfully via SandboxProvider', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/payments')
        .set('Authorization', `Bearer ${operatorToken}`)
        .send({
          subscriptionId: 'sub_01',
          amountInPaise: 249900,
          simulationScenario: SimulationScenario.INSUFFICIENT_FUNDS,
        })
        .expect(201);

      expect(res.body.id).toBeDefined();
      expect(res.body.amountInPaise).toBe(249900);
      expect(res.body.status).toBe(PaymentStatus.FAILED);
      expect(res.body.gatewayErrorCode).toBe('BAD_REQUEST_INSUFFICIENT_FUNDS');
      expect(res.body.failureCategory).toBe('TRANSIENT_FINANCIAL');
      expect(res.body.isRetryable).toBe(true);

      createdPaymentId = res.body.id;
    });

    it('Req 24: DTO validation rejects invalid/negative amounts', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/payments')
        .set('Authorization', `Bearer ${operatorToken}`)
        .send({
          subscriptionId: 'sub_01',
          amountInPaise: -500,
        })
        .expect(400);
    });
  });

  describe('3. GET /api/v1/payments/:id & GET /api/v1/payments', () => {
    it('should retrieve payment details by ID for authenticated user', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/v1/payments/${createdPaymentId}`)
        .set('Authorization', `Bearer ${viewerToken}`) // Viewer can read
        .expect(200);

      expect(res.body.id).toBe(createdPaymentId);
      expect(res.body.amountInPaise).toBe(249900);
      expect(res.body.gatewayErrorCode).toBe('BAD_REQUEST_INSUFFICIENT_FUNDS');
    });

    it('should list all organization payments', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/payments')
        .set('Authorization', `Bearer ${operatorToken}`)
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThanOrEqual(1);
    });
  });
});
