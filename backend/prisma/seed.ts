// ============================================================
// RevivePay — Prisma Database Seed Script (Phase 2 Development)
// 10-20 High-Quality Consistent Relational Financial Records
// ============================================================

import {
  Prisma,
  PrismaClient,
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
import { GENESIS_HASH } from '../src/modules/audit/audit.constants';
import { computeAuditSignatureHash } from '../src/modules/audit/utils/canonical-json';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';

const prisma = new PrismaClient();

export async function seed() {
  return populate(prisma);
}

// Only an explicitly provisioned, empty sandbox gets an initial administrator.
async function bootstrapSandbox() {
  const password = process.env.SANDBOX_ADMIN_PASSWORD;
  if (!password) return;
  if (Buffer.byteLength(password) < 24 || Buffer.byteLength(password) > 72) {
    throw new Error('SANDBOX_ADMIN_PASSWORD must contain 24 to 72 bytes.');
  }
  return prisma.$transaction(async (tx) => {
    if (await tx.organization.count()) return;
    return populate(tx, password);
  }, { isolationLevel: 'Serializable', timeout: 30000 });
}

async function populate(prisma: Prisma.TransactionClient, adminPassword?: string) {
  console.log('🌱 Starting RevivePay Phase 2 Database Seeding...');

  // 1. Organization
  const org = {
    id: 'org_revivepay_acme_01',
    name: 'Acme SaaS India Technologies Pvt Ltd',
    slug: 'acme-saas',
    sandboxMode: true,
  };

  // 2. Users (3 RBAC profiles)
  // A local-only opt-in lets developers sign in without publishing a shared password.
  const passwordHash = !adminPassword && process.env.SEED_DEMO_PASSWORD
    ? await bcrypt.hash(process.env.SEED_DEMO_PASSWORD, 10)
    : await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);
  const users = [
    {
      id: 'usr_admin_01',
      organizationId: org.id,
      email: 'admin@acmesaas.in',
      fullName: 'Pratham Singh Bisht',
      passwordHash: adminPassword ? await bcrypt.hash(adminPassword, 12) : passwordHash,
      role: UserRole.ADMIN,
    },
    {
      id: 'usr_operator_01',
      organizationId: org.id,
      email: 'aarav@acmesaas.in',
      fullName: 'Aarav Sharma',
      passwordHash,
      role: UserRole.OPERATOR,
    },
    {
      id: 'usr_auditor_01',
      organizationId: org.id,
      email: 'priya@acmesaas.in',
      fullName: 'Priya Nair',
      passwordHash,
      role: UserRole.AUDITOR,
    },
  ];

  // 3. Customers (5 distinct behavioral profiles)
  const customers = [
    {
      id: 'cust_01',
      organizationId: org.id,
      externalCustomerId: 'rzp_cust_devansh',
      name: 'Devansh Mehta',
      email: 'devansh.mehta@gmail.com',
      phone: '+919820112345',
      riskScore: 8,
      paymentHistoryScore: 98,
      optedOut: false,
    },
    {
      id: 'cust_02',
      organizationId: org.id,
      externalCustomerId: 'rzp_cust_ananya',
      name: 'Ananya Iyer',
      email: 'ananya.iyer@techcorp.in',
      phone: '+919845098765',
      riskScore: 18,
      paymentHistoryScore: 88,
      optedOut: false,
    },
    {
      id: 'cust_03',
      organizationId: org.id,
      externalCustomerId: 'rzp_cust_rohan',
      name: 'Rohan Kapoor',
      email: 'rohan.kapoor@outlook.com',
      phone: '+919988776655',
      riskScore: 72,
      paymentHistoryScore: 42,
      optedOut: false,
    },
    {
      id: 'cust_04',
      organizationId: org.id,
      externalCustomerId: 'rzp_cust_sunita',
      name: 'Sunita Verma',
      email: 'sunita.verma@consulting.com',
      phone: '+919123456789',
      riskScore: 45,
      paymentHistoryScore: 70,
      optedOut: true, // Opted Out Profile
    },
    {
      id: 'cust_05',
      organizationId: org.id,
      externalCustomerId: 'rzp_cust_vikram',
      name: 'Vikram Malhotra',
      email: 'vikram.m@enterprise.co',
      phone: '+919876543210',
      riskScore: 12,
      paymentHistoryScore: 95,
      optedOut: false,
    },
  ];

  // 4. Subscriptions (Integer paise: ₹999 = 99900 paise, ₹2,499 = 249900 paise, ₹12,499 = 1249900 paise)
  const subscriptions = [
    {
      id: 'sub_01',
      organizationId: org.id,
      customerId: 'cust_01',
      planName: 'Pro Developer Plan',
      amountInPaise: 99900,
      currency: 'INR',
      billingCycle: 'MONTHLY',
      cycleCount: 12,
      status: SubscriptionStatus.ACTIVE,
      currentPeriodStart: new Date('2026-08-01T00:00:00Z'),
      currentPeriodEnd: new Date('2026-09-01T00:00:00Z'),
    },
    {
      id: 'sub_02',
      organizationId: org.id,
      customerId: 'cust_02',
      planName: 'Growth Team Plan',
      amountInPaise: 249900,
      currency: 'INR',
      billingCycle: 'MONTHLY',
      cycleCount: 6,
      status: SubscriptionStatus.AT_RISK,
      currentPeriodStart: new Date('2026-08-15T00:00:00Z'),
      currentPeriodEnd: new Date('2026-09-15T00:00:00Z'),
    },
    {
      id: 'sub_03',
      organizationId: org.id,
      customerId: 'cust_03',
      planName: 'Pro Developer Plan',
      amountInPaise: 99900,
      currency: 'INR',
      billingCycle: 'MONTHLY',
      cycleCount: 3,
      status: SubscriptionStatus.AT_RISK,
      currentPeriodStart: new Date('2026-08-20T00:00:00Z'),
      currentPeriodEnd: new Date('2026-09-20T00:00:00Z'),
    },
    {
      id: 'sub_04',
      organizationId: org.id,
      customerId: 'cust_04',
      planName: 'Starter Plan',
      amountInPaise: 49900,
      currency: 'INR',
      billingCycle: 'MONTHLY',
      cycleCount: 2,
      status: SubscriptionStatus.CHURNED,
      currentPeriodStart: new Date('2026-08-10T00:00:00Z'),
      currentPeriodEnd: new Date('2026-09-10T00:00:00Z'),
    },
  ];

  // 5. Mandates
  const mandates = [
    {
      id: 'man_01',
      organizationId: org.id,
      customerId: 'cust_01',
      bankName: 'HDFC Bank',
      tokenRef: 'tok_hdfc_upi_88291',
      paymentMethod: 'UPI_AUTOPAY',
      maxAmountInPaise: 500000,
      status: MandateStatus.ACTIVE,
      retryCount: 0,
      maxRetries: 3,
      nextEligibleRetry: null,
    },
    {
      id: 'man_02',
      organizationId: org.id,
      customerId: 'cust_02',
      bankName: 'ICICI Bank',
      tokenRef: 'tok_icici_nach_77382',
      paymentMethod: 'NACH_DEBIT',
      maxAmountInPaise: 1000000,
      status: MandateStatus.ACTIVE,
      retryCount: 1,
      maxRetries: 3,
      nextEligibleRetry: new Date('2026-09-01T08:30:00Z'),
    },
    {
      id: 'man_03',
      organizationId: org.id,
      customerId: 'cust_03',
      bankName: 'State Bank of India',
      tokenRef: 'tok_sbi_card_11234',
      paymentMethod: 'CARD_RECURRING',
      maxAmountInPaise: 500000,
      status: MandateStatus.EXHAUSTED,
      retryCount: 3,
      maxRetries: 3,
      nextEligibleRetry: null,
    },
  ];

  // 6. Payments
  const payments = [
    {
      id: 'pay_success_01',
      organizationId: org.id,
      subscriptionId: 'sub_01',
      amountInPaise: 99900,
      currency: 'INR',
      status: PaymentStatus.SUCCESS,
      gatewayErrorCode: null,
      failureReason: null,
      rawPayload: { gateway: 'razorpay', status: 'captured', rzp_payment_id: 'pay_Hdfc838291' },
    },
    {
      id: 'pay_failed_recoverable_02',
      organizationId: org.id,
      subscriptionId: 'sub_02',
      amountInPaise: 249900,
      currency: 'INR',
      status: PaymentStatus.FAILED,
      gatewayErrorCode: 'BAD_REQUEST_INSUFFICIENT_FUNDS',
      failureReason: 'Insufficient balance in customer linked account',
      rawPayload: { gateway: 'razorpay', error_code: 'BAD_REQUEST_INSUFFICIENT_FUNDS', rzp_payment_id: 'pay_Icici992812' },
    },
    {
      id: 'pay_failed_max_retries_03',
      organizationId: org.id,
      subscriptionId: 'sub_03',
      amountInPaise: 99900,
      currency: 'INR',
      status: PaymentStatus.FAILED,
      gatewayErrorCode: 'GATEWAY_ERROR_MAX_ATTEMPTS',
      failureReason: 'Mandate attempt threshold exceeded',
      rawPayload: { gateway: 'razorpay', error_code: 'MAX_RETRIES_EXCEEDED' },
    },
    {
      id: 'pay_failed_opted_out_04',
      organizationId: org.id,
      subscriptionId: 'sub_04',
      amountInPaise: 49900,
      currency: 'INR',
      status: PaymentStatus.FAILED,
      gatewayErrorCode: 'MANDATE_CUSTOMER_REVOKED',
      failureReason: 'Customer opted out of recurring billing',
      rawPayload: { gateway: 'razorpay', error_code: 'MANDATE_REVOKED' },
    },
  ];

  // 7. Recovery Cases
  const recoveryCases = [
    {
      id: 'case_rec_01',
      organizationId: org.id,
      paymentId: 'pay_failed_recoverable_02',
      currentStage: RecoveryStage.RECOVERED,
      status: RecoveryCaseStatus.RECOVERED,
      recoveredAmountInPaise: 249900,
      outcome: 'RECOVERED',
      diagnosedAt: new Date('2026-08-31T06:00:00Z'),
      decidedAt: new Date('2026-08-31T06:01:00Z'),
      complianceCheckedAt: new Date('2026-08-31T06:02:00Z'),
      actionScheduledAt: new Date('2026-08-31T06:03:00Z'),
      actionExecutedAt: new Date('2026-08-31T08:30:00Z'),
      verifiedAt: new Date('2026-08-31T08:31:00Z'),
      resolvedAt: new Date('2026-08-31T08:31:00Z'),
    },
    {
      id: 'case_rec_02',
      organizationId: org.id,
      paymentId: 'pay_failed_max_retries_03',
      currentStage: RecoveryStage.ESCALATED,
      status: RecoveryCaseStatus.ESCALATED,
      recoveredAmountInPaise: 0,
      outcome: 'ESCALATED',
      diagnosedAt: new Date('2026-08-31T07:00:00Z'),
      decidedAt: new Date('2026-08-31T07:01:00Z'),
      complianceCheckedAt: new Date('2026-08-31T07:02:00Z'),
      resolvedAt: new Date('2026-08-31T07:02:00Z'),
    },
    {
      id: 'case_rec_03',
      organizationId: org.id,
      paymentId: 'pay_failed_opted_out_04',
      currentStage: RecoveryStage.STOPPED,
      status: RecoveryCaseStatus.STOPPED,
      recoveredAmountInPaise: 0,
      outcome: 'STOPPED',
      diagnosedAt: new Date('2026-08-31T08:00:00Z'),
      decidedAt: new Date('2026-08-31T08:01:00Z'),
      complianceCheckedAt: new Date('2026-08-31T08:02:00Z'),
      resolvedAt: new Date('2026-08-31T08:02:00Z'),
    },
  ];

  // 8. AI Decisions (Structured explainable vectors)
  const aiDecisions = [
    {
      id: 'dec_ai_01',
      organizationId: org.id,
      caseId: 'case_rec_01',
      isFallback: false,
      problemSummary: 'Transient insufficient balance on corporate salary account',
      recommendedAction: 'DELAYED_RETRY_PAYDAY_WINDOW',
      confidenceScore: 0.87,
      rationaleFactors: [
        'Customer has 6 consecutive on-time subscription cycles',
        'Failure reason classified as temporary liquidity shortage',
        'Optimal success window aligns with 1st of month payroll deposit (08:30 IST)',
      ],
      optimalRetryWindow: 'T+18h at 08:30 IST',
    },
    {
      id: 'dec_ai_02',
      organizationId: org.id,
      caseId: 'case_rec_02',
      isFallback: true,
      problemSummary: 'Persistent payment failure across multiple billing attempts',
      recommendedAction: 'RETRY_NOW',
      confidenceScore: 0.42,
      rationaleFactors: [
        'Rule-based fallback: AI provider latency threshold reached',
        'Customer has low payment reliability score (42/100)',
      ],
      optimalRetryWindow: 'Immediate',
    },
  ];

  // 9. Compliance Rules
  const complianceRules = [
    {
      id: 'crule_01',
      organizationId: org.id,
      code: 'MAX_RETRIES_CAP',
      name: 'Statutory Max Retry Cap',
      description: 'Enforces maximum of 3 automated debit retries per billing cycle (RBI Mandate Directive).',
      thresholdValue: '3 retries',
      enforcementMode: ComplianceEnforcementMode.AUTOMATIC,
      isActive: true,
      actionsBlockedCount: 14,
    },
    {
      id: 'crule_02',
      organizationId: org.id,
      code: 'MANDATE_ACTIVE_CHECK',
      name: 'Mandate Validity Verification',
      description: 'Blocks debit execution if mandate status is expired, exhausted, or revoked.',
      thresholdValue: 'ACTIVE status',
      enforcementMode: ComplianceEnforcementMode.AUTOMATIC,
      isActive: true,
      actionsBlockedCount: 8,
    },
    {
      id: 'crule_03',
      organizationId: org.id,
      code: 'PRE_DEBIT_24H_NOTICE',
      name: '24-Hour Pre-Debit Notice Guard',
      description: 'Mandatory statutory notification dispatched at least 24 hours prior to scheduled debit.',
      thresholdValue: '24 hours prior',
      enforcementMode: ComplianceEnforcementMode.AUTOMATIC,
      isActive: true,
      actionsBlockedCount: 0,
    },
    {
      id: 'crule_04',
      organizationId: org.id,
      code: 'OPT_OUT_GUARD',
      name: 'Customer Opt-Out Enforcement',
      description: 'Immediately terminates all recovery actions if customer has explicitly revoked consent.',
      thresholdValue: 'Immediate hard stop',
      enforcementMode: ComplianceEnforcementMode.AUTOMATIC,
      isActive: true,
      actionsBlockedCount: 5,
    },
    {
      id: 'crule_05',
      organizationId: org.id,
      code: 'HIGH_VALUE_THRESHOLD',
      name: 'High-Value Dual Authorization',
      description: 'Transactions exceeding ₹10,000 require manual compliance approval before retry.',
      thresholdValue: '₹10,000',
      enforcementMode: ComplianceEnforcementMode.MANUAL,
      isActive: true,
      actionsBlockedCount: 0,
    },
  ];

  // 10. Policy Checks (Hard Deterministic Evaluations)
  const policyChecks = [
    {
      id: 'pcheck_01',
      organizationId: org.id,
      caseId: 'case_rec_01',
      ruleCode: 'MAX_RETRIES_CAP',
      ruleName: 'Statutory Max Retry Cap',
      verdict: PolicyVerdict.APPROVED,
      reason: 'Retry attempt 2 of 3 is within permissible statutory limits.',
      regulatoryCode: 'RBI/2021-22/e-Mandate-Sec4',
    },
    {
      id: 'pcheck_02',
      organizationId: org.id,
      caseId: 'case_rec_02',
      ruleCode: 'MAX_RETRIES_CAP',
      ruleName: 'Statutory Max Retry Cap',
      verdict: PolicyVerdict.BLOCKED,
      reason: 'Attempt 3/3 already exhausted. Further automated debits are strictly prohibited.',
      regulatoryCode: 'RBI/2021-22/e-Mandate-Sec4',
    },
    {
      id: 'pcheck_03',
      organizationId: org.id,
      caseId: 'case_rec_03',
      ruleCode: 'OPT_OUT_GUARD',
      ruleName: 'Customer Opt-Out Enforcement',
      verdict: PolicyVerdict.BLOCKED,
      reason: 'Customer has opted out. All automated recovery actions terminated.',
      regulatoryCode: 'DPDP-2023-Consent-Revocation',
    },
  ];

  // 11. Recovery Attempts (Idempotency Key Guaranteed Unique)
  const recoveryAttempts = [
    {
      id: 'att_01',
      organizationId: org.id,
      caseId: 'case_rec_01',
      idempotencyKey: 'idemp_revive_8f29e102_att_1',
      attemptNumber: 2,
      channel: 'PAYDAY_SYNC_RETRY',
      status: RecoveryAttemptStatus.SUCCESS,
      gatewayRefId: 'rzp_settle_992810',
      dispatchedAt: new Date('2026-08-31T08:30:00Z'),
      completedAt: new Date('2026-08-31T08:30:04Z'),
    },
  ];

  // 12. Audit Logs (Tamper-Evident Hash Chain)
  const auditEntries = [
    {
      id: 'aud_01',
      organizationId: org.id,
      caseId: 'case_rec_01',
      actor: 'SYSTEM_INGESTOR',
      action: 'CASE_DETECTED',
      rationale: 'Inbound webhook parsed payment failure BAD_REQUEST_INSUFFICIENT_FUNDS',
      metadata: { gateway: 'razorpay', amount: 249900 },
      timestamp: new Date('2026-08-31T06:00:00Z'),
    },
    {
      id: 'aud_02',
      organizationId: org.id,
      caseId: 'case_rec_01',
      actor: 'AI_AGENT',
      action: 'AI_STRATEGY_GENERATED',
      rationale: 'Diagnosed temporary payroll liquidity delay; proposed T+18h window',
      metadata: { confidence: 0.87, strategy: 'DELAYED_RETRY_PAYDAY_WINDOW' },
      timestamp: new Date('2026-08-31T06:01:00Z'),
    },
    {
      id: 'aud_03',
      organizationId: org.id,
      caseId: 'case_rec_01',
      actor: 'POLICY_GUARD',
      action: 'POLICY_APPROVED',
      rationale: 'Evaluated 5 compliance rules: All statutory criteria satisfied (Attempt 2/3)',
      metadata: { verdict: 'APPROVED', regulatoryCode: 'RBI/2021-22/e-Mandate-Sec4' },
      timestamp: new Date('2026-08-31T06:02:00Z'),
    },
    {
      id: 'aud_04',
      organizationId: org.id,
      caseId: 'case_rec_01',
      actor: 'SYSTEM_EXECUTOR',
      action: 'RECOVERY_SETTLED',
      rationale: 'Dispatched retry with idempotency key idemp_revive_8f29e102_att_1. Settlement confirmed.',
      metadata: { recoveredAmount: 249900, gatewayRef: 'rzp_settle_992810' },
      timestamp: new Date('2026-08-31T08:30:05Z'),
    },
  ];

  let previousHash = GENESIS_HASH;
  const auditLogs = auditEntries.map(entry => {
    const signatureHash = computeAuditSignatureHash({ ...entry, previousHash });
    const record = { ...entry, previousHash, signatureHash };
    previousHash = signatureHash;
    return record;
  });

  // 13. Webhook Events
  const webhookEvents = [
    {
      id: 'wbk_01',
      organizationId: org.id,
      provider: 'RAZORPAY',
      eventId: 'evt_rzp_98472910',
      eventType: 'payment.failed',
      processed: true,
      payload: { event: 'payment.failed', payment: { id: 'pay_failed_recoverable_02', amount: 249900 } },
    },
    {
      id: 'wbk_02',
      organizationId: org.id,
      provider: 'RAZORPAY',
      eventId: 'evt_rzp_11294829',
      eventType: 'mandate.revoked',
      processed: true,
      payload: { event: 'mandate.revoked', customer_id: 'cust_04' },
    },
  ];

  // 14. Notification Logs
  const notificationLogs = [
    {
      id: 'notif_01',
      organizationId: org.id,
      caseId: 'case_rec_01',
      channel: NotificationChannel.SMS,
      status: NotificationStatus.SENT,
      recipient: '+919845098765',
      messageSnippet: 'Dear Ananya, your subscription debit of Rs 2,499 for Acme SaaS is scheduled for 1st Sep.',
      sentAt: new Date('2026-08-31T06:05:00Z'),
    },
    {
      id: 'notif_02',
      organizationId: org.id,
      caseId: 'case_rec_01',
      channel: NotificationChannel.WHATSAPP,
      status: NotificationStatus.SENT,
      recipient: '+919845098765',
      messageSnippet: 'Payment Update: Your Acme SaaS Pro subscription was successfully renewed.',
      sentAt: new Date('2026-08-31T08:30:10Z'),
    },
  ];

  console.log('📦 Seeding database records into PostgreSQL...');

  // 1. Organization
  await prisma.organization.upsert({
    where: { id: org.id },
    update: org,
    create: org,
  });

  // 2. Users
  for (const u of users) {
    await prisma.user.upsert({
      where: { id: u.id },
      update: { ...u, passwordHash: !adminPassword && process.env.SEED_DEMO_PASSWORD ? u.passwordHash : undefined },
      create: u,
    });
  }

  // 3. Customers
  for (const c of customers) {
    await prisma.customer.upsert({
      where: { id: c.id },
      update: c,
      create: c,
    });
  }

  // 4. Subscriptions
  for (const s of subscriptions) {
    await prisma.subscription.upsert({
      where: { id: s.id },
      update: s,
      create: s,
    });
  }

  // 5. Mandates
  for (const m of mandates) {
    await prisma.mandate.upsert({
      where: { id: m.id },
      update: m,
      create: m,
    });
  }

  // 6. Payments
  for (const p of payments) {
    await prisma.payment.upsert({
      where: { id: p.id },
      update: p,
      create: p,
    });
  }

  // 7. Recovery Cases
  for (const rc of recoveryCases) {
    await prisma.recoveryCase.upsert({
      where: { id: rc.id },
      update: rc,
      create: rc,
    });
  }

  // 8. AI Decisions
  for (const d of aiDecisions) {
    await prisma.aIDecision.upsert({
      where: { id: d.id },
      update: d,
      create: d,
    });
  }

  // 9. Compliance Rules
  for (const cr of complianceRules) {
    await prisma.complianceRule.upsert({
      where: { id: cr.id },
      update: cr,
      create: cr,
    });
  }

  // 10. Deterministic Policy Checks
  for (const pc of policyChecks) {
    await prisma.policyCheck.upsert({
      where: { id: pc.id },
      update: pc,
      create: pc,
    });
  }

  // 11. Recovery Attempts
  for (const ra of recoveryAttempts) {
    await prisma.recoveryAttempt.upsert({
      where: { id: ra.id },
      update: ra,
      create: ra,
    });
  }

  // 12. Cryptographic Hash-Chained Audit Logs
  for (const al of auditLogs) {
    await prisma.auditLog.upsert({
      where: { id: al.id },
      update: al,
      create: al,
    });
  }

  // 13. Deduplicated Webhook Events
  for (const we of webhookEvents) {
    await prisma.webhookEvent.upsert({
      where: { id: we.id },
      update: we,
      create: we,
    });
  }

  // 14. Notification Logs
  for (const nl of notificationLogs) {
    await prisma.notificationLog.upsert({
      where: { id: nl.id },
      update: nl,
      create: nl,
    });
  }

  console.log(`- 1 Organization: ${org.name}`);
  console.log(`- ${users.length} Users (${users.map((u) => u.role).join(', ')})`);
  console.log(`- ${customers.length} Customers (including opted-out and high-history profiles)`);
  console.log(`- ${subscriptions.length} Subscriptions`);
  console.log(`- ${mandates.length} Mandates (UPI Autopay, NACH, Card Recurring)`);
  console.log(`- ${payments.length} Payments (1 Success, 3 Failed)`);
  console.log(`- ${recoveryCases.length} Recovery Cases (Recovered, Escalated, Stopped)`);
  console.log(`- ${aiDecisions.length} AI Strategy Decisions (including fallback)`);
  console.log(`- ${complianceRules.length} Compliance Rules`);
  console.log(`- ${policyChecks.length} Deterministic Policy Checks (Approved & Blocked)`);
  console.log(`- ${recoveryAttempts.length} Recovery Attempts (Idempotency Key Guaranteed)`);
  console.log(`- ${auditLogs.length} Cryptographic Hash-Chained Audit Logs`);
  console.log(`- ${webhookEvents.length} Deduplicated Webhook Events`);
  console.log(`- ${notificationLogs.length} Notification Logs`);

  const summary = {
    organization: org,
    users,
    customers,
    subscriptions,
    mandates,
    payments,
    recoveryCases,
    aiDecisions,
    complianceRules,
    policyChecks,
    recoveryAttempts,
    auditLogs,
    webhookEvents,
    notificationLogs,
    totalRecords:
      1 +
      users.length +
      customers.length +
      subscriptions.length +
      mandates.length +
      payments.length +
      recoveryCases.length +
      aiDecisions.length +
      complianceRules.length +
      policyChecks.length +
      recoveryAttempts.length +
      auditLogs.length +
      webhookEvents.length +
      notificationLogs.length,
  };

  console.log(`✅ Total Seed Records persisted: ${summary.totalRecords}`);
  return summary;
}

if (require.main === module) {
  const run = process.argv.includes('--if-empty') ? bootstrapSandbox : seed;
  run()
    .then(async () => {
      await prisma.$disconnect();
      console.log('Database initialization complete.');
      process.exit(0);
    })
    .catch(async (e) => {
      console.error('❌ Seeding failed:', e);
      await prisma.$disconnect();
      process.exit(1);
    });
}
