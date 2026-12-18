import { Test, TestingModule } from '@nestjs/testing';
import { RecoveryEvaluationProcessor } from './recovery-evaluation.processor';
import { QueueFactory } from '../queue.factory';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AIDecisionService } from '../../modules/ai-decision/ai-decision.service';
import { PolicyGuardService } from '../../modules/policy-guard/policy-guard.service';
import { RecoveryStateMachine } from '../../modules/recovery/state-machine/recovery-state-machine.service';
import { RetrySchedulerService } from '../services/retry-scheduler.service';
import { RecoveryStage, PolicyVerdict } from '@prisma/client';
import { RecommendedRecoveryAction } from '../../modules/ai-decision/types/ai-decision.types';

describe('RecoveryEvaluationProcessor (Unit Tests)', () => {
  let processor: RecoveryEvaluationProcessor;
  let prisma: PrismaService;
  let aiDecisionService: AIDecisionService;
  let policyGuardService: PolicyGuardService;
  let stateMachine: RecoveryStateMachine;
  let retryScheduler: RetrySchedulerService;

  const mockOrgId = 'org_acme_01';

  const mockActiveCase = {
    id: 'case_rec_01',
    organizationId: mockOrgId,
    paymentId: 'pay_01',
    currentStage: RecoveryStage.DETECTED,
    payment: {
      id: 'pay_01',
      amountInPaise: 249900,
    },
  };

  const mockTerminalCase = {
    id: 'case_rec_term_01',
    organizationId: mockOrgId,
    paymentId: 'pay_01',
    currentStage: RecoveryStage.RECOVERED,
    payment: {
      id: 'pay_01',
      amountInPaise: 249900,
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RecoveryEvaluationProcessor,
        RecoveryStateMachine,
        {
          provide: QueueFactory,
          useValue: {
            createWorker: jest.fn(),
          },
        },
        {
          provide: PrismaService,
          useValue: {
            recoveryCase: {
              findFirst: jest.fn(async ({ where }) => {
                if (where.id === 'case_rec_01') return mockActiveCase;
                if (where.id === 'case_rec_term_01') return mockTerminalCase;
                return null;
              }),
              updateMany: jest.fn().mockResolvedValue({ count: 1 }),
            },
          },
        },
        {
          provide: AIDecisionService,
          useValue: {
            analyzeCase: jest.fn().mockResolvedValue({
              data: {
                recommendedAction: RecommendedRecoveryAction.DELAYED_RETRY,
                confidenceScore: 88,
                optimalRetryWindow: 'T+4h Network Backoff Window',
              },
            }),
          },
        },
        {
          provide: PolicyGuardService,
          useValue: {
            evaluateProposal: jest.fn().mockResolvedValue({
              verdict: PolicyVerdict.APPROVED,
              decisionId: 'dec_pol_01',
              blockedRules: [],
            }),
          },
        },
        {
          provide: RetrySchedulerService,
          useValue: {
            scheduleRetry: jest.fn().mockResolvedValue('retry-org_acme_01-case_rec_01-1'),
          },
        },
      ],
    }).compile();

    processor = module.get<RecoveryEvaluationProcessor>(RecoveryEvaluationProcessor);
    prisma = module.get<PrismaService>(PrismaService);
    aiDecisionService = module.get<AIDecisionService>(AIDecisionService);
    policyGuardService = module.get<PolicyGuardService>(PolicyGuardService);
    stateMachine = module.get<RecoveryStateMachine>(RecoveryStateMachine);
    retryScheduler = module.get<RetrySchedulerService>(RetrySchedulerService);
  });

  it('Req 9-10: Stale Job Protection — safely discards jobs for terminal/recovered cases', async () => {
    const mockJob: any = {
      id: 'eval-org_acme_01-case_rec_term_01',
      data: {
        caseId: 'case_rec_term_01',
        organizationId: mockOrgId,
        correlationId: 'corr_01',
      },
    };

    const res = await processor.process(mockJob);
    expect(res.isStaleDiscarded).toBe(true);
    expect(res.actionTaken).toBe('DISCARDED');
    expect(aiDecisionService.analyzeCase).not.toHaveBeenCalled();
  });

  it('Req 11-13: Full Evaluation Pipeline — Diagnosis, Policy Guard approval, and Scheduled Retry', async () => {
    const mockJob: any = {
      id: 'eval-org_acme_01-case_rec_01',
      data: {
        caseId: 'case_rec_01',
        organizationId: mockOrgId,
        correlationId: 'corr_01',
      },
    };

    const res = await processor.process(mockJob);
    expect(res.success).toBe(true);
    expect(res.actionTaken).toBe('SCHEDULED_RETRY');
    expect(aiDecisionService.analyzeCase).toHaveBeenCalled();
    expect(policyGuardService.evaluateProposal).toHaveBeenCalled();
    expect(retryScheduler.scheduleRetry).toHaveBeenCalled();
  });

  it('resumes an interrupted scheduling attempt from compliance without rewinding stages', async () => {
    (prisma.recoveryCase.findFirst as jest.Mock).mockResolvedValueOnce({
      ...mockActiveCase, currentStage: RecoveryStage.COMPLIANCE_CHECK,
    });
    const job = { data: { caseId: mockActiveCase.id, organizationId: mockOrgId } };
    expect((await processor.process(job as any)).actionTaken).toBe('SCHEDULED_RETRY');
    expect(prisma.recoveryCase.updateMany).toHaveBeenCalledTimes(1);
    expect(prisma.recoveryCase.updateMany).toHaveBeenCalledWith({
      where: { id: mockActiveCase.id, organizationId: mockOrgId, currentStage: RecoveryStage.COMPLIANCE_CHECK },
      data: expect.objectContaining({ currentStage: RecoveryStage.ACTION_SCHEDULED, status: 'RECOVERING' }),
    });
  });

  it('Req 14: Policy Blocked Pipeline — Escalates case when Policy Guard rejects action', async () => {
    jest.spyOn(policyGuardService, 'evaluateProposal').mockResolvedValueOnce({
      verdict: PolicyVerdict.BLOCKED,
      decisionId: 'dec_pol_blocked',
      blockedRules: ['MAX_RETRY_CAP' as any],
    } as any);

    const mockJob: any = {
      id: 'eval-org_acme_01-case_rec_01',
      data: {
        caseId: 'case_rec_01',
        organizationId: mockOrgId,
        correlationId: 'corr_01',
      },
    };

    const res = await processor.process(mockJob);
    expect(res.success).toBe(true);
    expect(res.actionTaken).toBe('ESCALATED');
    expect(res.policyBlocked).toBe(true);
    expect(retryScheduler.scheduleRetry).not.toHaveBeenCalled();
  });
});
