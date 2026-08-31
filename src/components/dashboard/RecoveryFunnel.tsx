// ============================================================
// RevivePay — Recovery Funnel Component
// ============================================================

import React from 'react';
import { cn } from '@/lib/utils';

interface FunnelStage {
  label: string;
  value: number;
  color: string;
}

interface RecoveryFunnelProps {
  stages: FunnelStage[];
  onStageClick?: (label: string) => void;
  className?: string;
}

export function RecoveryFunnel({ stages, onStageClick, className }: RecoveryFunnelProps) {
  const maxValue = stages[0]?.value || 1;

  return (
    <div className={cn('space-y-2', className)}>
      {stages.map((stage, i) => {
        const widthPercent = Math.max((stage.value / maxValue) * 100, 20);
        const isFirst = i === 0;
        const isLast = i === stages.length - 1;

        return (
          <div key={stage.label} className="group">
            <button
              onClick={() => onStageClick?.(stage.label)}
              className="w-full text-left focus:outline-none focus:ring-2 focus:ring-primary/20 rounded-lg"
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-medium text-foreground">{stage.label}</span>
                <span className="text-sm font-semibold text-foreground tabular-nums">{stage.value.toLocaleString('en-IN')}</span>
              </div>
              <div className="h-9 bg-muted rounded-lg overflow-hidden relative">
                <div
                  className="h-full rounded-lg transition-all duration-700 ease-out group-hover:opacity-90 flex items-center justify-end pr-3"
                  style={{
                    width: `${widthPercent}%`,
                    backgroundColor: stage.color,
                    transition: 'width 0.8s cubic-bezier(0.4, 0, 0.2, 1)',
                  }}
                >
                  {widthPercent > 30 && (
                    <span className="text-xs font-medium text-white">
                      {Math.round((stage.value / maxValue) * 100)}%
                    </span>
                  )}
                </div>
              </div>
            </button>
            {!isLast && (
              <div className="flex justify-center py-0.5">
                <svg width="12" height="12" viewBox="0 0 12 12" className="text-muted-foreground/40">
                  <path d="M6 0 L6 12" stroke="currentColor" strokeWidth="1.5" />
                  <path d="M2 8 L6 12 L10 8" stroke="currentColor" strokeWidth="1.5" fill="none" />
                </svg>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export const DEFAULT_FUNNEL_STAGES: FunnelStage[] = [
  { label: 'Failed Payments', value: 500, color: '#ef4444' },
  { label: 'Diagnosed', value: 500, color: '#f59e0b' },
  { label: 'Recovery Attempted', value: 420, color: '#6366f1' },
  { label: 'Recovered', value: 320, color: '#10b981' },
  { label: 'Escalated', value: 40, color: '#f97316' },
  { label: 'Churned', value: 140, color: '#6b7280' },
];
