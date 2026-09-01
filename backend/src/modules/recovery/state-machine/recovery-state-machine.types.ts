import { RecoveryStage, RecoveryCaseStatus } from '@prisma/client';

export interface StateTransitionContext {
  fromStage: RecoveryStage;
  toStage: RecoveryStage;
  reason?: string;
  actor?: string;
}

export interface StateTransitionResult {
  allowed: boolean;
  targetStage: RecoveryStage;
  correspondingStatus: RecoveryCaseStatus;
  isTerminal: boolean;
  rejectionReason?: string;
}
