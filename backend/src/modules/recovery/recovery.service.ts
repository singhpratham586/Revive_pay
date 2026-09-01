import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { PaymentStatus, RecoveryStage, RecoveryAttemptStatus } from '@prisma/client';
import { PrismaService } from '../../common/prisma/prisma.service';
import { RecoveryStateMachine } from './state-machine/recovery-state-machine.service';
import { CreateRecoveryCaseDto } from './dto/create-recovery-case.dto';
import { TransitionRecoveryCaseDto } from './dto/transition-recovery-case.dto';
import { CreateRecoveryAttemptDto } from './dto/create-recovery-attempt.dto';
import {
  RecoveryCaseResponseDto,
  RecoveryAttemptResponseDto,
} from './dto/recovery-case-response.dto';

@Injectable()
export class RecoveryService {
  private readonly logger = new Logger(RecoveryService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly stateMachine: RecoveryStateMachine,
  ) {}

  /**
   * Creates a new RecoveryCase from a failed payment record
   */
  async createFromFailedPayment(
    organizationId: string,
    dto: CreateRecoveryCaseDto,
  ): Promise<RecoveryCaseResponseDto> {
    // 1. Fetch payment strictly within tenant organization
    const payment = await this.prisma.payment.findFirst({
      where: {
        id: dto.paymentId,
        organizationId,
      },
    });

    if (!payment) {
      throw new NotFoundException(
        `Payment '${dto.paymentId}' not found within your organization`,
      );
    }

    // 2. Enforce payment failure invariant (only failed payments can initiate recovery)
    if (payment.status !== PaymentStatus.FAILED) {
      throw new BadRequestException(
        `Cannot create recovery case for payment '${payment.id}' with status '${payment.status}'. Recovery cases require FAILED payments.`,
      );
    }

    // 3. Duplicate protection: Return existing case if already initialized
    const existingCase = await this.prisma.recoveryCase.findUnique({
      where: {
        paymentId: payment.id,
      },
      include: {
        payment: true,
        recoveryAttempts: { orderBy: { attemptNumber: 'asc' } },
      },
    });

    if (existingCase) {
      this.logger.log(
        `[RecoveryService] RecoveryCase already exists for payment '${payment.id}'. Returning existing case '${existingCase.id}'.`,
      );
      return this.mapToResponseDto(existingCase);
    }

    // 4. Create new recovery case in DETECTED stage and AT_RISK status
    const createdCase = await this.prisma.recoveryCase.create({
      data: {
        organizationId,
        paymentId: payment.id,
        currentStage: RecoveryStage.DETECTED,
        status: this.stateMachine.mapStageToStatus(RecoveryStage.DETECTED),
        recoveredAmountInPaise: 0,
      },
      include: {
        payment: true,
        recoveryAttempts: true,
      },
    });

    this.logger.log(
      `[RecoveryService] Created RecoveryCase '${createdCase.id}' for failed payment '${payment.id}' (Org: ${organizationId})`,
    );

    return this.mapToResponseDto(createdCase);
  }

  /**
   * Executes an atomic, validated state transition on a recovery case
   */
  async transitionStage(
    caseId: string,
    organizationId: string,
    dto: TransitionRecoveryCaseDto,
    actor = 'SYSTEM',
  ): Promise<RecoveryCaseResponseDto> {
    // 1. Load case within organization
    const recoveryCase = await this.prisma.recoveryCase.findFirst({
      where: {
        id: caseId,
        organizationId,
      },
      include: {
        payment: true,
      },
    });

    if (!recoveryCase) {
      throw new NotFoundException(
        `RecoveryCase '${caseId}' not found within your organization`,
      );
    }

    const currentStage = recoveryCase.currentStage;

    // 2. Validate transition through centralized state machine
    this.stateMachine.assertValidTransition(currentStage, dto.toStage);

    // 3. Prepare transition updates & timestamps
    const targetStatus = this.stateMachine.mapStageToStatus(dto.toStage);
    const timestampUpdates = this.stateMachine.getTimestampFieldForStage(dto.toStage);

    let outcome = recoveryCase.outcome;
    let recoveredAmountInPaise = recoveryCase.recoveredAmountInPaise;

    if (dto.toStage === RecoveryStage.RECOVERED) {
      outcome = 'RECOVERED';
      recoveredAmountInPaise = recoveryCase.payment.amountInPaise;
    } else if (dto.toStage === RecoveryStage.ESCALATED) {
      outcome = 'ESCALATED';
    } else if (dto.toStage === RecoveryStage.STOPPED) {
      outcome = 'STOPPED';
    }

    // 4. Concurrency Protection: Atomic conditional update
    // Update only if the currentStage matches what we read, preventing stale state race conditions
    const updateResult = await this.prisma.recoveryCase.updateMany({
      where: {
        id: caseId,
        organizationId,
        currentStage, // Optimistic concurrency guard
      },
      data: {
        currentStage: dto.toStage,
        status: targetStatus,
        outcome,
        recoveredAmountInPaise,
        ...timestampUpdates,
      },
    });

    if (updateResult.count === 0) {
      throw new ConflictException(
        'Concurrent state modification detected on recovery case. Please refresh and retry.',
      );
    }

    this.logger.log(
      `[RecoveryService] Case '${caseId}' transitioned: ${currentStage} -> ${dto.toStage} (Actor: ${actor}, Reason: ${dto.reason || 'N/A'})`,
    );

    // 5. Fetch updated entity
    const updatedCase = await this.prisma.recoveryCase.findUnique({
      where: { id: caseId },
      include: {
        payment: true,
        recoveryAttempts: { orderBy: { attemptNumber: 'asc' } },
      },
    });

    return this.mapToResponseDto(updatedCase);
  }

