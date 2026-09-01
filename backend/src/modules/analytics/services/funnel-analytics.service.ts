import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { RecoveryFunnelDto, FunnelStageDto } from '../dto/recovery-funnel.dto';
import { RecoveryStage } from '@prisma/client';

@Injectable()
export class FunnelAnalyticsService {
  private readonly logger = new Logger(FunnelAnalyticsService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Derives multi-stage recovery funnel progression metrics from actual database states
   */
  async getFunnel(organizationId: string): Promise<RecoveryFunnelDto> {
    const cases = await this.prisma.recoveryCase.findMany({
      where: { organizationId },
    });

    const totalCases = cases.length;

    let recoveredCount = 0;
    let escalatedCount = 0;
    let stoppedCount = 0;

    // Map stages
    const stageCounts: Record<string, number> = {
      DETECTED: 0,
      DIAGNOSING: 0,
      DECIDING: 0,
      COMPLIANCE_CHECK: 0,
      ACTION_SCHEDULED: 0,
      ACTION_EXECUTING: 0,
      VERIFYING: 0,
      RECOVERED: 0,
    };

    for (const c of cases) {
      if (c.currentStage === RecoveryStage.RECOVERED) {
        recoveredCount++;
        // Passed through all pipeline steps
        stageCounts.DETECTED++;
        stageCounts.DIAGNOSING++;
        stageCounts.DECIDING++;
        stageCounts.COMPLIANCE_CHECK++;
        stageCounts.ACTION_SCHEDULED++;
        stageCounts.ACTION_EXECUTING++;
        stageCounts.VERIFYING++;
        stageCounts.RECOVERED++;
      } else if (c.currentStage === RecoveryStage.ESCALATED) {
        escalatedCount++;
        stageCounts.DETECTED++;
        stageCounts.DIAGNOSING++;
      } else if (c.currentStage === RecoveryStage.STOPPED) {
        stoppedCount++;
        stageCounts.DETECTED++;
      } else {
        // In progress cases
        stageCounts.DETECTED++;
        if (c.diagnosedAt) stageCounts.DIAGNOSING++;
        if (c.decidedAt) stageCounts.DECIDING++;
        if (c.complianceCheckedAt) stageCounts.COMPLIANCE_CHECK++;
        if (c.actionScheduledAt) stageCounts.ACTION_SCHEDULED++;
        if (c.actionExecutedAt) stageCounts.ACTION_EXECUTING++;
        if (c.verifiedAt) stageCounts.VERIFYING++;
      }
    }

    const stageDefinitions = [
      { stage: 'DETECTED', label: 'Payment Failed' },
      { stage: 'DIAGNOSING', label: 'Diagnosing Root Cause' },
      { stage: 'DECIDING', label: 'AI Strategy Recommendation' },
      { stage: 'COMPLIANCE_CHECK', label: 'Deterministic Policy Guard' },
      { stage: 'ACTION_SCHEDULED', label: 'Asynchronous Retry Queue' },
      { stage: 'ACTION_EXECUTING', label: 'Idempotent Execution' },
      { stage: 'VERIFYING', label: 'Gateway Verification' },
      { stage: 'RECOVERED', label: 'Revenue Recovered' },
    ];

    const stages: FunnelStageDto[] = stageDefinitions.map((def) => {
      const count = stageCounts[def.stage] || 0;
      const percentage =
        totalCases > 0 ? Number(((count / totalCases) * 100).toFixed(1)) : 0;
      return {
        stage: def.stage,
        label: def.label,
        count,
        percentage,
      };
    });

    return {
      stages,
      totalCases,
      recoveredCases: recoveredCount,
      escalatedCases: escalatedCount,
      stoppedCases: stoppedCount,
    };
  }
}
