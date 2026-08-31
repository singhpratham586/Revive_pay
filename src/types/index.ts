// ============================================================
// RevivePay — Core Type Definitions
// ============================================================

export type LifecycleStageKey =
  | 'detect'
  | 'diagnose'
  | 'decide'
  | 'compliance'
  | 'act'
  | 'verify'
  | 'recover'
  | 'audit';

export type CaseStage =
  | 'detected'
  | 'diagnosing'
  | 'diagnosed'
  | 'deciding'
  | 'decided'
  | 'compliance_check'
  | 'compliance_approved'
  | 'compliance_blocked'
  | 'action_executing'
  | 'action_executed'
  | 'verifying'
  | 'recovered'
  | 'escalated'
  | 'churned'
  | 'stopped';

export type CaseStatus =
  | 'at_risk'
  | 'diagnosing'
  | 'recovering'
  | 'recovered'
  | 'escalated'
  | 'churned'
  | 'stopped';

export type FailureReason =
  | 'insufficient_balance'
  | 'bank_technical_failure'
  | 'expired_card'
  | 'mandate_lapsed'
  | 'customer_opted_out'
  | 'payment_timeout';

export type PaymentMethod =
  | 'upi_autopay'
  | 'nach_debit'
  | 'card_recurring'
  | 'emandate'
  | 'wallet_autopay';

export type RecoveryAction =
  | 'delayed_retry'
  | 'immediate_retry'
  | 'payment_link'
  | 'payment_method_update'
  | 'reminder_notification'
  | 'human_escalation'
  | 'stop_automation'
  | 'fallback_method';

export type ComplianceResult = 'approved' | 'blocked' | 'pending';

export type MandateStatus =
  | 'active'
  | 'expiring'
  | 'failed'
  | 'exhausted'
  | 'revoked';

export type SubscriptionPlan =
  | 'Starter'
  | 'Professional'
  | 'Business'
  | 'Enterprise';

export type SimulationSpeed = 'slow' | 'normal' | 'fast';

export type SimulationState = 'idle' | 'running' | 'paused' | 'completed';

export type EventType =
  | 'PAYMENT_FAILED'
  | 'CASE_DETECTED'
  | 'DIAGNOSIS_COMPLETE'
  | 'AI_DECISION'
  | 'COMPLIANCE_APPROVED'
  | 'COMPLIANCE_BLOCKED'
  | 'ACTION_EXECUTED'
  | 'PAYMENT_SUCCESS'
  | 'PAYMENT_FAILURE'
  | 'ESCALATION'
  | 'RECOVERY_COMPLETE'
  | 'WORKFLOW_STOPPED'
  | 'HUMAN_ESCALATION';

export type ActorType = 'system' | 'ai_agent' | 'compliance_engine' | 'action_executor' | 'human';

// ============================================================
// Core Data Interfaces
// ============================================================

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  cohort: 'new' | 'regular' | 'loyal' | 'at_risk';
  paymentHistory: number; // successful consecutive payments
  joinedDate: string;
}

export interface Subscription {
  id: string;
  customerId: string;
  plan: SubscriptionPlan;
  amount: number;
  paymentMethod: PaymentMethod;
  mandateId: string;
  status: 'active' | 'at_risk' | 'churned' | 'paused';
  startDate: string;
  nextBillingDate: string;
  cycleCount: number;
}

export interface Mandate {
  id: string;
  customerId: string;
  customerName: string;
  amount: number;
  maxAmount: number;
  paymentMethod: PaymentMethod;
  status: MandateStatus;
  bankName: string;
  lastAttempt: string;
  retryCount: number;
  maxRetries: number;
  nextEligibleRetry: string | null;
  createdDate: string;
  expiryDate: string;
  complianceStatus: ComplianceResult;
}

export interface StageTelemetry {
  gatewayErrorCode?: string;
  rawEvent?: Record<string, any>;
  diagnosticMetrics?: {
    transientProbability: number;
    customerRiskScore: number;
    mandateViability: string;
    rootCauseCategory: string;
  };
  decisionVector?: {
    candidateActions: { action: RecoveryAction; score: number; rationale: string }[];
    optimalRetryWindow: string;
    modelConfidence: number;
  };
  complianceGate?: {
    rulesEvaluated: ComplianceRuleCheck[];
    verdict: 'APPROVED' | 'BLOCKED';
    policyReference: string;
    blockingRule?: string;
  };
  executionPayload?: {
    idempotencyKey: string;
    dispatchedCommand: string;
    channel: string;
    targetTimestamp: string;
  };
  verificationAudit?: {
    reconciliationStatus: string;
    zeroDuplicateCheck: boolean;
    gatewayRefId: string;
    settlementConfirmed: boolean;
  };
  auditRecord?: {
    auditEventId: string;
    cryptographicHash: string;
    actorSignature: string;
    timestamp: string;
  };
}

