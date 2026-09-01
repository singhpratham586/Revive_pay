import { PolicyEvaluatorService } from './policy-evaluator.service';
import { MaxRetryRule } from '../rules/max-retry.rule';
import { RetryCooldownRule } from '../rules/retry-cooldown.rule';
import { CustomerOptOutRule } from '../rules/customer-opt-out.rule';
import { MandateStatusRule } from '../rules/mandate-status.rule';
import { HighValueDualAuthRule } from '../rules/high-value-dual-auth.rule';
import {
  PolicyRuleCode,
  RuleEvaluationContext,
} from '../types/policy-guard.types';
import { PolicyVerdict, MandateStatus } from '@prisma/client';

describe('PolicyEvaluatorService & Five Hard Rules (Unit Tests)', () => {
  let evaluator: PolicyEvaluatorService;
  let maxRetryRule: MaxRetryRule;
  let retryCooldownRule: RetryCooldownRule;
  let customerOptOutRule: CustomerOptOutRule;
  let mandateStatusRule: MandateStatusRule;
  let highValueDualAuthRule: HighValueDualAuthRule;

  beforeEach(() => {
    maxRetryRule = new MaxRetryRule();
    retryCooldownRule = new RetryCooldownRule();
    customerOptOutRule = new CustomerOptOutRule();
    mandateStatusRule = new MandateStatusRule();
    highValueDualAuthRule = new HighValueDualAuthRule();

    evaluator = new PolicyEvaluatorService(
      maxRetryRule,
      retryCooldownRule,
      customerOptOutRule,
      mandateStatusRule,
      highValueDualAuthRule,
    );
  });

  const baseContext: RuleEvaluationContext = {
    organizationId: 'org_acme_01',
    caseId: 'case_rec_01',
    customer: { id: 'cust_01', optedOut: false, name: 'Ananya Iyer' },
    mandate: {
      id: 'man_01',
      status: MandateStatus.ACTIVE,
      retryCount: 1,
      maxRetries: 3,
      nextEligibleRetry: null,
    },
    payment: { id: 'pay_01', amountInPaise: 249900 },
    proposedAction: 'DELAYED_RETRY_PAYDAY_WINDOW',
    proposedAmountInPaise: 249900,
    currentTime: new Date('2026-09-01T10:00:00Z'),
  };

  describe('Rule 1: Maximum Retry Cap (MAX_RETRY_CAP)', () => {
    it('Req 1-3: retryCount 0, 1, 2 of 3 -> APPROVED', () => {
      const c0 = { ...baseContext, mandate: { ...baseContext.mandate!, retryCount: 0 } };
      expect(maxRetryRule.evaluate(c0).verdict).toBe(PolicyVerdict.APPROVED);

      const c1 = { ...baseContext, mandate: { ...baseContext.mandate!, retryCount: 1 } };
      expect(maxRetryRule.evaluate(c1).verdict).toBe(PolicyVerdict.APPROVED);

      const c2 = { ...baseContext, mandate: { ...baseContext.mandate!, retryCount: 2 } };
      expect(maxRetryRule.evaluate(c2).verdict).toBe(PolicyVerdict.APPROVED);
    });

    it('Req 4-5: retryCount 3 of 3 or >3 -> BLOCKED', () => {
      const c3 = { ...baseContext, mandate: { ...baseContext.mandate!, retryCount: 3 } };
      const res3 = maxRetryRule.evaluate(c3);
      expect(res3.verdict).toBe(PolicyVerdict.BLOCKED);
      expect(res3.reason).toContain('Maximum retry cap');

      const c4 = { ...baseContext, mandate: { ...baseContext.mandate!, retryCount: 4 } };
      expect(maxRetryRule.evaluate(c4).verdict).toBe(PolicyVerdict.BLOCKED);
    });
  });

  describe('Rule 2: Retry Cooldown (RETRY_COOLDOWN)', () => {
    const fixedNow = new Date('2026-09-01T10:00:00Z');

    it('Req 6: Before nextEligibleRetry -> BLOCKED', () => {
      const context: RuleEvaluationContext = {
        ...baseContext,
        currentTime: fixedNow,
        mandate: {
          ...baseContext.mandate!,
          nextEligibleRetry: new Date('2026-09-01T12:00:00Z'), // 2 hours later
        },
      };
      const res = retryCooldownRule.evaluate(context);
      expect(res.verdict).toBe(PolicyVerdict.BLOCKED);
      expect(res.reason).toContain('in cooldown until');
    });

    it('Req 7-8: Exactly at or after nextEligibleRetry -> APPROVED', () => {
      const exactContext: RuleEvaluationContext = {
        ...baseContext,
        currentTime: fixedNow,
        mandate: {
          ...baseContext.mandate!,
          nextEligibleRetry: new Date('2026-09-01T10:00:00Z'), // Exactly now
        },
      };
      expect(retryCooldownRule.evaluate(exactContext).verdict).toBe(PolicyVerdict.APPROVED);

      const afterContext: RuleEvaluationContext = {
        ...baseContext,
        currentTime: fixedNow,
        mandate: {
          ...baseContext.mandate!,
          nextEligibleRetry: new Date('2026-09-01T08:00:00Z'), // 2 hours ago
        },
      };
      expect(retryCooldownRule.evaluate(afterContext).verdict).toBe(PolicyVerdict.APPROVED);
    });
  });

  describe('Rule 3: Customer Opt-Out (CUSTOMER_OPT_OUT)', () => {
    it('Req 10: optedOut=false -> APPROVED', () => {
      expect(customerOptOutRule.evaluate(baseContext).verdict).toBe(PolicyVerdict.APPROVED);
    });

    it('Req 11: optedOut=true -> BLOCKED', () => {
      const optedOutContext: RuleEvaluationContext = {
        ...baseContext,
        customer: { id: 'cust_02', optedOut: true },
      };
      const res = customerOptOutRule.evaluate(optedOutContext);
      expect(res.verdict).toBe(PolicyVerdict.BLOCKED);
      expect(res.reason).toContain('opted out');
    });

    it('Req 12: Missing customer -> BLOCKED (Fail-closed)', () => {
      const missingCustomerContext: RuleEvaluationContext = {
        ...baseContext,
        customer: null,
      };
      expect(customerOptOutRule.evaluate(missingCustomerContext).verdict).toBe(PolicyVerdict.BLOCKED);
    });
  });

  describe('Rule 4: Mandate Status (MANDATE_STATUS)', () => {
    it('Req 13: ACTIVE mandate -> APPROVED', () => {
      expect(mandateStatusRule.evaluate(baseContext).verdict).toBe(PolicyVerdict.APPROVED);
    });

    it('Req 14-16: REVOKED, FAILED, EXHAUSTED mandate -> BLOCKED', () => {
      const revoked = { ...baseContext, mandate: { ...baseContext.mandate!, status: MandateStatus.REVOKED } };
      expect(mandateStatusRule.evaluate(revoked).verdict).toBe(PolicyVerdict.BLOCKED);

      const failed = { ...baseContext, mandate: { ...baseContext.mandate!, status: MandateStatus.FAILED } };
      expect(mandateStatusRule.evaluate(failed).verdict).toBe(PolicyVerdict.BLOCKED);

      const exhausted = { ...baseContext, mandate: { ...baseContext.mandate!, status: MandateStatus.EXHAUSTED } };
      expect(mandateStatusRule.evaluate(exhausted).verdict).toBe(PolicyVerdict.BLOCKED);
    });

    it('Req 17-18: Missing or unknown mandate -> BLOCKED (Fail-closed)', () => {
      const missingMandate = { ...baseContext, mandate: null };
      expect(mandateStatusRule.evaluate(missingMandate).verdict).toBe(PolicyVerdict.BLOCKED);
    });
  });

  describe('Rule 5: High-Value Dual Authorization (HIGH_VALUE_DUAL_AUTH)', () => {
    it('Req 19: Below threshold (e.g. ₹2,499 = 249,900 paise < ₹10,000) -> APPROVED', () => {
      const res = highValueDualAuthRule.evaluate(baseContext);
      expect(res.verdict).toBe(PolicyVerdict.APPROVED);
    });

    it('Req 20-21: At or above threshold (e.g. ₹12,499 = 1,249,900 paise >= ₹10,000) -> BLOCKED (Dual Auth Required)', () => {
      const highValContext: RuleEvaluationContext = {
        ...baseContext,
        proposedAmountInPaise: 1249900,
      };
      const res = highValueDualAuthRule.evaluate(highValContext);
      expect(res.verdict).toBe(PolicyVerdict.BLOCKED);
      expect(res.reason).toContain('dual authorization');
    });
  });

  describe('Aggregation & All-Rule Evaluation', () => {
    it('Req 23: All five rules pass -> Overall APPROVED', () => {
      const result = evaluator.evaluateAll(baseContext);
      expect(result.verdict).toBe(PolicyVerdict.APPROVED);
      expect(result.checks.length).toBe(5);
      expect(result.blockedRules.length).toBe(0);
    });

    it('Req 24-25: Multiple rules fail -> Overall BLOCKED with all failed rules reported', () => {
      const multiFailContext: RuleEvaluationContext = {
        ...baseContext,
        customer: { id: 'cust_01', optedOut: true }, // Fails Rule 3
        mandate: {
          ...baseContext.mandate!,
          status: MandateStatus.REVOKED, // Fails Rule 4
          retryCount: 3, // Fails Rule 1
        },
      };

      const result = evaluator.evaluateAll(multiFailContext);
      expect(result.verdict).toBe(PolicyVerdict.BLOCKED);
      expect(result.blockedRules).toContain(PolicyRuleCode.MAX_RETRY_CAP);
      expect(result.blockedRules).toContain(PolicyRuleCode.CUSTOMER_OPT_OUT);
      expect(result.blockedRules).toContain(PolicyRuleCode.MANDATE_STATUS);
      expect(result.checks.length).toBe(5);
    });
  });
});
