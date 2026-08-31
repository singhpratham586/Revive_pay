// ============================================================
// RevivePay — Failure Breakdown Donut Chart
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
    <div className="bg-card border border-border rounded-lg shadow-lg p-3">
      <p className="text-xs font-bold text-foreground">{d.name}</p>
      <p className="text-[11px] text-muted-foreground mt-1">{d.value}% of total failures</p>
      <p className="text-xs font-bold text-foreground mt-0.5">₹{(d.amount / 1000).toFixed(0)}K at risk</p>
    </div>
  );
};

export function FailureBreakdown({ data, onCategoryClick, className }: FailureBreakdownProps) {
  return (
    <div className={cn('', className)}>
      <h3 className="text-sm font-bold text-foreground mb-0.5">Failure Reason Breakdown</h3>
      <p className="text-xs text-muted-foreground mb-4">Distribution of recurring payment failure causes</p>

      <div className="flex items-center gap-6">
        <div className="w-[160px] h-[160px] flex-shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={45}
                outerRadius={72}
                paddingAngle={3}
                dataKey="value"
                stroke="none"
              >
                {data.map((entry, i) => (
                  <Cell
                    key={i}
                    fill={entry.color}
                    className="cursor-pointer hover:opacity-80 transition-opacity"
                    onClick={() => onCategoryClick?.(entry.name)}
                  />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="flex-1 space-y-2.5">
          {data.map((item) => (
            <button
              key={item.name}
              onClick={() => onCategoryClick?.(item.name)}
              className="w-full flex items-center gap-3 text-left hover:bg-muted/40 rounded-lg p-1.5 -m-1.5 transition-colors"
            >
              <div
                className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                style={{ backgroundColor: item.color }}
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-foreground truncate">{item.name}</span>
                  <span className="text-xs font-bold text-foreground tabular-nums ml-2">{item.value}%</span>
                </div>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  ₹{(item.amount / 1000).toFixed(0)}K at risk
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
