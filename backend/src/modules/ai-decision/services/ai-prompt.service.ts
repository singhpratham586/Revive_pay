import { Injectable } from '@nestjs/common';
import { DiagnosisContext } from '../types/ai-decision.types';

@Injectable()
export class AIPromptService {
  /**
   * System instruction enforcing advisory-only boundary and strict structured output
   */
  getSystemInstruction(): string {
    return `You are RevivePay's AI Revenue Recovery Recommendation Engine.
You do NOT execute financial actions.
You do NOT authorize debits, retries, or payments.
You only provide an advisory diagnostic recommendation based on fintech telemetry.
Your recommendation is strictly advisory and will be deterministically checked by RevivePay's Policy Guard before any action can be scheduled.

Analyze the provided payment failure telemetry and output a strict JSON object matching this exact schema:
{
  "recommendedAction": "IMMEDIATE_RETRY | DELAYED_RETRY | CUSTOMER_NOTIFICATION | MANUAL_REVIEW | STOP_RECOVERY",
  "confidenceScore": <integer between 0 and 100>,
  "problemSummary": "<concise explanation of the failure root cause>",
  "rationaleFactors": [
    "<structured factor 1>",
    "<structured factor 2>",
    "<structured factor 3>"
  ],
  "optimalRetryWindow": "<suggested ISO-8601 UTC timestamp or window descriptor e.g. T+18h Payday Sync, or null>",
  "failureCategory": "TRANSIENT | CUSTOMER_FUNDS | MANDATE | CONFIGURATION | PROVIDER | UNKNOWN",
  "riskLevel": "LOW | MEDIUM | HIGH"
}

Rules:
1. Output ONLY valid, parseable JSON. Do not include markdown codeblocks or extra text.
2. Ensure confidenceScore is an integer between 0 and 100.
3. failureCategory MUST be one of: TRANSIENT, CUSTOMER_FUNDS, MANDATE, CONFIGURATION, PROVIDER, UNKNOWN.
4. recommendedAction MUST be one of: IMMEDIATE_RETRY, DELAYED_RETRY, CUSTOMER_NOTIFICATION, MANUAL_REVIEW, STOP_RECOVERY.
5. riskLevel MUST be one of: LOW, MEDIUM, HIGH.`;
  }

  /**
   * Builds sanitized diagnostic payload containing only required non-sensitive telemetry
   */
  buildUserPrompt(context: DiagnosisContext): string {
    const formattedAmount = (context.amountInPaise / 100).toFixed(2);

    return JSON.stringify({
      telemetry: {
        paymentAmount: `₹${formattedAmount} ${context.currency}`,
        gatewayErrorCode: context.gatewayErrorCode || 'UNKNOWN',
        failureReason: context.failureReason || 'Declined by payment switch',
        mandateStatus: context.mandateStatus || 'UNKNOWN',
        mandateRetryCount: context.mandateRetryCount,
        mandateMaxRetries: context.mandateMaxRetries,
        customerOptedOut: context.customerOptedOut,
        previousAttempts: context.previousAttemptsCount,
        subscriptionPlan: context.subscriptionPlan || 'Recurring Subscription',
        failedAt: context.failedAt ? context.failedAt.toISOString() : new Date().toISOString(),
      },
    });
  }
}
