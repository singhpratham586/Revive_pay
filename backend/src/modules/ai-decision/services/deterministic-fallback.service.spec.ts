import { DeterministicFallbackService } from './deterministic-fallback.service';
import {
  DiagnosisContext,
  RecommendedRecoveryAction,
  FailureCategory,
  RiskLevel,
} from '../types/ai-decision.types';

describe('DeterministicFallbackService (Unit Tests)', () => {
  let fallbackService: DeterministicFallbackService;

  beforeEach(() => {
    fallbackService = new DeterministicFallbackService();
  });

  const baseContext: DiagnosisContext = {
    organizationId: 'org_acme_01',
    caseId: 'case_rec_01',
    paymentId: 'pay_01',
    amountInPaise: 249900,
    currency: 'INR',
    customerOptedOut: false,
    mandateStatus: 'ACTIVE',
    mandateRetryCount: 1,
    mandateMaxRetries: 3,
    previousAttemptsCount: 1,
  };

  it('Req 7: Customer Opted Out -> STOP_RECOVERY with isFallback=true', () => {
    const context: DiagnosisContext = { ...baseContext, customerOptedOut: true };
    const decision = fallbackService.generateFallbackDecision(context, 'Gemini Timeout');

    expect(decision.isFallback).toBe(true);
    expect(decision.recommendedAction).toBe(RecommendedRecoveryAction.STOP_RECOVERY);
    expect(decision.failureCategory).toBe(FailureCategory.CUSTOMER_FUNDS);
    expect(decision.riskLevel).toBe(RiskLevel.HIGH);
  });

  it('Req 8: Retry Cap Reached (3/3) -> STOP_RECOVERY with isFallback=true', () => {
    const context: DiagnosisContext = {
      ...baseContext,
      mandateRetryCount: 3,
      mandateMaxRetries: 3,
    };
    const decision = fallbackService.generateFallbackDecision(context, 'Rate Limit');

    expect(decision.isFallback).toBe(true);
    expect(decision.recommendedAction).toBe(RecommendedRecoveryAction.STOP_RECOVERY);
    expect(decision.failureCategory).toBe(FailureCategory.MANDATE);
  });

  it('Req 9: Revoked / Failed Mandate -> MANUAL_REVIEW', () => {
    const context: DiagnosisContext = {
      ...baseContext,
      mandateStatus: 'REVOKED',
    };
    const decision = fallbackService.generateFallbackDecision(context, 'API Down');

    expect(decision.isFallback).toBe(true);
    expect(decision.recommendedAction).toBe(RecommendedRecoveryAction.MANUAL_REVIEW);
    expect(decision.failureCategory).toBe(FailureCategory.MANDATE);
  });

  it('Req 10: High-Value Payment (>= ₹10,000) -> MANUAL_REVIEW', () => {
    const context: DiagnosisContext = {
      ...baseContext,
      amountInPaise: 1500000, // ₹15,000
    };
    const decision = fallbackService.generateFallbackDecision(context, 'Model Error');

    expect(decision.isFallback).toBe(true);
    expect(decision.recommendedAction).toBe(RecommendedRecoveryAction.MANUAL_REVIEW);
    expect(decision.riskLevel).toBe(RiskLevel.HIGH);
  });

  it('Req 11: Transient Gateway / Timeout Error -> DELAYED_RETRY (TRANSIENT)', () => {
    const context: DiagnosisContext = {
      ...baseContext,
      gatewayErrorCode: 'GATEWAY_TIMEOUT',
      failureReason: 'Bank switch network timeout',
    };
    const decision = fallbackService.generateFallbackDecision(context, 'Network Issue');

    expect(decision.isFallback).toBe(true);
    expect(decision.recommendedAction).toBe(RecommendedRecoveryAction.DELAYED_RETRY);
    expect(decision.failureCategory).toBe(FailureCategory.TRANSIENT);
    expect(decision.riskLevel).toBe(RiskLevel.LOW);
    expect(decision.optimalRetryWindow).toContain('Network Backoff');
  });

  it('Req 12: Insufficient Funds -> DELAYED_RETRY (CUSTOMER_FUNDS / Payday sync)', () => {
    const context: DiagnosisContext = {
      ...baseContext,
      gatewayErrorCode: 'BAD_REQUEST_INSUFFICIENT_FUNDS',
      failureReason: 'Insufficient balance in account',
    };
    const decision = fallbackService.generateFallbackDecision(context, 'Timeout');

    expect(decision.isFallback).toBe(true);
    expect(decision.recommendedAction).toBe(RecommendedRecoveryAction.DELAYED_RETRY);
    expect(decision.failureCategory).toBe(FailureCategory.CUSTOMER_FUNDS);
    expect(decision.optimalRetryWindow).toContain('Payday');
  });
});
