// ============================================================
// RevivePay — Central Data Source Abstraction Types
// ============================================================

import { DataSourceMode } from '../api/types';
import type {
  RevenueChartData,
  FailureBreakdownData,
  RecoveryActionData,
  AgentHealthItem,
  ActivityFeedItem,
} from '@/types';

export type BackendConnectionStatus = 'connected' | 'connecting' | 'offline' | 'error';

export interface DashboardOverviewData {
  revenueAtRiskFormatted: string;
  revenueRecoveredFormatted: string;
  revenueAtRiskPaise: number;
  revenueRecoveredPaise: number;
  recoveryRate: number;
  complianceViolations: number;
  activeRecoveryCases: number;
  humanEscalations: number;
  totalRecoveryCases: number;
  recoveredCases: number;
  duplicateExecutionsPrevented: number;
  revenueChartData: RevenueChartData[];
  failureBreakdown: FailureBreakdownData[];
  recoveryActionData: RecoveryActionData[];
  activityFeed: ActivityFeedItem[];
  agentHealth: AgentHealthItem[];
}

export interface DataSourceContextState {
  mode: DataSourceMode;
  setMode: (mode: DataSourceMode) => void;
  connectionStatus: BackendConnectionStatus;
  connectionError?: string | null;
  refreshHealth: () => Promise<void>;
}
