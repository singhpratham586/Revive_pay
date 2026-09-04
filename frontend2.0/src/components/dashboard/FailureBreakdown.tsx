// ============================================================
// RevivePay — Failure Breakdown Donut Chart (FinTech Edition)
// ============================================================

import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { cn } from '@/lib/utils';
import type { FailureBreakdownData } from '@/types';

interface FailureBreakdownProps {
  data: FailureBreakdownData[];
  onCategoryClick?: (category: string) => void;
  className?: string;
}

const CustomTooltip = ({ active, payload }: any) => {
  if (!active || !payload?.[0]) return null;
  const d = payload[0].payload;
  return (
    <div className="bg-card/95 backdrop-blur-md border border-border/80 rounded-xl shadow-lg p-3 min-w-[160px]">
      <div className="flex items-center gap-2 mb-1.5">
        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: d.color }} />
        <p className="text-xs font-bold text-foreground">{d.name}</p>
      </div>
      <div className="text-[11px] text-muted-foreground space-y-0.5">
        <p><span className="font-semibold text-foreground">{d.value}%</span> of total failures</p>
        <p><span className="font-semibold text-foreground">₹{(d.amount / 1000).toFixed(0)}K</span> total at risk</p>
      </div>
    </div>
  );
};

export function FailureBreakdown({ data, onCategoryClick, className }: FailureBreakdownProps) {
  return (
    <div className={cn('p-1', className)}>
      <div className="mb-5">
        <h3 className="text-sm font-bold text-foreground tracking-tight">Failure Reason Breakdown</h3>
        <p className="text-xs text-muted-foreground mt-0.5">Deconstruction of recurring payment rejections</p>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-6">
        <div className="w-[170px] h-[170px] flex-shrink-0 relative">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={48}
                outerRadius={74}
                paddingAngle={3}
                dataKey="value"
                stroke="none"
              >
                {data.map((entry, i) => (
                  <Cell
                    key={i}
                    fill={entry.color}
                    className="cursor-pointer hover:opacity-85 transition-opacity"
                    onClick={() => onCategoryClick?.(entry.name)}
                  />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
          {/* Centered label */}
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-lg font-extrabold text-foreground tracking-tight tabular-nums">500</span>
            <span className="text-[9px] uppercase font-bold text-muted-foreground tracking-wider">Cases</span>
          </div>
        </div>

        <div className="flex-1 w-full space-y-2">
          {data.map((item) => (
            <button
              key={item.name}
              onClick={() => onCategoryClick?.(item.name)}
              className="w-full flex items-center justify-between text-left hover:bg-muted/50 rounded-lg p-2 transition-colors group"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-xs font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                  {item.name}
                </span>
              </div>
              <div className="flex items-center gap-3 flex-shrink-0">
                <span className="text-xs font-bold text-foreground tabular-nums">
                  {item.value}%
                </span>
                <span className="text-[11px] text-muted-foreground tabular-nums w-12 text-right">
                  ₹{(item.amount / 1000).toFixed(0)}K
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
