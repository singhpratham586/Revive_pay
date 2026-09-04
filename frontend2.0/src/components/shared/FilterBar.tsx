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
    <div className={cn("flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between bg-card p-4 rounded-[10px] border border-border mb-6", className)}>
      <div className="flex flex-wrap gap-4 flex-1">
        {filters.map((filter) => (
          <div key={filter.key} className="flex items-center gap-2">
            <span className="text-[13px] font-medium text-muted-foreground">{filter.label}:</span>
            <select
              value={filter.value}
              onChange={(e) => filter.onChange(e.target.value)}
              className="h-9 rounded-md border border-border bg-background px-3 py-1.5 text-[13px] text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/20 transition-all"
            >
              {filter.options.map(opt => (
                <option key={opt.value} value={opt.value} className="bg-card text-foreground">{opt.label}</option>
              ))}
            </select>
          </div>
        ))}
      </div>
      
      {onSearch && (
        <div className="relative w-full sm:w-72 shrink-0">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            value={searchValue}
            onChange={(e) => onSearch(e.target.value)}
            placeholder={searchPlaceholder}
            className="h-9 w-full rounded-md border border-border bg-background pl-9 pr-3 text-[13px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/20 transition-all"
          />
        </div>
      )}
    </div>
  );
}
