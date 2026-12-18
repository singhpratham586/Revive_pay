// ============================================================
// RevivePay — Mock Data Generator
// ============================================================

import type {
  Customer, Subscription, Mandate, RecoveryCase, ComplianceRule,
  AuditEvent, AIDecision, RevenueChartData, FailureBreakdownData,
  RecoveryActionData, AgentHealthItem, FailureReason, PaymentMethod,
  SubscriptionPlan, MandateStatus, ActivityFeedItem,
} from '@/types';

import {
  INDIAN_FIRST_NAMES, INDIAN_LAST_NAMES, PLAN_AMOUNTS,
  FAILURE_REASON_LABELS, RECOVERY_ACTION_LABELS, PAYMENT_METHOD_LABELS,
  FAILURE_TO_ACTION, DECISION_FACTORS, COMPLIANCE_RULES_CONFIG,
  BANK_NAMES, FAILURE_COLORS,
} from '@/lib/constants';

// ============================================================
// Utilities
// ============================================================

let _seed = 42;
function seededRandom(): number {
  _seed = (_seed * 16807 + 0) % 2147483647;
  return (_seed - 1) / 2147483646;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(seededRandom() * arr.length)];
}

function pickWeighted<T>(items: T[], weights: number[]): T {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = seededRandom() * total;
  for (let i = 0; i < items.length; i++) {
    r -= weights[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

function generateId(prefix: string, num: number): string {
  return `${prefix}-${String(num).padStart(4, '0')}`;
}

function randomDate(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - Math.floor(seededRandom() * daysAgo));
  d.setHours(Math.floor(seededRandom() * 24), Math.floor(seededRandom() * 60), Math.floor(seededRandom() * 60));
  return d.toISOString();
}

function hoursAgo(h: number): string {
  const d = new Date();
  d.setHours(d.getHours() - h);
  return d.toISOString();
}

// ============================================================
// Generate Customers
// ============================================================

function generateCustomers(count: number): Customer[] {
  const customers: Customer[] = [];
  const usedNames = new Set<string>();

  for (let i = 0; i < count; i++) {
    let name: string;
    do {
      name = `${pick(INDIAN_FIRST_NAMES)} ${pick(INDIAN_LAST_NAMES)}`;
    } while (usedNames.has(name));
    usedNames.add(name);

    const cohort = pickWeighted(
      ['new', 'regular', 'loyal', 'at_risk'] as const,
      [15, 40, 30, 15]
    );

    customers.push({
      id: generateId('CUST', i + 1),
      name,
      email: `${name.toLowerCase().replace(/\s/g, '.')}@email.com`,
      phone: `+91 ${Math.floor(7000000000 + seededRandom() * 3000000000)}`,
      cohort,
      paymentHistory: cohort === 'loyal' ? 8 + Math.floor(seededRandom() * 16)
        : cohort === 'regular' ? 3 + Math.floor(seededRandom() * 8)
        : cohort === 'new' ? Math.floor(seededRandom() * 3)
        : 1 + Math.floor(seededRandom() * 4),
      joinedDate: randomDate(365),
    });
  }
  return customers;
}

// ============================================================
// Generate Subscriptions
// ============================================================

function generateSubscriptions(customers: Customer[]): Subscription[] {
  return customers.map((c, i) => {
    const plan = pickWeighted<SubscriptionPlan>(
      ['Starter', 'Professional', 'Business', 'Enterprise'],
      [30, 35, 25, 10]
    );
    const amounts = PLAN_AMOUNTS[plan];
    const amount = pick(amounts);

    return {
      id: generateId('SUB', i + 1),
      customerId: c.id,
      plan,
      amount,
      paymentMethod: pickWeighted<PaymentMethod>(
        ['upi_autopay', 'nach_debit', 'card_recurring', 'emandate', 'wallet_autopay'],
        [35, 25, 20, 12, 8]
      ),
      mandateId: generateId('MND', i + 1),
      status: 'at_risk',
      startDate: c.joinedDate,
      nextBillingDate: randomDate(7),
      cycleCount: c.paymentHistory,
    };
  });
}

// ============================================================
// Generate Mandates
// ============================================================

function generateMandates(subscriptions: Subscription[], customers: Customer[]): Mandate[] {
  return subscriptions.map((s, i) => {
    const customer = customers.find(c => c.id === s.customerId)!;
    const mandateStatus: MandateStatus = pickWeighted(
      ['active', 'expiring', 'failed', 'exhausted', 'revoked'],
      [70, 10, 10, 5, 5]
    );

    return {
      id: s.mandateId,
      customerId: s.customerId,
      customerName: customer.name,
      amount: s.amount,
      maxAmount: s.amount * 2,
      paymentMethod: s.paymentMethod,
      status: mandateStatus,
      bankName: pick(BANK_NAMES),
      lastAttempt: randomDate(3),
      retryCount: Math.floor(seededRandom() * 4),
      maxRetries: 3,
      nextEligibleRetry: mandateStatus === 'active' ? hoursAgo(-4) : null,
      createdDate: s.startDate,
      expiryDate: randomDate(-90),
      complianceStatus: mandateStatus === 'active' ? 'approved' : 'pending',
    };
  });
}

// ============================================================
// Generate Recovery Cases
// ============================================================

function generateRecoveryCases(
  subscriptions: Subscription[],
  customers: Customer[],
  mandates: Mandate[]
): RecoveryCase[] {
  const cases: RecoveryCase[] = [];

  for (let i = 0; i < subscriptions.length; i++) {
    const sub = subscriptions[i];
    const customer = customers.find(c => c.id === sub.customerId)!;
    const mandate = mandates.find(m => m.id === sub.mandateId)!;

    const failureReason: FailureReason = pickWeighted(
      ['insufficient_balance', 'bank_technical_failure', 'expired_card', 'mandate_lapsed', 'customer_opted_out', 'payment_timeout'],
      [40, 25, 20, 8, 4, 3]
    );

    const retryCount = Math.floor(seededRandom() * 4);
    const maxRetries = 3;

    // Determine compliance based on rules
    let complianceResult: 'approved' | 'blocked' = 'approved';
    let complianceReason = 'All compliance checks passed';
    const aiRecommendation = FAILURE_TO_ACTION[failureReason];

    if (failureReason === 'customer_opted_out') {
      complianceResult = 'blocked';
      complianceReason = 'Customer has opted out of automated recovery';
    } else if (retryCount >= maxRetries && (aiRecommendation === 'delayed_retry' || aiRecommendation === 'immediate_retry')) {
      complianceResult = 'blocked';
      complianceReason = 'Maximum permitted retry limit already reached';
    } else if (mandate.status === 'revoked') {
      complianceResult = 'blocked';
      complianceReason = 'Mandate has been revoked by customer';
    } else if (sub.amount > 5000 && aiRecommendation !== 'human_escalation') {
      complianceResult = 'blocked';
      complianceReason = 'High-value payment requires human approval';
    }

    const aiConfidence = failureReason === 'customer_opted_out' ? 95
      : failureReason === 'mandate_lapsed' ? 60 + Math.floor(seededRandom() * 20)
      : 70 + Math.floor(seededRandom() * 25);

    const factors = DECISION_FACTORS[failureReason].map(f =>
      f.replace('previous cycles', `previous ${customer.paymentHistory} cycles`)
    );

    const complianceRulesChecked = generateComplianceChecks(failureReason, retryCount, maxRetries, mandate.status, sub.amount);

    // Seed a month of case history. Starting a batch resets each case in SimulationEngine.
    const age = seededRandom() * 29;
    const detected = new Date(Date.now() - age * 86400000).toISOString();
    const roll = seededRandom();
    const status: RecoveryCase['status'] = age < 0.04 ? 'at_risk'
      : age < 0.4 && roll > 0.67 ? 'diagnosing'
      : complianceResult === 'blocked' ? (roll < 0.55 ? 'escalated' : 'stopped')
      : roll < 0.81 ? 'recovered' : roll < 0.96 ? 'recovering' : 'churned';
    const currentStage: RecoveryCase['currentStage'] = status === 'at_risk' ? 'detected'
      : status === 'recovering' ? 'action_executing' : status;
    const outcome = status === 'at_risk' || status === 'diagnosing' || status === 'recovering'
      ? 'pending' : status;
    const recoveredAmount = status === 'recovered' ? sub.amount : 0;
    const updated = new Date(Date.parse(detected) + Math.min(age * 0.8, 0.25) * 86400000).toISOString();

    cases.push({
      id: generateId('CASE', 1001 + i),
      customerId: customer.id,
      customerName: customer.name,
      subscriptionId: sub.id,
      subscriptionPlan: sub.plan,
      amount: sub.amount,
      failureReason,
      paymentMethod: sub.paymentMethod,
      mandateStatus: mandate.status,
      retryCount,
      maxRetries,
      aiConfidence,
      aiRecommendation,
      aiDecisionFactors: factors,
      complianceResult,
      complianceReason,
      complianceRulesChecked,
      currentStage,
      status,
      action: null,
      outcome,
      recoveredAmount,
      timestamps: { detected, completed: outcome === 'pending' ? undefined : updated },
      timeline: [
        { id: 'start', timestamp: detected, stage: 'detected', type: 'system',
          title: 'Payment failed', description: FAILURE_REASON_LABELS[failureReason] },
        ...(currentStage === 'detected' ? [] : [{
          id: 'latest', timestamp: updated, stage: currentStage, type: 'system' as const,
          title: 'Case ' + status, description: complianceReason,
        } satisfies RecoveryCase['timeline'][number]]),
      ],
    });
  }

  return cases;
}

function generateComplianceChecks(
  failureReason: FailureReason,
  retryCount: number,
  maxRetries: number,
  mandateStatus: MandateStatus,
  amount: number,
) {
  return [
    {
      ruleId: 'rule-001',
      ruleName: 'Retry Limit',
      passed: retryCount < maxRetries,
      reason: retryCount < maxRetries
        ? `${retryCount}/${maxRetries} attempts used`
        : `Maximum ${maxRetries} attempts reached`,
    },
    {
      ruleId: 'rule-002',
      ruleName: 'Mandate Active',
      passed: mandateStatus === 'active' || mandateStatus === 'expiring',
      reason: mandateStatus === 'active' ? 'Mandate is active'
        : mandateStatus === 'expiring' ? 'Mandate expiring soon but still valid'
        : `Mandate status: ${mandateStatus}`,
    },
    {
      ruleId: 'rule-003',
      ruleName: 'Notification Window',
      passed: true,
      reason: 'Customer notification sent within required window',
    },
    {
      ruleId: 'rule-004',
      ruleName: 'Customer Opt-Out',
      passed: failureReason !== 'customer_opted_out',
      reason: failureReason === 'customer_opted_out'
        ? 'Customer has opted out'
        : 'Customer has not opted out',
    },
    {
      ruleId: 'rule-005',
      ruleName: 'High-Value Threshold',
      passed: amount <= 5000,
      reason: amount <= 5000
        ? `₹${amount.toLocaleString('en-IN')} within ₹5,000 threshold`
        : `₹${amount.toLocaleString('en-IN')} exceeds ₹5,000 threshold`,
    },
  ];
}

// ============================================================
// Generate Compliance Rules
// ============================================================

function generateComplianceRules(): ComplianceRule[] {
  return COMPLIANCE_RULES_CONFIG.map(r => ({
    ...r,
    status: 'active' as const,
    enforcement: 'automatic' as const,
    actionsBlockedToday: r.category === 'retry_limit' ? 27
      : r.category === 'opt_out' ? 4
      : r.category === 'threshold' ? 8
      : r.category === 'mandate' ? 6
      : 0,
  }));
}

// ============================================================
// Generate Pre-existing Audit Events
// ============================================================

function generateAuditEvents(cases: RecoveryCase[]): AuditEvent[] {
  const events: AuditEvent[] = [];
  const recentCases = cases.slice(0, 50);

  recentCases.forEach((c, i) => {
    events.push({
      id: generateId('AUD', i + 1),
      timestamp: c.timestamps.detected,
      entityId: c.subscriptionId,
      entityType: 'subscription',
      actor: 'ai_agent',
      actorLabel: 'AI Agent',
      decision: RECOVERY_ACTION_LABELS[c.aiRecommendation],
      rationale: c.complianceResult === 'approved'
        ? 'High recovery probability based on historical patterns'
        : c.complianceReason,
      complianceRule: c.complianceResult === 'blocked'
        ? c.complianceRulesChecked.find(r => !r.passed)?.ruleName ?? 'Multiple Rules'
        : 'All Rules Passed',
      action: c.complianceResult === 'approved' ? 'Approved' : 'BLOCKED',
      outcome: c.complianceResult === 'approved' ? 'Scheduled' : 'Escalated',
      caseId: c.id,
      amount: c.amount,
    });
  });

  return events;
}

// ============================================================
// Generate AI Decisions
// ============================================================

function generateAIDecisions(cases: RecoveryCase[]): AIDecision[] {
  return cases.slice(0, 80).map((c, i) => ({
    id: generateId('DEC', 48201 + i),
    caseId: c.id,
    caseName: `${c.customerName} — ${c.subscriptionPlan}`,
    problem: FAILURE_REASON_LABELS[c.failureReason],
    recommendation: c.aiRecommendation,
    recommendationLabel: RECOVERY_ACTION_LABELS[c.aiRecommendation],
    confidence: c.aiConfidence,
    factors: c.aiDecisionFactors,
    complianceResult: c.complianceResult,
    complianceReason: c.complianceReason,
    action: c.complianceResult === 'approved'
      ? RECOVERY_ACTION_LABELS[c.aiRecommendation]
      : 'Human Escalation',
    outcome: c.complianceResult === 'approved' ? 'Pending' : 'Escalated',
    timestamp: c.timestamps.detected,
    amount: c.amount,
  }));
}

// ============================================================
// Chart Data
// ============================================================

function generateRevenueChartData(): RevenueChartData[] {
  const data: RevenueChartData[] = [];
  const now = new Date();

  for (let i = 29; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const dateStr = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
    const atRisk = 12000 + Math.floor(seededRandom() * 8000);
    const recovered = Math.floor(atRisk * (0.55 + seededRandom() * 0.2));

    data.push({ date: dateStr, atRisk, recovered });
  }
  return data;
}

function generateFailureBreakdown(): FailureBreakdownData[] {
  return [
    { name: 'Insufficient Balance', value: 40, amount: 168000, color: FAILURE_COLORS.insufficient_balance },
    { name: 'Bank Technical Failure', value: 25, amount: 105000, color: FAILURE_COLORS.bank_technical_failure },
    { name: 'Expired Card', value: 20, amount: 84000, color: FAILURE_COLORS.expired_card },
    { name: 'Mandate Lapsed', value: 15, amount: 63000, color: FAILURE_COLORS.mandate_lapsed },
  ];
}

function generateRecoveryActionData(): RecoveryActionData[] {
  return [
    { action: 'Delayed Retry', cases: 180, successRate: 72, recovered: 142000 },
    { action: 'Payment Link', cases: 120, successRate: 64, recovered: 82000 },
    { action: 'Payment Method Update', cases: 80, successRate: 58, recovered: 48000 },
    { action: 'Reminder Notification', cases: 60, successRate: 45, recovered: 22000 },
    { action: 'Human Escalation', cases: 40, successRate: 35, recovered: 18000 },
  ];
}

// ============================================================
// Agent Health
// ============================================================

function generateAgentHealth(): AgentHealthItem[] {
  return [
    { name: 'AI Agent', status: 'operational', type: 'agent' },
    { name: 'Diagnosis Engine', status: 'operational', type: 'engine' },
    { name: 'Decision Engine', status: 'operational', type: 'engine' },
    { name: 'Compliance Engine', status: 'operational', type: 'engine' },
    { name: 'Webhook Listener', status: 'operational', type: 'connector' },
    { name: 'Razorpay Sandbox', status: 'operational', type: 'connector' },
  ];
}

// ============================================================
// Activity Feed
// ============================================================

function generateActivityFeed(cases: RecoveryCase[]): ActivityFeedItem[] {
  const items: ActivityFeedItem[] = [];
  const recent = cases.slice(0, 20);

  recent.forEach((c, i) => {
    items.push({
      id: `act-${i}`,
      caseId: c.id,
      timestamp: hoursAgo(i * 0.3),
      amount: c.amount,
      failureReason: FAILURE_REASON_LABELS[c.failureReason],
      aiDecision: RECOVERY_ACTION_LABELS[c.aiRecommendation],
      complianceResult: c.complianceResult,
      outcome: c.complianceResult === 'approved' ? `₹${c.amount.toLocaleString('en-IN')} recovery in progress` : 'Escalated to human',
      type: c.complianceResult === 'approved' ? 'success' : c.complianceResult === 'blocked' ? 'blocked' : 'processing',
    });
  });

  return items;
}

// ============================================================
// Master Data Export
// ============================================================

export interface MockData {
  customers: Customer[];
  subscriptions: Subscription[];
  mandates: Mandate[];
  cases: RecoveryCase[];
  complianceRules: ComplianceRule[];
  auditEvents: AuditEvent[];
  aiDecisions: AIDecision[];
  revenueChartData: RevenueChartData[];
  failureBreakdown: FailureBreakdownData[];
  recoveryActionData: RecoveryActionData[];
  agentHealth: AgentHealthItem[];
  activityFeed: ActivityFeedItem[];
}

let _cachedData: MockData | null = null;

export function generateMockData(): MockData {
  if (_cachedData) return _cachedData;

  _seed = 42; // Reset seed for deterministic data
  const customers = generateCustomers(500);
  const subscriptions = generateSubscriptions(customers);
  const mandates = generateMandates(subscriptions, customers);
  const cases = generateRecoveryCases(subscriptions, customers, mandates);
  const complianceRules = generateComplianceRules();
  const auditEvents = generateAuditEvents(cases);
  const aiDecisions = generateAIDecisions(cases);
  const revenueChartData = generateRevenueChartData();
  const failureBreakdown = generateFailureBreakdown();
  const recoveryActionData = generateRecoveryActionData();
  const agentHealth = generateAgentHealth();
  const activityFeed = generateActivityFeed(cases);

  _cachedData = {
    customers, subscriptions, mandates, cases,
    complianceRules, auditEvents, aiDecisions,
    revenueChartData, failureBreakdown, recoveryActionData,
    agentHealth, activityFeed,
  };

  return _cachedData;
}

export function resetMockDataCache(): void {
  _cachedData = null;
}
