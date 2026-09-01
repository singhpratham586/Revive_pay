// ============================================================
// RevivePay — Custom Hook for Data Source & Connection Status
// ============================================================

import { useState, useEffect, useCallback } from 'react';
import { apiConfig } from '@/services/api/config';
import { getBackendHealth } from '@/services/api/health';
import { DataSourceMode } from '@/services/api/types';
import { BackendConnectionStatus } from '@/services/data-source/types';

export function useDataSource() {
  const [mode, setModeState] = useState<DataSourceMode>(apiConfig.getMode());
  const [connectionStatus, setConnectionStatus] = useState<BackendConnectionStatus>('connecting');
  const [connectionError, setConnectionError] = useState<string | null>(null);

  const checkHealth = useCallback(async () => {
    try {
      setConnectionStatus('connecting');
      const health = await getBackendHealth();
      if (health && (health.status === 'ok' || health.status === 'healthy' || health.service)) {
        setConnectionStatus('connected');
        setConnectionError(null);
      } else {
        setConnectionStatus('error');
        setConnectionError('Unexpected response from backend');
      }
    } catch (err: any) {
      setConnectionStatus('offline');
      setConnectionError(err.message || 'Backend is currently offline');
    }
  }, []);

  useEffect(() => {
    if (mode === 'LIVE_BACKEND') {
      checkHealth();
    } else {
      setConnectionStatus('connected');
      setConnectionError(null);
    }
  }, [mode, checkHealth]);

  const setMode = useCallback((newMode: DataSourceMode) => {
    apiConfig.setMode(newMode);
    setModeState(newMode);
  }, []);

  return {
    mode,
    setMode,
    isLive: mode === 'LIVE_BACKEND',
    isSimulator: mode === 'SIMULATOR',
    connectionStatus,
    connectionError,
    refreshHealth: checkHealth,
  };
}
