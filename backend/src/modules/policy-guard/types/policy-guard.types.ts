// ============================================================
// RevivePay — Policy Guard & Compliance Engine Types
// ============================================================

import { PolicyVerdict, MandateStatus } from '@prisma/client';

export enum PolicyRuleCode {
  MAX_RETRY_CAP = 'MAX_RETRY_CAP',
  RETRY_COOLDOWN = 'RETRY_COOLDOWN',
  CUSTOMER_OPT_OUT = 'CUSTOMER_OPT_OUT',
  MANDATE_STATUS = 'MANDATE_STATUS',
  HIGH_VALUE_DUAL_AUTH = 'HIGH_VALUE_DUAL_AUTH',
}

export interface RuleEvaluationContext {
  organizationId: string;
  caseId: string;
  customer?: {
    id: string;
    optedOut: boolean;
    name?: string;
  } | null;
  mandate?: {
    id: string;
    status: MandateStatus;
    retryCount: number;
    maxRetries: number;
    nextEligibleRetry?: Date | null;
  } | null;
  payment?: {
    id: string;
    amountInPaise: number;
  } | null;
  proposedAction: string;
  proposedAmountInPaise?: number | null;
  proposedExecutionTime?: Date | null;
  currentTime?: Date;
  customThresholds?: Record<string, string>;
}

export interface RuleEvaluationResult {
  ruleCode: PolicyRuleCode;
  ruleName: string;
  verdict: PolicyVerdict; // APPROVED | BLOCKED
  reason: string;
  regulatoryCode?: string | null;
}

export interface PolicyDecision {
  verdict: PolicyVerdict;
  authorizationToken: string | null;
  checks: RuleEvaluationResult[];
  blockedRules: PolicyRuleCode[];
  evaluatedAt: Date;
  expiresAt: Date | null;
  decisionId: string;
}

export interface AuthorizationPayload {
  decisionId: string;
  organizationId: string;
  recoveryCaseId: string;
  proposedAction: string;
  amountInPaise: number;
  issuedAt: number; // epoch ms
  expiresAt: number; // epoch ms
}
