// ============================================================
// RevivePay — Database Schema & Relational Integrity Test Suite
// ============================================================

import {
  UserRole,
  SubscriptionStatus,
  MandateStatus,
  PaymentStatus,
  RecoveryStage,
  RecoveryCaseStatus,
  PolicyVerdict,
  ComplianceEnforcementMode,
  RecoveryAttemptStatus,
  NotificationChannel,
  NotificationStatus,
} from '@prisma/client';
import { computeAuditSignatureHash } from './modules/audit/utils/canonical-json';
import { seed } from '../prisma/seed';

describe('Phase 2 Database & Prisma Schema Verification', () => {
  let seedData: Awaited<ReturnType<typeof seed>>;

  beforeAll(async () => {
    seedData = await seed();
  });

  describe('1. Model & Enum Definition Integrity', () => {
    it('should have all 11 required Prisma enums defined', () => {
      expect(UserRole.ADMIN).toBe('ADMIN');
      expect(UserRole.OPERATOR).toBe('OPERATOR');
      expect(UserRole.AUDITOR).toBe('AUDITOR');
      expect(UserRole.VIEWER).toBe('VIEWER');

      expect(SubscriptionStatus.ACTIVE).toBe('ACTIVE');
      expect(SubscriptionStatus.AT_RISK).toBe('AT_RISK');

      expect(MandateStatus.ACTIVE).toBe('ACTIVE');
      expect(MandateStatus.EXHAUSTED).toBe('EXHAUSTED');

      expect(PaymentStatus.SUCCESS).toBe('SUCCESS');
      expect(PaymentStatus.FAILED).toBe('FAILED');

      expect(RecoveryStage.DETECTED).toBe('DETECTED');
      expect(RecoveryStage.RECOVERED).toBe('RECOVERED');
      expect(RecoveryStage.ESCALATED).toBe('ESCALATED');

      expect(RecoveryCaseStatus.RECOVERED).toBe('RECOVERED');
      expect(RecoveryCaseStatus.STOPPED).toBe('STOPPED');

      expect(PolicyVerdict.APPROVED).toBe('APPROVED');
      expect(PolicyVerdict.BLOCKED).toBe('BLOCKED');

      expect(ComplianceEnforcementMode.AUTOMATIC).toBe('AUTOMATIC');
      expect(ComplianceEnforcementMode.MANUAL).toBe('MANUAL');

      expect(RecoveryAttemptStatus.SUCCESS).toBe('SUCCESS');
      expect(NotificationChannel.WHATSAPP).toBe('WHATSAPP');
      expect(NotificationStatus.SENT).toBe('SENT');
    });
  });

  describe('2. Multi-Tenancy & Relational Isolation', () => {
    it('should associate all records with the parent Organization', () => {
      const orgId = seedData.organization.id;

      expect(seedData.users.every((u) => u.organizationId === orgId)).toBe(true);
      expect(seedData.customers.every((c) => c.organizationId === orgId)).toBe(true);
      expect(seedData.subscriptions.every((s) => s.organizationId === orgId)).toBe(true);
      expect(seedData.mandates.every((m) => m.organizationId === orgId)).toBe(true);
      expect(seedData.payments.every((p) => p.organizationId === orgId)).toBe(true);
      expect(seedData.recoveryCases.every((rc) => rc.organizationId === orgId)).toBe(true);
      expect(seedData.aiDecisions.every((d) => d.organizationId === orgId)).toBe(true);
      expect(seedData.policyChecks.every((pc) => pc.organizationId === orgId)).toBe(true);
      expect(seedData.complianceRules.every((cr) => cr.organizationId === orgId)).toBe(true);
      expect(seedData.recoveryAttempts.every((ra) => ra.organizationId === orgId)).toBe(true);
      expect(seedData.auditLogs.every((al) => al.organizationId === orgId)).toBe(true);
      expect(seedData.webhookEvents.every((we) => we.organizationId === orgId)).toBe(true);
      expect(seedData.notificationLogs.every((nl) => nl.organizationId === orgId)).toBe(true);
    });

    it('should maintain referential integrity across Customer -> Subscription -> Payment -> RecoveryCase', () => {
      const sub02 = seedData.subscriptions.find((s) => s.id === 'sub_02')!;
      const customer = seedData.customers.find((c) => c.id === sub02.customerId);
      expect(customer).toBeDefined();
      expect(customer?.name).toBe('Ananya Iyer');

      const payment = seedData.payments.find((p) => p.subscriptionId === sub02.id);
      expect(payment).toBeDefined();
      expect(payment?.gatewayErrorCode).toBe('BAD_REQUEST_INSUFFICIENT_FUNDS');

      const recoveryCase = seedData.recoveryCases.find((rc) => rc.paymentId === payment?.id);
      expect(recoveryCase).toBeDefined();
      expect(recoveryCase?.status).toBe(RecoveryCaseStatus.RECOVERED);
      expect(recoveryCase?.recoveredAmountInPaise).toBe(249900);
    });
  });

  describe('3. Monetary Precision (Integer Paise Representation)', () => {
    it('should store all monetary amounts as integer paise without floating point inaccuracy', () => {
      seedData.subscriptions.forEach((sub) => {
        expect(Number.isInteger(sub.amountInPaise)).toBe(true);
        expect(sub.amountInPaise).toBeGreaterThan(0);
      });

      seedData.mandates.forEach((man) => {
        expect(Number.isInteger(man.maxAmountInPaise)).toBe(true);
        expect(man.maxAmountInPaise).toBeGreaterThanOrEqual(100000);
      });

      seedData.payments.forEach((pay) => {
        expect(Number.isInteger(pay.amountInPaise)).toBe(true);
      });

      const recoveredCase = seedData.recoveryCases.find((c) => c.status === RecoveryCaseStatus.RECOVERED);
      expect(recoveredCase?.recoveredAmountInPaise).toBe(249900); // exactly ₹2,499.00
    });
  });

  describe('4. Idempotency & Webhook Deduplication', () => {
    it('should have unique idempotency keys for all recovery attempts', () => {
      const keys = seedData.recoveryAttempts.map((a) => a.idempotencyKey);
      const uniqueKeys = new Set(keys);
      expect(keys.length).toBe(uniqueKeys.size);
      expect(keys[0]).toMatch(/^idemp_revive_/);
    });

    it('should have unique (provider, eventId) pairs for all webhook events', () => {
      const pairs = seedData.webhookEvents.map((w) => `${w.provider}:${w.eventId}`);
      const uniquePairs = new Set(pairs);
      expect(pairs.length).toBe(uniquePairs.size);
    });
  });

  describe('5. Audit Trail Hash Chain Integrity', () => {
    it('uses the same signature format for seeded records and live verification', () => {
      for (const record of seedData.auditLogs) {
        expect(record.signatureHash).toBe(computeAuditSignatureHash(record));
      }
    });

    it('should chain previousHash correctly across audit events', () => {
      const logs = seedData.auditLogs;
      expect(logs[0].previousHash).toBe('0000000000000000000000000000000000000000000000000000000000000000');
      expect(logs[1].previousHash).toBe(logs[0].signatureHash);
      expect(logs[2].previousHash).toBe(logs[1].signatureHash);
      expect(logs[3].previousHash).toBe(logs[2].signatureHash);
    });
  });

  describe('6. Key Business Scenario Verification', () => {
    it('Scenario 1: Successful payment flow exists', () => {
      const successPay = seedData.payments.find((p) => p.status === PaymentStatus.SUCCESS);
      expect(successPay).toBeDefined();
    });

    it('Scenario 2: Failed payment requiring recovery exists', () => {
      const failedPay = seedData.payments.find((p) => p.gatewayErrorCode === 'BAD_REQUEST_INSUFFICIENT_FUNDS');
      expect(failedPay).toBeDefined();
    });

    it('Scenario 3: Case blocked by policy exists (Max Retries exceeded)', () => {
      const blockedCheck = seedData.policyChecks.find((pc) => pc.ruleCode === 'MAX_RETRIES_CAP' && pc.verdict === PolicyVerdict.BLOCKED);
      expect(blockedCheck).toBeDefined();
      expect(blockedCheck?.reason).toContain('Attempt 3/3 already exhausted');
    });

    it('Scenario 4: Recoverable case exists with AI decision and Policy approval', () => {
      const approvedCase = seedData.recoveryCases.find((c) => c.status === RecoveryCaseStatus.RECOVERED);
      const decision = seedData.aiDecisions.find((d) => d.caseId === approvedCase?.id);
      const check = seedData.policyChecks.find((pc) => pc.caseId === approvedCase?.id);

      expect(approvedCase).toBeDefined();
      expect(decision?.recommendedAction).toBe('DELAYED_RETRY_PAYDAY_WINDOW');
      expect(check?.verdict).toBe(PolicyVerdict.APPROVED);
    });

    it('Scenario 5: Customer with active mandate exists', () => {
      const activeMandate = seedData.mandates.find((m) => m.status === MandateStatus.ACTIVE);
      expect(activeMandate).toBeDefined();
    });

    it('Scenario 6: Customer with opted-out status exists and triggers policy block', () => {
      const optedOutCust = seedData.customers.find((c) => c.optedOut === true);
      expect(optedOutCust).toBeDefined();

      const stoppedCheck = seedData.policyChecks.find((pc) => pc.ruleCode === 'OPT_OUT_GUARD' && pc.verdict === PolicyVerdict.BLOCKED);
      expect(stoppedCheck).toBeDefined();
    });
  });
});
