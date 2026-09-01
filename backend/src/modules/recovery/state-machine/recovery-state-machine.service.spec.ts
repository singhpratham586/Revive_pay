import { RecoveryStateMachine } from './recovery-state-machine.service';
import { RecoveryStage, RecoveryCaseStatus } from '@prisma/client';
import { BadRequestException } from '@nestjs/common';

describe('RecoveryStateMachine (Unit Tests)', () => {
  let stateMachine: RecoveryStateMachine;

  beforeEach(() => {
    stateMachine = new RecoveryStateMachine();
  });

  describe('1. Standard Lifecycle Transition Chain', () => {
    it('Req 1: DETECTED -> DIAGNOSING succeeds', () => {
      const res = stateMachine.validateTransition(
        RecoveryStage.DETECTED,
        RecoveryStage.DIAGNOSING,
      );
      expect(res.allowed).toBe(true);
      expect(res.correspondingStatus).toBe(RecoveryCaseStatus.DIAGNOSING);
    });

    it('Req 2: DIAGNOSING -> DECIDING succeeds', () => {
      const res = stateMachine.validateTransition(
        RecoveryStage.DIAGNOSING,
        RecoveryStage.DECIDING,
      );
      expect(res.allowed).toBe(true);
    });

    it('Req 3: DECIDING -> COMPLIANCE_CHECK succeeds', () => {
      const res = stateMachine.validateTransition(
        RecoveryStage.DECIDING,
        RecoveryStage.COMPLIANCE_CHECK,
      );
      expect(res.allowed).toBe(true);
      expect(res.correspondingStatus).toBe(RecoveryCaseStatus.RECOVERING);
    });

    it('Req 4: COMPLIANCE_CHECK -> ACTION_SCHEDULED succeeds', () => {
      const res = stateMachine.validateTransition(
        RecoveryStage.COMPLIANCE_CHECK,
        RecoveryStage.ACTION_SCHEDULED,
      );
      expect(res.allowed).toBe(true);
    });

    it('Req 5: ACTION_SCHEDULED -> ACTION_EXECUTING succeeds', () => {
      const res = stateMachine.validateTransition(
        RecoveryStage.ACTION_SCHEDULED,
        RecoveryStage.ACTION_EXECUTING,
      );
      expect(res.allowed).toBe(true);
    });

    it('Req 6: ACTION_EXECUTING -> VERIFYING succeeds', () => {
      const res = stateMachine.validateTransition(
        RecoveryStage.ACTION_EXECUTING,
        RecoveryStage.VERIFYING,
      );
      expect(res.allowed).toBe(true);
    });

    it('Req 7: VERIFYING -> RECOVERED succeeds (Terminal Success)', () => {
      const res = stateMachine.validateTransition(
        RecoveryStage.VERIFYING,
        RecoveryStage.RECOVERED,
      );
      expect(res.allowed).toBe(true);
      expect(res.correspondingStatus).toBe(RecoveryCaseStatus.RECOVERED);
      expect(res.isTerminal).toBe(true);
    });
  });

  describe('2. Escalation & Stopped Transitions', () => {
    it('Req 8: Permitted active stages can transition to ESCALATED or STOPPED', () => {
      const stagesToEscalate = [
        RecoveryStage.DETECTED,
        RecoveryStage.DIAGNOSING,
        RecoveryStage.DECIDING,
        RecoveryStage.COMPLIANCE_CHECK,
        RecoveryStage.ACTION_SCHEDULED,
        RecoveryStage.ACTION_EXECUTING,
        RecoveryStage.VERIFYING,
      ];

      for (const stage of stagesToEscalate) {
        const res = stateMachine.validateTransition(stage, RecoveryStage.ESCALATED);
        expect(res.allowed).toBe(true);
        expect(res.correspondingStatus).toBe(RecoveryCaseStatus.ESCALATED);
        expect(res.isTerminal).toBe(true);
      }
    });

    it('Req 8b: Permitted pre-execution stages can transition to STOPPED', () => {
      const stagesToStop = [
        RecoveryStage.DETECTED,
        RecoveryStage.DIAGNOSING,
        RecoveryStage.DECIDING,
        RecoveryStage.COMPLIANCE_CHECK,
        RecoveryStage.ACTION_SCHEDULED,
      ];

      for (const stage of stagesToStop) {
        const res = stateMachine.validateTransition(stage, RecoveryStage.STOPPED);
        expect(res.allowed).toBe(true);
        expect(res.correspondingStatus).toBe(RecoveryCaseStatus.STOPPED);
        expect(res.isTerminal).toBe(true);
      }
    });
  });

  describe('3. Illegal Transition Rejection', () => {
    it('Req 9: DETECTED -> RECOVERED fails (skipping lifecycle)', () => {
      const res = stateMachine.validateTransition(
        RecoveryStage.DETECTED,
        RecoveryStage.RECOVERED,
      );
      expect(res.allowed).toBe(false);
      expect(res.rejectionReason).toBeDefined();
    });

    it('Req 10: DETECTED -> ACTION_EXECUTING fails', () => {
      const res = stateMachine.validateTransition(
        RecoveryStage.DETECTED,
        RecoveryStage.ACTION_EXECUTING,
      );
      expect(res.allowed).toBe(false);
    });

    it('Req 11: RECOVERED -> ACTION_EXECUTING fails (terminal state)', () => {
      const res = stateMachine.validateTransition(
        RecoveryStage.RECOVERED,
        RecoveryStage.ACTION_EXECUTING,
      );
      expect(res.allowed).toBe(false);
      expect(res.isTerminal).toBe(true);
    });

    it('Req 12: STOPPED -> DECIDING fails (terminal state)', () => {
      const res = stateMachine.validateTransition(
        RecoveryStage.STOPPED,
        RecoveryStage.DECIDING,
      );
      expect(res.allowed).toBe(false);
    });

    it('Req 13: ESCALATED -> ACTION_EXECUTING fails (terminal state)', () => {
      const res = stateMachine.validateTransition(
        RecoveryStage.ESCALATED,
        RecoveryStage.ACTION_EXECUTING,
      );
      expect(res.allowed).toBe(false);
    });

    it('Req 14: assertValidTransition throws BadRequestException on illegal transitions', () => {
      expect(() =>
        stateMachine.assertValidTransition(
          RecoveryStage.DETECTED,
          RecoveryStage.RECOVERED,
        ),
      ).toThrow(BadRequestException);
    });
  });
});
