import {
  Injectable, Inject, NotFoundException, ForbiddenException, BadRequestException, ConflictException,
} from '@nestjs/common';
import { createHash } from 'node:crypto';
import { PaymentStatus, RecoveryStage, RecoveryAttemptStatus, RecoveryAttempt } from '@prisma/client';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { PolicyGuardService } from '../../policy-guard/policy-guard.service';
import { AuthorizationPayload } from '../../policy-guard/types/policy-guard.types';
import { RecoveryStateMachine } from '../../recovery/state-machine/recovery-state-machine.service';
import { PAYMENT_PROVIDER, PaymentProvider } from '../../payments/interfaces/payment-provider.interface';
import { SandboxPaymentProvider } from '../../payments/providers/sandbox-payment.provider';
import { ExecuteRecoveryRequest, ExecutionResult } from '../interfaces/payment-executor.interface';
import { AuditLedgerService } from '../../audit/services/audit-ledger.service';

type ScheduledRequest = Pick<ExecuteRecoveryRequest, 'organizationId' | 'recoveryCaseId' | 'authorizationToken'> & {
  attemptNumber: number;
};

@Injectable()
export class ExecutorService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly policyGuardService: PolicyGuardService,
    private readonly stateMachine: RecoveryStateMachine,
    private readonly auditLedger: AuditLedgerService,
    @Inject(PAYMENT_PROVIDER) private readonly paymentProvider: PaymentProvider,
  ) {}

  // The HTTP controller cannot opt into the automatic path or choose its key.
  async executeScheduledSandboxRetry(request: ScheduledRequest): Promise<ExecutionResult | 'MANUAL' | 'STALE'> {
    if (this.paymentProvider.constructor !== SandboxPaymentProvider) return 'MANUAL';
    const { organizationId, recoveryCaseId, attemptNumber } = request;
    if (!Number.isSafeInteger(attemptNumber) || attemptNumber < 1) return 'STALE';
    const digest = createHash('sha256')
      .update(JSON.stringify([organizationId, recoveryCaseId, attemptNumber])).digest('hex');
    return this.execute({ ...request, idempotencyKey: 'sandbox-retry-' + digest }, true);
  }

  async executeRecovery(request: ExecuteRecoveryRequest): Promise<ExecutionResult> {
    const result = await this.execute(request, false);
    if (typeof result === 'string') throw new ConflictException('Recovery is no longer scheduled.');
    return result;
  }

  private authorize(request: ExecuteRecoveryRequest): AuthorizationPayload {
    const token = this.policyGuardService.verifyAuthorizationToken(request.authorizationToken);
    if (!token) throw new ForbiddenException('Invalid, tampered, or expired Policy Guard authorization token.');
    if (token.organizationId !== request.organizationId) {
      throw new ForbiddenException('Cross-tenant authorization token mismatch.');
    }
    if (token.recoveryCaseId !== request.recoveryCaseId) {
      throw new BadRequestException('Authorization token is not bound to this recovery case.');
    }
    return token;
  }

  private async execute(request: ExecuteRecoveryRequest, automatic: boolean): Promise<ExecutionResult | 'MANUAL' | 'STALE'> {
    const { organizationId, recoveryCaseId, idempotencyKey } = request;
    const token = this.authorize(request);
    if (automatic && !['DELAYED_RETRY', 'IMMEDIATE_RETRY'].includes(token.proposedAction)) return 'STALE';

    try {
      return await this.prisma.$transaction(async tx => {
        // Serialize sandbox simulations per organization. A mode switch cannot race
        // this check, and concurrent completions append to the audit chain in order.
        const [org] = await tx.$queryRaw<Array<{ sandboxMode: boolean }>>`
          SELECT "sandboxMode" FROM "Organization" WHERE id = ${organizationId} FOR UPDATE
        `;
        if (automatic && org?.sandboxMode !== true) return 'MANUAL';

        const existing = await tx.recoveryAttempt.findUnique({ where: { idempotencyKey } });
        if (existing) return this.duplicate(existing, token);
        const current = await tx.recoveryCase.findFirst({
          where: { id: recoveryCaseId, organizationId },
          include: { payment: { include: { subscription: { select: { customerId: true } } } } },
        });
        if (!current) throw new NotFoundException('Recovery case not found in your organization.');
        if (current.currentStage !== RecoveryStage.ACTION_SCHEDULED) return 'STALE';

        const { payment } = current;
        const transition = this.stateMachine.assertValidTransition(current.currentStage, RecoveryStage.ACTION_EXECUTING);
        const claim = await tx.recoveryCase.updateMany({
          where: {
            id: recoveryCaseId, organizationId, currentStage: RecoveryStage.ACTION_SCHEDULED,
            payment: automatic ? {
              organizationId, status: PaymentStatus.FAILED, amountInPaise: token.amountInPaise,
              subscription: { organizationId, customer: { organizationId, optedOut: false } },
            } : { organizationId, status: { not: PaymentStatus.SUCCESS } },
          },
          data: {
            currentStage: RecoveryStage.ACTION_EXECUTING, status: transition.correspondingStatus,
            actionExecutedAt: new Date(),
          },
        });
        if (!claim.count) return 'STALE';
        const attempt = await tx.recoveryAttempt.create({
          data: {
            organizationId, caseId: recoveryCaseId, idempotencyKey,
            attemptNumber: request.attemptNumber ?? 1,
            channel: request.channel ?? token.proposedAction,
            status: RecoveryAttemptStatus.PENDING,
          },
        });

        // The configured provider simulates locally. A thrown error rolls back
        // the claim, attempt and audit entry so BullMQ can retry the same job.
        const result = await this.paymentProvider.createPayment({
          amountInPaise: token.amountInPaise,
          currency: payment.currency,
          subscriptionId: payment.subscriptionId,
          customerId: payment.subscription.customerId,
          idempotencyKey,
        });
        const now = new Date();
        const success = result.status === PaymentStatus.SUCCESS;
        const pending = result.status === PaymentStatus.PENDING;
        const status = success ? RecoveryAttemptStatus.SUCCESS :
          pending ? RecoveryAttemptStatus.PENDING : RecoveryAttemptStatus.FAILED;
        await tx.recoveryAttempt.update({
          where: { id: attempt.id },
          data: { status, gatewayRefId: result.transactionId, completedAt: pending ? null : now },
        });

        if (success || pending) {
          this.stateMachine.assertValidTransition(RecoveryStage.ACTION_EXECUTING, RecoveryStage.VERIFYING);
          await tx.recoveryCase.update({
            where: { id: recoveryCaseId }, data: { currentStage: RecoveryStage.VERIFYING },
          });
        }
        if (success) {
          await tx.payment.update({
            where: { id: payment.id, organizationId },
            data: {
              status: PaymentStatus.SUCCESS, gatewayErrorCode: null, failureReason: null,
              rawPayload: result.rawPayload,
            },
          });
        }
        if (!pending) {
          const target = success ? RecoveryStage.RECOVERED : RecoveryStage.ESCALATED;
          const terminal = this.stateMachine.assertValidTransition(
            success ? RecoveryStage.VERIFYING : RecoveryStage.ACTION_EXECUTING, target,
          );
          await tx.recoveryCase.update({
            where: { id: recoveryCaseId },
            data: {
              currentStage: target, status: terminal.correspondingStatus, outcome: target, resolvedAt: now,
              ...(success ? { recoveredAmountInPaise: token.amountInPaise, verifiedAt: now } : {}),
            },
          });
          await this.auditLedger.appendEntry({
            organizationId, caseId: recoveryCaseId, actor: 'SYSTEM_EXECUTOR',
            action: success ? 'RECOVERY_SUCCEEDED' : 'RECOVERY_FAILED',
            rationale: success ? 'Sandbox payment recovered.' : result.failureReason || 'Sandbox payment declined.',
            metadata: {
              attemptId: attempt.id, idempotencyKey, transactionId: result.transactionId,
              amountInPaise: token.amountInPaise, automatic, decisionId: token.decisionId,
              ...(result.gatewayErrorCode ? { gatewayErrorCode: result.gatewayErrorCode } : {}),
            },
          }, tx);
        }
        return {
          success, attemptId: attempt.id, caseId: recoveryCaseId, status,
          gatewayRefId: result.transactionId, recoveredAmountInPaise: success ? token.amountInPaise : 0,
          isDuplicate: false, message: 'Sandbox payment ' + status.toLowerCase(), completedAt: now,
        };
      });
    } catch (error) {
      // Resolve a concurrent unique-key collision only after the transaction rolls back.
      if (error?.code !== 'P2002') throw error;
      const prior = await this.prisma.recoveryAttempt.findUnique({ where: { idempotencyKey } });
      if (!prior) throw error;
      return this.duplicate(prior, token);
    }
  }

  private duplicate(existing: RecoveryAttempt, token: AuthorizationPayload): ExecutionResult {
    if (existing.organizationId !== token.organizationId || existing.caseId !== token.recoveryCaseId) {
      throw new ForbiddenException('Idempotency key belongs to a different recovery.');
    }
    const success = existing.status === RecoveryAttemptStatus.SUCCESS;
    return {
      success, attemptId: existing.id, caseId: existing.caseId, status: existing.status,
      gatewayRefId: existing.gatewayRefId, recoveredAmountInPaise: success ? token.amountInPaise : 0,
      isDuplicate: true, message: 'Returning the existing recovery attempt.',
      completedAt: existing.completedAt || existing.createdAt,
    };
  }
}