export interface RecoveryCase {
  id: string;
  customerId: string;
  customerName: string;
  subscriptionId: string;
  subscriptionPlan: SubscriptionPlan;
  amount: number;
  failureReason: FailureReason;
  paymentMethod: PaymentMethod;
  mandateStatus: MandateStatus;
  retryCount: number;
  maxRetries: number;
  aiConfidence: number;
  aiRecommendation: RecoveryAction;
  aiDecisionFactors: string[];
  complianceResult: ComplianceResult;
  complianceReason: string;
  complianceRulesChecked: ComplianceRuleCheck[];
  currentStage: CaseStage;
  status: CaseStatus;
  action: RecoveryAction | null;
  outcome: 'pending' | 'recovered' | 'failed' | 'escalated' | 'churned' | 'stopped';
  recoveredAmount: number;
  timestamps: CaseTimestamps;
  timeline: TimelineEvent[];
  telemetry?: StageTelemetry;
}

export interface CaseTimestamps {
  detected: string;
  diagnosed?: string;
  decided?: string;
  complianceChecked?: string;
  actionExecuted?: string;
  verified?: string;
  completed?: string;
}

export interface TimelineEvent {
  id: string;
  timestamp: string;
  stage: CaseStage;
  type: 'ai' | 'compliance' | 'system' | 'payment';
  title: string;
  description: string;
  details?: Record<string, string | number | boolean>;
}

export interface ComplianceRuleCheck {
  ruleId: string;
  ruleName: string;
  passed: boolean;
  reason: string;
  regulatoryCode?: string;
}

export interface ComplianceRule {
  id: string;
  name: string;
  description: string;
  status: 'active' | 'inactive';
  enforcement: 'automatic' | 'manual';
  threshold: string;
  actionsBlockedToday: number;
  category: 'retry_limit' | 'mandate' | 'notification' | 'opt_out' | 'threshold' | 'cooldown';
}

export interface AIDecision {
  id: string;
  caseId: string;
  caseName: string;
  problem: string;
  recommendation: RecoveryAction;
  recommendationLabel: string;
  confidence: number;
  factors: string[];
  complianceResult: ComplianceResult;
  complianceReason: string;
  action: string;
  outcome: string;
  timestamp: string;
  amount: number;
}

export interface AuditEvent {
  id: string;
  timestamp: string;
  entityId: string;
  entityType: 'subscription' | 'mandate' | 'payment' | 'case';
  actor: ActorType;
  actorLabel: string;
  decision: string;
  rationale: string;
  complianceRule: string;
  action: string;
  outcome: string;
  caseId: string;
  amount: number;
}

export interface ActivityFeedItem {
  id: string;
  caseId: string;
  timestamp: string;
  amount: number;
  failureReason: string;
  aiDecision: string;
  complianceResult: ComplianceResult;
  outcome: string;
  type: 'success' | 'blocked' | 'escalated' | 'processing';
}

// ============================================================
// Simulation Interfaces
// ============================================================

export interface SimulationEvent {
  type: EventType;
  caseId: string;
  timestamp: string;
  data: Partial<RecoveryCase>;
}

export interface SimulationMetrics {
  totalCases: number;
  casesProcessed: number;
  revenueAtRisk: number;
  revenueRecovered: number;
  recoveryRate: number;
  complianceViolations: number;
  escalations: number;
  recovered: number;
  churned: number;
  blocked: number;
  inProgress: number;
}

export interface SimulationConfig {
  totalCases: number;
  speed: SimulationSpeed;
  batchSize: number;
}

// ============================================================
// Chart Data
// ============================================================

export interface RevenueChartData {
  date: string;
  atRisk: number;
  recovered: number;
}

export interface FailureBreakdownData {
  name: string;
  value: number;
  amount: number;
  color: string;
}

export interface RecoveryActionData {
  action: string;
  cases: number;
  successRate: number;
  recovered: number;
}

// ============================================================
// Agent Health
// ============================================================

export interface AgentHealthItem {
  name: string;
  status: 'operational' | 'degraded' | 'down';
  type: 'agent' | 'engine' | 'connector';
  detail?: string;
}

// ============================================================
// Filter & UI State
// ============================================================

export interface CaseFilters {
  status: CaseStatus | 'all';
  failureReason: FailureReason | 'all';
  amountRange: [number, number] | null;
  confidenceRange: [number, number] | null;
  paymentMethod: PaymentMethod | 'all';
  search: string;
  dateRange: '7d' | '30d' | '90d' | 'all';
}

export interface PageMeta {
  title: string;
  breadcrumbs: { label: string; href?: string }[];
}
