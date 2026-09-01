import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { RecoveryStage, RecoveryCaseStatus } from '@prisma/client';
import {
  StateTransitionResult,
} from './recovery-state-machine.types';

@Injectable()
export class RecoveryStateMachine {
  private readonly logger = new Logger(RecoveryStateMachine.name);

  /**
   * Centralized transition rules mapping each stage to its permissible successor stages
   */
  private readonly transitionMap: Record<RecoveryStage, RecoveryStage[]> = {
    [RecoveryStage.DETECTED]: [
      RecoveryStage.DIAGNOSING,
      RecoveryStage.ESCALATED,
      RecoveryStage.STOPPED,
    ],
    [RecoveryStage.DIAGNOSING]: [
      RecoveryStage.DECIDING,
      RecoveryStage.ESCALATED,
      RecoveryStage.STOPPED,
    ],
    [RecoveryStage.DECIDING]: [
      RecoveryStage.COMPLIANCE_CHECK,
      RecoveryStage.ESCALATED,
      RecoveryStage.STOPPED,
    ],
    [RecoveryStage.COMPLIANCE_CHECK]: [
      RecoveryStage.ACTION_SCHEDULED,
      RecoveryStage.ESCALATED,
      RecoveryStage.STOPPED,
    ],
    [RecoveryStage.ACTION_SCHEDULED]: [
      RecoveryStage.ACTION_EXECUTING,
      RecoveryStage.ESCALATED,
      RecoveryStage.STOPPED,
    ],
    [RecoveryStage.ACTION_EXECUTING]: [
      RecoveryStage.VERIFYING,
      RecoveryStage.ESCALATED,
    ],
    [RecoveryStage.VERIFYING]: [
      RecoveryStage.RECOVERED,
      RecoveryStage.ESCALATED,
    ],
    // Terminal States (No outward transitions through standard transition API)
    [RecoveryStage.RECOVERED]: [],
    [RecoveryStage.ESCALATED]: [],
    [RecoveryStage.STOPPED]: [],
  };

  /**
   * Returns list of valid next stages from a given stage
   */
  getAllowedTransitions(stage: RecoveryStage): RecoveryStage[] {
    return this.transitionMap[stage] || [];
  }

  /**
   * Checks if a given stage is a terminal state
   */
  isTerminalStage(stage: RecoveryStage): boolean {
    return (
      stage === RecoveryStage.RECOVERED ||
      stage === RecoveryStage.ESCALATED ||
      stage === RecoveryStage.STOPPED
    );
  }

  /**
   * Evaluates legality of a proposed state transition
   */
  validateTransition(
    fromStage: RecoveryStage,
    toStage: RecoveryStage,
  ): StateTransitionResult {
    // 1. Terminal state check
    if (this.isTerminalStage(fromStage)) {
      return {
        allowed: false,
        targetStage: toStage,
        correspondingStatus: this.mapStageToStatus(toStage),
        isTerminal: true,
        rejectionReason: `Cannot transition from terminal stage '${fromStage}'. Terminal states are immutable.`,
      };
    }

    // 2. Self-transition check
    if (fromStage === toStage) {
      return {
        allowed: false,
        targetStage: toStage,
        correspondingStatus: this.mapStageToStatus(toStage),
        isTerminal: this.isTerminalStage(toStage),
        rejectionReason: `Cannot transition from '${fromStage}' to the same stage '${toStage}'.`,
      };
    }

    // 3. Permissible transition evaluation
    const allowedTargets = this.getAllowedTransitions(fromStage);
    const isAllowed = allowedTargets.includes(toStage);

    if (!isAllowed) {
      return {
        allowed: false,
        targetStage: toStage,
        correspondingStatus: this.mapStageToStatus(toStage),
        isTerminal: this.isTerminalStage(toStage),
        rejectionReason: `Illegal state transition: Cannot transition from '${fromStage}' to '${toStage}'. Permissible targets: [${allowedTargets.join(', ')}].`,
      };
    }

    return {
      allowed: true,
      targetStage: toStage,
      correspondingStatus: this.mapStageToStatus(toStage),
      isTerminal: this.isTerminalStage(toStage),
    };
  }

  /**
   * Asserts transition validity, throwing BadRequestException on illegal transitions
   */
  assertValidTransition(
    fromStage: RecoveryStage,
    toStage: RecoveryStage,
  ): StateTransitionResult {
    const result = this.validateTransition(fromStage, toStage);
    if (!result.allowed) {
      this.logger.warn(
        `[RecoveryStateMachine] Illegal transition rejected: ${fromStage} -> ${toStage}. Reason: ${result.rejectionReason}`,
      );
      throw new BadRequestException(result.rejectionReason);
    }
    return result;
  }

  /**
   * Maps lifecycle stage to macro status
   */
  mapStageToStatus(stage: RecoveryStage): RecoveryCaseStatus {
    switch (stage) {
      case RecoveryStage.DETECTED:
        return RecoveryCaseStatus.AT_RISK;
      case RecoveryStage.DIAGNOSING:
      case RecoveryStage.DECIDING:
        return RecoveryCaseStatus.DIAGNOSING;
      case RecoveryStage.COMPLIANCE_CHECK:
      case RecoveryStage.ACTION_SCHEDULED:
      case RecoveryStage.ACTION_EXECUTING:
      case RecoveryStage.VERIFYING:
        return RecoveryCaseStatus.RECOVERING;
      case RecoveryStage.RECOVERED:
        return RecoveryCaseStatus.RECOVERED;
      case RecoveryStage.ESCALATED:
        return RecoveryCaseStatus.ESCALATED;
      case RecoveryStage.STOPPED:
        return RecoveryCaseStatus.STOPPED;
      default:
        return RecoveryCaseStatus.AT_RISK;
    }
  }

  /**
   * Determines timestamps to update based on target stage
   */
  getTimestampFieldForStage(toStage: RecoveryStage): Record<string, Date> {
    const now = new Date();
    switch (toStage) {
      case RecoveryStage.DIAGNOSING:
        return { diagnosedAt: now };
      case RecoveryStage.DECIDING:
        return { decidedAt: now };
      case RecoveryStage.COMPLIANCE_CHECK:
        return { complianceCheckedAt: now };
      case RecoveryStage.ACTION_SCHEDULED:
        return { actionScheduledAt: now };
      case RecoveryStage.ACTION_EXECUTING:
        return { actionExecutedAt: now };
      case RecoveryStage.VERIFYING:
        return { verifiedAt: now };
      case RecoveryStage.RECOVERED:
      case RecoveryStage.ESCALATED:
      case RecoveryStage.STOPPED:
        return { resolvedAt: now };
      default:
        return {};
    }
  }
}
