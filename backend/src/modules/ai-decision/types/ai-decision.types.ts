// ============================================================
// RevivePay — AI Decision Engine & Fallback Matrix Types
// ============================================================

export enum RecommendedRecoveryAction {
  IMMEDIATE_RETRY = 'IMMEDIATE_RETRY',
  DELAYED_RETRY = 'DELAYED_RETRY',
  CUSTOMER_NOTIFICATION = 'CUSTOMER_NOTIFICATION',
  MANUAL_REVIEW = 'MANUAL_REVIEW',
  STOP_RECOVERY = 'STOP_RECOVERY',
}

export enum FailureCategory {
  TRANSIENT = 'TRANSIENT',
  CUSTOMER_FUNDS = 'CUSTOMER_FUNDS',
  MANDATE = 'MANDATE',
  CONFIGURATION = 'CONFIGURATION',
  PROVIDER = 'PROVIDER',
  UNKNOWN = 'UNKNOWN',
}

export enum RiskLevel {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
}

export interface StructuredAIDecision {
  recommendedAction: RecommendedRecoveryAction;
  confidenceScore: number; // 0 to 100
  problemSummary: string;
  rationaleFactors: string[];
  optimalRetryWindow: string | null; // ISO-8601 string or window descriptor
  failureCategory: FailureCategory;
  riskLevel: RiskLevel;
  isFallback: boolean;
}

export interface DiagnosisContext {
  organizationId: string;
  caseId: string;
  paymentId: string;
  amountInPaise: number;
  currency: string;
  gatewayErrorCode?: string | null;
  failureReason?: string | null;
  subscriptionPlan?: string | null;
  customerRiskScore?: number | null;
  customerOptedOut: boolean;
  mandateStatus?: string | null;
  mandateRetryCount: number;
  mandateMaxRetries: number;
  mandateNextEligibleRetry?: Date | null;
  previousAttemptsCount: number;
  failedAt?: Date | null;
}
