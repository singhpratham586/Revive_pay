import { AIResponseParserService } from './ai-response-parser.service';
import {
  RecommendedRecoveryAction,
  FailureCategory,
  RiskLevel,
} from '../types/ai-decision.types';

describe('AIResponseParserService (Unit Tests)', () => {
  let parser: AIResponseParserService;

  beforeEach(() => {
    parser = new AIResponseParserService();
  });

  it('Req 1: Valid clean JSON parses correctly into StructuredAIDecision', () => {
    const raw = JSON.stringify({
      recommendedAction: 'DELAYED_RETRY',
      confidenceScore: 88,
      problemSummary: 'Temporary bank switch timeout',
      rationaleFactors: ['Transient gateway error', 'Mandate active'],
      optimalRetryWindow: 'T+4h at 14:00 IST',
      failureCategory: 'TRANSIENT',
      riskLevel: 'LOW',
    });

    const parsed = parser.parseAndValidate(raw);
    expect(parsed.recommendedAction).toBe(RecommendedRecoveryAction.DELAYED_RETRY);
    expect(parsed.confidenceScore).toBe(88);
    expect(parsed.failureCategory).toBe(FailureCategory.TRANSIENT);
    expect(parsed.riskLevel).toBe(RiskLevel.LOW);
    expect(parsed.isFallback).toBe(false);
  });

  it('Req 2: Strips markdown ```json code blocks gracefully', () => {
    const raw = `\`\`\`json
{
  "recommendedAction": "CUSTOMER_NOTIFICATION",
  "confidenceScore": 76,
  "problemSummary": "Card mandate expiring soon",
  "rationaleFactors": ["Mandate nearing expiry"],
  "optimalRetryWindow": null,
  "failureCategory": "MANDATE",
  "riskLevel": "MEDIUM"
}
\`\`\``;

    const parsed = parser.parseAndValidate(raw);
    expect(parsed.recommendedAction).toBe(RecommendedRecoveryAction.CUSTOMER_NOTIFICATION);
    expect(parsed.confidenceScore).toBe(76);
  });

  it('Req 3: Scales 0.0 - 1.0 confidence score up to 0 - 100 integer range', () => {
    const raw = JSON.stringify({
      recommendedAction: 'IMMEDIATE_RETRY',
      confidenceScore: 0.94, // Float scale
      problemSummary: 'Transient glitch',
      rationaleFactors: ['Immediate switch recovery'],
      failureCategory: 'TRANSIENT',
      riskLevel: 'LOW',
    });

    const parsed = parser.parseAndValidate(raw);
    expect(parsed.confidenceScore).toBe(94);
  });

  it('Req 4: Rejects malformed JSON with Error', () => {
    expect(() => parser.parseAndValidate('invalid json text')).toThrow(/Invalid JSON/);
  });

  it('Req 5: Rejects invalid recommendedAction enum with Error', () => {
    const raw = JSON.stringify({
      recommendedAction: 'DEBIT_CUSTOMER_WALLET_DIRECTLY', // Illegal action!
      confidenceScore: 90,
      problemSummary: 'Test',
      rationaleFactors: ['Test'],
      failureCategory: 'TRANSIENT',
      riskLevel: 'LOW',
    });

    expect(() => parser.parseAndValidate(raw)).toThrow(/Invalid recommendedAction/);
  });

  it('Req 6: Rejects invalid failureCategory enum with Error', () => {
    const raw = JSON.stringify({
      recommendedAction: 'DELAYED_RETRY',
      confidenceScore: 90,
      problemSummary: 'Test',
      rationaleFactors: ['Test'],
      failureCategory: 'HALLUCINATED_FINANCIAL_CATEGORY',
      riskLevel: 'LOW',
    });

    expect(() => parser.parseAndValidate(raw)).toThrow(/Invalid failureCategory/);
  });
});
