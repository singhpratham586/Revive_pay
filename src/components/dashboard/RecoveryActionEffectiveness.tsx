// ============================================================
// RevivePay — Recovery Action Effectiveness (FinTech Edition)
// ============================================================

import React from 'react';
import { cn } from '@/lib/utils';
import type { RecoveryActionData } from '@/types';

interface RecoveryActionEffectivenessProps {
  data: RecoveryActionData[];
  className?: string;
}

export function RecoveryActionEffectiveness({ data, className }: RecoveryActionEffectivenessProps) {
  return (
    <div className={cn('p-1', className)}>
      <div className="mb-4">
        <h3 className="text-sm font-bold text-foreground tracking-tight">Recovery Action Effectiveness</h3>
        <p className="text-xs text-muted-foreground mt-0.5">Empirical yield across automated intervention strategies</p>
      </div>

      <div className="space-y-2.5">
        {data.map((item) => (
          <div
            key={item.action}
            className="p-3 bg-muted/25 rounded-lg border border-border/50 hover:border-primary/30 transition-all duration-150"
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-bold text-foreground">{item.action}</span>
              <span className={cn(
                'text-[10px] font-bold px-2 py-0.5 rounded-full border tabular-nums',
                item.successRate >= 70 ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                  : item.successRate >= 50 ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
                  : 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20'
              )}>
                {item.successRate}% Yield
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-muted-foreground mb-2">
              <span>{item.cases} transactions evaluated</span>
              <span className="font-bold text-foreground tabular-nums">₹{(item.recovered / 1000).toFixed(0)}K revived</span>
            </div>
            <div className="h-1.5 bg-muted/70 rounded-full overflow-hidden">
              <div
                className={cn(
                  'h-full rounded-full transition-all duration-700 ease-out',
                  item.successRate >= 70 ? 'bg-emerald-500'
                    : item.successRate >= 50 ? 'bg-amber-500'
                    : 'bg-red-500'
                )}
                style={{ width: `${item.successRate}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
