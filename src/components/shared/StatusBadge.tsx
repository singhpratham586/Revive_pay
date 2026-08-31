import React from 'react';
import { STATUS_COLORS, STATUS_LABELS } from '@/lib/constants';
import { cn } from '@/lib/utils';

interface StatusBadgeProps {
  status: string;
  size?: 'sm' | 'md';
  className?: string;
}

export function StatusBadge({ status, size = 'sm', className }: StatusBadgeProps) {
  // Use lowercased status to match dictionary keys just in case
  const normalizedStatus = status.toLowerCase();
  
  // Get color config or fallback to gray
  const colorClass = STATUS_COLORS[normalizedStatus as keyof typeof STATUS_COLORS] || "bg-slate-100 text-slate-700 border-slate-200";
  
  // Get label or fallback to original status capitalized
  const label = STATUS_LABELS[normalizedStatus as keyof typeof STATUS_LABELS] || 
    (status.charAt(0).toUpperCase() + status.slice(1).replace('_', ' '));

  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded-full border font-medium whitespace-nowrap",
        size === 'sm' ? "px-2 py-0.5 text-xs" : "px-3 py-1 text-sm",
        colorClass,
        className
      )}
    >
      {label}
    </span>
  );
}
