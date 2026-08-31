// ============================================================
// RevivePay — Overview Page (Primary Screen)
// ============================================================

import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle, TrendingUp, Target, ShieldCheck,
  Activity, UserCheck, Play, ArrowRight, Brain, Zap,
  CheckCircle2, FileCheck, Radio, Search, Sparkles
} from 'lucide-react';
import { generateMockData } from '@/data/mockData';
import { KpiCard } from '@/components/shared/KpiCard';
import { RecoveryFunnel, DEFAULT_FUNNEL_STAGES } from '@/components/dashboard/RecoveryFunnel';
import { RevenueChart } from '@/components/dashboard/RevenueChart';
import { FailureBreakdown } from '@/components/dashboard/FailureBreakdown';
import { ActivityFeed } from '@/components/dashboard/ActivityFeed';
import { AgentHealthPanel } from '@/components/dashboard/AgentHealthPanel';
import { RecoveryActionEffectiveness } from '@/components/dashboard/RecoveryActionEffectiveness';
import { cn } from '@/lib/utils';

const LIFECYCLE_SUMMARY = [
  { label: 'DETECT', sub: 'Webhook Telemetry', icon: Radio },
  { label: 'DIAGNOSE', sub: 'Root Cause & Risk', icon: Search },
  { label: 'DECIDE', sub: 'Recovery Strategy', icon: Brain },
  { label: 'COMPLIANCE', sub: 'Deterministic Gate', icon: ShieldCheck, highlight: true },
  { label: 'ACT', sub: 'Idempotent Dispatch', icon: Zap },
  { label: 'VERIFY', sub: 'Settlement Check', icon: CheckCircle2 },
  { label: 'RECOVER', sub: 'Revived / Escalated', icon: Sparkles },
  { label: 'AUDIT', sub: 'Immutable Ledger', icon: FileCheck },
];

export function OverviewPage() {
  const [dateFilter, setDateFilter] = useState('30 Days');
  const mockData = useMemo(() => generateMockData(), []);

  return (
    <div className="flex flex-col gap-6 w-full pb-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              AI Autonomous Agent Live
            </span>
            <span className="text-xs text-muted-foreground">• Deterministic Policy Control</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground mt-1">Revenue Recovery Overview</h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">AI-powered recovery across recurring payments & mandates</p>
        </div>
        <div className="flex bg-muted rounded-lg p-0.5 border border-border">
          {['Today', '7 Days', '30 Days', '90 Days'].map(filter => (
            <button
              key={filter}
              onClick={() => setDateFilter(filter)}
              className={cn(
                'px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors',
                dateFilter === filter
                  ? 'bg-card text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 sm:gap-4">
        <KpiCard
          title="Revenue At Risk"
          value="₹4.20L"
          description="Failed recurring payments"
          icon={AlertTriangle}
          variant="warning"
          trend="up"
          trendValue="+12%"
          comparison="vs last period"
        />
        <KpiCard
          title="Revenue Recovered"
          value="₹2.80L"
          description="Revived by RevivePay"
          icon={TrendingUp}
          variant="success"
          trend="up"
          trendValue="+24%"
          comparison="vs last period"
          className="ring-2 ring-emerald-500/30"
        />
        <KpiCard
          title="Recovery Rate"
          value="66.7%"
          description="Recovered / at risk"
          icon={Target}
          trend="up"
          trendValue="+8pp"
        />
        <KpiCard
          title="Compliance Violations"
          value="0"
          description="Unsafe actions blocked"
          icon={ShieldCheck}
          variant="success"
        />
        <KpiCard
          title="Active Recovery Cases"
          value="500"
          description="Cases in AI pipeline"
          icon={Activity}
        />
        <KpiCard
          title="Human Escalations"
          value="40"
          description="Policy limits exceeded"
          icon={UserCheck}
        />
      </div>

      {/* HERO BANNER: 8-STAGE AGENT LIFECYCLE PIPELINE */}
      <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-4 sm:p-5 shadow-sm">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 mb-4 pb-3 border-b border-indigo-500/10">
          <div>
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Core Agentic Architecture
            </span>
            <h3 className="text-base font-bold text-foreground mt-0.5">
              The 8-Stage Autonomous Recovery Lifecycle
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              AI proposes recovery strategies, the Deterministic Compliance Engine authorizes them, and idempotent actions execute safely.
            </p>
          </div>
          <Link
            to="/simulator"
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition-all shrink-0"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>Launch Live Agent Simulation</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* 8 Stages Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
          {LIFECYCLE_SUMMARY.map((stage, idx) => {
            const Icon = stage.icon;
            return (
              <Link
                key={stage.label}
                to="/simulator"
                className={cn(
                  "p-2.5 rounded-lg border text-center transition-all hover:scale-105 group",
                  stage.highlight
                    ? "border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20"
                    : "border-border bg-card/60 hover:bg-card"
                )}
              >
                <div className={cn(
                  "w-7 h-7 mx-auto rounded-full flex items-center justify-center mb-1.5",
                  stage.highlight
                    ? "bg-emerald-500 text-white"
                    : "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 group-hover:bg-indigo-600 group-hover:text-white"
                )}>
                  <Icon className="h-3.5 w-3.5" />
                </div>
                <p className="text-[11px] font-bold text-foreground">{idx + 1}. {stage.label}</p>
                <p className="text-[9px] text-muted-foreground truncate">{stage.sub}</p>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Revenue Chart + Recovery Funnel */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-card p-5 rounded-xl border border-border shadow-sm">
          <RevenueChart data={mockData.revenueChartData} />
        </div>
        <div className="bg-card p-5 rounded-xl border border-border shadow-sm">
          <h3 className="text-sm font-semibold text-foreground mb-1">Recovery Funnel</h3>
          <p className="text-xs text-muted-foreground mb-4">Payment recovery pipeline</p>
          <RecoveryFunnel stages={DEFAULT_FUNNEL_STAGES} />
        </div>
      </div>

      {/* Failure Breakdown + Recovery Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-card p-5 rounded-xl border border-border shadow-sm">
          <FailureBreakdown data={mockData.failureBreakdown} />
        </div>
        <div className="bg-card p-5 rounded-xl border border-border shadow-sm">
          <RecoveryActionEffectiveness data={mockData.recoveryActionData} />
        </div>
      </div>

      {/* Activity Feed + Agent Health */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-card p-5 rounded-xl border border-border shadow-sm lg:col-span-2">
          <ActivityFeed items={mockData.activityFeed} maxItems={10} />
        </div>
        <div className="bg-card p-5 rounded-xl border border-border shadow-sm">
          <AgentHealthPanel items={mockData.agentHealth} casesProcessing={127} />
        </div>
      </div>
    </div>
  );
}

export default OverviewPage;
