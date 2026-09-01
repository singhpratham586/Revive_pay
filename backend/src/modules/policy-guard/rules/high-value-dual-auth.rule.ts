import { Injectable } from '@nestjs/common';
import { PolicyVerdict } from '@prisma/client';
import { PolicyRule } from './policy-rule.interface';
import {
  PolicyRuleCode,
  RuleEvaluationContext,
  RuleEvaluationResult,
} from '../types/policy-guard.types';

@Injectable()
export class HighValueDualAuthRule implements PolicyRule {
  readonly code = PolicyRuleCode.HIGH_VALUE_DUAL_AUTH;
  readonly name = 'High-Value Dual Authorization Guard';

  evaluate(context: RuleEvaluationContext): RuleEvaluationResult {
    const { proposedAmountInPaise, payment, customThresholds } = context;

    const amount = proposedAmountInPaise ?? payment?.amountInPaise;

    if (amount === undefined || amount === null || amount <= 0 || !Number.isInteger(amount)) {
      return {
        ruleCode: this.code,
        ruleName: this.name,
        verdict: PolicyVerdict.BLOCKED,
        reason: 'Missing or invalid transaction amount in paise (Fail-closed)',
        regulatoryCode: 'FINTECH-CONTROLS/HIGH-VALUE-DUAL-AUTH',
      };
    }

    // Default threshold: ₹10,000.00 = 1,000,000 paise
    const defaultThresholdPaise = 1000000;
    const configuredThresholdStr = customThresholds?.[this.code];
    let thresholdPaise = defaultThresholdPaise;

    if (configuredThresholdStr) {
      const parsed = parseInt(configuredThresholdStr.replace(/[^0-9]/g, ''), 10);
      if (!isNaN(parsed) && parsed > 0) {
        thresholdPaise = parsed;
      }
    }

    if (amount >= thresholdPaise) {
      const formattedAmount = (amount / 100).toLocaleString('en-IN');
      const formattedThreshold = (thresholdPaise / 100).toLocaleString('en-IN');
      return {
        ruleCode: this.code,
        ruleName: this.name,
        verdict: PolicyVerdict.BLOCKED,
        reason: `Transaction amount (₹${formattedAmount}) meets or exceeds high-value threshold (₹${formattedThreshold}) requiring explicit dual authorization / manual review.`,
        regulatoryCode: 'FINTECH-CONTROLS/HIGH-VALUE-DUAL-AUTH',
      };
    }

    const formattedAmount = (amount / 100).toLocaleString('en-IN');
    const formattedThreshold = (thresholdPaise / 100).toLocaleString('en-IN');
    return {
      ruleCode: this.code,
      ruleName: this.name,
      verdict: PolicyVerdict.APPROVED,
      reason: `Amount ₹${formattedAmount} is below the high-value threshold (₹${formattedThreshold})`,
      regulatoryCode: 'FINTECH-CONTROLS/HIGH-VALUE-DUAL-AUTH',
    };
  }
}
