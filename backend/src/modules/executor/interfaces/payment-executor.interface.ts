import { RecoveryAttemptStatus } from '@prisma/client';

export interface ExecuteRecoveryRequest {
  organizationId: string;
  recoveryCaseId: string;
  authorizationToken: string;
  idempotencyKey: string;
  attemptNumber?: number;
  channel?: string;
}

export interface ExecutionResult {
  success: boolean;
  attemptId: string;
  caseId: string;
  status: RecoveryAttemptStatus;
  gatewayRefId?: string | null;
  recoveredAmountInPaise?: number;
  isDuplicate: boolean;
  message: string;
  completedAt: Date;
}
