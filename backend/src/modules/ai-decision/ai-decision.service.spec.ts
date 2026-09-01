import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { AIDecisionService } from './ai-decision.service';
import { GeminiProviderService } from './services/gemini-provider.service';
import { DeterministicFallbackService } from './services/deterministic-fallback.service';
import { AIPromptService } from './services/ai-prompt.service';
import { AIResponseParserService } from './services/ai-response-parser.service';
import { PrismaService } from '../../common/prisma/prisma.service';
import {
  RecommendedRecoveryAction,
  FailureCategory,
  RiskLevel,
} from './types/ai-decision.types';
import { RecoveryStage } from '@prisma/client';

describe('AIDecisionService (Unit Tests)', () => {
  let service: AIDecisionService;
  let prisma: PrismaService;
  let geminiProvider: GeminiProviderService;

  const mockOrgId = 'org_acme_01';

  const mockRecoveryCase = {
    id: 'case_rec_01',
    organizationId: mockOrgId,
    paymentId: 'pay_01',
    currentStage: RecoveryStage.DECIDING,
    payment: {
      id: 'pay_01',
      organizationId: mockOrgId,
      amountInPaise: 249900,
      currency: 'INR',
      gatewayErrorCode: 'BAD_REQUEST_INSUFFICIENT_FUNDS',
      failureReason: 'Insufficient funds in account',
      subscription: {
        id: 'sub_01',
        planName: 'Pro Tier',
        customer: {
          id: 'cust_01',
          name: 'Ananya Iyer',
          optedOut: false,
          riskScore: 25,
          mandates: [
            {
              id: 'man_01',
              status: 'ACTIVE',
              retryCount: 1,
              maxRetries: 3,
              nextEligibleRetry: null,
            },
          ],
        },
      },
    },
    recoveryAttempts: [],
  };

  const aiDecisionsStore: any[] = [];

  beforeEach(async () => {
    aiDecisionsStore.length = 0;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AIDecisionService,
        AIPromptService,
        AIResponseParserService,
        DeterministicFallbackService,
        {
          provide: GeminiProviderService,
          useValue: {
            generateDiagnosis: jest.fn(),
          },
        },
        {
          provide: PrismaService,
          useValue: {
            recoveryCase: {
              findFirst: jest.fn(async ({ where }) => {
                if (where.id === 'case_rec_01' && where.organizationId === mockOrgId) {
                  return mockRecoveryCase;
                }
                return null;
              }),
            },
            aIDecision: {
              findFirst: jest.fn(async ({ where }) => {
                return (
                  aiDecisionsStore.find(
                    (d) => d.caseId === where.caseId && d.organizationId === where.organizationId,
                  ) || null
                );
              }),
              create: jest.fn(async ({ data }) => {
                const record = {
                  id: `dec_ai_${Date.now()}`,
                  ...data,
                  createdAt: new Date(),
                };
                aiDecisionsStore.push(record);
                return record;
              }),
            },
          },
        },
      ],
    }).compile();

    service = module.get<AIDecisionService>(AIDecisionService);
    prisma = module.get<PrismaService>(PrismaService);
    geminiProvider = module.get<GeminiProviderService>(GeminiProviderService);
  });

  describe('1. Gemini Success Path', () => {
    it('Req 13: Successfully invokes Gemini, parses response, and persists decision', async () => {
      jest.spyOn(geminiProvider, 'generateDiagnosis').mockResolvedValueOnce({
        recommendedAction: RecommendedRecoveryAction.DELAYED_RETRY,
        confidenceScore: 89,
        problemSummary: 'Temporary liquidity shortage',
        rationaleFactors: ['Active UPI mandate', 'First decline'],
        optimalRetryWindow: 'T+24h Payday Window',
        failureCategory: FailureCategory.CUSTOMER_FUNDS,
        riskLevel: RiskLevel.LOW,
        isFallback: false,
      });

      const res = await service.analyzeCase(mockOrgId, {
        recoveryCaseId: 'case_rec_01',
      });

      expect(res.success).toBe(true);
      expect(res.data.isFallback).toBe(false);
      expect(res.data.recommendedAction).toBe(RecommendedRecoveryAction.DELAYED_RETRY);
      expect(res.data.confidenceScore).toBe(89);
      expect(aiDecisionsStore.length).toBe(1);
      expect(aiDecisionsStore[0].isFallback).toBe(false);
    });
  });

  describe('2. Automated Deterministic Fallback on Gemini Error / Timeout', () => {
    it('Req 14: Activates deterministic fallback when Gemini throws timeout / network error', async () => {
      jest
        .spyOn(geminiProvider, 'generateDiagnosis')
        .mockRejectedValueOnce(new Error('Gemini API request timed out after 8000ms'));

      const res = await service.analyzeCase(mockOrgId, {
        recoveryCaseId: 'case_rec_01',
      });

      expect(res.success).toBe(true);
      expect(res.data.isFallback).toBe(true);
      expect(res.data.recommendedAction).toBe(RecommendedRecoveryAction.DELAYED_RETRY);
      expect(res.data.failureCategory).toBe(FailureCategory.CUSTOMER_FUNDS);
      expect(res.data.rationaleFactors.some((f) => f.includes('Fallback activated'))).toBe(true);
      expect(aiDecisionsStore.length).toBe(1);
      expect(aiDecisionsStore[0].isFallback).toBe(true);
    });
  });

  describe('3. Quota Protection & Decision Reuse', () => {
    it('Req 15: Returns existing cached decision without calling Gemini again when forceRefresh is false', async () => {
      // Seed a pre-existing decision
      aiDecisionsStore.push({
        id: 'dec_cached_01',
        organizationId: mockOrgId,
        caseId: 'case_rec_01',
        isFallback: false,
        recommendedAction: RecommendedRecoveryAction.DELAYED_RETRY,
        confidenceScore: 92,
        problemSummary: 'Cached decision',
        rationaleFactors: ['Cached factor'],
        optimalRetryWindow: 'T+18h',
        failureCategory: FailureCategory.CUSTOMER_FUNDS,
        riskLevel: RiskLevel.LOW,
        createdAt: new Date(),
      });

      const spy = jest.spyOn(geminiProvider, 'generateDiagnosis');

      const res = await service.analyzeCase(mockOrgId, {
        recoveryCaseId: 'case_rec_01',
        forceRefresh: false,
      });

      expect(res.id).toBe('dec_cached_01');
      expect(res.data.confidenceScore).toBe(92);
      expect(spy).not.toHaveBeenCalled(); // 0 quota used!
    });
  });

  describe('4. Multi-Tenant Isolation', () => {
    it('Req 16: Organization A cannot analyze Organization B recovery case', async () => {
      await expect(
        service.analyzeCase('org_OTHER_TENANT', {
          recoveryCaseId: 'case_rec_01',
        }),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
