// ============================================================
// RevivePay — BullMQ Job Payload & Result Types
// ============================================================

export enum RecoveryJobType {
  EVALUATE_CASE = 'EVALUATE_CASE',
  SCHEDULED_RETRY = 'SCHEDULED_RETRY',
  COOLDOWN_EXPIRATION = 'COOLDOWN_EXPIRATION',
  BATCH_PROCESS = 'BATCH_PROCESS',
}

export interface BaseJobPayload {
  caseId: string;
  organizationId: string;
  correlationId: string;
  createdAt: number; // epoch ms
}

export interface RecoveryEvaluationJobPayload extends BaseJobPayload {
  paymentId: string;
  forceRefreshAI?: boolean;
}

export interface ScheduledRetryJobPayload extends BaseJobPayload {
  attemptNumber: number;
  proposedAction: string;
  proposedAmountInPaise?: number;
  scheduledFor: number; // epoch ms
  decisionId?: string;
}

export interface CooldownTimerJobPayload extends BaseJobPayload {
  attemptNumber: number;
  cooldownEndsAt: number; // epoch ms
}

export interface BatchProcessJobPayload {
  organizationId: string;
  caseIds: string[];
  batchId: string;
  correlationId: string;
  createdAt: number;
}

export interface JobExecutionResult {
  success: boolean;
  caseId?: string;
  actionTaken: string;
  detail: string;
  timestamp: string;
  isStaleDiscarded?: boolean;
  policyBlocked?: boolean;
}
