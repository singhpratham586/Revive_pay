// ============================================================
// RevivePay — Frontend Health API Service
// ============================================================

import { apiClient } from './client';
import { BackendHealthResponse } from './types';

/**
 * Checks system diagnostics and backend infrastructure health
 */
export async function getBackendHealth(): Promise<BackendHealthResponse> {
  const response = await apiClient.get<BackendHealthResponse>('/health');
  return response.data;
}
