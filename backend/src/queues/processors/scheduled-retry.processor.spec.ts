import { Test, TestingModule } from '@nestjs/testing';
import { ScheduledRetryProcessor } from './scheduled-retry.processor';
import { QueueFactory } from '../queue.factory';
import { PrismaService } from '../../common/prisma/prisma.service';
import { PolicyGuardService } from '../../modules/policy-guard/policy-guard.service';
import { RecoveryStateMachine } from '../../modules/recovery/state-machine/recovery-state-machine.service';
import { RecoveryStage, PolicyVerdict } from '@prisma/client';

describe('ScheduledRetryProcessor (Unit Tests)', () => {
  let processor: ScheduledRetryProcessor;
  let prisma: PrismaService;
  let policyGuardService: PolicyGuardService;
  let stateMachine: RecoveryStateMachine;

  const mockOrgId = 'org_acme_01';

  const mockScheduledCase = {
    id: 'case_rec_sched_01',
    organizationId: mockOrgId,
    paymentId: 'pay_01',
    currentStage: RecoveryStage.ACTION_SCHEDULED,
    payment: {
      id: 'pay_01',
      amountInPaise: 249900,
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ScheduledRetryProcessor,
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
                if (where.id === 'case_rec_sched_01') return mockScheduledCase;
                return null;
              }),
              updateMany: jest.fn().mockResolvedValue({ count: 1 }),
            },
          },
        },
        {
          provide: PolicyGuardService,
          useValue: {
            evaluateProposal: jest.fn().mockResolvedValue({
              verdict: PolicyVerdict.APPROVED,
              authorizationToken: 'revive_auth_token_sample',
              blockedRules: [],
            }),
          },
        },
      ],
    }).compile();

    processor = module.get<ScheduledRetryProcessor>(ScheduledRetryProcessor);
    prisma = module.get<PrismaService>(PrismaService);
    policyGuardService = module.get<PolicyGuardService>(PolicyGuardService);
    stateMachine = module.get<RecoveryStateMachine>(RecoveryStateMachine);
  });

  it('Req 15: Revalidates Policy Guard and confirms readiness for Phase 9 Executor', async () => {
    const mockJob: any = {
      id: 'retry-org_acme_01-case_rec_sched_01-1',
      data: {
        caseId: 'case_rec_sched_01',
        organizationId: mockOrgId,
        attemptNumber: 1,
        proposedAction: 'DELAYED_RETRY',
      },
    };

    const res = await processor.process(mockJob);
    expect(res.success).toBe(true);
    expect(res.actionTaken).toBe('READY_FOR_EXECUTION');
    expect(policyGuardService.evaluateProposal).toHaveBeenCalled();
  });

  it('discards the retry if the case is resolved during policy validation', async () => {
    (prisma.recoveryCase.findFirst as jest.Mock)
      .mockResolvedValueOnce(mockScheduledCase).mockResolvedValueOnce(null);
    const result = await processor.process({ data: { caseId: mockScheduledCase.id, organizationId: mockOrgId } } as any);
    expect(result.actionTaken).toBe('DISCARDED');
    expect(prisma.recoveryCase.updateMany).not.toHaveBeenCalled();
  });

  it('retries a timer that fires before the scheduling update commits', async () => {
    (prisma.recoveryCase.findFirst as jest.Mock).mockResolvedValueOnce({
      ...mockScheduledCase, currentStage: RecoveryStage.COMPLIANCE_CHECK,
    });
    const job = { data: { caseId: mockScheduledCase.id, organizationId: mockOrgId } };
    await expect(processor.process(job as any)).rejects.toThrow('Waiting for the scheduled case transition');
    expect(policyGuardService.evaluateProposal).not.toHaveBeenCalled();
  });

  it('Req 16: Escalates case if Policy Guard revalidation fails at execution time', async () => {
    jest.spyOn(policyGuardService, 'evaluateProposal').mockResolvedValueOnce({
      verdict: PolicyVerdict.BLOCKED,
      authorizationToken: null,
      blockedRules: ['CUSTOMER_OPT_OUT' as any],
    } as any);

    const mockJob: any = {
      id: 'retry-org_acme_01-case_rec_sched_01-1',
      data: {
        caseId: 'case_rec_sched_01',
        organizationId: mockOrgId,
        attemptNumber: 1,
        proposedAction: 'DELAYED_RETRY',
      },
    };

    const res = await processor.process(mockJob);
    expect(res.success).toBe(true);
    expect(res.actionTaken).toBe('ESCALATED');
    expect(res.policyBlocked).toBe(true);
  });
});
