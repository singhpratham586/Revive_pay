// ============================================================
// RevivePay — Custom Hooks
// ============================================================

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  SimulationEngine,
  getSimulationEngine,
  type SimulationEngineEvent,
} from '@/services/simulationEngine';
import type {
  SimulationMetrics, SimulationState, SimulationSpeed,
  RecoveryCase, AuditEvent, ActivityFeedItem,
} from '@/types';

export { useDataSource } from './useDataSource';

// ============================================================
// useSimulation — Subscribe to simulation engine
// ============================================================

export function useSimulation() {
  const engine = useMemo(() => getSimulationEngine(), []);
  const [state, setState] = useState<SimulationState>(engine.getState());
  const [metrics, setMetrics] = useState<SimulationMetrics>(engine.getMetrics());
  const [currentCase, setCurrentCase] = useState<RecoveryCase | null>(null);
  const [cases, setCases] = useState<RecoveryCase[]>([]);
  const [auditLog, setAuditLog] = useState<AuditEvent[]>([]);
  const [activityLog, setActivityLog] = useState<ActivityFeedItem[]>([]);

  useEffect(() => {
    const unsub = engine.subscribe((event: SimulationEngineEvent) => {
      switch (event.type) {
        case 'STATE_CHANGE':
          setState(event.state);
          break;
        case 'METRICS_UPDATE':
          setMetrics({ ...event.metrics });
          break;
        case 'CASE_UPDATE':
          setCurrentCase({ ...event.case_ });
          setCases(engine.getCases());
          break;
        case 'AUDIT':
          setAuditLog(engine.getAuditLog());
          break;
        case 'ACTIVITY':
          setActivityLog(engine.getActivityLog());
          break;
        case 'SIMULATION_COMPLETE':
          setMetrics({ ...event.metrics });
          setCases(engine.getCases());
          setAuditLog(engine.getAuditLog());
          break;
      }
    });

    return unsub;
  }, [engine]);

  const start = useCallback(() => engine.start(), [engine]);
  const pause = useCallback(() => engine.pause(), [engine]);
  const resume = useCallback(() => engine.resume(), [engine]);
  const reset = useCallback(() => {
    engine.reset();
    setCases([]);
    setAuditLog([]);
    setActivityLog([]);
    setCurrentCase(null);
  }, [engine]);
  const setSpeed = useCallback((s: SimulationSpeed) => engine.setSpeed(s), [engine]);
  const triggerComplianceBlock = useCallback(() => engine.triggerComplianceBlock(), [engine]);
  const triggerPaymentFailure = useCallback(() => engine.triggerPaymentFailure(), [engine]);

  return {
    state, metrics, currentCase, cases, auditLog, activityLog,
    start, pause, resume, reset, setSpeed,
    triggerComplianceBlock, triggerPaymentFailure,
  };
}

// ============================================================
// useAnimatedCounter — Smooth number animation
// ============================================================

export function useAnimatedCounter(target: number, duration: number = 800): number {
  const [value, setValue] = useState(0);
  const prevTarget = useRef(0);
  const frameRef = useRef<number>();

  useEffect(() => {
    const start = prevTarget.current;
    const diff = target - start;
    if (diff === 0) return;

    const startTime = performance.now();

    function animate(currentTime: number) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
      const current = start + diff * eased;

      setValue(current);

      if (progress < 1) {
        frameRef.current = requestAnimationFrame(animate);
      } else {
        prevTarget.current = target;
      }
    }

    frameRef.current = requestAnimationFrame(animate);

    return () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
    };
  }, [target, duration]);

  return value;
}

// ============================================================
// useLocalStorage
// ============================================================

export function useLocalStorage<T>(key: string, initialValue: T): [T, (value: T) => void] {
  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch {
      return initialValue;
    }
  });

  const setValue = (value: T) => {
    setStoredValue(value);
    window.localStorage.setItem(key, JSON.stringify(value));
  };

  return [storedValue, setValue];
}

// ============================================================
// useDebounce
// ============================================================

export function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);

  return debouncedValue;
}
