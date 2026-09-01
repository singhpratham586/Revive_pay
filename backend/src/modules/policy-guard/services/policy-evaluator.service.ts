import { Injectable, Logger } from '@nestjs/common';
import { PolicyVerdict } from '@prisma/client';
import { MaxRetryRule } from '../rules/max-retry.rule';
import { RetryCooldownRule } from '../rules/retry-cooldown.rule';
import { CustomerOptOutRule } from '../rules/customer-opt-out.rule';
import { MandateStatusRule } from '../rules/mandate-status.rule';
import { HighValueDualAuthRule } from '../rules/high-value-dual-auth.rule';
import { PolicyRule } from '../rules/policy-rule.interface';
import {
  RuleEvaluationContext,
  RuleEvaluationResult,
  PolicyRuleCode,
} from '../types/policy-guard.types';

export interface EvaluatorResult {
  verdict: PolicyVerdict;
  checks: RuleEvaluationResult[];
  blockedRules: PolicyRuleCode[];
  evaluatedAt: Date;
}

@Injectable()
export class PolicyEvaluatorService {
  private readonly logger = new Logger(PolicyEvaluatorService.name);
  private readonly rules: PolicyRule[];

  constructor(
    private readonly maxRetryRule: MaxRetryRule,
    private readonly retryCooldownRule: RetryCooldownRule,
    private readonly customerOptOutRule: CustomerOptOutRule,
    private readonly mandateStatusRule: MandateStatusRule,
    private readonly highValueDualAuthRule: HighValueDualAuthRule,
  ) {
    this.rules = [
      this.maxRetryRule,
      this.retryCooldownRule,
      this.customerOptOutRule,
      this.mandateStatusRule,
      this.highValueDualAuthRule,
    ];
  }

  /**
   * Evaluates ALL deterministic compliance rules against the provided context (no short-circuiting)
   */
  evaluateAll(context: RuleEvaluationContext): EvaluatorResult {
    const checks: RuleEvaluationResult[] = [];
    const blockedRules: PolicyRuleCode[] = [];

    for (const rule of this.rules) {
      try {
        const result = rule.evaluate(context);
        checks.push(result);

        if (result.verdict === PolicyVerdict.BLOCKED) {
          blockedRules.push(rule.code);
        }
      } catch (err: any) {
        // FAIL-CLOSED: Any internal exception during rule evaluation results in BLOCKED
        this.logger.error(
          `[PolicyEvaluatorService] Exception evaluating rule ${rule.code}: ${err.message}`,
        );
        checks.push({
          ruleCode: rule.code,
          ruleName: rule.name,
          verdict: PolicyVerdict.BLOCKED,
          reason: `Internal rule evaluation error: ${err.message} (Fail-closed)`,
        });
        blockedRules.push(rule.code);
      }
    }

    const verdict =
      blockedRules.length === 0 ? PolicyVerdict.APPROVED : PolicyVerdict.BLOCKED;

    return {
      verdict,
      checks,
      blockedRules,
      evaluatedAt: context.currentTime || new Date(),
    };
  }
}
