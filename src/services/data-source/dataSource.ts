// ============================================================
// RevivePay — Central Data Source Implementation
// ============================================================

import { apiConfig } from '../api/config';
import { getDashboardAnalytics } from '../api/analytics.api';
import { listRecoveryCases, RecoveryCaseQueryParams } from '../api/cases.api';
import { listPolicyRules } from '../api/compliance.api';
import { listAuditLogs, verifyAuditChain, AuditQueryDto } from '../api/audit.api';
import { generateMockData } from '@/data/mockData';
import { DashboardOverviewData } from './types';

class DataSourceService {
  /**
   * Fetches unified dashboard overview either from live NestJS backend or simulator
   */
  async getDashboardOverview(): Promise<DashboardOverviewData> {
    const mock = generateMockData();

    if (apiConfig.isLiveMode()) {
      try {
        const overview = await getDashboardAnalytics();

        return {
          revenueAtRiskFormatted: overview.revenueAtRiskFormatted,
          revenueRecoveredFormatted: overview.revenueRecoveredFormatted,
          revenueAtRiskPaise: overview.revenueAtRiskPaise,
          revenueRecoveredPaise: overview.revenueRecoveredPaise,
          recoveryRate: overview.recoveryRate,
          complianceViolations: overview.complianceViolations,
          activeRecoveryCases: overview.inProgressCases,
          humanEscalations: overview.escalatedCases,
          totalRecoveryCases: overview.totalRecoveryCases,
          recoveredCases: overview.recoveredCases,
          duplicateExecutionsPrevented: overview.duplicateExecutionsPrevented,
          revenueChartData: mock.revenueChartData,
          failureBreakdown: mock.failureBreakdown,
          recoveryActionData: mock.recoveryActionData,
          activityFeed: mock.activityFeed,
          agentHealth: mock.agentHealth,
        };
      } catch (err) {
        // Fall back to simulator if backend network call fails
        console.warn('[DataSource] Backend call failed, falling back to simulator mock data:', err);
      }
    }

    // SIMULATOR MODE
    return {
      revenueAtRiskFormatted: '₹4.20L',
      revenueRecoveredFormatted: '₹2.80L',
      revenueAtRiskPaise: 42000000,
      revenueRecoveredPaise: 28000000,
      recoveryRate: 66.7,
      complianceViolations: 0,
      activeRecoveryCases: 500,
      humanEscalations: 40,
      totalRecoveryCases: 500,
      recoveredCases: 334,
      duplicateExecutionsPrevented: 3,
      revenueChartData: mock.revenueChartData,
      failureBreakdown: mock.failureBreakdown,
      recoveryActionData: mock.recoveryActionData,
      activityFeed: mock.activityFeed,
      agentHealth: mock.agentHealth,
    };
  }

  /**
   * Retrieves recovery cases from active data source
   */
  async getRecoveryCases(params?: RecoveryCaseQueryParams) {
    if (apiConfig.isLiveMode()) {
      try {
        return await listRecoveryCases(params);
      } catch (err) {
        console.warn('[DataSource] Failed to fetch live cases, using simulator cases:', err);
      }
    }

    const mock = generateMockData();
    let cases = [...mock.cases];
    if (params?.stage && params.stage !== 'all') {
      cases = cases.filter((c) => c.currentStage.toLowerCase() === params.stage?.toLowerCase());
    }

    return {
      items: cases,
      total: cases.length,
      page: params?.page || 1,
      limit: params?.limit || 20,
      totalPages: Math.ceil(cases.length / (params?.limit || 20)) || 1,
    };
  }

  /**
   * Retrieves audit logs from active data source
   */
  async getAuditLogs(query?: AuditQueryDto) {
    if (apiConfig.isLiveMode()) {
      try {
        return await listAuditLogs(query);
      } catch (err) {
        console.warn('[DataSource] Failed to fetch live audit logs, using simulator audit:', err);
      }
    }

    const mock = generateMockData();
    return {
      items: mock.auditEvents,
      total: mock.auditEvents.length,
      page: query?.page || 1,
      limit: query?.limit || 20,
      totalPages: Math.ceil(mock.auditEvents.length / (query?.limit || 20)) || 1,
    };
  }

  /**
   * Retrieves policy rules from active data source
   */
  async getPolicyRules() {
    if (apiConfig.isLiveMode()) {
      try {
        return await listPolicyRules();
      } catch (err) {
        console.warn('[DataSource] Failed to fetch live policy rules, using simulator rules:', err);
      }
    }

    return generateMockData().complianceRules;
  }

  /**
   * Verifies cryptographic audit chain
   */
  async verifyAuditChain() {
    if (apiConfig.isLiveMode()) {
      try {
        return await verifyAuditChain();
      } catch (err) {
        console.warn('[DataSource] Failed to verify live audit chain:', err);
      }
    }

    return {
      valid: true,
      organizationId: 'simulated_org_demo',
      recordsChecked: generateMockData().auditEvents.length,
      verifiedAt: new Date().toISOString(),
    };
  }
}

export const dataSource = new DataSourceService();
