import { Injectable } from '@nestjs/common';
import { PolicyVerdict, MandateStatus } from '@prisma/client';
import { PolicyRule } from './policy-rule.interface';
import {
  PolicyRuleCode,
  RuleEvaluationContext,
  RuleEvaluationResult,
} from '../types/policy-guard.types';

@Injectable()
export class MandateStatusRule implements PolicyRule {
  readonly code = PolicyRuleCode.MANDATE_STATUS;
  readonly name = 'Mandate Legal & Operational Status';

  evaluate(context: RuleEvaluationContext): RuleEvaluationResult {
    const { mandate } = context;

    if (!mandate) {
      return {
        ruleCode: this.code,
        ruleName: this.name,
        verdict: PolicyVerdict.BLOCKED,
        reason: 'No recurring payment mandate token exists for this subscription (Fail-closed)',
        regulatoryCode: 'RBI/2021-22/e-Mandate-Sec4',
      };
    }

    switch (mandate.status) {
      case MandateStatus.ACTIVE:
        return {
          ruleCode: this.code,
          ruleName: this.name,
          verdict: PolicyVerdict.APPROVED,
          reason: 'Mandate is in valid ACTIVE standing with issuing bank and NPCI switch',
          regulatoryCode: 'RBI/2021-22/e-Mandate-Sec4',
        };

      case MandateStatus.EXPIRING:
        return {
          ruleCode: this.code,
          ruleName: this.name,
          verdict: PolicyVerdict.APPROVED,
          reason: 'Mandate is EXPIRING but still within valid pre-debit processing window',
          regulatoryCode: 'RBI/2021-22/e-Mandate-Sec4',
        };

      case MandateStatus.REVOKED:
        return {
          ruleCode: this.code,
          ruleName: this.name,
          verdict: PolicyVerdict.BLOCKED,
          reason: 'Mandate has been REVOKED by customer or issuing bank; debits are strictly prohibited',
          regulatoryCode: 'RBI/2021-22/e-Mandate-Sec4',
        };

      case MandateStatus.FAILED:
        return {
          ruleCode: this.code,
          ruleName: this.name,
          verdict: PolicyVerdict.BLOCKED,
          reason: 'Mandate token is in FAILED status; requires re-authentication',
          regulatoryCode: 'RBI/2021-22/e-Mandate-Sec4',
        };

      case MandateStatus.EXHAUSTED:
        return {
          ruleCode: this.code,
          ruleName: this.name,
          verdict: PolicyVerdict.BLOCKED,
          reason: 'Mandate execution attempts have been EXHAUSTED for the current billing cycle',
          regulatoryCode: 'RBI/2021-22/e-Mandate-Sec4',
        };

      default:
        return {
          ruleCode: this.code,
          ruleName: this.name,
          verdict: PolicyVerdict.BLOCKED,
          reason: `Mandate is in unrecognized or non-executable status '${mandate.status}' (Fail-closed)`,
          regulatoryCode: 'RBI/2021-22/e-Mandate-Sec4',
        };
    }
  }
}
