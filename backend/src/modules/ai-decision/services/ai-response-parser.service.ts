import { Injectable, Logger } from '@nestjs/common';
import {
  StructuredAIDecision,
  RecommendedRecoveryAction,
  FailureCategory,
  RiskLevel,
} from '../types/ai-decision.types';

@Injectable()
export class AIResponseParserService {
  private readonly logger = new Logger(AIResponseParserService.name);

  /**
   * Parses and strictly validates raw model output against the StructuredAIDecision schema
   */
  parseAndValidate(rawText: string): StructuredAIDecision {
    if (!rawText || typeof rawText !== 'string') {
      throw new Error('Empty or invalid model response text');
    }

    // Strip markdown code fences if present (e.g. ```json ... ```)
    let cleaned = rawText.trim();
    if (cleaned.startsWith('```json')) {
      cleaned = cleaned.replace(/^```json\s*/, '').replace(/\s*```$/, '');
    } else if (cleaned.startsWith('```')) {
      cleaned = cleaned.replace(/^```\s*/, '').replace(/\s*```$/, '');
    }

    let parsed: any;
    try {
      parsed = JSON.parse(cleaned);
    } catch (err: any) {
      this.logger.warn(`Failed to parse AI JSON response: ${err.message}`);
      throw new Error(`Invalid JSON returned by AI model: ${err.message}`);
    }

    // 1. Validate recommendedAction enum
    const validActions = Object.values(RecommendedRecoveryAction);
    if (!validActions.includes(parsed.recommendedAction)) {
      throw new Error(
        `Invalid recommendedAction: '${parsed.recommendedAction}'. Must be one of [${validActions.join(', ')}]`,
      );
    }

    // 2. Validate failureCategory enum
    const validCategories = Object.values(FailureCategory);
    if (!validCategories.includes(parsed.failureCategory)) {
      throw new Error(
        `Invalid failureCategory: '${parsed.failureCategory}'. Must be one of [${validCategories.join(', ')}]`,
      );
    }

    // 3. Validate riskLevel enum
    const validRiskLevels = Object.values(RiskLevel);
    if (!validRiskLevels.includes(parsed.riskLevel)) {
      throw new Error(
        `Invalid riskLevel: '${parsed.riskLevel}'. Must be one of [${validRiskLevels.join(', ')}]`,
      );
    }

    // 4. Validate and clamp confidenceScore (0 to 100)
    let confidence = Number(parsed.confidenceScore);
    if (isNaN(confidence)) {
      throw new Error(`Invalid confidenceScore: '${parsed.confidenceScore}'. Must be a number.`);
    }
    // If returned in 0.0 - 1.0 range, scale to 0 - 100
    if (confidence > 0 && confidence <= 1.0) {
      confidence = Math.round(confidence * 100);
    }
    confidence = Math.max(0, Math.min(100, Math.round(confidence)));

    // 5. Validate problemSummary
    const problemSummary =
      typeof parsed.problemSummary === 'string' && parsed.problemSummary.trim().length > 0
        ? parsed.problemSummary.trim()
        : 'Payment transaction failed';

    // 6. Validate rationaleFactors array
    const rationaleFactors = Array.isArray(parsed.rationaleFactors)
      ? parsed.rationaleFactors.map((f: any) => String(f).trim()).filter((f: string) => f.length > 0)
      : ['Automated telemetry analysis'];

    if (rationaleFactors.length === 0) {
      rationaleFactors.push('Diagnostic pattern analysis');
    }

    const optimalRetryWindow =
      typeof parsed.optimalRetryWindow === 'string' && parsed.optimalRetryWindow.trim().length > 0
        ? parsed.optimalRetryWindow.trim()
        : null;

    return {
      recommendedAction: parsed.recommendedAction as RecommendedRecoveryAction,
      confidenceScore: confidence,
      problemSummary,
      rationaleFactors,
      optimalRetryWindow,
      failureCategory: parsed.failureCategory as FailureCategory,
      riskLevel: parsed.riskLevel as RiskLevel,
      isFallback: false,
    };
  }
}
