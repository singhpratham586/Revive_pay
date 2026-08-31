// ============================================================
// RevivePay — Recovery Action Effectiveness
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
    <div className={cn('', className)}>
      <h3 className="text-sm font-semibold text-foreground mb-1">Recovery Action Effectiveness</h3>
      <p className="text-xs text-muted-foreground mb-4">Performance by recovery strategy</p>

      <div className="space-y-3">
        {data.map((item) => (
          <div
            key={item.action}
            className="p-3 bg-muted/30 rounded-lg border border-border/50 hover:border-border transition-colors"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-foreground">{item.action}</span>
              <span className={cn(
                'text-xs font-semibold px-2 py-0.5 rounded-full',
                item.successRate >= 70 ? 'bg-emerald-100 text-emerald-800'
                  : item.successRate >= 50 ? 'bg-amber-100 text-amber-800'
                  : 'bg-red-100 text-red-800'
              )}>
                {item.successRate}% success
              </span>
            </div>
            <div className="flex items-center gap-4 text-[11px] text-muted-foreground">
              <span>{item.cases} cases</span>
              <span>•</span>
              <span className="font-medium text-foreground">₹{(item.recovered / 1000).toFixed(0)}K recovered</span>
            </div>
            <div className="mt-2 h-1.5 bg-muted rounded-full overflow-hidden">
              <div
                className={cn(
                  'h-full rounded-full transition-all duration-500',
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
