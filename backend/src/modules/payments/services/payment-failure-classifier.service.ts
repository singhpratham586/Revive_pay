import { Injectable } from '@nestjs/common';
import {
  SemanticFailureCategory,
  ClassifiedFailure,
} from '../types/payment.types';

@Injectable()
export class PaymentFailureClassifier {
  /**
   * Translates raw gateway error codes into domain-level semantic recovery categories
   */
  classify(errorCode?: string | null): ClassifiedFailure {
    if (!errorCode) {
      return {
        rawErrorCode: 'NONE',
        category: SemanticFailureCategory.UNKNOWN,
        isRetryable: false,
        description: 'No failure error code provided',
      };
    }

    const normalizedCode = errorCode.toUpperCase().trim();

    // 1. Transient Financial Shortage
    if (
      normalizedCode.includes('INSUFFICIENT_FUNDS') ||
      normalizedCode.includes('LOW_BALANCE') ||
      normalizedCode.includes('LIMIT_EXCEEDED') ||
      normalizedCode === 'BAD_REQUEST_INSUFFICIENT_FUNDS'
    ) {
      return {
        rawErrorCode: errorCode,
        category: SemanticFailureCategory.TRANSIENT_FINANCIAL,
        isRetryable: true,
        description: 'Temporary insufficient balance in customer linked bank account',
      };
    }

    // 2. Transient Technical Outages & Timeouts
    if (
      normalizedCode.includes('TIMEOUT') ||
      normalizedCode.includes('GATEWAY_ERROR') ||
      normalizedCode.includes('NETWORK') ||
      normalizedCode.includes('SYSTEM_OUTAGE') ||
      normalizedCode.includes('BANK_SYSTEM_UNAVAILABLE')
    ) {
      return {
        rawErrorCode: errorCode,
        category: SemanticFailureCategory.TRANSIENT_TECHNICAL,
        isRetryable: true,
        description: 'Temporary technical glitch or network timeout on the payment switch',
      };
    }

    // 3. Mandate State & Regulatory Issues
    if (
      normalizedCode.includes('MANDATE') ||
      normalizedCode.includes('E_MANDATE') ||
      normalizedCode.includes('NACH_DECLINED')
    ) {
      return {
        rawErrorCode: errorCode,
        category: SemanticFailureCategory.MANDATE_ISSUE,
        isRetryable: false,
        description: 'Mandate agreement has expired, failed, or has invalid token limits',
      };
    }

    // 4. Hard Bank Declines
    if (
      normalizedCode.includes('DECLINED') ||
      normalizedCode.includes('DO_NOT_HONOR') ||
      normalizedCode.includes('ACCOUNT_BLOCKED') ||
      normalizedCode.includes('CARD_EXPIRED')
    ) {
      return {
        rawErrorCode: errorCode,
        category: SemanticFailureCategory.BANK_DECLINE,
        isRetryable: false,
        description: 'Hard rejection by issuing bank (Account blocked or payment instrument disabled)',
      };
    }

    // 5. Authentication & Customer Interaction Issues
    if (
      normalizedCode.includes('AUTH') ||
      normalizedCode.includes('OTP') ||
      normalizedCode.includes('2FA')
    ) {
      return {
        rawErrorCode: errorCode,
        category: SemanticFailureCategory.AUTHENTICATION_ERROR,
        isRetryable: true,
        description: 'Customer authentication timed out or 2FA challenge was not completed',
      };
    }

    // 6. Fallback Unclassified
    return {
      rawErrorCode: errorCode,
      category: SemanticFailureCategory.UNKNOWN,
      isRetryable: false,
      description: 'Unclassified payment failure error',
    };
  }
}
