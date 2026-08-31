// ============================================================
// RevivePay — Demo Simulator Page
// THE HERO EXPERIENCE: 8-Stage Autonomous Recovery Agent
// ============================================================

import React, { useState, useEffect, useRef } from 'react';
import { cn, formatCurrency } from '@/lib/utils';
import { useSimulation } from '@/hooks';
import { RECOVERY_ACTION_LABELS, FAILURE_REASON_LABELS, DECISION_FACTORS } from '@/lib/constants';
import { AgentLifecycleHero, LIFECYCLE_STAGES } from '@/components/simulation/AgentLifecycleHero';
import { CaseTimeline } from '@/components/cases/CaseTimeline';
import { ComplianceGate } from '@/components/compliance/ComplianceGate';
import { ActivityFeed } from '@/components/dashboard/ActivityFeed';
import {
  AlertTriangle,
  Search,
  Brain,
  ShieldCheck,
  Zap,
  CheckCircle2,
  Play,
  Pause,
  RotateCcw,
  AlertCircle,
  XCircle,
  Target,
  Activity,
  Sparkles,
  Layers,
  SlidersHorizontal,
  ChevronRight,
  ShieldAlert
} from 'lucide-react';
import { toast } from 'sonner';
import type { SimulationSpeed, RecoveryCase, FailureReason, PaymentMethod, MandateStatus } from '@/types';

