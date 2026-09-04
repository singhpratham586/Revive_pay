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
    iconColor: 'text-success',
    bgColor: 'bg-success/10',
    borderColor: 'border-l-success',
    textColor: 'text-success',
  },
  blocked: {
    icon: XCircle,
    iconColor: 'text-destructive',
    bgColor: 'bg-destructive/10',
    borderColor: 'border-l-destructive',
    textColor: 'text-destructive',
  },
  escalated: {
    icon: AlertTriangle,
    iconColor: 'text-warning',
    bgColor: 'bg-warning/10',
    borderColor: 'border-l-warning',
    textColor: 'text-warning',
  },
  processing: {
    icon: Clock,
    iconColor: 'text-primary',
    bgColor: 'bg-primary/10',
    borderColor: 'border-l-primary',
    textColor: 'text-primary',
  },
};

export function ActivityFeed({ items, maxItems = 10, className, onCaseClick }: ActivityFeedProps) {
  const displayItems = items.slice(0, maxItems);

  return (
    <div className={cn('', className)}>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-bold text-foreground">Live AI Activity Stream</h3>
          <p className="text-xs text-muted-foreground mt-0.5">Real-time recovery events</p>
        </div>
        <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-success/10 border border-success/20 text-success">
          <div className="w-1.5 h-1.5 rounded-full bg-success animate-pulse opacity-80" />
          <span className="text-[10px] font-bold uppercase tracking-wider">Live</span>
        </div>
      </div>

      <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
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
                'w-full text-left p-3 rounded-lg border border-border border-l-2 transition-all hover:shadow-sm',
                config.borderColor,
                'bg-card hover:bg-muted/40',
                i === 0 && 'animate-in slide-in-from-top-2 duration-300'
              )}
            >
              <div className="flex items-start gap-3">
                <div className={cn('p-1.5 rounded-md mt-0.5 shrink-0', config.bgColor)}>
                  <Icon className={cn('w-3.5 h-3.5', config.iconColor)} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-foreground">{item.caseId}</span>
                    <span className="text-[11px] text-muted-foreground font-mono tabular-nums">
                      {new Date(item.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-1 line-clamp-1">{item.failureReason}</p>
                  <div className="flex items-center gap-1.5 mt-1.5 text-[11px]">
                    <span className="text-muted-foreground font-medium">AI:</span>
                    <span className="font-semibold text-foreground">{item.aiDecision}</span>
                    <ArrowRight className="w-3 h-3 text-muted-foreground/50" />
                    <span className={cn(
                      'font-semibold',
                      item.complianceResult === 'approved' ? 'text-success' : 'text-destructive'
                    )}>
                      {item.complianceResult === 'approved' ? 'Approved' : 'Blocked'}
                    </span>
                  </div>
                  <p className={cn('text-xs font-bold mt-1.5', config.textColor)}>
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
