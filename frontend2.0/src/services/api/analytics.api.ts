// ============================================================
// RevivePay — Frontend Real-Time Analytics API Service
// ============================================================

import { apiClient } from './client';
import { tokenStorage } from './token';

export interface AnalyticsOverviewDto {
  revenueAtRiskPaise: number;
  revenueAtRiskFormatted: string;
  revenueRecoveredPaise: number;
  revenueRecoveredFormatted: string;
  recoveryRate: number;
  totalFailedPayments: number;
  totalRecoveryCases: number;
  recoveredCases: number;
  escalatedCases: number;
  stoppedCases: number;
  inProgressCases: number;
  duplicateExecutionsPrevented: number;
  complianceViolations: number;
}

export interface FunnelStageDto {
  stage: string;
  label: string;
  count: number;
  percentage: number;
}

export interface RecoveryFunnelDto {
  stages: FunnelStageDto[];
  totalCases: number;
  recoveredCases: number;
  escalatedCases: number;
  stoppedCases: number;
}

export interface PolicyAnalyticsDto {
  totalEvaluations: number;
  approvedCount: number;
  blockedCount: number;
  approvalRate: number;
  blockRate: number;
  topBlockedRules: Array<{ ruleCode: string; count: number }>;
}

export interface ExecutionAnalyticsDto {
  totalAttempts: number;
  successfulAttempts: number;
  failedAttempts: number;
  duplicateExecutionsPrevented: number;
  executionSuccessRate: number;
}

export interface AIAnalyticsDto {
  totalDecisions: number;
  aiPoweredDecisions: number;
  fallbackDecisions: number;
  fallbackRate: number;
  averageConfidenceScore: number;
}

export interface RecoveryTimingDto {
  recoveredCasesCount: number;
  averageRecoveryTimeSeconds: number;
  averageRecoveryTimeMinutes: number;
}

/**
 * Retrieves real-time executive dashboard recovery KPIs
 */
export async function getDashboardAnalytics(): Promise<AnalyticsOverviewDto> {
  const res = await apiClient.get<AnalyticsOverviewDto>('/analytics/overview', {
    headers: tokenStorage.getAuthHeaders(),
  });
  return res.data;
}

/**
 * Retrieves multi-stage recovery pipeline funnel metrics
 */
export async function getFunnelMetrics(): Promise<RecoveryFunnelDto> {
  const res = await apiClient.get<RecoveryFunnelDto>('/analytics/funnel', {
    headers: tokenStorage.getAuthHeaders(),
  });
  return res.data;
}

/**
 * Retrieves statutory compliance and policy decision analytics
 */
export async function getPolicyAnalytics(): Promise<PolicyAnalyticsDto> {
  const res = await apiClient.get<PolicyAnalyticsDto>('/analytics/policy', {
    headers: tokenStorage.getAuthHeaders(),
  });
  return res.data;
}

/**
 * Retrieves executor success rate and idempotency deduplication counts
 */
export async function getExecutionAnalytics(): Promise<ExecutionAnalyticsDto> {
  const res = await apiClient.get<ExecutionAnalyticsDto>('/analytics/execution', {
    headers: tokenStorage.getAuthHeaders(),
  });
  return res.data;
}

/**
 * Retrieves Gemini AI decision telemetry and fallback rates
 */
export async function getAIAnalytics(): Promise<AIAnalyticsDto> {
  const res = await apiClient.get<AIAnalyticsDto>('/analytics/ai', {
    headers: tokenStorage.getAuthHeaders(),
  });
  return res.data;
}

/**
 * Retrieves recovery duration and timing metrics
 */
export async function getRecoveryMetrics(): Promise<RecoveryTimingDto> {
  const res = await apiClient.get<RecoveryTimingDto>('/analytics/recovery', {
    headers: tokenStorage.getAuthHeaders(),
  });
  return res.data;
}
