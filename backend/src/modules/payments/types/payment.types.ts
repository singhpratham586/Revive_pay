// ============================================================
// RevivePay — Payment Domain Types & Failure Taxonomy
// ============================================================

export enum SimulationScenario {
  SUCCESS = 'SUCCESS',
  PENDING = 'PENDING',
  INSUFFICIENT_FUNDS = 'INSUFFICIENT_FUNDS',
  MANDATE_FAILED = 'MANDATE_FAILED',
  BANK_DECLINED = 'BANK_DECLINED',
  NETWORK_TIMEOUT = 'NETWORK_TIMEOUT',
  GATEWAY_ERROR = 'GATEWAY_ERROR',
  AUTHENTICATION_FAILED = 'AUTHENTICATION_FAILED',
  LIMIT_EXCEEDED = 'LIMIT_EXCEEDED',
  UNKNOWN_ERROR = 'UNKNOWN_ERROR',
}

export enum SemanticFailureCategory {
  TRANSIENT_FINANCIAL = 'TRANSIENT_FINANCIAL',
  TRANSIENT_TECHNICAL = 'TRANSIENT_TECHNICAL',
  MANDATE_ISSUE = 'MANDATE_ISSUE',
  BANK_DECLINE = 'BANK_DECLINE',
  AUTHENTICATION_ERROR = 'AUTHENTICATION_ERROR',
  UNKNOWN = 'UNKNOWN',
}

export interface ClassifiedFailure {
  rawErrorCode: string;
  category: SemanticFailureCategory;
  isRetryable: boolean;
  description: string;
}
