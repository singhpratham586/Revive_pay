// ============================================================
// RevivePay — Agent Health Panel
// ============================================================

import React from 'react';
import { cn } from '@/lib/utils';
import type { AgentHealthItem } from '@/types';

interface AgentHealthPanelProps {
  items: AgentHealthItem[];
  casesProcessing?: number;
  className?: string;
}

const statusColors = {
  operational: 'bg-emerald-500',
  degraded: 'bg-amber-500',
  down: 'bg-red-500',
};

const statusLabels = {
  operational: 'Operational',
  degraded: 'Degraded',
  down: 'Down',
};

export function AgentHealthPanel({ items, casesProcessing = 0, className }: AgentHealthPanelProps) {
  return (
    <div className={cn('', className)}>
      <h3 className="text-sm font-semibold text-foreground mb-1">Agent Health</h3>
      <p className="text-xs text-muted-foreground mb-3">System component status</p>

      <div className="space-y-2">
        {items.map((item) => (
          <div
            key={item.name}
            className="flex items-center justify-between py-1.5"
          >
            <div className="flex items-center gap-2">
              <div className={cn('w-2 h-2 rounded-full', statusColors[item.status])} />
              <span className="text-xs font-medium text-foreground">{item.name}</span>
            </div>
            <span className={cn(
              'text-[11px] font-medium',
              item.status === 'operational' ? 'text-emerald-700'
                : item.status === 'degraded' ? 'text-amber-700'
                : 'text-red-700'
            )}>
              {statusLabels[item.status]}
            </span>
          </div>
        ))}

        {casesProcessing > 0 && (
          <div className="flex items-center justify-between py-1.5 border-t border-border mt-2 pt-3">
            <span className="text-xs font-medium text-foreground">Cases Processing</span>
            <span className="text-xs font-semibold text-indigo-700 tabular-nums">{casesProcessing}</span>
          </div>
        )}
      </div>
    </div>
  );
}
