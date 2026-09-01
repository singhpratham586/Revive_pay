import { Injectable } from '@nestjs/common';
import { PolicyVerdict } from '@prisma/client';
import { PolicyRule } from './policy-rule.interface';
import {
  PolicyRuleCode,
  RuleEvaluationContext,
  RuleEvaluationResult,
} from '../types/policy-guard.types';

@Injectable()
export class CustomerOptOutRule implements PolicyRule {
  readonly code = PolicyRuleCode.CUSTOMER_OPT_OUT;
  readonly name = 'Customer Consent & Opt-Out';

  evaluate(context: RuleEvaluationContext): RuleEvaluationResult {
    const { customer } = context;

    if (!customer) {
      return {
        ruleCode: this.code,
        ruleName: this.name,
        verdict: PolicyVerdict.BLOCKED,
        reason: 'Customer profile unresolvable; cannot verify consent (Fail-closed)',
        regulatoryCode: 'DPDP-ACT-2023/CONSENT-SEC6',
      };
    }

    if (customer.optedOut) {
      return {
        ruleCode: this.code,
        ruleName: this.name,
        verdict: PolicyVerdict.BLOCKED,
        reason: 'Customer has explicitly opted out of automated payment retries and recovery contact',
        regulatoryCode: 'DPDP-ACT-2023/CONSENT-SEC6',
      };
    }

    return {
      ruleCode: this.code,
      ruleName: this.name,
      verdict: PolicyVerdict.APPROVED,
      reason: 'Customer has valid consent and has not opted out of recovery processing',
      regulatoryCode: 'DPDP-ACT-2023/CONSENT-SEC6',
    };
  }
}
