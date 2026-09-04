// ============================================================
// RevivePay — Recovery Funnel Component (FinTech Edition)
// ============================================================

import React from 'react';
import { cn } from '@/lib/utils';
import { TrendingUp, ArrowDown } from 'lucide-react';

export interface FunnelStage {
  label: string;
  value: number;
  color: string;
}

interface RecoveryFunnelProps {
  stages?: FunnelStage[];
  onStageClick?: (label: string) => void;
  className?: string;
}

export function RecoveryFunnel({ stages = DEFAULT_FUNNEL_STAGES, onStageClick, className }: RecoveryFunnelProps) {
  const maxValue = stages[0]?.value || 1;

  return (
    <div className={cn('space-y-3 p-1', className)}>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-bold text-foreground tracking-tight">Recovery Conversion Funnel</h3>
          <p className="text-xs text-muted-foreground mt-0.5">End-to-end cohort conversion & retention</p>
        </div>
        <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full flex items-center gap-1">
          <TrendingUp className="h-3 w-3" />
          64.0% Overall
        </span>
      </div>

      <div className="space-y-2.5">
        {stages.map((stage, i) => {
          const widthPercent = Math.max((stage.value / maxValue) * 100, 18);
          const isLast = i === stages.length - 1;
          const prevValue = i > 0 ? stages[i - 1].value : maxValue;
          const dropOffRate = i > 0 ? Math.round(((prevValue - stage.value) / prevValue) * 100) : 0;

          return (
            <div key={stage.label} className="group">
              <button
                onClick={() => onStageClick?.(stage.label)}
                className="w-full text-left focus:outline-none focus:ring-2 focus:ring-primary/20 rounded-lg transition-transform duration-150 hover:scale-[1.005]"
              >
                <div className="flex items-center justify-between mb-1 text-xs">
                  <span className="font-semibold text-foreground flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: stage.color }} />
                    {stage.label}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-foreground tabular-nums">
                      {stage.value.toLocaleString('en-IN')}
                    </span>
                    <span className="text-[10px] text-muted-foreground tabular-nums">
                      ({Math.round((stage.value / maxValue) * 100)}%)
                    </span>
                  </div>
                </div>

                <div className="h-7 bg-muted/60 rounded-md overflow-hidden p-0.5 relative border border-border/40">
                  <div
                    className="h-full rounded transition-all duration-700 ease-out flex items-center justify-end pr-2"
                    style={{
                      width: `${widthPercent}%`,
                      backgroundColor: stage.color,
                      opacity: 0.9,
                    }}
                  >
                    {widthPercent > 28 && (
                      <span className="text-[10px] font-bold text-white tracking-wide">
                        {stage.value}
                      </span>
                    )}
                  </div>
                </div>
              </button>

              {!isLast && dropOffRate > 0 && (
                <div className="flex justify-end pr-3 py-0.5">
                  <span className="text-[9px] text-muted-foreground flex items-center gap-0.5 font-medium">
                    <ArrowDown className="h-2.5 w-2.5 text-muted-foreground/60" />
                    -{dropOffRate}% drop
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export const DEFAULT_FUNNEL_STAGES: FunnelStage[] = [
  { label: 'Failed Payments', value: 500, color: '#DC2626' },
  { label: 'Diagnosed', value: 500, color: '#F59E0B' },
  { label: 'Recovery Attempted', value: 420, color: '#1D63ED' },
  { label: 'Recovered', value: 320, color: '#10B981' },
  { label: 'Escalated', value: 40, color: '#EA580C' },
  { label: 'Churned', value: 140, color: '#64748B' },
];
