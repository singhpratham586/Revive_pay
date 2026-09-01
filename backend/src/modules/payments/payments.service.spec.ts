import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { PrismaService } from '../../common/prisma/prisma.service';
import { PAYMENT_PROVIDER } from './interfaces/payment-provider.interface';
import { SandboxPaymentProvider } from './providers/sandbox-payment.provider';
import { PaymentFailureClassifier } from './services/payment-failure-classifier.service';
import { PaymentStatus } from '@prisma/client';
import { SimulationScenario, SemanticFailureCategory } from './types/payment.types';

describe('PaymentsService (Unit Tests)', () => {
  let service: PaymentsService;
  let prisma: PrismaService;

  const mockOrgId = 'org_acme_01';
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

  beforeEach(async () => {
    paymentsStore.clear();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentsService,
        PaymentFailureClassifier,
        SandboxPaymentProvider,
        {
          provide: PAYMENT_PROVIDER,
          useClass: SandboxPaymentProvider,
        },
        {
          provide: PrismaService,
          useValue: {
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
          },
        },
      ],
    }).compile();

    service = module.get<PaymentsService>(PaymentsService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  describe('1. Payment Processing & Provider Simulation', () => {
    it('Req 1 & 7: Valid payment creation with SUCCESS simulation produces SUCCESS record', async () => {
      const res = await service.createPayment(mockOrgId, {
        subscriptionId: 'sub_01',
        amountInPaise: 99900,
        simulationScenario: SimulationScenario.SUCCESS,
      });

      expect(res).toBeDefined();
      expect(res.status).toBe(PaymentStatus.SUCCESS);
      expect(res.amountInPaise).toBe(99900);
      expect(res.organizationId).toBe(mockOrgId);
      expect(res.subscriptionId).toBe('sub_01');
      expect(res.gatewayErrorCode).toBeNull();
    });

    it('Req 8: Payment creation with INSUFFICIENT_FUNDS produces FAILED with TRANSIENT_FINANCIAL classification', async () => {
      const res = await service.createPayment(mockOrgId, {
        subscriptionId: 'sub_01',
        amountInPaise: 249900,
        simulationScenario: SimulationScenario.INSUFFICIENT_FUNDS,
      });

      expect(res.status).toBe(PaymentStatus.FAILED);
      expect(res.gatewayErrorCode).toBe('BAD_REQUEST_INSUFFICIENT_FUNDS');
      expect(res.failureCategory).toBe(SemanticFailureCategory.TRANSIENT_FINANCIAL);
      expect(res.isRetryable).toBe(true);
    });

    it('Req 9: Payment creation with PENDING simulation produces PENDING status', async () => {
      const res = await service.createPayment(mockOrgId, {
        subscriptionId: 'sub_01',
        amountInPaise: 99900,
        simulationScenario: SimulationScenario.PENDING,
      });

      expect(res.status).toBe(PaymentStatus.PENDING);
    });
  });

  describe('2. Validation & Financial Constraints', () => {
    it('Req 2 & 3: Zero or negative amount is rejected with BadRequestException', async () => {
      await expect(
        service.createPayment(mockOrgId, {
          subscriptionId: 'sub_01',
          amountInPaise: 0,
        }),
      ).rejects.toThrow(BadRequestException);

      await expect(
        service.createPayment(mockOrgId, {
          subscriptionId: 'sub_01',
          amountInPaise: -5000,
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('Req 4: Nonexistent subscription is rejected with NotFoundException', async () => {
      await expect(
        service.createPayment(mockOrgId, {
          subscriptionId: 'sub_nonexistent',
          amountInPaise: 99900,
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('Req 5 & 6: Cross-organization subscription access is rejected (Tenant Isolation)', async () => {
      await expect(
        service.createPayment('org_DIFFERENT_TENANT', {
          subscriptionId: 'sub_01',
          amountInPaise: 99900,
        }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('3. Idempotency Foundation', () => {
    it('Req 16 & 17: Reusing idempotency key returns existing payment without creating duplicate', async () => {
      const key = 'idemp_pay_unique_12345';

      const firstPayment = await service.createPayment(mockOrgId, {
        subscriptionId: 'sub_01',
        amountInPaise: 99900,
        idempotencyKey: key,
        simulationScenario: SimulationScenario.SUCCESS,
      });

      const duplicateRequestPayment = await service.createPayment(mockOrgId, {
        subscriptionId: 'sub_01',
        amountInPaise: 99900,
        idempotencyKey: key,
        simulationScenario: SimulationScenario.SUCCESS,
      });

      expect(duplicateRequestPayment.id).toBe(firstPayment.id);
      expect(duplicateRequestPayment.idempotencyKey).toBe(key);
    });
  });

  describe('4. Multi-Tenant Query Scoping', () => {
    it('Req 21 & 23: Payments listing strictly returns only current organization records', async () => {
      await service.createPayment(mockOrgId, {
        subscriptionId: 'sub_01',
        amountInPaise: 99900,
      });

      const payments = await service.findAllByOrg(mockOrgId);
      expect(payments.length).toBeGreaterThanOrEqual(1);
      expect(payments.every((p) => p.organizationId === mockOrgId)).toBe(true);

      const otherOrgPayments = await service.findAllByOrg('org_DIFFERENT_TENANT');
      expect(otherOrgPayments.length).toBe(0);
    });
  });
});
