import { apiConfig } from '../api/config';
import { getDashboardAnalytics } from '../api/analytics.api';
import { listRecoveryCases } from '../api/cases.api';
import { listPolicyRules } from '../api/compliance.api';
import { listAuditLogs, verifyAuditChain, AuditQueryDto } from '../api/audit.api';
import { generateMockData } from '@/data/mockData';
import { formatCurrencyFull } from '@/lib/utils';
import { liveCase, sampleCase, summarize } from './portfolio';
import type { DashboardOverviewData } from './types';

// Keep failed or empty API responses distinct from the simulator dataset.
export const dataSource = {
  async getDashboardOverview(): Promise<DashboardOverviewData> {
    if (apiConfig.isLiveMode()) {
      const data = await getDashboardAnalytics();
      return {
        ...data, activeRecoveryCases: data.inProgressCases, humanEscalations: data.escalatedCases,
        revenueChartData: [], failureBreakdown: [], recoveryActionData: [], activityFeed: [], agentHealth: [],
      };
    }
    const mock = generateMockData();
    const totals = summarize(mock.cases.map(sampleCase));
    return {
      revenueAtRiskFormatted: formatCurrencyFull(totals.atRisk),
      revenueRecoveredFormatted: formatCurrencyFull(totals.recovered),
      revenueAtRiskPaise: totals.atRisk * 100, revenueRecoveredPaise: totals.recovered * 100,
      recoveryRate: totals.rate, complianceViolations: 0, activeRecoveryCases: totals.active,
      humanEscalations: totals.escalated, totalRecoveryCases: totals.total, recoveredCases: totals.settled,
      duplicateExecutionsPrevented: 3, revenueChartData: mock.revenueChartData,
      failureBreakdown: mock.failureBreakdown, recoveryActionData: mock.recoveryActionData,
      activityFeed: mock.activityFeed, agentHealth: mock.agentHealth,
    };
  },

  async getRecoveryCases() {
    if (!apiConfig.isLiveMode()) return generateMockData().cases.map(sampleCase);
    const first = await listRecoveryCases();
    const rows = first.items.map(liveCase);
    for (let page = 2; page <= first.totalPages; page++) {
      const next = await listRecoveryCases({ page });
      rows.push(...next.items.map(liveCase));
    }
    return rows;
  },

  async getAuditLogs(query?: AuditQueryDto) {
    if (apiConfig.isLiveMode()) return listAuditLogs(query);
    const items = generateMockData().auditEvents;
    return { items, total: items.length, page: 1, limit: items.length, totalPages: 1 };
  },

  async getPolicyRules() {
    return apiConfig.isLiveMode() ? listPolicyRules() : generateMockData().complianceRules;
  },

  async verifyAuditChain() {
    if (apiConfig.isLiveMode()) return verifyAuditChain();
    return null;
  },
};