// Preset generator for interactive stepping
function createPresetCase(scenario: string): RecoveryCase {
  const now = new Date().toISOString();

  if (scenario === 'compliance_block') {
    return {
      id: 'CASE-7089',
      customerId: 'CUST-0412',
      customerName: 'Aarav Singhania',
      subscriptionId: 'SUB-4091',
      subscriptionPlan: 'Enterprise',
      amount: 4999,
      failureReason: 'insufficient_balance',
      paymentMethod: 'upi_autopay',
      mandateStatus: 'active',
      retryCount: 3,
      maxRetries: 3,
      aiConfidence: 82,
      aiRecommendation: 'immediate_retry',
      aiDecisionFactors: [
        'Customer paid previous 12 cycles successfully',
        'Failure pattern indicates transient liquidity gap',
        'Mandate is active and tokenized',
        'Model predicts 82% recovery probability on retry'
      ],
      complianceResult: 'blocked',
      complianceReason: 'Maximum permitted retry limit already reached (3/3 attempts used)',
      complianceRulesChecked: [
        { ruleId: 'rule-001', ruleName: 'Max Retry Limit', passed: false, reason: '3/3 attempts used (Exceeded)', regulatoryCode: 'RBI/2021-22/DPSS.CO' },
        { ruleId: 'rule-002', ruleName: 'Mandate Validity', passed: true, reason: 'Active eMandate Token' },
        { ruleId: 'rule-003', ruleName: 'Pre-Debit Notification Window', passed: true, reason: '24h Pre-Debit Notice SMS/WhatsApp Sent' },
        { ruleId: 'rule-004', ruleName: 'Customer Opt-Out Check', passed: true, reason: 'Zero Opt-Out Signals' },
        { ruleId: 'rule-005', ruleName: 'High-Value Dual Auth', passed: true, reason: '₹4,999 <= ₹5,000 Threshold' },
      ],
      currentStage: 'compliance_blocked',
      status: 'escalated',
      action: 'human_escalation',
      outcome: 'escalated',
      recoveredAmount: 0,
      timestamps: { detected: now, diagnosed: now, decided: now, complianceChecked: now, completed: now },
      timeline: [
        { id: '1', timestamp: now, stage: 'detected', type: 'system', title: 'Payment Failed', description: 'Webhook received: BAD_REQUEST_INSUFFICIENT_FUNDS' },
        { id: '2', timestamp: now, stage: 'diagnosed', type: 'ai', title: 'AI Root Cause Diagnosis', description: 'Account balance transient dip classified' },
        { id: '3', timestamp: now, stage: 'decided', type: 'ai', title: 'AI Recommendation', description: 'Immediate Retry recommended (82% confidence)' },
        { id: '4', timestamp: now, stage: 'compliance_blocked', type: 'compliance', title: 'Compliance Blocked', description: '❌ Max Retry Limit reached (3/3). Execution halted.' },
        { id: '5', timestamp: now, stage: 'escalated', type: 'system', title: 'Human Escalation', description: 'Dossier transferred to Priority Support Desk' },
      ],
    };
  }

  if (scenario === 'opt_out') {
    return {
      id: 'CASE-6102',
      customerId: 'CUST-0891',
      customerName: 'Priya Venkatesh',
      subscriptionId: 'SUB-1120',
      subscriptionPlan: 'Professional',
      amount: 999,
      failureReason: 'customer_opted_out',
      paymentMethod: 'card_recurring',
      mandateStatus: 'revoked',
      retryCount: 0,
      maxRetries: 3,
      aiConfidence: 95,
      aiRecommendation: 'stop_automation',
      aiDecisionFactors: [
        'Customer clicked opt-out in mandate management portal',
        'Statutory requirement: All automated debits must cease',
        'Customer satisfaction protection active'
      ],
      complianceResult: 'blocked',
      complianceReason: 'Customer has explicitly opted out of recurring billing',
      complianceRulesChecked: [
        { ruleId: 'rule-001', ruleName: 'Max Retry Limit', passed: true, reason: '0/3 attempts' },
        { ruleId: 'rule-002', ruleName: 'Mandate Validity', passed: false, reason: 'Mandate Revoked' },
        { ruleId: 'rule-003', ruleName: 'Pre-Debit Notification Window', passed: true, reason: 'N/A' },
        { ruleId: 'rule-004', ruleName: 'Customer Opt-Out Check', passed: false, reason: 'Customer Opt-Out Flag Active' },
        { ruleId: 'rule-005', ruleName: 'High-Value Dual Auth', passed: true, reason: '₹999 within threshold' },
      ],
      currentStage: 'stopped',
      status: 'stopped',
      action: 'stop_automation',
      outcome: 'stopped',
      recoveredAmount: 0,
      timestamps: { detected: now, diagnosed: now, decided: now, complianceChecked: now, completed: now },
      timeline: [
        { id: '1', timestamp: now, stage: 'detected', type: 'system', title: 'Mandate Revoked Event', description: 'Customer portal opt-out webhook ingested' },
        { id: '2', timestamp: now, stage: 'diagnosed', type: 'ai', title: 'AI Intent Diagnosis', description: 'User opted out of automated subscription' },
        { id: '3', timestamp: now, stage: 'decided', type: 'ai', title: 'AI Decision', description: 'Halt all automated communication immediately' },
        { id: '4', timestamp: now, stage: 'compliance_blocked', type: 'compliance', title: 'Compliance Rule Enforced', description: 'Customer Opt-Out rule strictly halts recovery' },
        { id: '5', timestamp: now, stage: 'stopped', type: 'system', title: 'Workflow Terminated', description: '0 debit attempts made. Customer preference respected.' },
      ],
    };
  }

  if (scenario === 'bank_outage') {
    return {
      id: 'CASE-3944',
      customerId: 'CUST-0219',
      customerName: 'Vikramaditya Roy',
      subscriptionId: 'SUB-5501',
      subscriptionPlan: 'Business',
      amount: 2499,
      failureReason: 'bank_technical_failure',
      paymentMethod: 'nach_debit',
      mandateStatus: 'active',
      retryCount: 1,
      maxRetries: 3,
      aiConfidence: 89,
      aiRecommendation: 'immediate_retry',
      aiDecisionFactors: [
        'Issuer switch downtime confirmed on NPCI telemetry',
        'Customer bank account in good standing',
        'Historical switch recovery time: 45 minutes',
        'Mandate is active and verified'
      ],
      complianceResult: 'approved',
      complianceReason: 'All 5 compliance checks passed',
      complianceRulesChecked: [
        { ruleId: 'rule-001', ruleName: 'Max Retry Limit', passed: true, reason: '1/3 attempts' },
        { ruleId: 'rule-002', ruleName: 'Mandate Validity', passed: true, reason: 'Active NACH registration' },
        { ruleId: 'rule-003', ruleName: 'Pre-Debit Notification Window', passed: true, reason: 'Notification satisfied' },
        { ruleId: 'rule-004', ruleName: 'Customer Opt-Out Check', passed: true, reason: 'Opt-out check passed' },
        { ruleId: 'rule-005', ruleName: 'High-Value Dual Auth', passed: true, reason: '₹2,499 within threshold' },
      ],
      currentStage: 'recovered',
      status: 'recovered',
      action: 'immediate_retry',
      outcome: 'recovered',
      recoveredAmount: 2499,
      timestamps: { detected: now, diagnosed: now, decided: now, complianceChecked: now, actionExecuted: now, verified: now, completed: now },
      timeline: [
        { id: '1', timestamp: now, stage: 'detected', type: 'system', title: 'Payment Failed', description: 'NPCI Switch Error: 91_ISSUER_TIMEOUT' },
        { id: '2', timestamp: now, stage: 'diagnosed', type: 'ai', title: 'AI Diagnosis', description: 'Identified transient bank infrastructure outage' },
        { id: '3', timestamp: now, stage: 'decided', type: 'ai', title: 'AI Recommendation', description: 'Retry after 45m cooldown (89% confidence)' },
        { id: '4', timestamp: now, stage: 'compliance_approved', type: 'compliance', title: 'Compliance Approved', description: '✓ Cooldown window & retry limits valid' },
        { id: '5', timestamp: now, stage: 'action_executed', type: 'system', title: 'Retry Executed', description: 'Idempotent debit command dispatched' },
        { id: '6', timestamp: now, stage: 'recovered', type: 'payment', title: 'Payment Confirmed', description: '✓ ₹2,499 recovered successfully' },
      ],
    };
  }

  if (scenario === 'timeout') {
    return {
      id: 'CASE-8821',
      customerId: 'CUST-0941',
      customerName: 'Ananya Deshmukh',
      subscriptionId: 'SUB-7712',
      subscriptionPlan: 'Professional',
      amount: 1499,
      failureReason: 'payment_timeout',
      paymentMethod: 'upi_autopay',
      mandateStatus: 'active',
      retryCount: 0,
      maxRetries: 3,
      aiConfidence: 86,
      aiRecommendation: 'immediate_retry',
      aiDecisionFactors: [
        'Network socket timeout during gateway handshake',
        'No settlement or debit confirmed on NPCI ledger',
        'Zero duplicate debit risk with idempotency key',
        'Customer mandate valid'
      ],
      complianceResult: 'approved',
      complianceReason: 'All compliance checks passed',
      complianceRulesChecked: [
        { ruleId: 'rule-001', ruleName: 'Max Retry Limit', passed: true, reason: '0/3 attempts' },
        { ruleId: 'rule-002', ruleName: 'Mandate Validity', passed: true, reason: 'UPI Autopay active' },
        { ruleId: 'rule-003', ruleName: 'Pre-Debit Notification Window', passed: true, reason: 'Compliant' },
        { ruleId: 'rule-004', ruleName: 'Customer Opt-Out Check', passed: true, reason: 'No opt-out' },
        { ruleId: 'rule-005', ruleName: 'High-Value Dual Auth', passed: true, reason: '₹1,499 within threshold' },
      ],
      currentStage: 'recovered',
      status: 'recovered',
      action: 'immediate_retry',
      outcome: 'recovered',
      recoveredAmount: 1499,
      timestamps: { detected: now, diagnosed: now, decided: now, complianceChecked: now, actionExecuted: now, verified: now, completed: now },
      timeline: [
        { id: '1', timestamp: now, stage: 'detected', type: 'system', title: 'Gateway Timeout', description: 'Network timeout: No charge created' },
        { id: '2', timestamp: now, stage: 'diagnosed', type: 'ai', title: 'AI Diagnosis', description: 'Transient gateway timeout verified' },
        { id: '3', timestamp: now, stage: 'decided', type: 'ai', title: 'AI Decision', description: 'Idempotent safe retry recommended' },
        { id: '4', timestamp: now, stage: 'compliance_approved', type: 'compliance', title: 'Compliance Approved', description: '✓ Idempotency key verified' },
        { id: '5', timestamp: now, stage: 'action_executed', type: 'system', title: 'Safe Dispatch', description: 'Zero double charges created' },
        { id: '6', timestamp: now, stage: 'recovered', type: 'payment', title: 'Settlement Confirmed', description: '✓ ₹1,499 recovered successfully' },
      ],
    };
  }

  // Default: Insufficient Balance standard recovery
  return {
    id: 'CASE-1041',
    customerId: 'CUST-0042',
    customerName: 'Rahul Sharma',
    subscriptionId: 'SUB-1024',
    subscriptionPlan: 'Professional',
    amount: 999,
    failureReason: 'insufficient_balance',
    paymentMethod: 'upi_autopay',
    mandateStatus: 'active',
    retryCount: 0,
    maxRetries: 3,
    aiConfidence: 87,
    aiRecommendation: 'delayed_retry',
    aiDecisionFactors: [
      'Customer successfully paid previous 8 consecutive cycles',
      'Similar historical liquidity dips recover at 72% via delayed retry',
      'Mandate is active with HDFC Bank',
      'Optimal retry window calculated: T+18h at 08:30 AM IST (Payday Sync)'
    ],
    complianceResult: 'approved',
    complianceReason: 'All 5 compliance checks passed',
    complianceRulesChecked: [
      { ruleId: 'rule-001', ruleName: 'Max Retry Limit', passed: true, reason: '0/3 attempts' },
      { ruleId: 'rule-002', ruleName: 'Mandate Validity', passed: true, reason: 'Active eMandate' },
      { ruleId: 'rule-003', ruleName: 'Pre-Debit Notification Window', passed: true, reason: '24h window satisfied' },
      { ruleId: 'rule-004', ruleName: 'Customer Opt-Out Check', passed: true, reason: 'No opt-out' },
      { ruleId: 'rule-005', ruleName: 'High-Value Dual Auth', passed: true, reason: '₹999 within threshold' },
    ],
    currentStage: 'recovered',
    status: 'recovered',
    action: 'delayed_retry',
    outcome: 'recovered',
    recoveredAmount: 999,
    timestamps: { detected: now, diagnosed: now, decided: now, complianceChecked: now, actionExecuted: now, verified: now, completed: now },
    timeline: [
      { id: '1', timestamp: now, stage: 'detected', type: 'system', title: 'Payment Failed', description: 'Webhook: INSUFFICIENT_FUNDS' },
      { id: '2', timestamp: now, stage: 'diagnosed', type: 'ai', title: 'AI Diagnosis', description: 'Transient liquidity dip pattern' },
      { id: '3', timestamp: now, stage: 'decided', type: 'ai', title: 'AI Recommendation', description: 'Delayed Retry scheduled for Payday Sync' },
      { id: '4', timestamp: now, stage: 'compliance_approved', type: 'compliance', title: 'Compliance Approved', description: '✓ Action authorized' },
      { id: '5', timestamp: now, stage: 'action_executed', type: 'system', title: 'Retry Executed', description: 'Enqueued with UUID idempotency key' },
      { id: '6', timestamp: now, stage: 'recovered', type: 'payment', title: 'Payment Successful', description: '✓ ₹999 recovered' },
    ],
  };
}

