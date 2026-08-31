import React from 'react';
import { Search } from 'lucide-react';
import { cn } from '@/lib/utils';

interface FilterOption {
  value: string;
  label: string;
}

interface FilterDef {
  key: string;
  label: string;
  options: FilterOption[];
  value: string;
  onChange: (value: string) => void;
}

interface FilterBarProps {
  filters?: FilterDef[];
  onSearch?: (val: string) => void;
  searchValue?: string;
  searchPlaceholder?: string;
  className?: string;
}

export function FilterBar({ 
  filters = [], 
  onSearch, 
  searchValue, 
  searchPlaceholder = 'Search...',
  className
}: FilterBarProps) {
  return (
    <div className={cn("flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between bg-card p-4 rounded-xl border border-border shadow-sm mb-6", className)}>
      <div className="flex flex-wrap gap-3 flex-1">
        {filters.map((filter) => (
          <div key={filter.key} className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-muted-foreground">{filter.label}:</span>
            <select
              value={filter.value}
              onChange={(e) => filter.onChange(e.target.value)}
              className="h-8 rounded-lg border border-border bg-background px-2.5 py-1 text-xs text-foreground shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              {filter.options.map(opt => (
                <option key={opt.value} value={opt.value} className="bg-card text-foreground">{opt.label}</option>
              ))}
            </select>
          </div>
        ))}
      </div>
      
      {onSearch && (
        <div className="relative w-full sm:w-64 shrink-0">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <input
            type="text"
            value={searchValue}
            onChange={(e) => onSearch(e.target.value)}
            placeholder={searchPlaceholder}
            className="h-8 w-full rounded-lg border border-border bg-background pl-8 pr-3 text-xs text-foreground placeholder:text-muted-foreground shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
      )}
    </div>
  );
}
