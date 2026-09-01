import { PaymentFailureClassifier } from './payment-failure-classifier.service';
import { SemanticFailureCategory } from '../types/payment.types';

describe('PaymentFailureClassifier (Unit Tests)', () => {
  let classifier: PaymentFailureClassifier;

  beforeEach(() => {
    classifier = new PaymentFailureClassifier();
  });

  it('Req 11: should classify insufficient funds as TRANSIENT_FINANCIAL with isRetryable=true', () => {
    const res1 = classifier.classify('BAD_REQUEST_INSUFFICIENT_FUNDS');
    expect(res1.category).toBe(SemanticFailureCategory.TRANSIENT_FINANCIAL);
    expect(res1.isRetryable).toBe(true);

    const res2 = classifier.classify('LIMIT_EXCEEDED');
    expect(res2.category).toBe(SemanticFailureCategory.TRANSIENT_FINANCIAL);
    expect(res2.isRetryable).toBe(true);
  });

  it('Req 12: should classify hard bank decline as BANK_DECLINE with isRetryable=false', () => {
    const res1 = classifier.classify('BANK_DECLINED_DO_NOT_HONOR');
    expect(res1.category).toBe(SemanticFailureCategory.BANK_DECLINE);
    expect(res1.isRetryable).toBe(false);

    const res2 = classifier.classify('CARD_EXPIRED');
    expect(res2.category).toBe(SemanticFailureCategory.BANK_DECLINE);
    expect(res2.isRetryable).toBe(false);
  });

  it('Req 13: should classify network timeout as TRANSIENT_TECHNICAL with isRetryable=true', () => {
    const res1 = classifier.classify('GATEWAY_NETWORK_TIMEOUT');
    expect(res1.category).toBe(SemanticFailureCategory.TRANSIENT_TECHNICAL);
    expect(res1.isRetryable).toBe(true);

    const res2 = classifier.classify('BANK_SYSTEM_UNAVAILABLE');
    expect(res2.category).toBe(SemanticFailureCategory.TRANSIENT_TECHNICAL);
    expect(res2.isRetryable).toBe(true);
  });

  it('Req 14: should classify mandate issues as MANDATE_ISSUE with isRetryable=false', () => {
    const res = classifier.classify('MANDATE_CUSTOMER_REVOKED');
    expect(res.category).toBe(SemanticFailureCategory.MANDATE_ISSUE);
    expect(res.isRetryable).toBe(false);
  });

  it('Req 15: should classify unknown or null error codes as UNKNOWN', () => {
    const res1 = classifier.classify('UNEXPECTED_SYSTEM_ANOMALY_999');
    expect(res1.category).toBe(SemanticFailureCategory.UNKNOWN);
    expect(res1.isRetryable).toBe(false);

    const res2 = classifier.classify(null);
    expect(res2.category).toBe(SemanticFailureCategory.UNKNOWN);
  });
});
