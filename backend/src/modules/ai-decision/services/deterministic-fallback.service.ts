import { Injectable, Logger } from '@nestjs/common';
import {
  DiagnosisContext,
  StructuredAIDecision,
  RecommendedRecoveryAction,
  FailureCategory,
  RiskLevel,
} from '../types/ai-decision.types';

@Injectable()
export class DeterministicFallbackService {
  private readonly logger = new Logger(DeterministicFallbackService.name);

  /**
   * Deterministic recovery strategy matrix requiring ZERO external AI or network calls
   */
  generateFallbackDecision(
    context: DiagnosisContext,
    fallbackReason: string,
  ): StructuredAIDecision {
    this.logger.warn(
      `[DeterministicFallbackService] Activating deterministic fallback matrix for Case '${context.caseId}'. Reason: ${fallbackReason}`,
    );

    const errCode = (context.gatewayErrorCode || '').toUpperCase();
    const reason = (context.failureReason || '').toUpperCase();
    const isHighValue = context.amountInPaise >= 1000000; // >= ₹10,000

    // 1. Customer Opted Out -> Immediate Stop
    if (context.customerOptedOut) {
      return {
        recommendedAction: RecommendedRecoveryAction.STOP_RECOVERY,
        confidenceScore: 95,
        problemSummary: 'Customer has explicitly opted out of payment recovery communications.',
        rationaleFactors: [
          'Customer opt-out flag is active in profile telemetry',
          'Statutory DPDP consent constraint enforces cessation of automated outreach',
          `Fallback activated: ${fallbackReason}`,
        ],
        optimalRetryWindow: null,
        failureCategory: FailureCategory.CUSTOMER_FUNDS,
        riskLevel: RiskLevel.HIGH,
        isFallback: true,
      };
    }

    // 2. Retry Cap Reached -> Stop Recovery
    if (context.mandateRetryCount >= context.mandateMaxRetries) {
      return {
        recommendedAction: RecommendedRecoveryAction.STOP_RECOVERY,
        confidenceScore: 90,
        problemSummary: `Maximum retry limit of ${context.mandateMaxRetries} attempts has been reached.`,
        rationaleFactors: [
          `Current retry sequence (${context.mandateRetryCount}) meets or exceeds max allowed (${context.mandateMaxRetries})`,
          'Mandate execution ceiling reached for current billing cycle',
          `Fallback activated: ${fallbackReason}`,
        ],
        optimalRetryWindow: null,
        failureCategory: FailureCategory.MANDATE,
        riskLevel: RiskLevel.HIGH,
        isFallback: true,
      };
    }

    // 3. Mandate Inactive / Revoked / Failed -> Manual Review
    const mandateStatus = (context.mandateStatus || '').toUpperCase();
    if (mandateStatus === 'REVOKED' || mandateStatus === 'FAILED' || mandateStatus === 'EXHAUSTED') {
      return {
        recommendedAction: RecommendedRecoveryAction.MANUAL_REVIEW,
        confidenceScore: 85,
        problemSummary: `Recurring payment mandate is in non-executable status '${mandateStatus}'.`,
        rationaleFactors: [
          `Mandate standing is ${mandateStatus} at issuing bank`,
          'Cannot re-debit without fresh mandate registration or customer mandate update',
          `Fallback activated: ${fallbackReason}`,
        ],
        optimalRetryWindow: null,
        failureCategory: FailureCategory.MANDATE,
        riskLevel: RiskLevel.HIGH,
        isFallback: true,
      };
    }

    // 4. High-Value Transaction -> Manual Review / Dual Authorization
    if (isHighValue) {
      const formattedAmount = (context.amountInPaise / 100).toLocaleString('en-IN');
      return {
        recommendedAction: RecommendedRecoveryAction.MANUAL_REVIEW,
        confidenceScore: 80,
        problemSummary: `High-value subscription payment (₹${formattedAmount}) requires operator oversight.`,
        rationaleFactors: [
          `Amount ₹${formattedAmount} exceeds automated retry threshold`,
          'Dual authorization required under financial risk policy',
          `Fallback activated: ${fallbackReason}`,
        ],
        optimalRetryWindow: null,
        failureCategory: FailureCategory.CONFIGURATION,
        riskLevel: RiskLevel.HIGH,
        isFallback: true,
      };
    }

    // 5. Transient Technical / Gateway / Network Timeout -> Delayed Retry
    if (
      errCode.includes('TIMEOUT') ||
      errCode.includes('GATEWAY') ||
      errCode.includes('NETWORK') ||
      errCode.includes('BANK_DOWN') ||
      reason.includes('TIMEOUT') ||
      reason.includes('NETWORK')
    ) {
      return {
        recommendedAction: RecommendedRecoveryAction.DELAYED_RETRY,
        confidenceScore: 88,
        problemSummary: 'Transient network failure or payment gateway timeout detected.',
        rationaleFactors: [
          'Failure signature matches temporary inter-bank routing degradation',
          'Mandate remains active and eligible for re-presentation',
          'Optimal backoff interval recommended to avoid switch congestion',
          `Fallback activated: ${fallbackReason}`,
        ],
        optimalRetryWindow: 'T+4h Dynamic Network Backoff Window',
        failureCategory: FailureCategory.TRANSIENT,
        riskLevel: RiskLevel.LOW,
        isFallback: true,
      };
    }

    // 6. Insufficient Funds / Balance -> Payday Sync Delayed Retry
    if (
      errCode.includes('INSUFFICIENT') ||
      errCode.includes('FUNDS') ||
      errCode.includes('BALANCE') ||
      reason.includes('INSUFFICIENT') ||
      reason.includes('BALANCE')
    ) {
      return {
        recommendedAction: RecommendedRecoveryAction.DELAYED_RETRY,
        confidenceScore: 82,
        problemSummary: 'Customer account had insufficient balance at presentation time.',
        rationaleFactors: [
          'Decline indicates temporary liquidity timing mismatch rather than churn',
          'Synchronizing retry with standard liquidity window (08:30 IST / Payday)',
          `Customer retry attempt ${context.mandateRetryCount + 1} of ${context.mandateMaxRetries}`,
          `Fallback activated: ${fallbackReason}`,
        ],
        optimalRetryWindow: 'T+24h at 08:30 IST (Payday Liquidity Window)',
        failureCategory: FailureCategory.CUSTOMER_FUNDS,
        riskLevel: RiskLevel.MEDIUM,
        isFallback: true,
      };
    }

    // 7. Default Safe Fallback
    return {
      recommendedAction: RecommendedRecoveryAction.DELAYED_RETRY,
      confidenceScore: 75,
      problemSummary: 'Payment decline requires scheduled re-attempt with smart retry cooldown.',
      rationaleFactors: [
        'Deterministic rule matched default recovery strategy',
        'Mandate is active with remaining retry quota',
        `Fallback activated: ${fallbackReason}`,
      ],
      optimalRetryWindow: 'T+12h at 09:00 IST',
      failureCategory: FailureCategory.UNKNOWN,
      riskLevel: RiskLevel.MEDIUM,
      isFallback: true,
    };
  }
}
