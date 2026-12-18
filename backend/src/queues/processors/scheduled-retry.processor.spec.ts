import { Test, TestingModule } from '@nestjs/testing';
import { ScheduledRetryProcessor } from './scheduled-retry.processor';
import { ExecutorService } from '../../modules/executor/services/executor.service';
import { QueueFactory } from '../queue.factory';
import { PrismaService } from '../../common/prisma/prisma.service';
import { PolicyGuardService } from '../../modules/policy-guard/policy-guard.service';
import { RecoveryStateMachine } from '../../modules/recovery/state-machine/recovery-state-machine.service';
import { RecoveryStage, PolicyVerdict } from '@prisma/client';

describe('ScheduledRetryProcessor (Unit Tests)', () => {
  let processor: ScheduledRetryProcessor;
  let prisma: PrismaService;
  let policyGuardService: PolicyGuardService;
  const executeScheduledSandboxRetry = jest.fn();

  const mockOrgId = 'org_acme_01';

  const mockScheduledCase = {
    id: 'case_rec_sched_01',
    organizationId: mockOrgId,
    paymentId: 'pay_01',
    organization: { sandboxMode: true },
    currentStage: RecoveryStage.ACTION_SCHEDULED,
    payment: {
      id: 'pay_01',
      status: 'FAILED',
      amountInPaise: 249900,
    },
  };

  beforeEach(async () => {
    executeScheduledSandboxRetry.mockReset().mockResolvedValue({ success: true, status: 'SUCCESS', message: 'Recovered' });
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ScheduledRetryProcessor,
        { provide: ExecutorService, useValue: { executeScheduledSandboxRetry } },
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
  });

  it('runs an approved sandbox retry with the new authorization and attempt number', async () => {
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
    expect(res.actionTaken).toBe('RECOVERED');
    expect(executeScheduledSandboxRetry).toHaveBeenCalledWith({
      recoveryCaseId: mockScheduledCase.id, organizationId: mockOrgId, attemptNumber: 1,
      authorizationToken: 'revive_auth_token_sample',
    });
    expect(JSON.stringify(res)).not.toContain('revive_auth_token_sample');
    expect(policyGuardService.evaluateProposal).toHaveBeenCalled();
  });

  const retry = { data: { caseId: mockScheduledCase.id, organizationId: mockOrgId,
    attemptNumber: 1, proposedAction: 'DELAYED_RETRY' } } as any;

  it('keeps non-sandbox organizations on manual execution', async () => {
    (prisma.recoveryCase.findFirst as jest.Mock).mockResolvedValue({
      ...mockScheduledCase, organization: { sandboxMode: false },
    });
    expect((await processor.process(retry)).actionTaken).toBe('READY_FOR_EXECUTION');
    expect(executeScheduledSandboxRetry).not.toHaveBeenCalled();
  });

  it('fails closed if approval has no token', async () => {
    (policyGuardService.evaluateProposal as jest.Mock).mockResolvedValueOnce({ verdict: 'APPROVED' });
    await expect(processor.process(retry)).rejects.toThrow('Missing retry authorization');
    expect(executeScheduledSandboxRetry).not.toHaveBeenCalled();
  });

  it.each([{ proposedAction: 'STOP_RECOVERY' }, { proposedAmountInPaise: 1 }])(
    'rejects a stale or unrelated proposal %o', async patch => {
      const result = await processor.process({ data: { ...retry.data, ...patch } } as any);
      expect(result.actionTaken).toBe('DISCARDED');
      expect(executeScheduledSandboxRetry).not.toHaveBeenCalled();
    },
  );

  it('discards the retry if the case is resolved during policy validation', async () => {
    (prisma.recoveryCase.findFirst as jest.Mock)
      .mockResolvedValueOnce(mockScheduledCase).mockResolvedValueOnce(null);
    const result = await processor.process(retry);
    expect(executeScheduledSandboxRetry).not.toHaveBeenCalled();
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
    expect(executeScheduledSandboxRetry).not.toHaveBeenCalled();
  });
});
