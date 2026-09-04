// ============================================================
// RevivePay — Revenue Chart Component (FinTech Edition)
// ============================================================

import React, { useState } from 'react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { cn } from '@/lib/utils';
import type { RevenueChartData } from '@/types';

interface RevenueChartProps {
  data: RevenueChartData[];
  className?: string;
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload) return null;

  return (
    <div className="bg-card/95 backdrop-blur-md border border-border/80 rounded-xl shadow-lg p-3.5 min-w-[200px]">
      <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">{label}</p>
      <div className="space-y-1.5">
        {payload.map((entry: any, index: number) => (
          <div key={index} className="flex items-center justify-between gap-4 text-xs">
            <div className="flex items-center gap-2">
              <div
                className="w-2.5 h-2.5 rounded-full ring-2 ring-card"
                style={{ backgroundColor: entry.color }}
              />
              <span className="text-muted-foreground font-medium">{entry.name}</span>
            </div>
            <span className="font-bold text-foreground tabular-nums">
              ₹{(entry.value / 1000).toFixed(1)}K
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export function RevenueChart({ data, className }: RevenueChartProps) {
  const [range, setRange] = useState<'7d' | '30d' | '90d'>('30d');

  const filteredData = range === '7d' ? data.slice(-7)
    : range === '90d' ? data
    : data.slice(-30);

  return (
    <div className={cn('p-1', className)}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div>
          <h3 className="text-sm font-bold text-foreground tracking-tight">Revenue Trajectory</h3>
          <p className="text-xs text-muted-foreground mt-0.5">Recurring revenue at risk vs. recovered settlements</p>
        </div>
        <div className="flex gap-1 bg-muted/60 rounded-lg p-1 border border-border/60 self-start sm:self-auto">
          {(['7d', '30d', '90d'] as const).map(r => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={cn(
                'px-3 py-1 text-xs font-semibold rounded-md transition-all',
                range === r
                  ? 'bg-card text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {r.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <ResponsiveContainer width="100%" height={290}>
        <AreaChart data={filteredData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
          <defs>
            <linearGradient id="atRiskGradientFintech" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.25} />
              <stop offset="95%" stopColor="#F59E0B" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="recoveredGradientFintech" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10B981" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border) / 0.7)" vertical={false} />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
            tickLine={false}
            axisLine={{ stroke: 'hsl(var(--border) / 0.8)' }}
          />
          <YAxis
            tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}K`}
          />
          <Tooltip content={<CustomTooltip />} />
          <Area
            type="monotone"
            dataKey="atRisk"
            name="Revenue At Risk"
            stroke="#F59E0B"
            strokeWidth={2}
            fill="url(#atRiskGradientFintech)"
            dot={false}
            activeDot={{ r: 5, strokeWidth: 2, stroke: '#FFFFFF' }}
          />
          <Area
            type="monotone"
            dataKey="recovered"
            name="Revenue Recovered"
            stroke="#10B981"
            strokeWidth={2.5}
            fill="url(#recoveredGradientFintech)"
            dot={false}
            activeDot={{ r: 5, strokeWidth: 2, stroke: '#FFFFFF' }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
