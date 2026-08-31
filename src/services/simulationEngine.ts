// ============================================================
// RevivePay — Simulation Engine
// Event-driven state machine for processing recovery cases
// ============================================================

import type {
  RecoveryCase, SimulationEvent, SimulationMetrics,
  SimulationConfig, SimulationState, SimulationSpeed,
  CaseStage, EventType, TimelineEvent, AuditEvent,
  ActivityFeedItem, FailureReason,
} from '@/types';

import {
  FAILURE_TO_ACTION, FAILURE_REASON_LABELS,
  RECOVERY_ACTION_LABELS, DECISION_FACTORS,
  SPEED_INTERVALS,
} from '@/lib/constants';

import { generateMockData } from '@/data/mockData';

// ============================================================
// Stage Transition Map
// ============================================================

const STAGE_TRANSITIONS: Record<string, CaseStage> = {
  detected: 'diagnosing',
  diagnosing: 'diagnosed',
  diagnosed: 'deciding',
  deciding: 'decided',
  decided: 'compliance_check',
  compliance_check: 'compliance_approved', // or compliance_blocked
  compliance_approved: 'action_executing',
  action_executing: 'action_executed',
  action_executed: 'verifying',
  verifying: 'recovered', // or escalated/churned
};

// ============================================================
// Simulation Engine Class
// ============================================================

export type SimulationListener = (event: SimulationEngineEvent) => void;

export type SimulationEngineEvent =
  | { type: 'METRICS_UPDATE'; metrics: SimulationMetrics }
  | { type: 'CASE_UPDATE'; case_: RecoveryCase }
  | { type: 'ACTIVITY'; item: ActivityFeedItem }
  | { type: 'AUDIT'; event: AuditEvent }
  | { type: 'STATE_CHANGE'; state: SimulationState }
  | { type: 'BATCH_COMPLETE'; processed: number; total: number }
  | { type: 'SIMULATION_COMPLETE'; metrics: SimulationMetrics };

export class SimulationEngine {
  private cases: RecoveryCase[] = [];
  private processQueue: RecoveryCase[] = [];
  private state: SimulationState = 'idle';
  private config: SimulationConfig;
  private metrics: SimulationMetrics;
  private listeners: Set<SimulationListener> = new Set();
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private currentCaseIndex = 0;
  private activeCases: Map<string, RecoveryCase> = new Map();
  private auditLog: AuditEvent[] = [];
  private activityLog: ActivityFeedItem[] = [];
  private processedCasesList: RecoveryCase[] = [];

  constructor(config?: Partial<SimulationConfig>) {
    this.config = {
      totalCases: config?.totalCases ?? 500,
      speed: config?.speed ?? 'normal',
      batchSize: config?.batchSize ?? 5,
    };

    this.metrics = this.createEmptyMetrics();
  }

  // ============================================================
  // Public API
  // ============================================================

