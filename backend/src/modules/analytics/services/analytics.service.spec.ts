import { Test, TestingModule } from '@nestjs/testing';
import { AnalyticsOverviewService } from './analytics-overview.service';
import { FunnelAnalyticsService } from './funnel-analytics.service';
import { DomainMetricsService } from './domain-metrics.service';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { RecoveryStage, PolicyVerdict, RecoveryAttemptStatus } from '@prisma/client';

describe('Analytics & Real-Time KPI Engine (Unit Tests)', () => {
  let overviewService: AnalyticsOverviewService;
  let funnelService: FunnelAnalyticsService;
  let domainMetricsService: DomainMetricsService;
  let prisma: PrismaService;

  const mockOrgId = 'org_acme_01';

  const mockCases = [
    {
      id: 'case_01',
      organizationId: mockOrgId,
      currentStage: RecoveryStage.RECOVERED,
      recoveredAmountInPaise: 249900,
      createdAt: new Date('2026-09-01T10:00:00.000Z'),
      resolvedAt: new Date('2026-09-01T10:15:00.000Z'),
      payment: { amountInPaise: 249900 },
    },
    {
      id: 'case_02',
      organizationId: mockOrgId,
      currentStage: RecoveryStage.RECOVERED,
      recoveredAmountInPaise: 99900,
      createdAt: new Date('2026-09-01T11:00:00.000Z'),
      resolvedAt: new Date('2026-09-01T11:30:00.000Z'),
      payment: { amountInPaise: 99900 },
    },
    {
      id: 'case_03',
      organizationId: mockOrgId,
      currentStage: RecoveryStage.ESCALATED,
      createdAt: new Date('2026-09-01T12:00:00.000Z'),
      resolvedAt: new Date('2026-09-01T12:45:00.000Z'),
      payment: { amountInPaise: 500000 },
    },
    {
      id: 'case_04',
      organizationId: mockOrgId,
      currentStage: RecoveryStage.ACTION_SCHEDULED,
      payment: { amountInPaise: 150000 },
    },
  ];

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AnalyticsOverviewService,
        FunnelAnalyticsService,
        DomainMetricsService,
        {
          provide: PrismaService,
          useValue: {
            payment: {
              count: jest.fn().mockResolvedValue(4),
            },
            recoveryCase: {
              findMany: jest.fn(async ({ where }) => {
                if (where.organizationId === mockOrgId) {
                  if (where.currentStage) {
                    return mockCases.filter((c) => c.currentStage === where.currentStage);
                  }
                  return mockCases;
                }
                return [];
              }),
            },
            policyCheck: {
              findMany: jest.fn().mockResolvedValue([
                { verdict: PolicyVerdict.APPROVED, ruleCode: 'MAX_RETRY_CAP' },
                { verdict: PolicyVerdict.APPROVED, ruleCode: 'RETRY_COOLDOWN' },
                { verdict: PolicyVerdict.BLOCKED, ruleCode: 'CUSTOMER_OPT_OUT' },
              ]),
            },
            recoveryAttempt: {
              findMany: jest.fn().mockResolvedValue([
                { status: RecoveryAttemptStatus.SUCCESS },
                { status: RecoveryAttemptStatus.SUCCESS },
                { status: RecoveryAttemptStatus.FAILED },
              ]),
            },
            aIDecision: {
              findMany: jest.fn().mockResolvedValue([
                { isFallback: false, confidenceScore: 90 },
                { isFallback: false, confidenceScore: 85 },
                { isFallback: true, confidenceScore: 65 },
              ]),
            },
            auditLog: {
              count: jest.fn().mockResolvedValue(2),
            },
          },
        },
      ],
    }).compile();

    overviewService = module.get<AnalyticsOverviewService>(AnalyticsOverviewService);
    funnelService = module.get<FunnelAnalyticsService>(FunnelAnalyticsService);
    domainMetricsService = module.get<DomainMetricsService>(DomainMetricsService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('Req 15 & 18-21: Overview metrics calculate integer paise revenue and recovery rate accurately', async () => {
    const overview = await overviewService.getOverview(mockOrgId);

    // Recovered: 249900 + 99900 = 349800 paise (₹3,498.00)
    expect(overview.revenueRecoveredPaise).toBe(349800);
    expect(overview.revenueRecoveredFormatted).toContain('3,498.00');

    // At Risk: escalated (500000) + in progress (150000) = 650000 paise (₹6,500.00)
    expect(overview.revenueAtRiskPaise).toBe(650000);

    // Recovery Rate: 2 / 4 = 50%
    expect(overview.recoveryRate).toBe(50);
    expect(overview.recoveredCases).toBe(2);
    expect(overview.escalatedCases).toBe(1);
    expect(overview.inProgressCases).toBe(1);
    expect(overview.duplicateExecutionsPrevented).toBe(2);
  });

  it('Req 17: Zero denominator for empty cases is handled safely without division by zero', async () => {
    const emptyOverview = await overviewService.getOverview('org_empty');
    expect(emptyOverview.recoveryRate).toBe(0);
    expect(emptyOverview.revenueRecoveredPaise).toBe(0);
    expect(emptyOverview.revenueAtRiskPaise).toBe(0);
  });

  it('Req 22: Funnel analytics returns all 8 stages with calculated percentage drop-offs', async () => {
    const funnel = await funnelService.getFunnel(mockOrgId);
    expect(funnel.stages.length).toBe(8);
    expect(funnel.stages[0].stage).toBe('DETECTED');
    expect(funnel.stages[7].stage).toBe('RECOVERED');
    expect(funnel.totalCases).toBe(4);
    expect(funnel.recoveredCases).toBe(2);
  });

  it('Req 23-27: Domain metrics calculate Policy, Execution, AI, and Recovery timing correctly', async () => {
    const policy = await domainMetricsService.getPolicyAnalytics(mockOrgId);
    expect(policy.totalEvaluations).toBe(3);
    expect(policy.approvedCount).toBe(2);
    expect(policy.blockedCount).toBe(1);
    expect(policy.approvalRate).toBe(66.67);

    const exec = await domainMetricsService.getExecutionAnalytics(mockOrgId);
    expect(exec.totalAttempts).toBe(3);
    expect(exec.successfulAttempts).toBe(2);
    expect(exec.executionSuccessRate).toBe(66.67);
    expect(exec.duplicateExecutionsPrevented).toBe(2);

    const ai = await domainMetricsService.getAIAnalytics(mockOrgId);
    expect(ai.totalDecisions).toBe(3);
    expect(ai.aiPoweredDecisions).toBe(2);
    expect(ai.fallbackDecisions).toBe(1);
    expect(ai.fallbackRate).toBe(33.33);
    expect(ai.averageConfidenceScore).toBe(80);

    const timing = await domainMetricsService.getRecoveryTiming(mockOrgId);
    expect(timing.recoveredCasesCount).toBe(2);
    expect(timing.averageRecoveryTimeSeconds).toBeGreaterThan(0);
  });
});
