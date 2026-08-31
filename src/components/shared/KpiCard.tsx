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
          iconBg: 'bg-emerald-500/10 dark:bg-emerald-500/20',
          iconColor: 'text-emerald-600 dark:text-emerald-400',
          borderAccent: 'border-b-4 border-b-emerald-500'
        };
      case 'warning':
        return {
          iconBg: 'bg-amber-500/10 dark:bg-amber-500/20',
          iconColor: 'text-amber-600 dark:text-amber-400',
          borderAccent: 'border-b-4 border-b-amber-500'
        };
      case 'danger':
        return {
          iconBg: 'bg-red-500/10 dark:bg-red-500/20',
          iconColor: 'text-red-600 dark:text-red-400',
          borderAccent: 'border-b-4 border-b-red-500'
        };
      default:
        return {
          iconBg: 'bg-indigo-500/10 dark:bg-indigo-500/20',
          iconColor: 'text-indigo-600 dark:text-indigo-400',
          borderAccent: 'border-b-4 border-b-indigo-500'
        };
    }
  };

  const styles = getVariantStyles();

  return (
    <div className={cn(
      "group relative overflow-hidden rounded-xl bg-card p-5 sm:p-6 shadow-sm border border-border transition-all hover:-translate-y-0.5 hover:shadow-md",
      variant === 'success' ? styles.borderAccent : "",
      className
    )}>
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</h3>
        <div className={cn("flex h-9 w-9 items-center justify-center rounded-lg transition-transform group-hover:scale-105", styles.iconBg)}>
          <Icon className={cn("h-4 w-4", styles.iconColor)} />
        </div>
      </div>
      
      <div className="mt-3 flex items-baseline gap-2">
        <span className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">{value}</span>
      </div>
      
      {(trend || description || comparison) && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
          {trend && (
            <span className={cn(
              "flex items-center font-bold px-1.5 py-0.5 rounded",
              trend === 'up' ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" : trend === 'down' ? "bg-red-500/10 text-red-600 dark:text-red-400" : "bg-muted text-muted-foreground"
            )}>
              {trend === 'up' && <ArrowUpRight className="mr-0.5 h-3.5 w-3.5" />}
              {trend === 'down' && <ArrowDownRight className="mr-0.5 h-3.5 w-3.5" />}
              {trend === 'neutral' && <Minus className="mr-0.5 h-3.5 w-3.5" />}
              {trendValue}
            </span>
          )}
          {comparison && (
            <span className="text-muted-foreground">{comparison}</span>
          )}
          {description && !comparison && (
            <span className="text-muted-foreground">{description}</span>
          )}
        </div>
      )}
    </div>
  );
}