  subscribe(listener: SimulationListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  start(): void {
    if (this.state === 'running') return;

    if (this.state === 'idle' || this.state === 'completed') {
      this.initialize();
    }

    this.state = 'running';
    this.emit({ type: 'STATE_CHANGE', state: 'running' });
    this.startProcessing();
  }

  pause(): void {
    if (this.state !== 'running') return;
    this.state = 'paused';
    this.stopProcessing();
    this.emit({ type: 'STATE_CHANGE', state: 'paused' });
  }

  resume(): void {
    if (this.state !== 'paused') return;
    this.state = 'running';
    this.emit({ type: 'STATE_CHANGE', state: 'running' });
    this.startProcessing();
  }

  reset(): void {
    this.stopProcessing();
    this.state = 'idle';
    this.cases = [];
    this.processQueue = [];
    this.currentCaseIndex = 0;
    this.activeCases.clear();
    this.auditLog = [];
    this.activityLog = [];
    this.processedCasesList = [];
    this.metrics = this.createEmptyMetrics();
    this.emit({ type: 'STATE_CHANGE', state: 'idle' });
    this.emit({ type: 'METRICS_UPDATE', metrics: { ...this.metrics } });
  }

  setSpeed(speed: SimulationSpeed): void {
    this.config.speed = speed;
    if (this.state === 'running') {
      this.stopProcessing();
      this.startProcessing();
    }
  }

  getState(): SimulationState { return this.state; }
  getMetrics(): SimulationMetrics { return { ...this.metrics }; }
  getCases(): RecoveryCase[] { return [...this.processedCasesList]; }
  getAuditLog(): AuditEvent[] { return [...this.auditLog]; }
  getActivityLog(): ActivityFeedItem[] { return [...this.activityLog]; }
  getCurrentCase(): RecoveryCase | null {
    const active = Array.from(this.activeCases.values());
    return active.length > 0 ? active[active.length - 1] : null;
  }

  // Trigger a specific compliance block scenario
  triggerComplianceBlock(): RecoveryCase {
    const c = this.createSpecialCase('compliance_block');
    this.processCase(c);
    return c;
  }

  // Trigger a payment failure scenario
  triggerPaymentFailure(): RecoveryCase {
    const c = this.createSpecialCase('payment_failure');
    this.processCase(c);
    return c;
  }

  // ============================================================
  // Internal Methods
  // ============================================================

  private initialize(): void {
    const mockData = generateMockData();
    this.cases = mockData.cases.map(c => ({
      ...c,
      currentStage: 'detected' as CaseStage,
      status: 'at_risk' as const,
      outcome: 'pending' as const,
      recoveredAmount: 0,
      action: null,
      timeline: [],
      timestamps: { detected: new Date().toISOString() },
    }));

    this.processQueue = [...this.cases.slice(0, this.config.totalCases)];
    this.currentCaseIndex = 0;
    this.activeCases.clear();
    this.auditLog = [];
    this.activityLog = [];
    this.processedCasesList = [];

    this.metrics = {
      totalCases: this.config.totalCases,
      casesProcessed: 0,
      revenueAtRisk: this.processQueue.reduce((sum, c) => sum + c.amount, 0),
      revenueRecovered: 0,
      recoveryRate: 0,
      complianceViolations: 0,
      escalations: 0,
      recovered: 0,
      churned: 0,
      blocked: 0,
      inProgress: 0,
    };

    this.emit({ type: 'METRICS_UPDATE', metrics: { ...this.metrics } });
  }

  private startProcessing(): void {
    const interval = SPEED_INTERVALS[this.config.speed];
    this.intervalId = setInterval(() => this.processBatch(), interval);
  }

  private stopProcessing(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  private processBatch(): void {
    if (this.currentCaseIndex >= this.processQueue.length && this.activeCases.size === 0) {
      this.complete();
      return;
    }

    // Process active cases through their next stage
    const completedIds: string[] = [];
    this.activeCases.forEach((c) => {
      this.advanceCase(c);
      if (this.isFinalStage(c.currentStage)) {
        completedIds.push(c.id);
      }
    });

    completedIds.forEach(id => {
      const c = this.activeCases.get(id)!;
      this.activeCases.delete(id);
      this.finalizeCase(c);
    });

    // Add new cases from queue
    const slotsAvailable = this.config.batchSize - this.activeCases.size;
    for (let i = 0; i < slotsAvailable && this.currentCaseIndex < this.processQueue.length; i++) {
      const c = this.processQueue[this.currentCaseIndex];
      c.currentStage = 'detected';
      c.status = 'diagnosing';
      c.timestamps.detected = new Date().toISOString();
      this.activeCases.set(c.id, c);
      this.addTimelineEvent(c, 'detected', 'system', 'Payment Failed', `Payment of ₹${c.amount.toLocaleString('en-IN')} failed: ${FAILURE_REASON_LABELS[c.failureReason]}`);
      this.emit({ type: 'CASE_UPDATE', case_: { ...c } });
      this.currentCaseIndex++;
    }

    this.emit({ type: 'METRICS_UPDATE', metrics: { ...this.metrics } });
    this.emit({ type: 'BATCH_COMPLETE', processed: this.metrics.casesProcessed, total: this.config.totalCases });
  }

  private advanceCase(c: RecoveryCase): void {
    const prevStage = c.currentStage;
    const now = new Date().toISOString();

    switch (prevStage) {
      case 'detected':
        c.currentStage = 'diagnosing';
        c.status = 'diagnosing';
        this.addTimelineEvent(c, 'diagnosing', 'ai', 'AI Diagnosis Started', `Analyzing failure: ${FAILURE_REASON_LABELS[c.failureReason]}`);
        break;

      case 'diagnosing':
        c.currentStage = 'diagnosed';
        c.timestamps.diagnosed = now;
        this.addTimelineEvent(c, 'diagnosed', 'ai', 'Diagnosis Complete', `Root cause identified: ${FAILURE_REASON_LABELS[c.failureReason]}`);
        break;

      case 'diagnosed':
        c.currentStage = 'deciding';
        this.addTimelineEvent(c, 'deciding', 'ai', 'AI Decision Engine', `Evaluating recovery strategies...`);
        break;

      case 'deciding':
        c.currentStage = 'decided';
        c.timestamps.decided = now;
        c.aiRecommendation = this.determineAction(c);
        this.addTimelineEvent(c, 'decided', 'ai', 'AI Recommendation',
          `${RECOVERY_ACTION_LABELS[c.aiRecommendation]} (${c.aiConfidence}% confidence)`,
          { confidence: c.aiConfidence, recommendation: RECOVERY_ACTION_LABELS[c.aiRecommendation] }
        );
        break;

      case 'decided':
        c.currentStage = 'compliance_check';
        this.addTimelineEvent(c, 'compliance_check', 'compliance', 'Compliance Check', 'Validating action against compliance rules...');
        break;

      case 'compliance_check': {
        const { result, reason, checks } = this.checkCompliance(c);
        c.complianceResult = result;
        c.complianceReason = reason;
        c.complianceRulesChecked = checks;
        c.timestamps.complianceChecked = now;

        if (result === 'approved') {
          c.currentStage = 'compliance_approved';
          this.addTimelineEvent(c, 'compliance_approved', 'compliance', 'Compliance Approved', `All rules passed. Action authorized.`);
        } else {
          c.currentStage = 'compliance_blocked';
          c.status = 'escalated';
          c.action = 'human_escalation';
          c.outcome = 'escalated';
          this.metrics.blocked++;
          this.metrics.escalations++;
          this.addTimelineEvent(c, 'compliance_blocked', 'compliance', 'Compliance Blocked', `❌ ${reason}`, { blocked: true });
          this.addTimelineEvent(c, 'escalated', 'system', 'Escalated to Human', 'Automated recovery not permitted. Case requires human review.');
        }
        break;
      }

      case 'compliance_approved':
        c.currentStage = 'action_executing';
        c.status = 'recovering';
        c.action = c.aiRecommendation;
        c.timestamps.actionExecuted = now;
        this.addTimelineEvent(c, 'action_executing', 'system', 'Action Executing', `Executing: ${RECOVERY_ACTION_LABELS[c.aiRecommendation]}`);
        break;

      case 'action_executing':
        c.currentStage = 'action_executed';
        this.addTimelineEvent(c, 'action_executed', 'system', 'Action Executed', `${RECOVERY_ACTION_LABELS[c.aiRecommendation]} completed successfully.`);
        break;

      case 'action_executed':
        c.currentStage = 'verifying';
        this.addTimelineEvent(c, 'verifying', 'system', 'Payment Verification', 'Verifying payment outcome...');
        break;

      case 'verifying': {
        c.timestamps.verified = now;
        c.timestamps.completed = now;
        // Determine success based on AI confidence + some randomness
        const successProb = c.aiConfidence / 100;
        const isSuccess = Math.random() < successProb * 0.85;

        if (c.aiRecommendation === 'stop_automation' || c.aiRecommendation === 'human_escalation') {
          c.currentStage = 'escalated';
          c.status = 'escalated';
          c.outcome = 'escalated';
          this.metrics.escalations++;
          this.addTimelineEvent(c, 'escalated', 'system', 'Escalated', 'Case requires human intervention.');
        } else if (isSuccess) {
          c.currentStage = 'recovered';
          c.status = 'recovered';
          c.outcome = 'recovered';
          c.recoveredAmount = c.amount;
          this.metrics.recovered++;
          this.metrics.revenueRecovered += c.amount;
          this.addTimelineEvent(c, 'recovered', 'payment', 'Payment Successful', `₹${c.amount.toLocaleString('en-IN')} recovered successfully.`);
        } else {
          c.currentStage = 'churned';
          c.status = 'churned';
          c.outcome = 'churned';
          this.metrics.churned++;
          this.addTimelineEvent(c, 'churned', 'payment', 'Recovery Unsuccessful', 'Payment verification failed. Customer marked as churned.');
        }

        this.metrics.recoveryRate = this.metrics.recovered > 0
          ? (this.metrics.recovered / this.metrics.casesProcessed) * 100
          : 0;
        break;
      }

      default:
        break;
    }

    this.emit({ type: 'CASE_UPDATE', case_: { ...c } });
  }

  private determineAction(c: RecoveryCase): RecoveryCase['aiRecommendation'] {
    // Different failure reasons produce different AI actions
    const baseAction = FAILURE_TO_ACTION[c.failureReason];

    // Override for special conditions
    if (c.failureReason === 'customer_opted_out') {
      return 'stop_automation';
    }
    if (c.retryCount >= c.maxRetries) {
      return 'human_escalation';
    }
    if (c.mandateStatus === 'revoked' || c.mandateStatus === 'exhausted') {
      return 'fallback_method';
    }
    if (c.amount > 5000) {
      return 'human_escalation';
    }

    return baseAction;
  }

  private checkCompliance(c: RecoveryCase) {
    const checks = [
      {
        ruleId: 'rule-001',
        ruleName: 'Retry Limit',
        passed: c.retryCount < c.maxRetries || c.aiRecommendation === 'human_escalation' || c.aiRecommendation === 'stop_automation',
        reason: c.retryCount >= c.maxRetries ? `${c.retryCount}/${c.maxRetries} — Maximum retry limit reached` : `${c.retryCount}/${c.maxRetries} attempts used`,
      },
      {
        ruleId: 'rule-002',
        ruleName: 'Mandate Active',
        passed: c.mandateStatus === 'active' || c.mandateStatus === 'expiring' || c.aiRecommendation === 'human_escalation' || c.aiRecommendation === 'payment_method_update',
        reason: (c.mandateStatus === 'active' || c.mandateStatus === 'expiring') ? 'Mandate is valid' : `Mandate status: ${c.mandateStatus}`,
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
        passed: c.failureReason !== 'customer_opted_out',
        reason: c.failureReason === 'customer_opted_out' ? 'Customer has opted out' : 'Customer has not opted out',
      },
      {
        ruleId: 'rule-005',
        ruleName: 'High-Value Threshold',
        passed: c.amount <= 5000 || c.aiRecommendation === 'human_escalation',
        reason: c.amount > 5000 ? `₹${c.amount.toLocaleString('en-IN')} exceeds ₹5,000 threshold` : `₹${c.amount.toLocaleString('en-IN')} within threshold`,
      },
    ];

    const failedCheck = checks.find(ch => !ch.passed);
    const result = failedCheck ? 'blocked' as const : 'approved' as const;
    const reason = failedCheck ? failedCheck.reason : 'All compliance checks passed';

    return { result, reason, checks };
  }

  private finalizeCase(c: RecoveryCase): void {
    this.metrics.casesProcessed++;
    this.metrics.inProgress = this.activeCases.size;
    this.processedCasesList.push({ ...c });

    // Create audit event
    const audit: AuditEvent = {
      id: `AUD-SIM-${this.auditLog.length + 1}`,
      timestamp: new Date().toISOString(),
      entityId: c.subscriptionId,
      entityType: 'subscription',
      actor: c.complianceResult === 'blocked' ? 'compliance_engine' : 'ai_agent',
      actorLabel: c.complianceResult === 'blocked' ? 'Compliance Engine' : 'AI Agent',
      decision: RECOVERY_ACTION_LABELS[c.aiRecommendation],
      rationale: c.complianceResult === 'approved'
        ? `Recovery probability: ${c.aiConfidence}%`
        : c.complianceReason,
      complianceRule: c.complianceResult === 'blocked'
        ? (c.complianceRulesChecked.find(r => !r.passed)?.ruleName ?? 'Multiple Rules')
        : 'All Rules Passed',
      action: c.complianceResult === 'approved' ? 'Approved' : 'BLOCKED',
      outcome: c.outcome === 'recovered' ? `₹${c.amount.toLocaleString('en-IN')} Recovered`
        : c.outcome === 'escalated' ? 'Escalated'
        : c.outcome === 'churned' ? 'Churned'
        : 'Pending',
      caseId: c.id,
      amount: c.amount,
    };
    this.auditLog.unshift(audit);
    this.emit({ type: 'AUDIT', event: audit });

    // Create activity feed item
    const activity: ActivityFeedItem = {
      id: `act-sim-${this.activityLog.length}`,
      caseId: c.id,
      timestamp: new Date().toISOString(),
      amount: c.amount,
      failureReason: FAILURE_REASON_LABELS[c.failureReason],
      aiDecision: RECOVERY_ACTION_LABELS[c.aiRecommendation],
      complianceResult: c.complianceResult,
      outcome: c.outcome === 'recovered'
        ? `₹${c.amount.toLocaleString('en-IN')} recovered`
        : c.outcome === 'escalated'
        ? 'Escalated to human'
        : 'Recovery unsuccessful',
      type: c.outcome === 'recovered' ? 'success'
        : c.complianceResult === 'blocked' ? 'blocked'
        : c.outcome === 'escalated' ? 'escalated'
        : 'processing',
    };
    this.activityLog.unshift(activity);
    this.emit({ type: 'ACTIVITY', item: activity });
  }

  private complete(): void {
    this.stopProcessing();
    this.state = 'completed';
    this.metrics.recoveryRate = this.metrics.casesProcessed > 0
      ? (this.metrics.recovered / this.metrics.casesProcessed) * 100
      : 0;
    this.emit({ type: 'STATE_CHANGE', state: 'completed' });
    this.emit({ type: 'SIMULATION_COMPLETE', metrics: { ...this.metrics } });
  }

  private isFinalStage(stage: CaseStage): boolean {
    return ['recovered', 'escalated', 'churned', 'stopped', 'compliance_blocked'].includes(stage);
  }

  private addTimelineEvent(
    c: RecoveryCase,
    stage: CaseStage,
    type: TimelineEvent['type'],
    title: string,
    description: string,
    details?: Record<string, string | number | boolean>,
  ): void {
    c.timeline.push({
      id: `${c.id}-${c.timeline.length}`,
      timestamp: new Date().toISOString(),
      stage,
      type,
      title,
      description,
      details,
    });
  }

  private createSpecialCase(scenario: 'compliance_block' | 'payment_failure'): RecoveryCase {
    const now = new Date().toISOString();

    if (scenario === 'compliance_block') {
      const c: RecoveryCase = {
        id: `CASE-DEMO-${Date.now()}`,
        customerId: 'CUST-DEMO',
        customerName: 'Demo — Compliance Block',
        subscriptionId: 'SUB-1003',
        subscriptionPlan: 'Business',
        amount: 2499,
        failureReason: 'insufficient_balance',
        paymentMethod: 'upi_autopay',
        mandateStatus: 'active',
        retryCount: 3,
        maxRetries: 3,
        aiConfidence: 82,
        aiRecommendation: 'immediate_retry',
        aiDecisionFactors: DECISION_FACTORS.insufficient_balance,
        complianceResult: 'blocked',
        complianceReason: 'Maximum permitted retry limit already reached',
        complianceRulesChecked: [
          { ruleId: 'rule-001', ruleName: 'Retry Limit', passed: false, reason: '3/3 — Maximum retry limit reached' },
          { ruleId: 'rule-002', ruleName: 'Mandate Active', passed: true, reason: 'Mandate is valid' },
          { ruleId: 'rule-003', ruleName: 'Notification Window', passed: true, reason: 'Within window' },
          { ruleId: 'rule-004', ruleName: 'Customer Opt-Out', passed: true, reason: 'Customer has not opted out' },
          { ruleId: 'rule-005', ruleName: 'High-Value Threshold', passed: true, reason: '₹2,499 within threshold' },
        ],
        currentStage: 'compliance_blocked',
        status: 'escalated',
        action: 'human_escalation',
        outcome: 'escalated',
        recoveredAmount: 0,
        timestamps: { detected: now, diagnosed: now, decided: now, complianceChecked: now, completed: now },
        timeline: [
          { id: 'demo-1', timestamp: now, stage: 'detected', type: 'system', title: 'Payment Failed', description: 'Payment of ₹2,499 failed: Insufficient Balance' },
          { id: 'demo-2', timestamp: now, stage: 'diagnosed', type: 'ai', title: 'AI Diagnosis', description: 'Insufficient Balance — Customer account has insufficient funds' },
          { id: 'demo-3', timestamp: now, stage: 'decided', type: 'ai', title: 'AI Recommendation', description: 'Retry Payment (82% confidence)' },
          { id: 'demo-4', timestamp: now, stage: 'compliance_blocked', type: 'compliance', title: 'Compliance Blocked', description: '❌ Maximum permitted retry limit already reached (3/3 attempts)' },
          { id: 'demo-5', timestamp: now, stage: 'escalated', type: 'system', title: 'Escalated to Human', description: 'Automated recovery blocked. Case requires manual review.' },
        ],
      };
      this.metrics.blocked++;
      this.metrics.escalations++;
      this.metrics.casesProcessed++;
      this.processedCasesList.unshift(c);
      this.createAuditAndActivity(c);
      this.emit({ type: 'CASE_UPDATE', case_: { ...c } });
      this.emit({ type: 'METRICS_UPDATE', metrics: { ...this.metrics } });
      return c;
    }

    // Payment failure scenario
    const c: RecoveryCase = {
      id: `CASE-DEMO-${Date.now()}`,
      customerId: 'CUST-DEMO-2',
      customerName: 'Demo — Payment Failure',
      subscriptionId: 'SUB-2001',
      subscriptionPlan: 'Professional',
      amount: 999,
      failureReason: 'payment_timeout',
      paymentMethod: 'card_recurring',
      mandateStatus: 'active',
      retryCount: 0,
      maxRetries: 3,
      aiConfidence: 78,
      aiRecommendation: 'immediate_retry',
      aiDecisionFactors: DECISION_FACTORS.payment_timeout,
      complianceResult: 'approved',
      complianceReason: 'All compliance checks passed',
      complianceRulesChecked: [
        { ruleId: 'rule-001', ruleName: 'Retry Limit', passed: true, reason: '0/3 attempts used' },
        { ruleId: 'rule-002', ruleName: 'Mandate Active', passed: true, reason: 'Mandate is valid' },
        { ruleId: 'rule-003', ruleName: 'Notification Window', passed: true, reason: 'Within window' },
        { ruleId: 'rule-004', ruleName: 'Customer Opt-Out', passed: true, reason: 'Customer has not opted out' },
        { ruleId: 'rule-005', ruleName: 'High-Value Threshold', passed: true, reason: '₹999 within threshold' },
      ],
      currentStage: 'recovered',
      status: 'recovered',
      action: 'immediate_retry',
      outcome: 'recovered',
      recoveredAmount: 0,
      timestamps: { detected: now, diagnosed: now, decided: now, complianceChecked: now, actionExecuted: now, verified: now, completed: now },
      timeline: [
        { id: 'pf-1', timestamp: now, stage: 'detected', type: 'system', title: 'Payment Failed', description: 'Payment of ₹999 failed: Payment Timeout' },
        { id: 'pf-2', timestamp: now, stage: 'diagnosed', type: 'ai', title: 'AI Diagnosis', description: 'Payment Timeout — Gateway timed out, no charge confirmed' },
        { id: 'pf-3', timestamp: now, stage: 'decided', type: 'ai', title: 'AI Recommendation', description: 'Immediate Retry (78% confidence)' },
        { id: 'pf-4', timestamp: now, stage: 'compliance_approved', type: 'compliance', title: 'Compliance Approved', description: '✓ All rules passed. Safe to retry.' },
        { id: 'pf-5', timestamp: now, stage: 'action_executing', type: 'system', title: 'Action Executing', description: 'Immediate Retry initiated...' },
        { id: 'pf-6', timestamp: now, stage: 'action_executed', type: 'system', title: 'Payment API Timeout', description: 'Initial retry encountered timeout. No duplicate charge created.' },
        { id: 'pf-7', timestamp: now, stage: 'verifying', type: 'system', title: 'Safe Fallback', description: 'Payment execution failed safely. No duplicate charge was created. Retrying with fallback...' },
        { id: 'pf-8', timestamp: now, stage: 'recovered', type: 'payment', title: 'Payment Successful', description: '₹999 recovered successfully via fallback retry.' },
      ],
    };

    c.recoveredAmount = c.amount;
    this.metrics.recovered++;
    this.metrics.revenueRecovered += c.amount;
    this.metrics.casesProcessed++;
    this.metrics.recoveryRate = (this.metrics.recovered / this.metrics.casesProcessed) * 100;
    this.processedCasesList.unshift(c);
    this.createAuditAndActivity(c);
    this.emit({ type: 'CASE_UPDATE', case_: { ...c } });
    this.emit({ type: 'METRICS_UPDATE', metrics: { ...this.metrics } });
    return c;
  }

  private createAuditAndActivity(c: RecoveryCase): void {
    const audit: AuditEvent = {
      id: `AUD-DEMO-${Date.now()}`,
      timestamp: new Date().toISOString(),
      entityId: c.subscriptionId,
      entityType: 'subscription',
      actor: c.complianceResult === 'blocked' ? 'compliance_engine' : 'ai_agent',
      actorLabel: c.complianceResult === 'blocked' ? 'Compliance Engine' : 'AI Agent',
      decision: RECOVERY_ACTION_LABELS[c.aiRecommendation],
      rationale: c.complianceResult === 'approved' ? `Recovery probability: ${c.aiConfidence}%` : c.complianceReason,
      complianceRule: c.complianceResult === 'blocked'
        ? (c.complianceRulesChecked.find(r => !r.passed)?.ruleName ?? 'Multiple Rules')
        : 'All Rules Passed',
      action: c.complianceResult === 'approved' ? 'Approved' : 'BLOCKED',
      outcome: c.outcome === 'recovered' ? `₹${c.amount.toLocaleString('en-IN')} Recovered` : 'Escalated',
      caseId: c.id,
      amount: c.amount,
    };
    this.auditLog.unshift(audit);
    this.emit({ type: 'AUDIT', event: audit });

    const activity: ActivityFeedItem = {
      id: `act-demo-${Date.now()}`,
      caseId: c.id,
      timestamp: new Date().toISOString(),
      amount: c.amount,
      failureReason: FAILURE_REASON_LABELS[c.failureReason],
      aiDecision: RECOVERY_ACTION_LABELS[c.aiRecommendation],
      complianceResult: c.complianceResult,
      outcome: c.outcome === 'recovered' ? `₹${c.amount.toLocaleString('en-IN')} recovered` : 'Escalated to human',
      type: c.outcome === 'recovered' ? 'success' : 'blocked',
    };
    this.activityLog.unshift(activity);
    this.emit({ type: 'ACTIVITY', item: activity });
  }

  private processCase(c: RecoveryCase): void {
    // instant-process for demo scenarios
  }

  private createEmptyMetrics(): SimulationMetrics {
    return {
      totalCases: 0,
      casesProcessed: 0,
      revenueAtRisk: 0,
      revenueRecovered: 0,
      recoveryRate: 0,
      complianceViolations: 0,
      escalations: 0,
      recovered: 0,
      churned: 0,
      blocked: 0,
      inProgress: 0,
    };
  }

  private emit(event: SimulationEngineEvent): void {
    this.listeners.forEach(listener => {
      try { listener(event); } catch (e) { console.error('Listener error:', e); }
    });
  }
}

// ============================================================
// Singleton
// ============================================================

let _engine: SimulationEngine | null = null;

export function getSimulationEngine(): SimulationEngine {
  if (!_engine) {
    _engine = new SimulationEngine();
  }
  return _engine;
}

export function resetSimulationEngine(): void {
  if (_engine) {
    _engine.reset();
  }
  _engine = null;
}
