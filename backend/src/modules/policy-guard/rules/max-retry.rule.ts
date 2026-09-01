import { Injectable } from '@nestjs/common';
import { PolicyVerdict } from '@prisma/client';
import { PolicyRule } from './policy-rule.interface';
import {
  PolicyRuleCode,
  RuleEvaluationContext,
  RuleEvaluationResult,
} from '../types/policy-guard.types';

@Injectable()
export class MaxRetryRule implements PolicyRule {
  readonly code = PolicyRuleCode.MAX_RETRY_CAP;
  readonly name = 'Maximum Retry Cap';

  evaluate(context: RuleEvaluationContext): RuleEvaluationResult {
    const { mandate, customThresholds } = context;

    if (!mandate) {
      return {
        ruleCode: this.code,
        ruleName: this.name,
        verdict: PolicyVerdict.BLOCKED,
        reason: 'Mandate context missing; cannot verify retry cap (Fail-closed)',
        regulatoryCode: 'NPCI/AUTOPAY/RETRY-CAP-SEC3',
      };
    }

    const defaultMaxRetries = 3;
    const configuredThreshold = customThresholds?.[this.code];
    const maxRetries = configuredThreshold
      ? parseInt(configuredThreshold, 10)
      : mandate.maxRetries || defaultMaxRetries;

    const retryCount = mandate.retryCount || 0;

    if (retryCount >= maxRetries) {
      return {
        ruleCode: this.code,
        ruleName: this.name,
        verdict: PolicyVerdict.BLOCKED,
        reason: `Maximum retry cap of ${maxRetries} attempts reached (Current attempts: ${retryCount})`,
        regulatoryCode: 'NPCI/AUTOPAY/RETRY-CAP-SEC3',
      };
    }

    return {
      ruleCode: this.code,
      ruleName: this.name,
      verdict: PolicyVerdict.APPROVED,
      reason: `Current retry count (${retryCount}) is within allowable limit of ${maxRetries}`,
      regulatoryCode: 'NPCI/AUTOPAY/RETRY-CAP-SEC3',
    };
  }
}
