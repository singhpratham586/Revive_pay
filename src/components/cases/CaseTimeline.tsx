// ============================================================
// RevivePay — Case Timeline Component
// ============================================================

import React from 'react';
import { Brain, ShieldCheck, Cpu, CreditCard, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { TimelineEvent } from '@/types';

interface CaseTimelineProps {
  events: TimelineEvent[];
  className?: string;
}

const typeConfig = {
  ai: { icon: Brain, color: 'text-indigo-600', bg: 'bg-indigo-100', border: 'border-indigo-300' },
  compliance: { icon: ShieldCheck, color: 'text-emerald-600', bg: 'bg-emerald-100', border: 'border-emerald-300' },
  system: { icon: Cpu, color: 'text-slate-600', bg: 'bg-slate-100', border: 'border-slate-300' },
  payment: { icon: CreditCard, color: 'text-blue-600', bg: 'bg-blue-100', border: 'border-blue-300' },
};

export function CaseTimeline({ events, className }: CaseTimelineProps) {
  return (
    <div className={cn('relative', className)}>
      {/* Vertical line */}
      <div className="absolute left-[19px] top-2 bottom-2 w-px bg-border" />

      <div className="space-y-0">
        {events.map((event, i) => {
          const config = typeConfig[event.type];
          const Icon = config.icon;
          const isLast = i === events.length - 1;
          const isBlocked = event.description.includes('❌') || event.stage === 'compliance_blocked';
          const isSuccess = event.stage === 'recovered' || event.description.includes('recovered');

          return (
            <div
              key={event.id}
              className={cn(
                'relative flex gap-3 pb-4',
                i === events.length - 1 && 'pb-0'
              )}
            >
              {/* Timeline dot */}
              <div className={cn(
                'relative z-10 flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center border-2',
                isBlocked ? 'bg-red-100 border-red-300'
                  : isSuccess ? 'bg-emerald-100 border-emerald-300'
                  : config.bg, isBlocked ? 'border-red-300' : isSuccess ? 'border-emerald-300' : config.border
              )}>
                <Icon className={cn(
                  'w-4 h-4',
                  isBlocked ? 'text-red-600' : isSuccess ? 'text-emerald-600' : config.color
                )} />
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0 pt-1">
                <div className="flex items-center gap-2">
                  <span className={cn(
                    'text-[10px] font-medium uppercase tracking-wider px-1.5 py-0.5 rounded',
                    event.type === 'ai' ? 'bg-indigo-100 text-indigo-700'
                      : event.type === 'compliance' ? 'bg-emerald-100 text-emerald-700'
                      : event.type === 'system' ? 'bg-slate-100 text-slate-700'
                      : 'bg-blue-100 text-blue-700'
                  )}>
                    {event.type}
                  </span>
                  <span className="text-[10px] text-muted-foreground tabular-nums">
                    {new Date(event.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </span>
                </div>
                <h4 className={cn(
                  'text-sm font-semibold mt-1',
                  isBlocked ? 'text-red-700' : isSuccess ? 'text-emerald-700' : 'text-foreground'
                )}>
                  {event.title}
                </h4>
                <p className="text-xs text-muted-foreground mt-0.5">{event.description}</p>

                {event.details && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {Object.entries(event.details).map(([key, value]) => (
                      <span key={key} className="text-[10px] bg-muted px-2 py-0.5 rounded-md">
                        <span className="text-muted-foreground">{key}:</span>{' '}
                        <span className="font-medium text-foreground">{String(value)}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