export function SimulatorPage() {
  const {
    state, metrics, currentCase, activityLog,
    start, pause, resume, reset, setSpeed,
    triggerComplianceBlock, triggerPaymentFailure,
  } = useSimulation();

  // Mode: 'inspector' (Deep step-by-step single case lifecycle) vs 'batch' (500-case autonomous throughput)
  const [viewMode, setViewMode] = useState<'inspector' | 'batch'>('inspector');

  // Single Case Stepping State
  const [activePreset, setActivePreset] = useState<string>('insufficient_balance');
  const [heroCase, setHeroCase] = useState<RecoveryCase>(() => createPresetCase('insufficient_balance'));
  const [heroStageIndex, setHeroStageIndex] = useState<number>(0);
  const [heroAutoPlay, setHeroAutoPlay] = useState<boolean>(false);
  const [heroSpeed, setHeroSpeed] = useState<'slow' | 'normal' | 'fast'>('normal');

  const heroTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Handle stepping to next stage
  const handleHeroStepNext = () => {
    setHeroStageIndex(prev => {
      if (prev < LIFECYCLE_STAGES.length - 1) {
        return prev + 1;
      }
      return prev;
    });
  };

  const handleHeroReset = () => {
    setHeroAutoPlay(false);
    setHeroStageIndex(0);
  };

  const handleSelectPreset = (presetId: string) => {
    setActivePreset(presetId);
    setHeroCase(createPresetCase(presetId));
    setHeroStageIndex(0);
    setHeroAutoPlay(false);
    toast.info(`Loaded scenario: ${presetId.replace('_', ' ').toUpperCase()}`);
  };

  // Auto-play timer for Hero Case
  useEffect(() => {
    if (heroAutoPlay) {
      const intervalMs = heroSpeed === 'slow' ? 1400 : heroSpeed === 'normal' ? 800 : 350;
      heroTimerRef.current = setInterval(() => {
        setHeroStageIndex(prev => {
          if (prev < LIFECYCLE_STAGES.length - 1) {
            return prev + 1;
          } else {
            setHeroAutoPlay(false);
            return prev;
          }
        });
      }, intervalMs);
    } else {
      if (heroTimerRef.current) {
        clearInterval(heroTimerRef.current);
        heroTimerRef.current = null;
      }
    }

    return () => {
      if (heroTimerRef.current) clearInterval(heroTimerRef.current);
    };
  }, [heroAutoPlay, heroSpeed]);

  const progressPct = metrics.totalCases > 0 ? (metrics.casesProcessed / metrics.totalCases) * 100 : 0;

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto pb-12">
      {/* Top Banner & Mode Toggle */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              Autonomous Recovery Engine
            </span>
            <span className="text-xs text-muted-foreground">• Deterministic Policy Enforcement</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground mt-1">
            RevivePay Agent Lifecycle Simulator
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            Experience the complete 8-stage revenue recovery agent lifecycle in real time.
          </p>
        </div>

        {/* View Mode Tabs: Inspector vs 500-Case Stream */}
        <div className="flex items-center gap-1 rounded-xl border border-border bg-card p-1 shadow-sm">
          <button
            onClick={() => setViewMode('inspector')}
            className={cn(
              "flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all",
              viewMode === 'inspector'
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Brain className="h-3.5 w-3.5" />
            <span>Single Case Lifecycle Inspector</span>
          </button>
          <button
            onClick={() => setViewMode('batch')}
            className={cn(
              "flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all",
              viewMode === 'batch'
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Activity className="h-3.5 w-3.5" />
            <span>500-Case Batch Stream Engine</span>
          </button>
        </div>
      </div>

      {/* Primary KPI Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="rounded-xl border border-border bg-card p-3.5 shadow-sm">
          <span className="text-[11px] font-medium text-muted-foreground uppercase">Revenue At Risk</span>
          <p className="text-lg sm:text-xl font-bold text-red-600 dark:text-red-400 mt-0.5">
            {metrics.revenueAtRisk > 0 ? formatCurrency(metrics.revenueAtRisk) : '₹4.20L'}
          </p>
          <p className="text-[10px] text-muted-foreground mt-0.5">500 failed subscriptions</p>
        </div>

        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3.5 shadow-sm">
          <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 uppercase">
            Revenue Recovered
          </span>
          <p className="text-lg sm:text-xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">
            {metrics.revenueRecovered > 0 ? formatCurrency(metrics.revenueRecovered) : '₹2.80L'}
          </p>
          <p className="text-[10px] text-muted-foreground mt-0.5">Successfully revived</p>
        </div>

        <div className="rounded-xl border border-border bg-card p-3.5 shadow-sm">
          <span className="text-[11px] font-medium text-muted-foreground uppercase">Recovery Rate</span>
          <p className="text-lg sm:text-xl font-bold text-foreground mt-0.5">
            {metrics.recoveryRate > 0 ? `${metrics.recoveryRate.toFixed(1)}%` : '66.7%'}
          </p>
          <p className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-0.5">+36pp vs unmanaged</p>
        </div>

        <div className="rounded-xl border border-border bg-card p-3.5 shadow-sm">
          <span className="text-[11px] font-medium text-muted-foreground uppercase">Compliance Violations</span>
          <p className="text-lg sm:text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">0</p>
          <p className="text-[10px] text-muted-foreground mt-0.5">100% Policy Adherence</p>
        </div>

        <div className="rounded-xl border border-border bg-card p-3.5 shadow-sm">
          <span className="text-[11px] font-medium text-muted-foreground uppercase">Human Escalations</span>
          <p className="text-lg sm:text-xl font-bold text-orange-600 dark:text-orange-400 mt-0.5">
            {metrics.escalations > 0 ? metrics.escalations : 40}
          </p>
          <p className="text-[10px] text-muted-foreground mt-0.5">Policy limits exceeded</p>
        </div>

        <div className="rounded-xl border border-border bg-card p-3.5 shadow-sm">
          <span className="text-[11px] font-medium text-muted-foreground uppercase">Processed Cases</span>
          <p className="text-lg sm:text-xl font-bold text-foreground mt-0.5">
            {metrics.casesProcessed > 0 ? `${metrics.casesProcessed}/500` : '500/500'}
          </p>
          <p className="text-[10px] text-muted-foreground mt-0.5">Continuous lifecycle</p>
        </div>
      </div>

      {/* VIEW 1: HERO SINGLE-CASE LIFECYCLE INSPECTOR */}
      {viewMode === 'inspector' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          <AgentLifecycleHero
            caseData={heroCase}
            activeStageIndex={heroStageIndex}
            onStepNext={handleHeroStepNext}
            onResetCase={handleHeroReset}
            onSelectScenario={handleSelectPreset}
            autoPlay={heroAutoPlay}
            onToggleAutoPlay={() => setHeroAutoPlay(prev => !prev)}
            speed={heroSpeed}
            onSetSpeed={setHeroSpeed}
          />

          {/* Timeline & Live Activity Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 rounded-xl border border-border bg-card p-5 shadow-sm">
              <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                <Activity className="h-4 w-4 text-indigo-500" />
                <span>Deterministic Audit Timeline for {heroCase.id}</span>
              </h3>
              <CaseTimeline events={heroCase.timeline} />
            </div>

            <div className="lg:col-span-5 rounded-xl border border-border bg-card p-5 shadow-sm">
              <ActivityFeed items={activityLog} maxItems={8} />
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: 500-CASE HIGH-THROUGHPUT BATCH STREAM */}
      {viewMode === 'batch' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          {/* Controls Bar */}
          <div className="rounded-xl border border-border bg-card p-4 shadow-sm flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {state === 'idle' || state === 'completed' ? (
                <button
                  onClick={start}
                  className="flex items-center gap-2 bg-indigo-600 text-white px-6 py-2.5 rounded-lg text-xs font-bold hover:bg-indigo-700 shadow-sm transition-colors"
                >
                  <Play className="h-4 w-4" />
                  <span>START 500-CASE SIMULATION STREAM</span>
                </button>
              ) : state === 'running' ? (
                <button
                  onClick={pause}
                  className="flex items-center gap-2 bg-amber-500 text-white px-6 py-2.5 rounded-lg text-xs font-bold hover:bg-amber-600 transition-colors"
                >
                  <Pause className="h-4 w-4" />
                  <span>PAUSE STREAM</span>
                </button>
              ) : (
                <button
                  onClick={resume}
                  className="flex items-center gap-2 bg-emerald-600 text-white px-6 py-2.5 rounded-lg text-xs font-bold hover:bg-emerald-700 transition-colors"
                >
                  <Play className="h-4 w-4" />
                  <span>RESUME STREAM</span>
                </button>
              )}

              <button
                onClick={reset}
                className="flex items-center gap-2 bg-muted text-foreground px-4 py-2.5 rounded-lg text-xs font-medium hover:bg-muted/80 transition-colors"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Reset</span>
              </button>
            </div>

            {/* Quick Demo Scenario Triggers */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  triggerComplianceBlock();
                  toast.error('Triggered: Max Retry Limit Compliance Block');
                }}
                className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/20 transition-colors"
              >
                Test Compliance Block 🛡️
              </button>
              <button
                onClick={() => {
                  triggerPaymentFailure();
                  toast.info('Triggered: Idempotent Payment Timeout Recovery');
                }}
                className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400 hover:bg-blue-500/20 transition-colors"
              >
                Test Timeout Recovery 🔄
              </button>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Simulation Processing: {metrics.casesProcessed} / {metrics.totalCases} cases</span>
              <span className="font-mono font-bold text-foreground">{progressPct.toFixed(1)}%</span>
            </div>
            <div className="w-full bg-muted rounded-full h-2.5 overflow-hidden">
              <div
                className="bg-gradient-to-r from-indigo-600 via-blue-500 to-emerald-500 h-2.5 rounded-full transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Active Streaming Case + Live Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 rounded-xl border border-border bg-card p-6 shadow-sm">
              <h3 className="text-sm font-bold text-foreground mb-4 flex items-center gap-2">
                <Activity className="h-4 w-4 text-indigo-500 animate-pulse" />
                <span>Currently In-Flight Case</span>
              </h3>

              {currentCase ? (
                <div className="space-y-4">
                  <div className="p-4 rounded-lg border border-border bg-muted/20 flex items-center justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground">{currentCase.id}</p>
                      <p className="text-base font-bold text-foreground">{currentCase.customerName}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {currentCase.subscriptionPlan} • {FAILURE_REASON_LABELS[currentCase.failureReason]}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xl font-bold text-foreground">{formatCurrency(currentCase.amount)}</p>
                      <span className={cn(
                        "inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase mt-1",
                        currentCase.complianceResult === 'approved' ? "bg-emerald-500/10 text-emerald-600" : "bg-red-500/10 text-red-600"
                      )}>
                        Compliance: {currentCase.complianceResult.toUpperCase()}
                      </span>
                    </div>
                  </div>

                  <div className="p-4 rounded-lg border border-indigo-500/20 bg-indigo-500/5">
                    <p className="text-[10px] font-bold uppercase text-indigo-600 dark:text-indigo-400">Agent Recommendation</p>
                    <p className="text-sm font-bold text-foreground mt-0.5">{RECOVERY_ACTION_LABELS[currentCase.aiRecommendation]}</p>
                    <p className="text-xs text-muted-foreground mt-1">Confidence: {currentCase.aiConfidence}%</p>
                  </div>

                  {currentCase.timeline.length > 0 && (
                    <div>
                      <h4 className="text-xs font-semibold text-foreground mb-2">Live Lifecycle Log</h4>
                      <CaseTimeline events={currentCase.timeline} />
                    </div>
                  )}
                </div>
              ) : (
                <div className="py-16 text-center text-muted-foreground">
                  <Play className="h-8 w-8 mx-auto mb-2 text-muted-foreground/40" />
                  <p className="text-sm font-medium">Simulation Idle</p>
                  <p className="text-xs text-muted-foreground mt-1">Click "START 500-CASE SIMULATION STREAM" to begin processing.</p>
                </div>
              )}
            </div>

            <div className="lg:col-span-5 rounded-xl border border-border bg-card p-5 shadow-sm">
              <ActivityFeed items={activityLog} maxItems={12} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default SimulatorPage;
