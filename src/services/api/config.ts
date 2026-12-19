// ============================================================
// RevivePay — API Bridge Configuration & Mode Switcher
// ============================================================

import { DataSourceMode } from './types';
import { tokenStorage } from './token';

// Default configuration from Vite environment or fallbacks
export const demoOnly = import.meta.env.VITE_DEMO_ONLY === 'true';
const DEFAULT_API_URL = demoOnly ? '' :
  import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1';

const INITIAL_MODE: DataSourceMode = demoOnly ? 'SIMULATOR' :
  tokenStorage.getAccessToken() || import.meta.env.VITE_DATA_SOURCE_MODE === 'LIVE_BACKEND'
    ? 'LIVE_BACKEND' : 'SIMULATOR';

export interface ApiConfiguration {
  baseUrl: string;
  defaultTimeoutMs: number;
  mode: DataSourceMode;
}

class ConfigManager {
  private config: ApiConfiguration = {
    baseUrl: DEFAULT_API_URL,
    defaultTimeoutMs: 10000,
    mode: INITIAL_MODE,
  };

  /**
   * Returns current active base URL
   */
  getBaseUrl(): string {
    return this.config.baseUrl.replace(/\/+$/, '');
  }

  /**
   * Sets custom base URL at runtime
   */
  setBaseUrl(url: string): void {
    this.config.baseUrl = url;
  }

  /**
   * Returns current data source mode ('LIVE_BACKEND' | 'SIMULATOR')
   */
  getMode(): DataSourceMode {
    return this.config.mode;
  }

  /**
   * Switches data source mode at runtime
   */
  setMode(mode: DataSourceMode): void {
    this.config.mode = mode;
  }

  /**
   * Checks if application is running in Live Backend mode
   */
  isLiveMode(): boolean {
    return this.config.mode === 'LIVE_BACKEND';
  }

  /**
   * Checks if application is running in In-Browser Simulator mode
   */
  isSimulatorMode(): boolean {
    return this.config.mode === 'SIMULATOR';
  }

  /**
   * Returns default request timeout in milliseconds
   */
  getDefaultTimeout(): number {
    return this.config.defaultTimeoutMs;
  }
}

export const apiConfig = new ConfigManager();
