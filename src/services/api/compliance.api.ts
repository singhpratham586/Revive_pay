// ============================================================
// RevivePay — Frontend Policy Guard & Compliance API Service
// ============================================================

import { apiClient } from './client';
import { tokenStorage } from './token';

export interface PolicyRuleDto {
  id: string;
  code: string;
  name: string;
  description: string;
  thresholdValue: string;
  enforcementMode: 'AUTOMATIC_BLOCK' | 'FLAG_FOR_REVIEW' | 'DISABLED';
  isActive: boolean;
  actionsBlockedCount: number;
}

export interface EvaluateProposalDto {
  recoveryCaseId: string;
  proposedAction: string;
  proposedAmountInPaise?: number;
}

export interface RuleCheckResultDto {
  ruleCode: string;
  ruleName: string;
  verdict: 'APPROVED' | 'BLOCKED';
  reason: string;
  thresholdApplied?: string;
  actualValue?: string;
}

export interface PolicyEvaluationResponseDto {
  verdict: 'APPROVED' | 'BLOCKED';
  authorizationToken?: string | null;
  checks: RuleCheckResultDto[];
  blockedRules: string[];
  evaluatedAt: string;
}

export interface PolicyCheckRecordDto {
  id: string;
  organizationId: string;
  caseId: string;
  ruleCode: string;
  verdict: 'APPROVED' | 'BLOCKED';
  reason: string;
  evaluatedAt: string;
}

/**
 * Fetches all statutory compliance rules and configured thresholds
 */
export async function listPolicyRules(): Promise<PolicyRuleDto[]> {
  const res = await apiClient.get<PolicyRuleDto[]>('/policy-guard/rules', {
    headers: tokenStorage.getAuthHeaders(),
  });
  return res.data;
}

/**
 * Evaluates recovery proposal against deterministic compliance rules
 * Note: The frontend NEVER makes compliance decisions; it delegates to Policy Guard.
 */
export async function evaluatePolicy(
  dto: EvaluateProposalDto,
): Promise<PolicyEvaluationResponseDto> {
  const res = await apiClient.post<PolicyEvaluationResponseDto>(
    '/policy-guard/evaluate',
    dto,
    { headers: tokenStorage.getAuthHeaders() },
  );
  return res.data;
}

/**
 * Retrieves historical policy check evaluation record
 */
export async function getPolicyCheck(
  checkId: string,
): Promise<PolicyCheckRecordDto> {
  const res = await apiClient.get<PolicyCheckRecordDto>(
    `/policy-guard/checks/${checkId}`,
    { headers: tokenStorage.getAuthHeaders() },
  );
  return res.data;
}
