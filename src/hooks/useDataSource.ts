import { createContext, useContext, useState, useEffect } from 'react';
import { apiConfig } from '@/services/api/config';
import { getBackendHealth } from '@/services/api/health';
import { dataSource } from '@/services/data-source/dataSource';
import type { DataSourceMode } from '@/services/api/types';
import type { CaseRow } from '@/services/data-source/portfolio';
import type { BackendConnectionStatus } from '@/services/data-source/types';

export function useWorkspace() {
  const [mode, setCurrentMode] = useState(apiConfig.getMode());
  const [rows, setRows] = useState<CaseRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);
  const [connectionStatus, setStatus] = useState<BackendConnectionStatus>('connecting');

  const isLive = mode === 'LIVE_BACKEND';
  function refresh() {
    setRows([]);
    setLoading(true);
    setError(false);
    setRevision(n => n + 1);
  }

  function setMode(next: DataSourceMode) {
    apiConfig.setMode(next);
    setCurrentMode(next);
    refresh();
  }

  useEffect(() => {
    let active = true;
    if (isLive) {
      setStatus('connecting');
      getBackendHealth().then(health => {
        if (active) setStatus(['ok', 'healthy'].includes(health.status) ? 'connected' : 'error');
      }).catch(() => { if (active) setStatus('offline'); });
    }
    dataSource.getRecoveryCases().then(cases => {
      if (active) setRows(cases.sort((a, b) => b.date.localeCompare(a.date)));
    }).catch(() => {
      if (active) setError(true);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [isLive, revision]);

  return { mode, isLive, setMode, connectionStatus, revision, rows, loading, error, refresh };
}

export const DataSourceContext = createContext<ReturnType<typeof useWorkspace> | null>(null);

export function useDataSource() {
  const context = useContext(DataSourceContext);
  if (!context) throw new Error('Missing workspace provider');
  return context;
}
