// ============================================================
// RevivePay — Frontend Recovery Cases API Service
// ============================================================

import { apiClient } from './client';
import { tokenStorage } from './token';

export interface RecoveryCaseQueryParams {
  page?: number;
  limit?: number;
  stage?: string;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface RecoveryAttemptDto {
  id: string;
  caseId: string;
  attemptNumber: number;
  action: string;
  status: 'PENDING' | 'SUCCESS' | 'FAILED';
  idempotencyKey: string;
  providerPaymentId?: string | null;
  errorMessage?: string | null;
  createdAt: string;
}

export interface RecoveryCaseDetailDto {
  id: string;
  organizationId: string;
  paymentId: string;
  currentStage: string;
  status: string;
  outcome?: string | null;
  recoveredAmountInPaise?: number | null;
  failureReason?: string;
  diagnosedAt?: string | null;
  decidedAt?: string | null;
  complianceCheckedAt?: string | null;
  actionScheduledAt?: string | null;
  actionExecutedAt?: string | null;
  verifiedAt?: string | null;
  resolvedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  payment?: {
    id: string;
    amountInPaise: number;
    currency: string;
    status: string;
    failureCategory?: string | null;
    failureReason?: string | null;
    subscription?: {
      id: string;
      planName: string;
      customer?: {
        id: string;
        name: string;
        email: string;
        phone?: string | null;
      };
    };
  };
  recoveryAttempts?: RecoveryAttemptDto[];
}

export interface PaginatedCasesResponseDto {
  items: RecoveryCaseDetailDto[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/**
 * Lists recovery cases with stage and keyword filters
 */
export async function listRecoveryCases(
  params?: RecoveryCaseQueryParams,
): Promise<PaginatedCasesResponseDto> {
  const res = await apiClient.get<PaginatedCasesResponseDto | RecoveryCaseDetailDto[]>('/recovery/cases', {
    headers: tokenStorage.getAuthHeaders(),
    params: params as Record<string, any>,
  });
  // Nest currently returns the whole organization as an array.
  if (Array.isArray(res.data)) {
    return { items: res.data, total: res.data.length, page: 1, limit: res.data.length, totalPages: 1 };
  }
  return res.data;
}

/**
 * Retrieves a single recovery case by ID with full relations
 */
export async function getRecoveryCase(id: string): Promise<RecoveryCaseDetailDto> {
  const res = await apiClient.get<RecoveryCaseDetailDto>(`/recovery/cases/${id}`, {
    headers: tokenStorage.getAuthHeaders(),
  });
  return res.data;
}

/**
 * Transitions recovery case state via deterministic state machine
 */
export async function transitionRecoveryCase(
  caseId: string,
  targetStage: string,
  reason?: string,
): Promise<RecoveryCaseDetailDto> {
  const res = await apiClient.post<RecoveryCaseDetailDto>(
    `/recovery/cases/${caseId}/transition`,
    { targetStage, reason },
    { headers: tokenStorage.getAuthHeaders() },
  );
  return res.data;
}

/**
 * Retrieves execution attempts history for a case
 */
export async function getRecoveryAttempts(
  caseId: string,
): Promise<RecoveryAttemptDto[]> {
  const res = await apiClient.get<RecoveryAttemptDto[]>(
    `/recovery/cases/${caseId}/attempts`,
    { headers: tokenStorage.getAuthHeaders() },
  );
  return res.data;
}
