import { Test, TestingModule } from '@nestjs/testing';
import { AuditLedgerService } from '../../audit/services/audit-ledger.service';
import { SandboxPaymentProvider } from '../../payments/providers/sandbox-payment.provider';
import { ExecutorService } from './executor.service';
import { IdempotencyService } from './idempotency.service';
import { PolicyGuardService } from '../../policy-guard/policy-guard.service';
import { RecoveryStateMachine } from '../../recovery/state-machine/recovery-state-machine.service';
import { PrismaService } from '../../../common/prisma/prisma.service';
import {
  PAYMENT_PROVIDER,
  PaymentProvider,
} from '../../payments/interfaces/payment-provider.interface';
import {
  PaymentStatus,
  RecoveryStage,
  RecoveryAttemptStatus,
} from '@prisma/client';
import { ForbiddenException, BadRequestException, ConflictException } from '@nestjs/common';

describe('ExecutorService (Unit Tests)', () => {
  let service: ExecutorService;
  let policyGuardService: PolicyGuardService;
  let paymentProvider: PaymentProvider;
  let prisma: PrismaService;

  const mockOrgId = 'org_acme_01';
  const mockCaseId = 'case_rec_01';
  const mockToken = 'revive_auth_valid_token';

  const mockAuthPayload = {
    decisionId: 'dec_01',
    organizationId: mockOrgId,
    recoveryCaseId: mockCaseId,
    proposedAction: 'DELAYED_RETRY',
    amountInPaise: 249900,
    issuedAt: Date.now() - 1000,
    expiresAt: Date.now() + 60000,
  };

  const mockCase = {
    id: mockCaseId,
    organizationId: mockOrgId,
    currentStage: RecoveryStage.ACTION_SCHEDULED,
    status: 'ACTIVE',
    payment: {
      id: 'pay_01',
      subscriptionId: 'sub_01',
      currency: 'INR',
      status: PaymentStatus.FAILED,
      amountInPaise: 249900,
      subscription: {
        customerId: 'cust_01',
      },
    },
  };

  let attemptsDatabase: Map<string, any>;
  let providerCallCount: number;

  beforeEach(async () => {
    attemptsDatabase = new Map();
    providerCallCount = 0;
    let lastTransaction = Promise.resolve();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ExecutorService,
        AuditLedgerService,
        IdempotencyService,
        RecoveryStateMachine,
        {
          provide: PolicyGuardService,
          useValue: {
            verifyAuthorizationToken: jest.fn((token: string) => {
              if (token === 'revive_auth_valid_token') return mockAuthPayload;
              if (token === 'revive_auth_mismatched_org') {
                return { ...mockAuthPayload, organizationId: 'other_org' };
              }
              if (token === 'revive_auth_mismatched_case') {
                return { ...mockAuthPayload, recoveryCaseId: 'other_case' };
              }
              return null; // Invalid/expired
            }),
          },
        },
        {
          provide: PAYMENT_PROVIDER,
          useValue: {
            createPayment: jest.fn(async () => {
              providerCallCount++;
              return {
                success: true,
                status: PaymentStatus.SUCCESS,
                transactionId: `tx_sim_${Date.now()}`,
                rawPayload: {},
              };
            }),
          },
        },
        {
          provide: PrismaService,
          useValue: {
            // Model the per-organization PostgreSQL lock for concurrent calls.
            $transaction(work) {
              const current = lastTransaction.then(() => work(this));
              lastTransaction = current.catch(() => undefined);
              return current;
            },
            $queryRaw: jest.fn().mockResolvedValue([{ sandboxMode: true }]),
            payment: { update: jest.fn() },
            recoveryCase: {
              updateMany: jest.fn().mockResolvedValue({ count: 1 }),
              findFirst: jest.fn(async ({ where }) => {
                if (where.id === mockCaseId && where.organizationId === mockOrgId) {
                  return mockCase;
                }
                return null;
              }),
              update: jest.fn(async ({ data }) => ({ ...mockCase, ...data })),
            },
            recoveryAttempt: {
              findUnique: jest.fn(async ({ where }) => {
                return attemptsDatabase.get(where.idempotencyKey) || null;
              }),
              create: jest.fn(async ({ data }) => {
                if (attemptsDatabase.has(data.idempotencyKey)) {
                  const error: any = new Error('Unique constraint violation');
                  error.code = 'P2002';
                  throw error;
                }
                const record = {
                  id: `att_${Date.now()}`,
                  ...data,
                  createdAt: new Date(),
                };
                attemptsDatabase.set(data.idempotencyKey, record);
                return record;
              }),
              update: jest.fn(async ({ where, data }) => {
                const found = Array.from(attemptsDatabase.values()).find((a) => a.id === where.id);
                if (found) {
                  Object.assign(found, data);
                  return found;
                }
                return { id: where.id, ...data };
              }),
            },
            auditLog: {
              findFirst: jest.fn().mockResolvedValue(null),
              create: jest.fn().mockResolvedValue({ id: 'audit_01' }),
            },
          },
        },
      ],
    }).compile();

    service = module.get<ExecutorService>(ExecutorService);
    policyGuardService = module.get<PolicyGuardService>(PolicyGuardService);
    paymentProvider = module.get<PaymentProvider>(PAYMENT_PROVIDER);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('does not invoke an unrecognized provider for a scheduled sandbox job', async () => {
    const result = await service.executeScheduledSandboxRetry({
      organizationId: mockOrgId, recoveryCaseId: mockCaseId, authorizationToken: mockToken, attemptNumber: 1,
    });
    expect(result).toBe('MANUAL');
    expect(providerCallCount).toBe(0);
    expect(attemptsDatabase.size).toBe(0);
  });

  describe('scheduled sandbox retries', () => {
    const scheduled = {
      organizationId: mockOrgId, recoveryCaseId: mockCaseId, authorizationToken: mockToken, attemptNumber: 1,
    };
    let sandbox: SandboxPaymentProvider;
    let automatic: ExecutorService;

    beforeEach(() => {
      sandbox = new SandboxPaymentProvider();
      jest.spyOn(sandbox, 'createPayment');
      automatic = new ExecutorService(
        prisma, policyGuardService, new RecoveryStateMachine(), new AuditLedgerService(prisma), sandbox,
      );
    });

    it('checks sandbox mode again under the database lock', async () => {
      (prisma.$queryRaw as jest.Mock).mockResolvedValueOnce([{ sandboxMode: false }]);
      expect(await automatic.executeScheduledSandboxRetry(scheduled)).toBe('MANUAL');
      expect(sandbox.createPayment).not.toHaveBeenCalled();
      expect(prisma.recoveryAttempt.create).not.toHaveBeenCalled();
    });

    it('skips an attempt if the payment or customer changed before the claim', async () => {
      (prisma.recoveryCase.updateMany as jest.Mock).mockResolvedValueOnce({ count: 0 });
      expect(await automatic.executeScheduledSandboxRetry(scheduled)).toBe('STALE');
      expect(sandbox.createPayment).not.toHaveBeenCalled();
      expect(prisma.recoveryAttempt.create).not.toHaveBeenCalled();
    });

    it('uses a single sandbox payment for concurrent deliveries of the same retry', async () => {
      const results = await Promise.all(Array.from({ length: 5 }, () => automatic.executeScheduledSandboxRetry(scheduled)));
      expect(results.every(r => typeof r !== 'string' && r.success)).toBe(true);
      expect(sandbox.createPayment).toHaveBeenCalledTimes(1);
      expect(attemptsDatabase.size).toBe(1);
      expect(prisma.auditLog.create).toHaveBeenCalledTimes(1);
    });

    it('records a declined payment without settling it or marking it recovered', async () => {
      (sandbox.createPayment as jest.Mock).mockResolvedValueOnce({
        success: false, status: PaymentStatus.FAILED, transactionId: 'rzp_test_decline',
        failureReason: 'Declined', rawPayload: {},
      });
      expect(await automatic.executeScheduledSandboxRetry(scheduled)).toMatchObject({
        success: false, status: RecoveryAttemptStatus.FAILED,
      });
      expect(prisma.payment.update).not.toHaveBeenCalled();
      expect(prisma.recoveryCase.update).toHaveBeenCalledWith(expect.objectContaining({
        data: expect.objectContaining({ currentStage: RecoveryStage.ESCALATED }),
      }));
      expect(prisma.auditLog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ action: 'RECOVERY_FAILED' }),
      });
    });
  });

  it('Req 5-7: Rejects missing, invalid, or expired authorization tokens', async () => {
    await expect(
      service.executeRecovery({
        organizationId: mockOrgId,
        recoveryCaseId: mockCaseId,
        authorizationToken: 'invalid_token',
        idempotencyKey: 'idemp_test_01',
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('Req 8: Rejects cross-tenant execution attempts', async () => {
    await expect(
      service.executeRecovery({
        organizationId: mockOrgId,
        recoveryCaseId: mockCaseId,
        authorizationToken: 'revive_auth_mismatched_org',
        idempotencyKey: 'idemp_test_02',
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('Req 1: Executes recovery successfully via Sandbox Provider', async () => {
    const res = await service.executeRecovery({
      organizationId: mockOrgId,
      recoveryCaseId: mockCaseId,
      authorizationToken: mockToken,
      idempotencyKey: 'idemp_unique_01',
    });

    expect(res.success).toBe(true);
    expect(res.status).toBe(RecoveryAttemptStatus.SUCCESS);
    expect(res.recoveredAmountInPaise).toBe(249900);
    expect(res.isDuplicate).toBe(false);
    expect(providerCallCount).toBe(1);
  });

  it('Req 2 & 4: Deduplicates identical idempotency key returning existing result without re-calling provider', async () => {
    // First execution
    const res1 = await service.executeRecovery({
      organizationId: mockOrgId,
      recoveryCaseId: mockCaseId,
      authorizationToken: mockToken,
      idempotencyKey: 'idemp_same_key_01',
    });
    expect(res1.isDuplicate).toBe(false);
    expect(providerCallCount).toBe(1);

    // Second execution with SAME key
    const res2 = await service.executeRecovery({
      organizationId: mockOrgId,
      recoveryCaseId: mockCaseId,
      authorizationToken: mockToken,
      idempotencyKey: 'idemp_same_key_01',
    });
    expect(res2.isDuplicate).toBe(true);
    expect(res2.status).toBe(RecoveryAttemptStatus.SUCCESS);
    expect(providerCallCount).toBe(1); // Provider NOT called again
  });

  it('Req 3: 10 CONCURRENT same-key execution requests execute provider exactly ONCE', async () => {
    const concurrentKey = 'idemp_concurrent_stress_key';

    const promises = Array.from({ length: 10 }).map(() =>
      service.executeRecovery({
        organizationId: mockOrgId,
        recoveryCaseId: mockCaseId,
        authorizationToken: mockToken,
        idempotencyKey: concurrentKey,
      }),
    );

    const results = await Promise.all(promises);

    expect(results.length).toBe(10);
    results.forEach((r) => {
      expect(r.success).toBe(true);
      expect(r.status).toBe(RecoveryAttemptStatus.SUCCESS);
    });

    // CRITICAL: Exactly 1 provider execution call was made
    expect(providerCallCount).toBe(1);
  });
});
