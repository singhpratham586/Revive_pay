import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { PolicyAnalyticsDto } from '../dto/policy-analytics.dto';
import { ExecutionAnalyticsDto } from '../dto/execution-analytics.dto';
import { AIAnalyticsDto } from '../dto/ai-analytics.dto';
import { PolicyVerdict, RecoveryAttemptStatus, RecoveryStage } from '@prisma/client';

@Injectable()
export class DomainMetricsService {
  private readonly logger = new Logger(DomainMetricsService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Retrieves policy guard authorization and block statistics
   */
  async getPolicyAnalytics(organizationId: string): Promise<PolicyAnalyticsDto> {
    const checks = await this.prisma.policyCheck.findMany({
      where: { organizationId },
    });

    const totalEvaluations = checks.length;
    let approvedCount = 0;
    let blockedCount = 0;
    const ruleBlockMap: Record<string, number> = {};

    for (const c of checks) {
      if (c.verdict === PolicyVerdict.APPROVED) {
        approvedCount++;
      } else {
        blockedCount++;
        ruleBlockMap[c.ruleCode] = (ruleBlockMap[c.ruleCode] || 0) + 1;
      }
    }

    const topBlockedRules = Object.entries(ruleBlockMap)
      .map(([ruleCode, count]) => ({ ruleCode, count }))
      .sort((a, b) => b.count - a.count);

    const approvalRate =
      totalEvaluations > 0
        ? Number(((approvedCount / totalEvaluations) * 100).toFixed(2))
        : 0;
    const blockRate =
      totalEvaluations > 0
        ? Number(((blockedCount / totalEvaluations) * 100).toFixed(2))
        : 0;

    return {
      totalEvaluations,
      approvedCount,
      blockedCount,
      approvalRate,
      blockRate,
      topBlockedRules,
    };
  }

  /**
   * Retrieves execution performance, success rates, and idempotency prevention counts
   */
  async getExecutionAnalytics(organizationId: string): Promise<ExecutionAnalyticsDto> {
    const [attempts, duplicateLogsCount] = await Promise.all([
      this.prisma.recoveryAttempt.findMany({
        where: { organizationId },
      }),
      this.prisma.auditLog.count({
        where: { organizationId, action: 'EXECUTION_DUPLICATE_PREVENTED' },
      }),
    ]);

    const totalAttempts = attempts.length;
    let successfulAttempts = 0;
    let failedAttempts = 0;

    for (const a of attempts) {
      if (a.status === RecoveryAttemptStatus.SUCCESS) {
        successfulAttempts++;
      } else if (a.status === RecoveryAttemptStatus.FAILED) {
        failedAttempts++;
      }
    }

    const executionSuccessRate =
      totalAttempts > 0
        ? Number(((successfulAttempts / totalAttempts) * 100).toFixed(2))
        : 0;

    return {
      totalAttempts,
      successfulAttempts,
      failedAttempts,
      duplicateExecutionsPrevented: duplicateLogsCount,
      executionSuccessRate,
    };
  }

  /**
   * Retrieves AI decision telemetry, Gemini success vs offline fallback metrics
   */
  async getAIAnalytics(organizationId: string): Promise<AIAnalyticsDto> {
    const decisions = await this.prisma.aIDecision.findMany({
      where: { organizationId },
    });

    const totalDecisions = decisions.length;
    let aiPoweredCount = 0;
    let fallbackCount = 0;
    let confidenceSum = 0;

    for (const d of decisions) {
      confidenceSum += d.confidenceScore;
      if (d.isFallback) {
        fallbackCount++;
      } else {
        aiPoweredCount++;
      }
    }

    const fallbackRate =
      totalDecisions > 0
        ? Number(((fallbackCount / totalDecisions) * 100).toFixed(2))
        : 0;
    const averageConfidenceScore =
      totalDecisions > 0
        ? Number((confidenceSum / totalDecisions).toFixed(1))
        : 0;

    return {
      totalDecisions,
      aiPoweredDecisions: aiPoweredCount,
      fallbackDecisions: fallbackCount,
      fallbackRate,
      averageConfidenceScore,
    };
  }

  /**
   * Retrieves recovery timing and duration metrics
   */
  async getRecoveryTiming(organizationId: string) {
    const recoveredCases = await this.prisma.recoveryCase.findMany({
      where: {
        organizationId,
        currentStage: RecoveryStage.RECOVERED,
        resolvedAt: { not: null },
      },
    });

    let totalDurationSeconds = 0;
    let count = 0;

    for (const c of recoveredCases) {
      if (c.resolvedAt && c.createdAt) {
        const diffSec = Math.max(
          1,
          Math.floor((c.resolvedAt.getTime() - c.createdAt.getTime()) / 1000),
        );
        totalDurationSeconds += diffSec;
        count++;
      }
    }

    const avgSec = count > 0 ? Math.round(totalDurationSeconds / count) : 0;
    const avgMin = Number((avgSec / 60).toFixed(1));

    return {
      recoveredCasesCount: count,
      averageRecoveryTimeSeconds: avgSec,
      averageRecoveryTimeMinutes: avgMin,
    };
  }
}
