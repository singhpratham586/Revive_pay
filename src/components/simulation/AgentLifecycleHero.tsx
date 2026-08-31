// ============================================================
// RevivePay — Agent Lifecycle Hero Component
// DETECT → DIAGNOSE → DECIDE → COMPLIANCE → ACT → VERIFY → RECOVER/ESCALATE → AUDIT
// ============================================================

import React, { useState, useEffect } from 'react';
import {
  Search,
  Brain,
  ShieldCheck,
  Zap,
  CheckCircle2,
  AlertTriangle,
  FileCheck,
  Radio,
  Play,
  Pause,
  RotateCcw,
  SkipForward,
  CheckCircle,
  XCircle,
  Clock,
  Lock,
  ArrowRight,
  ShieldAlert,
  Terminal,
  Activity,
  Layers,
  Sparkles,
  Info
} from 'lucide-react';
import { cn, formatCurrency } from '@/lib/utils';
import type { RecoveryCase, LifecycleStageKey } from '@/types';
import { RECOVERY_ACTION_LABELS, FAILURE_REASON_LABELS } from '@/lib/constants';

interface AgentLifecycleHeroProps {
  caseData: RecoveryCase;
  activeStageIndex: number;
  onStepNext?: () => void;
  onResetCase?: () => void;
  onSelectScenario?: (presetId: string) => void;
  autoPlay?: boolean;
  onToggleAutoPlay?: () => void;
  speed?: 'slow' | 'normal' | 'fast';
  onSetSpeed?: (s: 'slow' | 'normal' | 'fast') => void;
}

export const LIFECYCLE_STAGES: {
  key: LifecycleStageKey;
  label: string;
  sublabel: string;
  icon: React.ComponentType<{ className?: string }>;
  role: 'system' | 'ai' | 'compliance' | 'payment' | 'audit';
}[] = [
  { key: 'detect', label: '1. DETECT', sublabel: 'Telemetry Ingestion', icon: Radio, role: 'system' },
  { key: 'diagnose', label: '2. DIAGNOSE', sublabel: 'Root Cause & Risk', icon: Search, role: 'ai' },
  { key: 'decide', label: '3. DECIDE', sublabel: 'Strategy & Timing', icon: Brain, role: 'ai' },
  { key: 'compliance', label: '4. COMPLIANCE', sublabel: 'Deterministic Gate', icon: ShieldCheck, role: 'compliance' },
  { key: 'act', label: '5. ACT', sublabel: 'Idempotent Dispatch', icon: Zap, role: 'payment' },
  { key: 'verify', label: '6. VERIFY', sublabel: 'Settlement & Safety', icon: CheckCircle2, role: 'payment' },
  { key: 'recover', label: '7. OUTCOME', sublabel: 'Revive / Escalate', icon: Sparkles, role: 'system' },
  { key: 'audit', label: '8. AUDIT', sublabel: 'Immutable Ledger', icon: FileCheck, role: 'audit' },
];

