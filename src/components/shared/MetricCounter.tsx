import React, { useEffect, useState, useRef } from 'react';
import { cn } from '@/lib/utils';

interface MetricCounterProps {
  value: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
  className?: string;
  format?: 'currency' | 'number' | 'percentage';
}

export function MetricCounter({
  value,
  prefix = '',
  suffix = '',
  duration = 1000,
  className,
  format = 'number'
}: MetricCounterProps) {
  const [count, setCount] = useState(0);
  const prevValue = useRef(0);

  useEffect(() => {
    let startTime: number | null = null;
    const startValue = prevValue.current;
    
    const animate = (currentTime: number) => {
      if (!startTime) startTime = currentTime;
      const progress = Math.min((currentTime - startTime) / duration, 1);
      
      // Easing function (easeOutQuart)
      const ease = 1 - Math.pow(1 - progress, 4);
      
      setCount(startValue + (value - startValue) * ease);
      
      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        setCount(value);
        prevValue.current = value;
      }
    };
    
    requestAnimationFrame(animate);
    
    return () => {
      // cleanup if needed
    };
  }, [value, duration]);

  const formatValue = (val: number) => {
    if (format === 'percentage') {
      return val.toFixed(1);
    }
    
    if (format === 'currency') {
      if (val >= 100000) {
        return (val / 100000).toFixed(1) + 'L';
      }
      if (val >= 1000) {
        return (val / 1000).toFixed(1) + 'K';
      }
      return val.toLocaleString('en-IN');
    }
    
    return Math.round(val).toLocaleString('en-IN');
  };

  return (
    <span className={cn("font-medium tabular-nums", className)}>
      {prefix}{formatValue(count)}{suffix}
    </span>
  );
}
