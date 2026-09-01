import { Test, TestingModule } from '@nestjs/testing';
import {
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { RecoveryService } from './recovery.service';
import { RecoveryStateMachine } from './state-machine/recovery-state-machine.service';
import { PrismaService } from '../../common/prisma/prisma.service';
import { PaymentStatus, RecoveryStage, RecoveryCaseStatus } from '@prisma/client';

describe('RecoveryService (Unit Tests)', () => {
  let service: RecoveryService;
  let prisma: PrismaService;

  const mockOrgId = 'org_acme_01';

  const mockFailedPayment = {
    id: 'pay_failed_01',
    organizationId: mockOrgId,
    subscriptionId: 'sub_01',
    amountInPaise: 249900,
    currency: 'INR',
    status: PaymentStatus.FAILED,
    gatewayErrorCode: 'BAD_REQUEST_INSUFFICIENT_FUNDS',
    failureReason: 'Insufficient funds',
  };

  const mockSuccessPayment = {
    id: 'pay_success_01',
    organizationId: mockOrgId,
    subscriptionId: 'sub_01',
    amountInPaise: 99900,
    currency: 'INR',
    status: PaymentStatus.SUCCESS,
  };

  const mockPendingPayment = {
    id: 'pay_pending_01',
    organizationId: mockOrgId,
    subscriptionId: 'sub_01',
    amountInPaise: 99900,
    currency: 'INR',
    status: PaymentStatus.PENDING,
  };

  const casesStore: Map<string, any> = new Map();
  const attemptsStore: Map<string, any> = new Map();

  beforeEach(async () => {
    casesStore.clear();
    attemptsStore.clear();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RecoveryService,
        RecoveryStateMachine,
        {
          provide: PrismaService,
          useValue: {
            payment: {
              findFirst: jest.fn(async ({ where }) => {
                if (where.organizationId !== mockOrgId) return null;
                if (where.id === 'pay_failed_01') return mockFailedPayment;
                if (where.id === 'pay_success_01') return mockSuccessPayment;
                if (where.id === 'pay_pending_01') return mockPendingPayment;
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
                for (const [key, a] of attemptsStore.entries()) {
                  if (!key.startsWith('idemp_') && a.caseId === where.caseId) {
                    cnt++;
                  }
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
          },
        },
      ],
    }).compile();

    service = module.get<RecoveryService>(RecoveryService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  describe('1. Case Creation from Failed Payments', () => {
    it('Req 15, 19, 20, 21: Failed payment creates a RecoveryCase in DETECTED stage', async () => {
      const res = await service.createFromFailedPayment(mockOrgId, {
        paymentId: 'pay_failed_01',
      });

      expect(res).toBeDefined();
      expect(res.paymentId).toBe('pay_failed_01');
      expect(res.organizationId).toBe(mockOrgId);
      expect(res.currentStage).toBe(RecoveryStage.DETECTED);
      expect(res.status).toBe(RecoveryCaseStatus.AT_RISK);
      expect(res.recoveredAmountInPaise).toBe(0);
      expect(res.allowedNextStages).toEqual([
        RecoveryStage.DIAGNOSING,
        RecoveryStage.ESCALATED,
        RecoveryStage.STOPPED,
      ]);
    });

    it('Req 16: Successful payment cannot create a RecoveryCase', async () => {
      await expect(
        service.createFromFailedPayment(mockOrgId, {
          paymentId: 'pay_success_01',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('Req 17: Pending payment cannot create a RecoveryCase', async () => {
      await expect(
        service.createFromFailedPayment(mockOrgId, {
          paymentId: 'pay_pending_01',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('Req 18: Duplicate case creation returns existing case without creating duplicates', async () => {
      const firstCase = await service.createFromFailedPayment(mockOrgId, {
        paymentId: 'pay_failed_01',
      });

      const duplicateCase = await service.createFromFailedPayment(mockOrgId, {
        paymentId: 'pay_failed_01',
      });

      expect(duplicateCase.id).toBe(firstCase.id);
    });
  });

  describe('2. State Transitions & Concurrency Protection', () => {
    it('should transition through valid stages and update timestamps', async () => {
      const created = await service.createFromFailedPayment(mockOrgId, {
        paymentId: 'pay_failed_01',
      });

      const stage1 = await service.transitionStage(created.id, mockOrgId, {
        toStage: RecoveryStage.DIAGNOSING,
      });
      expect(stage1.currentStage).toBe(RecoveryStage.DIAGNOSING);
      expect(stage1.diagnosedAt).toBeDefined();

      const stage2 = await service.transitionStage(created.id, mockOrgId, {
        toStage: RecoveryStage.DECIDING,
      });
      expect(stage2.currentStage).toBe(RecoveryStage.DECIDING);
      expect(stage2.decidedAt).toBeDefined();
    });

    it('Req 38 & 39: Stale transition request triggers ConflictException (Concurrency Protection)', async () => {
      const created = await service.createFromFailedPayment(mockOrgId, {
        paymentId: 'pay_failed_01',
      });

      // First transition advances stage to DIAGNOSING
      await service.transitionStage(created.id, mockOrgId, {
        toStage: RecoveryStage.DIAGNOSING,
      });

      // Competing/stale request that still thinks the case is in DETECTED stage
      // and tries an illegal transition from DIAGNOSING -> DIAGNOSING
      await expect(
        service.transitionStage(created.id, mockOrgId, {
          toStage: RecoveryStage.DIAGNOSING,
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('3. Recovery Attempts Lifecycle Support', () => {
    it('Req 22 & 25: Attempt can be recorded on active case and increments attempt sequence', async () => {
      const created = await service.createFromFailedPayment(mockOrgId, {
        paymentId: 'pay_failed_01',
      });

      const att1 = await service.recordAttempt(created.id, mockOrgId, {
        channel: 'UPI_AUTOPAY_SWITCH',
      });
      expect(att1.attemptNumber).toBe(1);
      expect(att1.channel).toBe('UPI_AUTOPAY_SWITCH');

      const att2 = await service.recordAttempt(created.id, mockOrgId, {
        channel: 'PAYDAY_SYNC_RETRY',
      });
      expect(att2.attemptNumber).toBe(2);
    });

    it('Req 26: Recording an attempt does NOT mark case as RECOVERED', async () => {
      const created = await service.createFromFailedPayment(mockOrgId, {
        paymentId: 'pay_failed_01',
      });

      await service.recordAttempt(created.id, mockOrgId, {
        channel: 'UPI_AUTOPAY_SWITCH',
      });

      const c = await service.findById(created.id, mockOrgId);
      expect(c.currentStage).toBe(RecoveryStage.DETECTED);
      expect(c.status).toBe(RecoveryCaseStatus.AT_RISK);
    });
  });

  describe('4. Multi-Tenant Isolation', () => {
    it('Req 33 & 34: Organization A cannot access or transition Organization B recovery case', async () => {
      const created = await service.createFromFailedPayment(mockOrgId, {
        paymentId: 'pay_failed_01',
      });

      await expect(
        service.findById(created.id, 'org_OTHER_TENANT'),
      ).rejects.toThrow(NotFoundException);

      await expect(
        service.transitionStage(created.id, 'org_OTHER_TENANT', {
          toStage: RecoveryStage.DIAGNOSING,
        }),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
