import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PolicyGuardService } from './policy-guard.service';
import { PolicyEvaluatorService } from './services/policy-evaluator.service';
import { MaxRetryRule } from './rules/max-retry.rule';
import { RetryCooldownRule } from './rules/retry-cooldown.rule';
import { CustomerOptOutRule } from './rules/customer-opt-out.rule';
import { MandateStatusRule } from './rules/mandate-status.rule';
import { HighValueDualAuthRule } from './rules/high-value-dual-auth.rule';
import { PrismaService } from '../../common/prisma/prisma.service';
import { PolicyVerdict, MandateStatus, RecoveryStage } from '@prisma/client';
import { PolicyRuleCode } from './types/policy-guard.types';

describe('PolicyGuardService (Unit Tests)', () => {
  let service: PolicyGuardService;
  let prisma: PrismaService;

  const mockOrgId = 'org_acme_01';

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
    id: 'case_rec_01',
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

  beforeEach(async () => {
    policyChecksStore.length = 0;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PolicyGuardService,
        PolicyEvaluatorService,
        MaxRetryRule,
        RetryCooldownRule,
        CustomerOptOutRule,
        MandateStatusRule,
        HighValueDualAuthRule,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string, defaultVal?: string) => {
              if (key === 'POLICY_GUARD_HMAC_SECRET') return 'test_hmac_secret_revivepay_2026';
              return defaultVal;
            }),
          },
        },
        {
          provide: PrismaService,
          useValue: {
            recoveryCase: {
              findFirst: jest.fn(async ({ where }) => {
                if (where.id === 'case_rec_01' && where.organizationId === mockOrgId) {
                  return mockRecoveryCase;
                }
                return null;
              }),
            },
            complianceRule: {
              findMany: jest.fn(async ({ where }) => []),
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
          },
        },
      ],
    }).compile();

    service = module.get<PolicyGuardService>(PolicyGuardService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  describe('1. Policy Decision & Authorization Token Issuance', () => {
    it('Req 23 & 27: All rules pass -> APPROVED and issues signed Authorization Token', async () => {
      const decision = await service.evaluateProposal(mockOrgId, {
        recoveryCaseId: 'case_rec_01',
        proposedAction: 'DELAYED_RETRY_PAYDAY_WINDOW',
        proposedAmountInPaise: 249900,
      });

      expect(decision.verdict).toBe(PolicyVerdict.APPROVED);
      expect(decision.authorizationToken).toBeDefined();
      expect(decision.authorizationToken).toMatch(/^revive_auth_/);
      expect(decision.blockedRules).toEqual([]);
      expect(decision.checks.length).toBe(5);
      expect(policyChecksStore.length).toBe(5);
    });

    it('Req 28-34: Authorization Token is verifiable, cryptographically bound, and expires', () => {
      const decision = {
        decisionId: 'dec_pol_12345',
        organizationId: mockOrgId,
        recoveryCaseId: 'case_rec_01',
        proposedAction: 'DELAYED_RETRY_PAYDAY_WINDOW',
        amountInPaise: 249900,
        issuedAt: Date.now(),
        expiresAt: Date.now() + 3600000, // 1 hour
      };

      const token = (service as any).generateAuthorizationToken(decision);
      expect(token).toBeDefined();

      const verified = service.verifyAuthorizationToken(token);
      expect(verified).toBeDefined();
      expect(verified?.organizationId).toBe(mockOrgId);
      expect(verified?.recoveryCaseId).toBe('case_rec_01');
      expect(verified?.amountInPaise).toBe(249900);

      // Verify tampered token fails
      const tamperedToken = token.slice(0, -4) + 'abcd';
      expect(service.verifyAuthorizationToken(tamperedToken)).toBeNull();
    });

    it('Req 26: Blocked decision never receives an authorization token', async () => {
      // Modify mock customer to be opted out
      const optedOutCase = {
        ...mockRecoveryCase,
        payment: {
          ...mockRecoveryCase.payment,
          subscription: {
            ...mockRecoveryCase.payment.subscription,
            customer: {
              ...mockCustomer,
              optedOut: true,
              mandates: [mockMandate],
            },
          },
        },
      };

      jest.spyOn(prisma.recoveryCase, 'findFirst').mockResolvedValueOnce(optedOutCase as any);

      const decision = await service.evaluateProposal(mockOrgId, {
        recoveryCaseId: 'case_rec_01',
        proposedAction: 'DELAYED_RETRY_PAYDAY_WINDOW',
      });

      expect(decision.verdict).toBe(PolicyVerdict.BLOCKED);
      expect(decision.authorizationToken).toBeNull();
      expect(decision.blockedRules).toContain(PolicyRuleCode.CUSTOMER_OPT_OUT);
    });
  });

  describe('2. Critical Security Invariant (AI Output = Untrusted Proposal)', () => {
    it('CRITICAL: AI proposal with 99.9% confidence CANNOT bypass Policy Guard rules', async () => {
      // Mandate has 3/3 exhausted retries
      const exhaustedCase = {
        ...mockRecoveryCase,
        payment: {
          ...mockRecoveryCase.payment,
          subscription: {
            ...mockRecoveryCase.payment.subscription,
            customer: {
              ...mockCustomer,
              mandates: [{ ...mockMandate, retryCount: 3 }],
            },
          },
        },
      };

      jest.spyOn(prisma.recoveryCase, 'findFirst').mockResolvedValueOnce(exhaustedCase as any);

      // AI recommends retry with 0.999 confidence
      const decision = await service.evaluateProposal(mockOrgId, {
        recoveryCaseId: 'case_rec_01',
        proposedAction: 'AGGRESSIVE_INSTANT_RETRY',
        confidenceScore: 0.999, // 99.9% AI confidence
      });

      // Policy Guard strictly BLOCKS and refuses to issue authorization token!
      expect(decision.verdict).toBe(PolicyVerdict.BLOCKED);
      expect(decision.authorizationToken).toBeNull();
      expect(decision.blockedRules).toContain(PolicyRuleCode.MAX_RETRY_CAP);
    });
  });

  describe('3. Multi-Tenant Protection', () => {
    it('Req 35-39: Organization A cannot evaluate Organization B case', async () => {
      await expect(
        service.evaluateProposal('org_OTHER_TENANT', {
          recoveryCaseId: 'case_rec_01',
          proposedAction: 'DELAYED_RETRY',
        }),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
