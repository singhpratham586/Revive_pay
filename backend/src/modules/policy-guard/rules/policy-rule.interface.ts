import {
  PolicyRuleCode,
  RuleEvaluationContext,
  RuleEvaluationResult,
} from '../types/policy-guard.types';

export interface PolicyRule {
  readonly code: PolicyRuleCode;
  readonly name: string;
  evaluate(context: RuleEvaluationContext): RuleEvaluationResult;
}
