import { Injectable } from '@nestjs/common';
import { PolicyVerdict } from '@prisma/client';
import { PolicyRule } from './policy-rule.interface';
import {
  PolicyRuleCode,
  RuleEvaluationContext,
  RuleEvaluationResult,
} from '../types/policy-guard.types';

@Injectable()
export class RetryCooldownRule implements PolicyRule {
  readonly code = PolicyRuleCode.RETRY_COOLDOWN;
  readonly name = 'Retry Cooldown Window';

  evaluate(context: RuleEvaluationContext): RuleEvaluationResult {
    const { mandate, currentTime } = context;
    const now = currentTime || new Date();

    if (!mandate) {
      return {
        ruleCode: this.code,
        ruleName: this.name,
        verdict: PolicyVerdict.BLOCKED,
        reason: 'Mandate context missing; cannot verify cooldown timing (Fail-closed)',
        regulatoryCode: 'RBI/2021-22/COOLDOWN-POLICY',
      };
    }

    if (mandate.nextEligibleRetry) {
      const nextEligible = new Date(mandate.nextEligibleRetry);

      if (isNaN(nextEligible.getTime())) {
        return {
          ruleCode: this.code,
          ruleName: this.name,
          verdict: PolicyVerdict.BLOCKED,
          reason: 'Invalid timestamp on next eligible retry schedule (Fail-closed)',
          regulatoryCode: 'RBI/2021-22/COOLDOWN-POLICY',
        };
      }

      if (now.getTime() < nextEligible.getTime()) {
        return {
          ruleCode: this.code,
          ruleName: this.name,
          verdict: PolicyVerdict.BLOCKED,
          reason: `Mandate is in cooldown until ${nextEligible.toISOString()} (Current UTC: ${now.toISOString()})`,
          regulatoryCode: 'RBI/2021-22/COOLDOWN-POLICY',
        };
      }
    }

    return {
      ruleCode: this.code,
      ruleName: this.name,
      verdict: PolicyVerdict.APPROVED,
      reason: 'Mandate has satisfied all mandatory cooldown intervals',
      regulatoryCode: 'RBI/2021-22/COOLDOWN-POLICY',
    };
  }
}
