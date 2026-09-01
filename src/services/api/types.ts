// ============================================================
// RevivePay — Frontend API Bridge Types
// ============================================================

export type DataSourceMode = 'LIVE_BACKEND' | 'SIMULATOR';

export interface RequestConfig extends RequestInit {
  timeoutMs?: number;
  params?: Record<string, string | number | boolean | undefined>;
}

export interface ApiResponse<T = any> {
  data: T;
  status: number;
  statusText: string;
  headers: Headers;
}

export class ApiError extends Error {
  public readonly status: number;
  public readonly statusText: string;
  public readonly errorData?: any;

  constructor(status: number, statusText: string, message: string, errorData?: any) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.statusText = statusText;
    this.errorData = errorData;
  }
}

export interface ComponentHealth {
  status: 'healthy' | 'unhealthy' | 'degraded';
  details?: Record<string, any>;
}

export interface BackendHealthResponse {
  status: string;
  timestamp: string;
  service: string;
  version: string;
  environment: string;
  components?: {
    database?: ComponentHealth;
    redis?: ComponentHealth;
    [key: string]: any;
  };
}
