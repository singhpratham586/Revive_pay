// ============================================================
// RevivePay — Overview Page (FinTech High-End Redesign)
// ============================================================

import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle, TrendingUp, Target, ShieldCheck,
  Activity, UserCheck, Play, ArrowRight, Brain, Zap,
  CheckCircle2, FileCheck, Radio, Search, Sparkles,
  ArrowUpRight, ShieldAlert
} from 'lucide-react';
import { generateMockData } from '@/data/mockData';
import { dataSource } from '@/services/data-source/dataSource';
import { useDataSource } from '@/hooks/useDataSource';
import { DashboardOverviewData } from '@/services/data-source/types';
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
  { label: 'RECOVER', sub: 'Revived / Settled', icon: Sparkles },
  { label: 'AUDIT', sub: 'Immutable Ledger', icon: FileCheck },
];

export function OverviewPage() {
  const { mode, isLive } = useDataSource();
  const [dateFilter, setDateFilter] = useState('30 Days');
  const [dashboardData, setDashboardData] = useState<DashboardOverviewData | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const mockData = useMemo(() => generateMockData(), []);

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);

    dataSource.getDashboardOverview().then((data) => {
      if (isMounted) {
        setDashboardData(data);
        setIsLoading(false);
      }
    }).catch(() => {
      if (isMounted) setIsLoading(false);
    });

    return () => {
      isMounted = false;
    };
  }, [mode]);

  const activeData = dashboardData || {
    revenueAtRiskFormatted: '₹4.20L',
    revenueRecoveredFormatted: '₹2.80L',
    recoveryRate: 66.7,
    complianceViolations: 0,
    activeRecoveryCases: 500,
    humanEscalations: 40,
    revenueChartData: mockData.revenueChartData,
    failureBreakdown: mockData.failureBreakdown,
    recoveryActionData: mockData.recoveryActionData,
    activityFeed: mockData.activityFeed,
    agentHealth: mockData.agentHealth,
  };

  return (
    <div className="flex flex-col gap-8 w-full pb-10">
      {/* Top Executive Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <span className={cn(
              "px-2.5 py-0.5 rounded-full text-[11px] font-semibold border flex items-center gap-1.5",
              isLive
                ? "bg-primary/10 text-primary border-primary/25"
                : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25"
            )}>
              <span className="h-1.5 w-1.5 rounded-full bg-current animate-pulse" />
              {isLive ? 'Live API Telemetry' : 'Simulator Mode Active'}
            </span>
            <span className="text-xs text-muted-foreground font-medium">Deterministic Policy Guardrail Enforced</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground font-sans">
            Revenue Recovery Overview
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            Autonomous protection & recurring payment recovery engine for Indian SaaS mandates
          </p>
        </div>

        {/* Segmented Date Range Filter */}
        <div className="flex bg-muted/70 rounded-xl p-1 border border-border/80 shadow-sm">
          {['Today', '7 Days', '30 Days', '90 Days'].map(filter => (
            <button
              key={filter}
              onClick={() => setDateFilter(filter)}
              className={cn(
                'px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all',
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

      {/* Modern Fintech Spotlight KPI Board */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <KpiCard
          title="Revenue Recovered"
          value={activeData.revenueRecoveredFormatted}
          description="Autonomous net settlement"
          icon={TrendingUp}
          variant="success"
          trend="up"
          trendValue="+24.0%"
          comparison="vs prior cohort"
          className="xl:col-span-2 border-emerald-500/30 bg-gradient-to-br from-card via-card to-emerald-500/[0.04]"
        />
        <KpiCard
          title="Revenue At Risk"
          value={activeData.revenueAtRiskFormatted}
          description="Initial failed debits"
          icon={AlertTriangle}
          variant="warning"
          trend="up"
          trendValue="+12%"
          comparison="vs last period"
        />
        <KpiCard
          title="Recovery Yield"
          value={`${activeData.recoveryRate}%`}
          description="Recovered / at risk"
          icon={Target}
          trend="up"
          trendValue="+8pp lift"
        />
        <KpiCard
          title="Violations Blocked"
          value={String(activeData.complianceViolations)}
          description="Zero unapproved debits"
          icon={ShieldCheck}
          variant="success"
        />
        <KpiCard
          title="Active Cases"
          value={String(activeData.activeRecoveryCases)}
          description="In policy evaluation"
          icon={Activity}
        />
      </div>

      {/* 8-STAGE AUTONOMOUS PIPELINE STREAM */}
      <div className="rounded-2xl border border-primary/20 bg-card p-6 shadow-[0_1px_3px_0_rgba(0,0,0,0.02)] relative overflow-hidden">
        {/* Subtle atmospheric glow */}
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-primary/5 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6 pb-4 border-b border-border/70">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-primary/10 text-primary">
                CORE FINANCIAL INVARIANT
              </span>
              <span className="text-xs text-muted-foreground">• AI Recommends. Policy Guard Enforces.</span>
            </div>
            <h3 className="text-lg font-bold text-foreground mt-1 tracking-tight">
              The 8-Stage Autonomous Recovery Pipeline
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5 max-w-2xl">
              Every failed debit flows through deterministic statutory policy checks before any financial action or retry is dispatched.
            </p>
          </div>
          <Link
            to="/simulator"
            className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-bold shadow-md shadow-primary/20 transition-all hover:scale-[1.02] shrink-0"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>Launch Live Agent Simulator</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* 8 Stages Connected Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          {LIFECYCLE_SUMMARY.map((stage, idx) => {
            const Icon = stage.icon;
            return (
              <Link
                key={stage.label}
                to="/simulator"
                className={cn(
                  "p-3 rounded-xl border text-center transition-all duration-200 hover:-translate-y-0.5 group flex flex-col items-center justify-between min-h-[110px]",
                  stage.highlight
                    ? "border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/15"
                    : "border-border/80 bg-muted/20 hover:bg-muted/50"
                )}
              >
                <div className={cn(
                  "w-8 h-8 rounded-lg flex items-center justify-center mb-2 transition-transform group-hover:scale-110",
                  stage.highlight
                    ? "bg-emerald-500 text-white shadow-sm shadow-emerald-500/30"
                    : "bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground"
                )}>
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-foreground">{idx + 1}. {stage.label}</p>
                  <p className="text-[10px] text-muted-foreground font-medium mt-0.5">{stage.sub}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Trajectory Charts & Funnel Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-card p-6 rounded-2xl border border-border/80 shadow-[0_1px_3px_0_rgba(0,0,0,0.02)]">
          <RevenueChart data={activeData.revenueChartData} />
        </div>
        <div className="bg-card p-6 rounded-2xl border border-border/80 shadow-[0_1px_3px_0_rgba(0,0,0,0.02)]">
          <RecoveryFunnel stages={DEFAULT_FUNNEL_STAGES} />
        </div>
      </div>

      {/* Failure Breakdown & Strategy Yield Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-card p-6 rounded-2xl border border-border/80 shadow-[0_1px_3px_0_rgba(0,0,0,0.02)]">
          <FailureBreakdown data={activeData.failureBreakdown} />
        </div>
        <div className="bg-card p-6 rounded-2xl border border-border/80 shadow-[0_1px_3px_0_rgba(0,0,0,0.02)]">
          <RecoveryActionEffectiveness data={activeData.recoveryActionData} />
        </div>
      </div>

      {/* Activity Feed & Agent Reliability Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-card p-6 rounded-2xl border border-border/80 shadow-[0_1px_3px_0_rgba(0,0,0,0.02)]">
          <ActivityFeed items={activeData.activityFeed as any} maxItems={8} />
        </div>
        <div className="bg-card p-6 rounded-2xl border border-border/80 shadow-[0_1px_3px_0_rgba(0,0,0,0.02)]">
          <AgentHealthPanel items={activeData.agentHealth} />
        </div>
      </div>
    </div>
  );
}
