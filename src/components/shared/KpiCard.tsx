import React from 'react';
import { LucideIcon, ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';

interface KpiCardProps {
  title: string;
  value: string | number;
  description?: string;
  icon: LucideIcon;
  trend?: 'up' | 'down' | 'neutral';
  trendValue?: string;
  comparison?: string;
  variant?: 'default' | 'success' | 'warning' | 'danger';
  className?: string;
}

export function KpiCard({
  title,
  value,
  description,
  icon: Icon,
  trend,
  trendValue,
  comparison,
  variant = 'default',
  className
}: KpiCardProps) {
  
  const getVariantStyles = () => {
    switch (variant) {
      case 'success':
        return {
          iconBg: 'bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400',
          accentBorder: 'border-emerald-500/30 hover:border-emerald-500/50',
          spotlight: 'bg-gradient-to-br from-card via-card to-emerald-500/[0.03]',
          trendBg: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
        };
      case 'warning':
        return {
          iconBg: 'bg-amber-500/10 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400',
          accentBorder: 'border-border hover:border-amber-500/30',
          spotlight: 'bg-card',
          trendBg: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
        };
      case 'danger':
        return {
          iconBg: 'bg-red-500/10 dark:bg-red-500/20 text-red-600 dark:text-red-400',
          accentBorder: 'border-border hover:border-red-500/30',
          spotlight: 'bg-card',
          trendBg: 'bg-red-500/10 text-red-600 dark:text-red-400',
        };
      default:
        return {
          iconBg: 'bg-primary/10 dark:bg-primary/20 text-primary',
          accentBorder: 'border-border hover:border-primary/30',
          spotlight: 'bg-card',
          trendBg: 'bg-primary/10 text-primary',
        };
    }
  };

  const styles = getVariantStyles();

  return (
    <div className={cn(
      "group relative overflow-hidden rounded-xl border p-5 transition-all duration-200 hover:-translate-y-0.5",
      styles.accentBorder,
      styles.spotlight,
      "shadow-[0_1px_3px_0_rgba(0,0,0,0.02)] hover:shadow-[0_6px_16px_0_rgba(29,99,237,0.06)]",
      className
    )}>
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{title}</span>
        <div className={cn("flex h-8 w-8 items-center justify-center rounded-lg transition-transform group-hover:scale-105", styles.iconBg)}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      
      <div className="mt-3 flex items-baseline gap-2">
        <span className="text-2xl sm:text-[28px] font-bold tracking-tight text-foreground tabular-nums">
          {value}
        </span>
      </div>
      
      {(trend || description || comparison) && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
          {trend && (
            <span className={cn(
              "inline-flex items-center font-semibold px-1.5 py-0.5 rounded text-[11px]",
              trend === 'up' ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" : trend === 'down' ? "bg-red-500/10 text-red-600 dark:text-red-400" : "bg-muted text-muted-foreground"
            )}>
              {trend === 'up' && <ArrowUpRight className="mr-0.5 h-3.5 w-3.5" />}
              {trend === 'down' && <ArrowDownRight className="mr-0.5 h-3.5 w-3.5" />}
              {trend === 'neutral' && <Minus className="mr-0.5 h-3.5 w-3.5" />}
              {trendValue}
            </span>
          )}
          {comparison && (
            <span className="text-[11px] text-muted-foreground">{comparison}</span>
          )}
          {description && !comparison && (
            <span className="text-[11px] text-muted-foreground">{description}</span>
          )}
        </div>
      )}
    </div>
  );
}
