// ============================================================
// RevivePay — BullMQ Queue Constants & Default Configs
// ============================================================

export const RECOVERY_EVALUATION_QUEUE = 'recovery-evaluation';
export const SCHEDULED_RETRY_QUEUE = 'scheduled-retry';
export const COOLDOWN_TIMER_QUEUE = 'cooldown-timer';
export const BATCH_PROCESSOR_QUEUE = 'batch-processor';

export const QUEUE_NAMES = [
  RECOVERY_EVALUATION_QUEUE,
  SCHEDULED_RETRY_QUEUE,
  COOLDOWN_TIMER_QUEUE,
  BATCH_PROCESSOR_QUEUE,
] as const;

export const DEFAULT_QUEUE_CONCURRENCY = 5;
export const DEFAULT_MAX_ATTEMPTS = 3;
export const DEFAULT_BACKOFF_DELAY_MS = 2000;