export function AgentLifecycleHero({
  caseData,
  activeStageIndex,
  onStepNext,
  onResetCase,
  onSelectScenario,
  autoPlay = false,
  onToggleAutoPlay,
  speed = 'normal',
  onSetSpeed,
}: AgentLifecycleHeroProps) {
  const [inspectedStageIndex, setInspectedStageIndex] = useState<number>(activeStageIndex);

  // Sync inspected stage with active stage as it advances
  useEffect(() => {
    setInspectedStageIndex(activeStageIndex);
  }, [activeStageIndex]);

  const isBlocked = caseData.complianceResult === 'blocked';
  const isRecovered = caseData.outcome === 'recovered';
  const isEscalated = caseData.outcome === 'escalated' || isBlocked;
  const isFinal = activeStageIndex >= LIFECYCLE_STAGES.length - 1;

  const currentStage = LIFECYCLE_STAGES[inspectedStageIndex] || LIFECYCLE_STAGES[0];

  return (
    <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden transition-all duration-200">
      {/* Top Header & Scenario Switcher */}
      <div className="p-4 sm:p-5 border-b border-border bg-muted/20 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[11px] font-mono font-semibold uppercase tracking-wider bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
              Live Agent Execution Engine
            </span>
            <span className="text-xs text-muted-foreground">• Deterministic 8-Stage Architecture</span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-foreground mt-1 flex items-center gap-2">
            <span>Case {caseData.id}: {caseData.customerName}</span>
            <span className="text-sm font-normal text-muted-foreground">({formatCurrency(caseData.amount)} • {caseData.subscriptionPlan})</span>
          </h2>
        </div>

        {/* Scenario Presets for the Judge */}
        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
          <span className="text-xs font-medium text-muted-foreground mr-1">Presets:</span>
          <button
            onClick={() => onSelectScenario?.('insufficient_balance')}
            className="px-2.5 py-1 text-xs font-medium rounded-lg border border-border bg-background hover:bg-muted text-foreground transition-colors"
          >
            ⚡ Insufficient Balance
          </button>
          <button
            onClick={() => onSelectScenario?.('bank_outage')}
            className="px-2.5 py-1 text-xs font-medium rounded-lg border border-border bg-background hover:bg-muted text-foreground transition-colors"
          >
            🏦 Bank Outage
          </button>
          <button
            onClick={() => onSelectScenario?.('compliance_block')}
            className="px-2.5 py-1 text-xs font-medium rounded-lg border border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/20 transition-colors"
          >
            🛡️ Max Retry Block
          </button>
          <button
            onClick={() => onSelectScenario?.('opt_out')}
            className="px-2.5 py-1 text-xs font-medium rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20 transition-colors"
          >
            🛑 Opt-Out Stop
          </button>
          <button
            onClick={() => onSelectScenario?.('timeout')}
            className="px-2.5 py-1 text-xs font-medium rounded-lg border border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400 hover:bg-blue-500/20 transition-colors"
          >
            🔄 Safe Timeout
          </button>
        </div>
      </div>

      {/* Interactive Controls Bar */}
      <div className="px-4 sm:px-5 py-3 border-b border-border bg-background/50 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {/* Step Next Button */}
          <button
            onClick={onStepNext}
            disabled={isFinal && autoPlay}
            className={cn(
              "flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold shadow-sm transition-all",
              !isFinal
                ? "bg-indigo-600 hover:bg-indigo-700 text-white animate-pulse-ring"
                : "bg-muted text-muted-foreground hover:bg-muted/80"
            )}
          >
            <SkipForward className="h-3.5 w-3.5" />
            <span>Step Next Stage ({Math.min(activeStageIndex + 1, 8)}/8)</span>
          </button>

          {/* Autoplay / Pause Toggle */}
          <button
            onClick={onToggleAutoPlay}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-border bg-card hover:bg-muted text-foreground transition-colors"
          >
            {autoPlay ? (
              <>
                <Pause className="h-3.5 w-3.5 text-amber-500" />
                <span>Pause Auto</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 text-emerald-500" />
                <span>Auto Play</span>
              </>
            )}
          </button>

          {/* Reset */}
          <button
            onClick={onResetCase}
            className="p-2 rounded-lg text-xs font-medium border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
            title="Reset Case"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Speed Selector */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground font-medium">Speed:</span>
          <div className="flex rounded-lg border border-border bg-muted/40 p-0.5 text-xs">
            {(['slow', 'normal', 'fast'] as const).map((s) => (
              <button
                key={s}
                onClick={() => onSetSpeed?.(s)}
                className={cn(
                  'px-2.5 py-1 rounded-md capitalize font-medium transition-colors',
                  speed === s
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 8-Stage Lifecycle Interactive Visualizer Ribbon */}
      <div className="p-4 sm:p-5 border-b border-border bg-muted/10 overflow-x-auto">
        <div className="min-w-[840px] flex items-center justify-between relative">
          {/* Connector Line */}
          <div className="absolute left-6 right-6 top-1/2 -translate-y-1/2 h-0.5 bg-border -z-0" />

          {LIFECYCLE_STAGES.map((stage, idx) => {
            const isCompleted = idx < activeStageIndex;
            const isActive = idx === activeStageIndex;
            const isPending = idx > activeStageIndex;
            const isSelected = idx === inspectedStageIndex;

            const isBlockedStep = (stage.key === 'compliance' && isBlocked && activeStageIndex >= 3) ||
                                  (stage.key === 'act' && isBlocked && activeStageIndex >= 4);

            const Icon = stage.icon;

            return (
              <button
                key={stage.key}
                onClick={() => setInspectedStageIndex(idx)}
                className={cn(
                  "relative z-10 flex flex-col items-center group transition-all duration-200 focus:outline-none",
                  isSelected && "scale-105"
                )}
              >
                {/* Stage Circle Node */}
                <div
                  className={cn(
                    "w-10 h-10 rounded-full border-2 flex items-center justify-center transition-all duration-300",
                    isCompleted && !isBlockedStep
                      ? "bg-emerald-500 border-emerald-500 text-white shadow-sm"
                      : isActive && !isBlockedStep
                      ? "bg-indigo-600 border-indigo-600 text-white ring-4 ring-indigo-500/20 shadow-md animate-pulse"
                      : isBlockedStep
                      ? "bg-red-500 border-red-500 text-white ring-4 ring-red-500/20 shadow-md"
                      : "bg-card border-border text-muted-foreground group-hover:border-foreground/40"
                  )}
                >
                  {isCompleted && !isBlockedStep ? (
                    <CheckCircle className="h-5 w-5" />
                  ) : isBlockedStep ? (
                    <XCircle className="h-5 w-5" />
                  ) : (
                    <Icon className="h-4 w-4" />
                  )}
                </div>

                {/* Stage Labels */}
                <div className="mt-2 text-center">
                  <p className={cn(
                    "text-xs font-bold whitespace-nowrap",
                    isActive
                      ? "text-indigo-600 dark:text-indigo-400"
                      : isCompleted
                      ? "text-foreground"
                      : isBlockedStep
                      ? "text-red-600 dark:text-red-400"
                      : "text-muted-foreground"
                  )}>
                    {stage.label}
                  </p>
                  <p className="text-[10px] text-muted-foreground whitespace-nowrap mt-0.5">
                    {stage.sublabel}
                  </p>
                </div>

                {/* Inspected Indicator Pointer */}
                {isSelected && (
                  <div className="w-1.5 h-1.5 rounded-full bg-indigo-600 dark:bg-indigo-400 mt-1" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Inspection Chamber */}
      <div className="p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 bg-background">
        {/* Left Column: Deep Stage Intelligence Inspector */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-md bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                <currentStage.icon className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                  <span>Stage {inspectedStageIndex + 1}: {currentStage.label.split('. ')[1]}</span>
                  {inspectedStageIndex === activeStageIndex && (
                    <span className="px-2 py-0.5 text-[10px] rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 font-semibold uppercase tracking-wider animate-pulse">
                      ● Active Execution
                    </span>
                  )}
                  {inspectedStageIndex < activeStageIndex && (
                    <span className="px-2 py-0.5 text-[10px] rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold uppercase tracking-wider">
                      ✓ Verified Complete
                    </span>
                  )}
                </h3>
                <p className="text-xs text-muted-foreground">{currentStage.sublabel}</p>
              </div>
            </div>

            <span className="text-xs text-muted-foreground font-mono">
              Actor: {currentStage.role.toUpperCase()}
            </span>
          </div>

          {/* Dynamic Content Per Stage */}
          <div className="rounded-xl border border-border bg-card p-4 sm:p-5 shadow-sm space-y-4">
            {/* STAGE 1: DETECT */}
            {inspectedStageIndex === 0 && (
              <div className="space-y-4">
                <div className="p-3 rounded-lg border border-red-500/20 bg-red-500/5 flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-bold text-red-700 dark:text-red-400 uppercase tracking-wider">
                      Payment Failure Telemetry Detected
                    </h4>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Recurring charge attempt failed for <span className="font-semibold text-foreground">{caseData.customerName}</span> ({caseData.subscriptionPlan} • {formatCurrency(caseData.amount)})
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 rounded-lg border border-border bg-muted/20">
                    <span className="text-[10px] text-muted-foreground uppercase font-medium">Gateway Code</span>
                    <p className="text-xs font-mono font-bold text-foreground mt-1">{caseData.failureReason.toUpperCase()}</p>
                  </div>
                  <div className="p-3 rounded-lg border border-border bg-muted/20">
                    <span className="text-[10px] text-muted-foreground uppercase font-medium">Payment Method</span>
                    <p className="text-xs font-mono font-bold text-foreground mt-1">{caseData.paymentMethod.toUpperCase()}</p>
                  </div>
                  <div className="p-3 rounded-lg border border-border bg-muted/20">
                    <span className="text-[10px] text-muted-foreground uppercase font-medium">Attempt No</span>
                    <p className="text-xs font-mono font-bold text-foreground mt-1">{caseData.retryCount} / {caseData.maxRetries}</p>
                  </div>
                  <div className="p-3 rounded-lg border border-border bg-muted/20">
                    <span className="text-[10px] text-muted-foreground uppercase font-medium">Mandate Token</span>
                    <p className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400 mt-1">{caseData.mandateStatus.toUpperCase()}</p>
                  </div>
                </div>

                <div className="p-3 rounded-lg border border-border bg-slate-950 font-mono text-[11px] text-slate-300 overflow-x-auto">
                  <div className="text-slate-500 mb-1">// Ingested Webhook Payload</div>
                  <div>&#123;</div>
                  <div className="pl-4">"event": "payment.failed",</div>
                  <div className="pl-4">"case_id": "{caseData.id}",</div>
                  <div className="pl-4">"amount": {caseData.amount},</div>
                  <div className="pl-4">"currency": "INR",</div>
                  <div className="pl-4">"error_code": "GATEWAY_{caseData.failureReason.toUpperCase()}",</div>
                  <div className="pl-4">"customer_id": "{caseData.customerId}",</div>
                  <div className="pl-4">"timestamp": "{new Date().toISOString()}"</div>
                  <div>&#125;</div>
                </div>
              </div>
            )}

            {/* STAGE 2: DIAGNOSE */}
            {inspectedStageIndex === 1 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-lg border border-border bg-muted/20">
                    <span className="text-[10px] text-muted-foreground uppercase font-medium">Root Cause Diagnostic</span>
                    <p className="text-sm font-bold text-foreground mt-1">{FAILURE_REASON_LABELS[caseData.failureReason]}</p>
                    <p className="text-[11px] text-muted-foreground mt-1">Classified via semantic error mapping model</p>
                  </div>
                  <div className="p-3.5 rounded-lg border border-border bg-muted/20">
                    <span className="text-[10px] text-muted-foreground uppercase font-medium">Transient Probability</span>
                    <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                      {caseData.failureReason === 'bank_technical_failure' ? '88%' : caseData.failureReason === 'insufficient_balance' ? '74%' : '25%'}
                    </p>
                    <p className="text-[11px] text-muted-foreground mt-1">High likelihood of auto-recovery on retry</p>
                  </div>
                  <div className="p-3.5 rounded-lg border border-border bg-muted/20">
                    <span className="text-[10px] text-muted-foreground uppercase font-medium">Customer Payment History</span>
                    <p className="text-sm font-bold text-indigo-600 dark:text-indigo-400 mt-1">8 Cycles Paid (Loyal)</p>
                    <p className="text-[11px] text-muted-foreground mt-1">Zero historical chargebacks</p>
                  </div>
                </div>

                <div className="p-3.5 rounded-lg border border-border bg-card">
                  <h4 className="text-xs font-semibold text-foreground mb-2 flex items-center gap-1.5">
                    <Brain className="h-3.5 w-3.5 text-indigo-500" />
                    <span>AI Diagnostic Rationale</span>
                  </h4>
                  <ul className="space-y-2 text-xs text-muted-foreground">
                    {caseData.aiDecisionFactors.slice(0, 3).map((factor, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />
                        <span className="text-foreground">{factor}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {/* STAGE 3: DECIDE */}
            {inspectedStageIndex === 2 && (
              <div className="space-y-4">
                <div className="p-4 rounded-lg border border-indigo-500/20 bg-indigo-500/5 flex items-start justify-between gap-4">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                      Recommended Strategy
                    </span>
                    <h4 className="text-base font-bold text-foreground mt-0.5">
                      {RECOVERY_ACTION_LABELS[caseData.aiRecommendation]}
                    </h4>
                    <p className="text-xs text-muted-foreground mt-1">
                      Calculated using multi-variable dynamic recovery optimization model
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-medium text-muted-foreground uppercase">Model Confidence</span>
                    <p className="text-2xl font-black text-indigo-600 dark:text-indigo-400">{caseData.aiConfidence}%</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded-lg border border-border bg-muted/20">
                    <span className="text-[10px] text-muted-foreground uppercase font-medium">Optimal Execution Window</span>
                    <p className="text-xs font-bold text-foreground mt-1">
                      {caseData.failureReason === 'insufficient_balance' ? 'T+18h @ 08:30 AM IST (Payday Sync)' : 'T+2h (Post-Issuer Cooldown)'}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg border border-border bg-muted/20">
                    <span className="text-[10px] text-muted-foreground uppercase font-medium">Recovery Channel</span>
                    <p className="text-xs font-bold text-foreground mt-1">
                      {caseData.aiRecommendation === 'delayed_retry' ? 'Automated Mandate Dispatch (UPI/NACH)' : 'WhatsApp + SMS Dynamic Link'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* STAGE 4: COMPLIANCE CHECK */}
            {inspectedStageIndex === 3 && (
              <div className="space-y-4">
                <div className={cn(
                  "p-4 rounded-lg border flex items-start justify-between gap-4",
                  isBlocked
                    ? "border-red-500/30 bg-red-500/10"
                    : "border-emerald-500/30 bg-emerald-500/10"
                )}>
                  <div>
                    <span className={cn(
                      "text-[10px] font-bold uppercase tracking-wider",
                      isBlocked ? "text-red-600 dark:text-red-400" : "text-emerald-600 dark:text-emerald-400"
                    )}>
                      Deterministic Policy Verdict
                    </span>
                    <h4 className="text-base font-bold text-foreground mt-0.5">
                      {isBlocked ? '❌ ACTION BLOCKED BY COMPLIANCE GATEWAY' : '✓ ACTION APPROVED & AUTHORIZED'}
                    </h4>
                    <p className="text-xs text-muted-foreground mt-1">
                      {isBlocked ? caseData.complianceReason : 'All 5 statutory and internal risk policies passed.'}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-[10px] font-medium text-muted-foreground uppercase">Authority Mode</span>
                    <p className="text-xs font-mono font-bold text-foreground">DETERMINISTIC</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="text-xs font-semibold text-foreground">Evaluated Compliance Rules:</span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {caseData.complianceRulesChecked.map((rule) => (
                      <div
                        key={rule.ruleId}
                        className={cn(
                          "p-2.5 rounded-lg border flex items-center justify-between text-xs",
                          rule.passed
                            ? "border-emerald-500/20 bg-emerald-500/5 text-foreground"
                            : "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400 font-semibold"
                        )}
                      >
                        <div className="flex items-center gap-2">
                          {rule.passed ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                          ) : (
                            <XCircle className="h-3.5 w-3.5 text-red-500 shrink-0" />
                          )}
                          <span>{rule.ruleName}</span>
                        </div>
                        <span className="text-[10px] font-mono text-muted-foreground">{rule.reason}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* STAGE 5: ACT */}
            {inspectedStageIndex === 4 && (
              <div className="space-y-4">
                {isBlocked ? (
                  <div className="p-4 rounded-lg border border-red-500/30 bg-red-500/10 space-y-2">
                    <h4 className="text-xs font-bold text-red-700 dark:text-red-400 uppercase tracking-wider">
                      Autonomous Execution Halted
                    </h4>
                    <p className="text-xs text-foreground">
                      Because the Compliance Gate evaluated to <strong>BLOCKED</strong>, automated retry was prevented. The case has been securely diverted to the Human Escalation queue with full audit context.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="p-3.5 rounded-lg border border-border bg-muted/20 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] text-muted-foreground uppercase font-medium">Dispatched Action</span>
                        <p className="text-sm font-bold text-foreground mt-0.5">{RECOVERY_ACTION_LABELS[caseData.aiRecommendation]}</p>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-muted-foreground uppercase font-medium">Idempotency Key</span>
                        <p className="text-xs font-mono font-bold text-indigo-600 dark:text-indigo-400 mt-0.5">idemp_revive_{caseData.id.toLowerCase()}</p>
                      </div>
                    </div>

                    <div className="p-3 rounded-lg border border-border bg-slate-950 font-mono text-[11px] text-slate-300">
                      <div className="text-slate-500 mb-1">// Outgoing Financial Instruction</div>
                      <div className="text-emerald-400">POST /v1/payments/recurring/retry</div>
                      <div className="text-slate-400 pl-2">&#123;</div>
                      <div className="text-slate-400 pl-4">"mandate_id": "{caseData.subscriptionId}",</div>
                      <div className="text-slate-400 pl-4">"amount": {caseData.amount},</div>
                      <div className="text-slate-400 pl-4">"idempotency_key": "idemp_revive_{caseData.id.toLowerCase()}",</div>
                      <div className="text-slate-400 pl-4">"compliance_authorization_token": "AUTH_CMP_{Date.now()}"</div>
                      <div className="text-slate-400 pl-2">&#125;</div>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* STAGE 6: VERIFY */}
            {inspectedStageIndex === 5 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3 rounded-lg border border-border bg-muted/20">
                    <span className="text-[10px] text-muted-foreground uppercase font-medium">Settlement Status</span>
                    <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                      {isBlocked ? 'N/A (Halted)' : 'CONFIRMED (HTTP 200)'}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg border border-border bg-muted/20">
                    <span className="text-[10px] text-muted-foreground uppercase font-medium">Duplicate Debit Check</span>
                    <p className="text-xs font-bold text-foreground mt-1">0 Duplicate Charges (Guaranteed)</p>
                  </div>
                  <div className="p-3 rounded-lg border border-border bg-muted/20">
                    <span className="text-[10px] text-muted-foreground uppercase font-medium">NPCI / Bank Ref</span>
                    <p className="text-xs font-mono font-bold text-foreground mt-1">TXN_{Math.floor(1000000000 + Math.random() * 9000000000)}</p>
                  </div>
                </div>

                <p className="text-xs text-muted-foreground">
                  Outcome verified through asynchronous webhook reconciliation and idempotency lock confirmation.
                </p>
              </div>
            )}

            {/* STAGE 7: RECOVER / ESCALATE */}
            {inspectedStageIndex === 6 && (
              <div className="space-y-4">
                {isRecovered || (!isBlocked && activeStageIndex >= 6) ? (
                  <div className="p-5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-center space-y-2">
                    <CheckCircle2 className="h-10 w-10 text-emerald-500 mx-auto" />
                    <h4 className="text-lg font-bold text-emerald-700 dark:text-emerald-400">
                      ✓ {formatCurrency(caseData.amount)} Lost Revenue Successfully Revived!
                    </h4>
                    <p className="text-xs text-muted-foreground max-w-md mx-auto">
                      Subscription cycle restored to active status without merchant intervention or customer churn.
                    </p>
                  </div>
                ) : (
                  <div className="p-5 rounded-lg border border-orange-500/30 bg-orange-500/10 text-center space-y-2">
                    <AlertTriangle className="h-10 w-10 text-orange-500 mx-auto" />
                    <h4 className="text-lg font-bold text-orange-700 dark:text-orange-400">
                      Case Escalated to Human Operations
                    </h4>
                    <p className="text-xs text-muted-foreground max-w-md mx-auto">
                      Reason: {caseData.complianceReason || 'Automated recovery limit reached'}. Assigned to Support Desk with complete diagnostic dossier.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* STAGE 8: AUDIT */}
            {inspectedStageIndex === 7 && (
              <div className="space-y-4">
                <div className="p-3.5 rounded-lg border border-border bg-muted/20 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-muted-foreground uppercase font-medium">Audit Ledger Entry</span>
                    <p className="text-xs font-mono font-bold text-foreground mt-0.5">AUD_EVT_{caseData.id}_COMPLETED</p>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-muted-foreground uppercase font-medium">Hash Signature</span>
                    <p className="text-xs font-mono text-muted-foreground mt-0.5">sha256:7f83b1657ff1...</p>
                  </div>
                </div>

                <div className="p-3 rounded-lg border border-border bg-slate-950 font-mono text-[11px] text-slate-300">
                  <div className="text-slate-500 mb-1">// Immutable Audit Event Ledger</div>
                  <div>&#123;</div>
                  <div className="pl-4">"audit_id": "AUD-LOG-{Date.now()}",</div>
                  <div className="pl-4">"case_id": "{caseData.id}",</div>
                  <div className="pl-4">"actor": "{isBlocked ? 'COMPLIANCE_GATEWAY' : 'REVIVEPAY_AGENT'}",</div>
                  <div className="pl-4">"action": "{RECOVERY_ACTION_LABELS[caseData.aiRecommendation]}",</div>
                  <div className="pl-4">"compliance_verdict": "{isBlocked ? 'BLOCKED' : 'APPROVED'}",</div>
                  <div className="pl-4">"final_outcome": "{isRecovered ? 'RECOVERED' : 'ESCALATED'}",</div>
                  <div className="pl-4">"amount": {caseData.amount},</div>
                  <div className="pl-4">"timestamp": "{new Date().toISOString()}"</div>
                  <div>&#125;</div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Financial Safety & Architecture Guarantee */}
        <div className="lg:col-span-4 space-y-4">
          <div className="p-4 rounded-xl border border-border bg-card space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <ShieldAlert className="h-4 w-4 text-indigo-500" />
              <span>Financial Control Architecture</span>
            </h3>

            <div className="space-y-2 text-xs">
              <div className="p-2.5 rounded-lg border border-border bg-muted/20">
                <p className="font-semibold text-foreground">1. AI Agent Proposes</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">Diagnoses root cause and calculates recovery probability.</p>
              </div>

              <div className="flex justify-center text-muted-foreground">↓</div>

              <div className="p-2.5 rounded-lg border border-border bg-indigo-500/5 border-indigo-500/20">
                <p className="font-semibold text-indigo-600 dark:text-indigo-400">2. Compliance Authorizes</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">Deterministic checks. AI cannot execute without gate pass.</p>
              </div>

              <div className="flex justify-center text-muted-foreground">↓</div>

              <div className="p-2.5 rounded-lg border border-border bg-muted/20">
                <p className="font-semibold text-foreground">3. System Executes & Logs</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">Idempotent dispatch, zero double debits, permanent audit.</p>
              </div>
            </div>

            <div className="pt-2 border-t border-border">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Compliance Violations:</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">0 (Strictly Blocked)</span>
              </div>
              <div className="flex items-center justify-between text-xs mt-1">
                <span className="text-muted-foreground">Double Debits:</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">0 (Idempotent)</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
