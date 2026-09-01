import {
  Injectable,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { GeminiProviderService } from './services/gemini-provider.service';
import { DeterministicFallbackService } from './services/deterministic-fallback.service';
import { AIDecisionRequestDto } from './dto/ai-decision-request.dto';
import {
  AIDecisionResponseDto,
  AIDecisionDataDto,
} from './dto/ai-decision-response.dto';
import {
  DiagnosisContext,
  StructuredAIDecision,
  RecommendedRecoveryAction,
  FailureCategory,
  RiskLevel,
} from './types/ai-decision.types';

@Injectable()
export class AIDecisionService {
  private readonly logger = new Logger(AIDecisionService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly geminiProvider: GeminiProviderService,
    private readonly fallbackService: DeterministicFallbackService,
  ) {}

  /**
   * Diagnoses a failed payment recovery case using Gemini with automated deterministic fallback
   */
  async analyzeCase(
    organizationId: string,
    dto: AIDecisionRequestDto,
  ): Promise<AIDecisionResponseDto> {
    // 1. Quota Protection: Return existing valid decision if not forcing refresh
    if (!dto.forceRefresh) {
      const existing = await this.prisma.aIDecision.findFirst({
        where: {
          caseId: dto.recoveryCaseId,
          organizationId,
        },
        orderBy: { createdAt: 'desc' },
      });

      if (existing) {
        this.logger.log(
          `[AIDecisionService] Returning cached decision for Case '${dto.recoveryCaseId}' (Quota Optimization)`,
        );
        return this.mapToResponse(existing);
      }
    }

    // 2. Load recovery case telemetry
    const recoveryCase = await this.prisma.recoveryCase.findFirst({
      where: {
        id: dto.recoveryCaseId,
        organizationId,
      },
      include: {
        payment: {
          include: {
            subscription: {
              include: {
                customer: {
                  include: {
                    mandates: {
                      orderBy: { createdAt: 'desc' },
                    },
                  },
                },
              },
            },
          },
        },
        recoveryAttempts: true,
      },
    });

    if (!recoveryCase) {
      throw new NotFoundException(
        `RecoveryCase '${dto.recoveryCaseId}' not found within your organization`,
      );
    }

    const customer = recoveryCase.payment?.subscription?.customer;
    const mandate = customer?.mandates?.[0] || null;
    const payment = recoveryCase.payment;

    // 3. Assemble sanitized diagnosis context
    const context: DiagnosisContext = {
      organizationId,
      caseId: recoveryCase.id,
      paymentId: recoveryCase.paymentId,
      amountInPaise: payment?.amountInPaise || 0,
      currency: payment?.currency || 'INR',
      gatewayErrorCode: payment?.gatewayErrorCode || null,
      failureReason: payment?.failureReason || null,
      subscriptionPlan: recoveryCase.payment?.subscription?.planName || null,
      customerRiskScore: customer?.riskScore || 0,
      customerOptedOut: customer?.optedOut || false,
      mandateStatus: mandate?.status || null,
      mandateRetryCount: mandate?.retryCount || 0,
      mandateMaxRetries: mandate?.maxRetries || 3,
      mandateNextEligibleRetry: mandate?.nextEligibleRetry || null,
      previousAttemptsCount: recoveryCase.recoveryAttempts?.length || 0,
      failedAt: payment?.createdAt || null,
    };

    // 4. Attempt Gemini diagnosis with automated deterministic fallback on ANY failure
    let decision: StructuredAIDecision;

    try {
      this.logger.log(
        `[AIDecisionService] Requesting Gemini diagnosis for Case '${recoveryCase.id}'...`,
      );
      decision = await this.geminiProvider.generateDiagnosis(context);
      this.logger.log(
        `[AIDecisionService] Gemini diagnosis succeeded for Case '${recoveryCase.id}'. Action: ${decision.recommendedAction}`,
      );
    } catch (err: any) {
      this.logger.warn(
        `[AIDecisionService] Gemini diagnosis failed/unavailable (${err.message}). Activating deterministic fallback...`,
      );
      decision = this.fallbackService.generateFallbackDecision(context, err.message);
    }

    // 5. Persist AIDecision record in database
    const created = await this.prisma.aIDecision.create({
      data: {
        organizationId,
        caseId: recoveryCase.id,
        isFallback: decision.isFallback,
        problemSummary: decision.problemSummary,
        recommendedAction: decision.recommendedAction,
        confidenceScore: decision.confidenceScore,
        rationaleFactors: decision.rationaleFactors,
        optimalRetryWindow: decision.optimalRetryWindow,
        failureCategory: decision.failureCategory,
        riskLevel: decision.riskLevel,
      },
    });

    return this.mapToResponse(created);
  }

  /**
   * Retrieves the latest stored AI decision for a given recovery case
   */
  async getDecisionByCaseId(
    caseId: string,
    organizationId: string,
  ): Promise<AIDecisionResponseDto> {
    const decision = await this.prisma.aIDecision.findFirst({
      where: {
        caseId,
        organizationId,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!decision) {
      throw new NotFoundException(
        `No AI decision found for RecoveryCase '${caseId}' in your organization`,
      );
    }

    return this.mapToResponse(decision);
  }

  /**
   * Maps Prisma record to clean API response DTO
   */
  private mapToResponse(record: any): AIDecisionResponseDto {
    const data: AIDecisionDataDto = {
      recommendedAction: record.recommendedAction as RecommendedRecoveryAction,
      confidenceScore: Math.round(
        record.confidenceScore <= 1.0 && record.confidenceScore > 0
          ? record.confidenceScore * 100
          : record.confidenceScore,
      ),
      problemSummary: record.problemSummary,
      rationaleFactors: record.rationaleFactors || [],
      optimalRetryWindow: record.optimalRetryWindow || null,
      failureCategory: (record.failureCategory as FailureCategory) || FailureCategory.UNKNOWN,
      riskLevel: (record.riskLevel as RiskLevel) || RiskLevel.LOW,
      isFallback: record.isFallback,
    };

    return {
      success: true,
      id: record.id,
      caseId: record.caseId,
      organizationId: record.organizationId,
      data,
      createdAt: record.createdAt,
    };
  }
}
