// ============================================================
// RevivePay — Activity Feed Component
// ============================================================

import React from 'react';
import { CheckCircle2, XCircle, AlertTriangle, Clock, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ActivityFeedItem } from '@/types';

interface ActivityFeedProps {
  items: ActivityFeedItem[];
  maxItems?: number;
  className?: string;
  onCaseClick?: (caseId: string) => void;
}

const typeConfig = {
  success: {
    icon: CheckCircle2,
    iconColor: 'text-emerald-500',
    bgColor: 'bg-emerald-500/10',
    borderColor: 'border-l-emerald-500',
  },
  blocked: {
    icon: XCircle,
    iconColor: 'text-red-500',
    bgColor: 'bg-red-500/10',
    borderColor: 'border-l-red-500',
  },
  escalated: {
    icon: AlertTriangle,
    iconColor: 'text-orange-500',
    bgColor: 'bg-orange-500/10',
    borderColor: 'border-l-orange-500',
  },
  processing: {
    icon: Clock,
    iconColor: 'text-blue-500',
    bgColor: 'bg-blue-500/10',
    borderColor: 'border-l-blue-500',
  },
};

export function ActivityFeed({ items, maxItems = 10, className, onCaseClick }: ActivityFeedProps) {
  const displayItems = items.slice(0, maxItems);

  return (
    <div className={cn('', className)}>
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Live AI Activity Stream</h3>
          <p className="text-sm font-bold text-foreground mt-0.5">Real-time recovery events</p>
        </div>
        <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-[10px] font-bold uppercase tracking-wider">Live</span>
        </div>
      </div>

      <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
        {displayItems.length === 0 && (
          <div className="text-center py-8 text-xs text-muted-foreground">
            No activity yet. Run the simulation to see live events.
          </div>
        )}
        {displayItems.map((item, i) => {
          const config = typeConfig[item.type];
          const Icon = config.icon;

          return (
            <button
              key={item.id}
              onClick={() => onCaseClick?.(item.caseId)}
              className={cn(
                'w-full text-left p-3 rounded-lg border border-l-[3px] transition-all hover:shadow-sm',
                config.borderColor,
                'bg-card hover:bg-muted/40 border-border',
                i === 0 && 'animate-in slide-in-from-top-2 duration-300'
              )}
            >
              <div className="flex items-start gap-2.5">
                <div className={cn('p-1 rounded-md mt-0.5 shrink-0', config.bgColor)}>
                  <Icon className={cn('w-3.5 h-3.5', config.iconColor)} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-foreground">{item.caseId}</span>
                    <span className="text-[10px] text-muted-foreground font-mono">
                      {new Date(item.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-0.5">{item.failureReason}</p>
                  <div className="flex items-center gap-1 mt-1 text-[11px]">
                    <span className="text-muted-foreground">AI:</span>
                    <span className="font-semibold text-foreground">{item.aiDecision}</span>
                    <ArrowRight className="w-3 h-3 text-muted-foreground/50" />
                    <span className={cn(
                      'font-semibold',
                      item.complianceResult === 'approved' ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                    )}>
                      {item.complianceResult === 'approved' ? 'Approved' : 'Blocked'}
                    </span>
                  </div>
                  <p className={cn(
                    'text-xs font-bold mt-1',
                    item.type === 'success' ? 'text-emerald-600 dark:text-emerald-400' : item.type === 'blocked' ? 'text-red-600 dark:text-red-400' : 'text-orange-600 dark:text-orange-400'
                  )}>
                    {item.outcome}
                  </p>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
