import {
  Injectable,
  Inject,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { PolicyGuardService } from '../../policy-guard/policy-guard.service';
import { RecoveryStateMachine } from '../../recovery/state-machine/recovery-state-machine.service';
import { IdempotencyService } from './idempotency.service';
import {
  PAYMENT_PROVIDER,
  PaymentProvider,
} from '../../payments/interfaces/payment-provider.interface';
import {
  ExecuteRecoveryRequest,
  ExecutionResult,
} from '../interfaces/payment-executor.interface';
import {
  PaymentStatus,
  RecoveryStage,
  RecoveryAttemptStatus,
  RecoveryAttempt,
} from '@prisma/client';
import * as crypto from 'crypto';

@Injectable()
export class ExecutorService {
  private readonly logger = new Logger(ExecutorService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly policyGuardService: PolicyGuardService,
    private readonly stateMachine: RecoveryStateMachine,
    private readonly idempotencyService: IdempotencyService,
    @Inject(PAYMENT_PROVIDER)
    private readonly paymentProvider: PaymentProvider,
  ) {}

  /**
   * Idempotently executes an authorized payment recovery operation against Sandbox Provider
   */
  async executeRecovery(request: ExecuteRecoveryRequest): Promise<ExecutionResult> {
    const { organizationId, recoveryCaseId, authorizationToken, idempotencyKey } = request;

    // 1. HARD SECURITY BARRIER: Verify Policy Guard Authorization Token
    const authPayload = this.policyGuardService.verifyAuthorizationToken(authorizationToken);

    if (!authPayload) {
      this.logger.warn(`[Executor] Rejected execution: Invalid, tampered, or expired authorization token.`);
      throw new ForbiddenException(
        'Invalid, tampered, or expired Policy Guard authorization token. Financial execution strictly rejected.',
      );
    }

    // Verify tenant and case binding
    if (authPayload.organizationId !== organizationId) {
      this.logger.warn(`[Executor] Cross-tenant execution attempt rejected.`);
      throw new ForbiddenException('Cross-tenant authorization token mismatch.');
    }

    if (authPayload.recoveryCaseId !== recoveryCaseId) {
      this.logger.warn(`[Executor] Token bound to case '${authPayload.recoveryCaseId}', not '${recoveryCaseId}'.`);
      throw new BadRequestException('Authorization token is not bound to this recovery case.');
    }

    // 2. Load recovery case with customer and subscription
    const recoveryCase = await this.prisma.recoveryCase.findFirst({
      where: { id: recoveryCaseId, organizationId },
      include: {
        payment: {
          include: {
            subscription: {
              include: { customer: true },
            },
          },
        },
      },
    });

    if (!recoveryCase) {
      throw new NotFoundException(`RecoveryCase '${recoveryCaseId}' not found in your organization.`);
    }

    // Check terminal stage
    if (
      recoveryCase.currentStage === RecoveryStage.RECOVERED ||
      recoveryCase.currentStage === RecoveryStage.STOPPED
    ) {
      throw new ConflictException(`Case is already in terminal stage '${recoveryCase.currentStage}'`);
    }

    // 3. ATOMIC IDEMPOTENCY RESERVATION IN DATABASE (Ensures exactly 1 execution under high concurrency)
    let attempt: RecoveryAttempt;
    try {
      attempt = await this.prisma.recoveryAttempt.create({
        data: {
          organizationId,
          caseId: recoveryCase.id,
          idempotencyKey,
          attemptNumber: request.attemptNumber || 1,
          channel: request.channel || authPayload.proposedAction,
          status: RecoveryAttemptStatus.PENDING,
        },
      });
    } catch (err: any) {
      // Unique constraint violation on idempotencyKey: another thread or previous run exists!
      let existing = await this.prisma.recoveryAttempt.findUnique({
        where: { idempotencyKey },
      });

      if (existing) {
        if (existing.organizationId !== organizationId) {
          throw new ForbiddenException('Idempotency key belongs to another organization.');
        }

        // If the winner is currently in flight, wait briefly for resolution
        if (existing.status === RecoveryAttemptStatus.PENDING) {
          for (let i = 0; i < 15; i++) {
            await new Promise((r) => setTimeout(r, 20));
            const recheck = await this.prisma.recoveryAttempt.findUnique({
              where: { idempotencyKey },
            });
            if (recheck && recheck.status !== RecoveryAttemptStatus.PENDING) {
              existing = recheck;
              break;
            }
          }
        }

        this.logger.log(
          `[Executor] Idempotent hit: returning existing result for key '${idempotencyKey}' without re-calling provider. (0 duplicate debits guaranteed).`,
        );

        return {
          success: existing.status === RecoveryAttemptStatus.SUCCESS,
          attemptId: existing.id,
          caseId: recoveryCase.id,
          status: existing.status,
          gatewayRefId: existing.gatewayRefId,
          recoveredAmountInPaise:
            existing.status === RecoveryAttemptStatus.SUCCESS ? authPayload.amountInPaise : 0,
          isDuplicate: true,
          message: `Idempotent request: returning existing execution result (${existing.status})`,
          completedAt: existing.completedAt || existing.createdAt,
        };
      }
      throw err;
    }

    // 4. Advance State Machine to ACTION_EXECUTING
    if (
      recoveryCase.currentStage === RecoveryStage.ACTION_SCHEDULED ||
      recoveryCase.currentStage === RecoveryStage.COMPLIANCE_CHECK
    ) {
      const transExec = this.stateMachine.validateTransition(
        recoveryCase.currentStage,
        RecoveryStage.ACTION_EXECUTING,
      );
      if (transExec.allowed) {
        await this.prisma.recoveryCase.update({
          where: { id: recoveryCaseId },
          data: {
            currentStage: RecoveryStage.ACTION_EXECUTING,
            actionExecutedAt: new Date(),
          },
        });
      }
    }

    // 5. Single Race Winner Executes Sandbox Payment Provider Operation (No live money moved)
    this.logger.log(
      `[Executor] Invoking Sandbox Payment Provider for Case '${recoveryCaseId}' with amount ${authPayload.amountInPaise} paise...`,
    );

    const providerResult = await this.paymentProvider.createPayment({
      amountInPaise: authPayload.amountInPaise,
      currency: 'INR',
      subscriptionId: recoveryCase.payment.subscriptionId,
      customerId: recoveryCase.payment.subscription.customerId,
      idempotencyKey,
    });

    const now = new Date();

    // 6. Map Result & Atomically Update RecoveryAttempt
    let attemptStatus: RecoveryAttemptStatus = RecoveryAttemptStatus.FAILED;
    if (providerResult.status === PaymentStatus.SUCCESS) {
      attemptStatus = RecoveryAttemptStatus.SUCCESS;
    } else if (providerResult.status === PaymentStatus.PENDING) {
      attemptStatus = RecoveryAttemptStatus.PENDING;
    }

    const updatedAttempt = await this.prisma.recoveryAttempt.update({
      where: { id: attempt.id },
      data: {
        status: attemptStatus,
        gatewayRefId: providerResult.transactionId,
        completedAt: now,
      },
    });

    // 7. Update RecoveryCase & State Machine
    if (attemptStatus === RecoveryAttemptStatus.SUCCESS) {
      await this.prisma.recoveryCase.update({
        where: { id: recoveryCaseId },
        data: {
          currentStage: RecoveryStage.RECOVERED,
          status: 'RECOVERED' as any,
          outcome: RecoveryStage.RECOVERED,
          recoveredAmountInPaise: authPayload.amountInPaise,
          verifiedAt: now,
          resolvedAt: now,
        },
      });

      // Write Audit Log
      await this.createAuditLog(
        organizationId,
        recoveryCaseId,
        'RECOVERY_SUCCEEDED',
        `Recovery executed successfully via Sandbox Provider. Amount ₹${(authPayload.amountInPaise / 100).toFixed(2)} recovered.`,
        {
          attemptId: updatedAttempt.id,
          idempotencyKey,
          transactionId: providerResult.transactionId,
          amountInPaise: authPayload.amountInPaise,
        },
      );
    } else if (attemptStatus === RecoveryAttemptStatus.FAILED) {
      await this.prisma.recoveryCase.update({
        where: { id: recoveryCaseId },
        data: {
          currentStage: RecoveryStage.ESCALATED,
          status: 'ESCALATED' as any,
          outcome: RecoveryStage.ESCALATED,
          resolvedAt: now,
        },
      });

      await this.createAuditLog(
        organizationId,
        recoveryCaseId,
        'RECOVERY_FAILED',
        `Recovery attempt declined by sandbox gateway: ${providerResult.failureReason || 'Declined'}`,
        {
          attemptId: updatedAttempt.id,
          idempotencyKey,
          gatewayErrorCode: providerResult.gatewayErrorCode,
        },
      );
    }

    return {
      success: attemptStatus === RecoveryAttemptStatus.SUCCESS,
      attemptId: updatedAttempt.id,
      caseId: recoveryCase.id,
      status: attemptStatus,
      gatewayRefId: providerResult.transactionId,
      recoveredAmountInPaise:
        attemptStatus === RecoveryAttemptStatus.SUCCESS ? authPayload.amountInPaise : 0,
      isDuplicate: false,
      message:
        attemptStatus === RecoveryAttemptStatus.SUCCESS
          ? 'Recovery executed successfully via Sandbox Provider'
          : `Recovery execution failed: ${providerResult.failureReason || 'Declined'}`,
      completedAt: now,
    };
  }

  /**
   * Helper to write cryptographic hash-chain ready audit logs
   */
  private async createAuditLog(
    organizationId: string,
    caseId: string,
    action: string,
    rationale: string,
    metadata: Record<string, any>,
  ) {
    try {
      const prev = await this.prisma.auditLog.findFirst({
        where: { organizationId },
        orderBy: { timestamp: 'desc' },
      });

      const previousHash = prev?.signatureHash || 'GENESIS_REVIVEPAY_ROOT_HASH';
      const signatureHash = crypto
        .createHash('sha256')
        .update(`${previousHash}|${organizationId}|${caseId}|${action}|SYSTEM_EXECUTOR|${JSON.stringify(metadata)}`)
        .digest('hex');

      await this.prisma.auditLog.create({
        data: {
          organizationId,
          caseId,
          actor: 'SYSTEM_EXECUTOR',
          action,
          rationale,
          metadata,
          previousHash,
          signatureHash,
        },
      });
    } catch (err: any) {
      this.logger.warn(`Failed to write AuditLog: ${err.message}`);
    }
  }
}
