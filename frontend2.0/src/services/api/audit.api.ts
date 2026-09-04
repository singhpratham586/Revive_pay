// ============================================================
// RevivePay — Frontend Cryptographic Audit Ledger API Service
// ============================================================

import { apiClient } from './client';
import { tokenStorage } from './token';

export interface AuditQueryDto {
  page?: number;
  limit?: number;
  caseId?: string;
  action?: string;
  from?: string;
  to?: string;
}

export interface AuditLogItemDto {
  id: string;
  organizationId: string;
  caseId?: string | null;
  actor: string;
  action: string;
  rationale: string;
  metadata?: Record<string, any> | null;
  previousHash: string;
  signatureHash: string;
  timestamp: string;
}

export interface PaginatedAuditResponseDto {
  items: AuditLogItemDto[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface AuditVerificationResultDto {
  valid: boolean;
  organizationId: string;
  recordsChecked: number;
  verifiedAt: string;
  firstRecordPreviousHash?: string;
  latestSignatureHash?: string;
  corruptionDetected?: boolean;
  corruptedRecordId?: string;
  reason?: string;
}

/**
 * Retrieves paginated chronological audit logs for the authenticated organization
 */
export async function listAuditLogs(
  query?: AuditQueryDto,
): Promise<PaginatedAuditResponseDto> {
  const res = await apiClient.get<PaginatedAuditResponseDto>('/audit-trail', {
    headers: tokenStorage.getAuthHeaders(),
    params: query as Record<string, any>,
  });
  return res.data;
}

/**
 * Convenience helper to fetch audit trail for a specific recovery case
 */
export async function getAuditTrail(
  caseId: string,
): Promise<PaginatedAuditResponseDto> {
  return listAuditLogs({ caseId });
}

/**
 * Verifies end-to-end SHA-256 hash-chain integrity of the organization ledger
 */
export async function verifyAuditChain(): Promise<AuditVerificationResultDto> {
  const res = await apiClient.get<AuditVerificationResultDto>(
    '/audit-trail/verify',
    { headers: tokenStorage.getAuthHeaders() },
  );
  return res.data;
}

/**
 * Retrieves a single tamper-evident audit record by ID
 */
export async function getAuditLogById(id: string): Promise<AuditLogItemDto> {
  const res = await apiClient.get<AuditLogItemDto>(`/audit-trail/${id}`, {
    headers: tokenStorage.getAuthHeaders(),
  });
  return res.data;
}
