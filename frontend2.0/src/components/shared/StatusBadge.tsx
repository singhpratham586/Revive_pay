import React from 'react';
import { STATUS_COLORS, STATUS_LABELS } from '@/lib/constants';
import { cn } from '@/lib/utils';

interface StatusBadgeProps {
  status: string;
  size?: 'sm' | 'md';
  className?: string;
}

export function StatusBadge({ status, size = 'sm', className }: StatusBadgeProps) {
  const normalizedStatus = status.toLowerCase();
  
  const colorClass = STATUS_COLORS[normalizedStatus as keyof typeof STATUS_COLORS] || 
    "bg-muted text-muted-foreground border-border";
  
  const label = STATUS_LABELS[normalizedStatus as keyof typeof STATUS_LABELS] || 
    (status.charAt(0).toUpperCase() + status.slice(1).replace(/_/g, ' '));

  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded-full border font-semibold tracking-wide whitespace-nowrap",
        size === 'sm' ? "px-2.5 py-0.5 text-[11px]" : "px-3 py-1 text-xs",
        colorClass,
        className
      )}
    >
      {label}
    </span>
  );
}
