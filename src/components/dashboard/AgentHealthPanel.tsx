// ============================================================
// RevivePay — Agent Health Panel (FinTech Edition)
// ============================================================

import React from 'react';
import { cn } from '@/lib/utils';
import type { AgentHealthItem } from '@/types';
import { ShieldCheck } from 'lucide-react';

interface AgentHealthPanelProps {
  items: AgentHealthItem[];
  casesProcessing?: number;
  className?: string;
}

const statusColors = {
  operational: 'bg-emerald-500 ring-2 ring-emerald-500/20',
  degraded: 'bg-amber-500 ring-2 ring-amber-500/20',
  down: 'bg-red-500 ring-2 ring-red-500/20',
};

const statusLabels = {
  operational: 'Operational',
  degraded: 'Degraded',
  down: 'Offline',
};

export function AgentHealthPanel({ items, casesProcessing = 0, className }: AgentHealthPanelProps) {
  return (
    <div className={cn('p-1', className)}>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-bold text-foreground tracking-tight">System Reliability</h3>
          <p className="text-xs text-muted-foreground mt-0.5">Component health telemetry</p>
        </div>
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
          <ShieldCheck className="h-4 w-4" />
        </div>
      </div>

      <div className="space-y-2.5">
        {items.map((item) => (
          <div
            key={item.name}
            className="flex items-center justify-between p-2 rounded-lg bg-muted/30 border border-border/40 hover:bg-muted/50 transition-colors"
          >
            <div className="flex items-center gap-2.5">
              <div className={cn('w-2 h-2 rounded-full shrink-0', statusColors[item.status])} />
              <span className="text-xs font-semibold text-foreground">{item.name}</span>
            </div>
            <span className={cn(
              'text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border',
              item.status === 'operational' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                : item.status === 'degraded' ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
                : 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20'
            )}>
              {statusLabels[item.status]}
            </span>
          </div>
        ))}

        {casesProcessing > 0 && (
          <div className="flex items-center justify-between p-2.5 rounded-lg bg-primary/5 border border-primary/20 mt-2">
            <span className="text-xs font-semibold text-foreground">In-Flight Case Processing</span>
            <span className="text-xs font-extrabold text-primary tabular-nums">{casesProcessing}</span>
          </div>
        )}
      </div>
    </div>
  );
}