  /**
   * Records a recovery attempt associated with a case (Recording foundation only — 0 real charges)
   */
  async recordAttempt(
    caseId: string,
    organizationId: string,
    dto: CreateRecoveryAttemptDto,
  ): Promise<RecoveryAttemptResponseDto> {
    // 1. Load case within organization
    const recoveryCase = await this.prisma.recoveryCase.findFirst({
      where: {
        id: caseId,
        organizationId,
      },
    });

    if (!recoveryCase) {
      throw new NotFoundException(
        `RecoveryCase '${caseId}' not found within your organization`,
      );
    }

    // 2. Reject attempts on terminal cases
    if (this.stateMachine.isTerminalStage(recoveryCase.currentStage)) {
      throw new BadRequestException(
        `Cannot record recovery attempt for case '${caseId}' in terminal stage '${recoveryCase.currentStage}'.`,
      );
    }

    // 3. Idempotency check: Return existing attempt if duplicate key presented
    if (dto.idempotencyKey) {
      const existingAttempt = await this.prisma.recoveryAttempt.findUnique({
        where: {
          idempotencyKey: dto.idempotencyKey,
        },
      });

      if (existingAttempt) {
        if (existingAttempt.organizationId !== organizationId) {
          throw new NotFoundException('Recovery attempt not found');
        }
        return this.mapAttemptToResponseDto(existingAttempt);
      }
    }

    // 4. Determine attempt sequence number
    const count = await this.prisma.recoveryAttempt.count({
      where: { caseId },
    });
    const attemptNumber = count + 1;

    // 5. Persist attempt record
    const attempt = await this.prisma.recoveryAttempt.create({
      data: {
        organizationId,
        caseId,
        attemptNumber,
        channel: dto.channel,
        idempotencyKey: dto.idempotencyKey || `idemp_att_${Date.now()}_${Math.random().toString(36).substring(7)}`,
        status: RecoveryAttemptStatus.PENDING,
        gatewayRefId: dto.gatewayRefId || null,
        dispatchedAt: new Date(),
      },
    });

    this.logger.log(
      `[RecoveryService] Recorded Attempt #${attemptNumber} for Case '${caseId}' (Channel: ${dto.channel})`,
    );

    return this.mapAttemptToResponseDto(attempt);
  }

  /**
   * Retrieves a single recovery case by ID strictly within the tenant organization
   */
  async findById(
    id: string,
    organizationId: string,
  ): Promise<RecoveryCaseResponseDto> {
    const recoveryCase = await this.prisma.recoveryCase.findFirst({
      where: {
        id,
        organizationId,
      },
      include: {
        payment: true,
        recoveryAttempts: { orderBy: { attemptNumber: 'asc' } },
      },
    });

    if (!recoveryCase) {
      throw new NotFoundException(
        `RecoveryCase '${id}' not found within your organization`,
      );
    }

    return this.mapToResponseDto(recoveryCase);
  }

  /**
   * Lists all recovery cases belonging exclusively to the tenant organization
   */
  async findAllByOrg(
    organizationId: string,
  ): Promise<RecoveryCaseResponseDto[]> {
    const cases = await this.prisma.recoveryCase.findMany({
      where: {
        organizationId,
      },
      include: {
        payment: true,
        recoveryAttempts: { orderBy: { attemptNumber: 'asc' } },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return cases.map((c) => this.mapToResponseDto(c));
  }

  /**
   * Maps database entity to response DTO including allowed next stages
   */
  private mapToResponseDto(c: any): RecoveryCaseResponseDto {
    const allowedNextStages = this.stateMachine.getAllowedTransitions(c.currentStage);

    return {
      id: c.id,
      organizationId: c.organizationId,
      paymentId: c.paymentId,
      currentStage: c.currentStage,
      status: c.status,
      recoveredAmountInPaise: c.recoveredAmountInPaise,
      outcome: c.outcome,
      allowedNextStages,
      diagnosedAt: c.diagnosedAt,
      decidedAt: c.decidedAt,
      complianceCheckedAt: c.complianceCheckedAt,
      actionScheduledAt: c.actionScheduledAt,
      actionExecutedAt: c.actionExecutedAt,
      verifiedAt: c.verifiedAt,
      resolvedAt: c.resolvedAt,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
      recoveryAttempts: c.recoveryAttempts
        ? c.recoveryAttempts.map((a: any) => this.mapAttemptToResponseDto(a))
        : [],
      payment: c.payment
        ? {
            id: c.payment.id,
            amountInPaise: c.payment.amountInPaise,
            currency: c.payment.currency,
            status: c.payment.status,
            gatewayErrorCode: c.payment.gatewayErrorCode,
            failureReason: c.payment.failureReason,
          }
        : undefined,
    };
  }

  private mapAttemptToResponseDto(a: any): RecoveryAttemptResponseDto {
    return {
      id: a.id,
      organizationId: a.organizationId,
      caseId: a.caseId,
      attemptNumber: a.attemptNumber,
      channel: a.channel,
      status: a.status,
      idempotencyKey: a.idempotencyKey,
      gatewayRefId: a.gatewayRefId,
      dispatchedAt: a.dispatchedAt,
      completedAt: a.completedAt,
    };
  }
}
