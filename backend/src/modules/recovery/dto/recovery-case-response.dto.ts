import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  RecoveryStage,
  RecoveryCaseStatus,
  RecoveryAttemptStatus,
} from '@prisma/client';

export class RecoveryAttemptResponseDto {
  @ApiProperty({ example: 'att_8f29e102_01' })
  id: string;

  @ApiProperty({ example: 'org_revivepay_acme_01' })
  organizationId: string;

  @ApiProperty({ example: 'case_rec_01' })
  caseId: string;

  @ApiProperty({ example: 1 })
  attemptNumber: number;

  @ApiProperty({ example: 'UPI_AUTOPAY_SWITCH' })
  channel: string;

  @ApiProperty({ enum: RecoveryAttemptStatus, example: RecoveryAttemptStatus.PENDING })
  status: RecoveryAttemptStatus;

  @ApiPropertyOptional({ example: 'idemp_att_8f29e102_001' })
  idempotencyKey?: string | null;

  @ApiPropertyOptional({ example: 'rzp_test_txn_8f2910' })
  gatewayRefId?: string | null;

  @ApiProperty({ example: '2026-09-01T08:30:00.000Z' })
  dispatchedAt: Date;

  @ApiPropertyOptional({ example: '2026-09-01T08:30:05.000Z' })
  completedAt?: Date | null;
}

export class RecoveryCaseResponseDto {
  @ApiProperty({ example: 'case_rec_01', description: 'Unique recovery case identifier' })
  id: string;

  @ApiProperty({ example: 'org_revivepay_acme_01', description: 'Tenant organization identifier' })
  organizationId: string;

  @ApiProperty({ example: 'pay_failed_recoverable_02', description: 'Associated failed payment ID' })
  paymentId: string;

  @ApiProperty({
    enum: RecoveryStage,
    example: RecoveryStage.DETECTED,
    description: 'Current lifecycle stage in the recovery state machine',
  })
  currentStage: RecoveryStage;

  @ApiProperty({
    enum: RecoveryCaseStatus,
    example: RecoveryCaseStatus.AT_RISK,
    description: 'Current macro status of the recovery case',
  })
  status: RecoveryCaseStatus;

  @ApiProperty({
    example: 0,
    description: 'Amount successfully recovered in integer paise (₹0.00)',
  })
  recoveredAmountInPaise: number;

  @ApiPropertyOptional({
    example: 'RECOVERED',
    description: 'Final outcome of the case (RECOVERED, ESCALATED, STOPPED)',
  })
  outcome?: string | null;

  @ApiProperty({
    enum: RecoveryStage,
    isArray: true,
    example: [RecoveryStage.DIAGNOSING, RecoveryStage.ESCALATED, RecoveryStage.STOPPED],
    description: 'List of permissible next stages from the current stage',
  })
  allowedNextStages: RecoveryStage[];

  @ApiPropertyOptional({ example: '2026-09-01T08:31:00.000Z' })
  diagnosedAt?: Date | null;

  @ApiPropertyOptional({ example: '2026-09-01T08:32:00.000Z' })
  decidedAt?: Date | null;

  @ApiPropertyOptional({ example: '2026-09-01T08:33:00.000Z' })
  complianceCheckedAt?: Date | null;

  @ApiPropertyOptional({ example: '2026-09-01T08:34:00.000Z' })
  actionScheduledAt?: Date | null;

  @ApiPropertyOptional({ example: '2026-09-01T08:35:00.000Z' })
  actionExecutedAt?: Date | null;

  @ApiPropertyOptional({ example: '2026-09-01T08:36:00.000Z' })
  verifiedAt?: Date | null;

  @ApiPropertyOptional({ example: '2026-09-01T08:37:00.000Z' })
  resolvedAt?: Date | null;

  @ApiProperty({ example: '2026-09-01T08:30:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2026-09-01T08:30:00.000Z' })
  updatedAt: Date;

  @ApiPropertyOptional({ type: [RecoveryAttemptResponseDto] })
  recoveryAttempts?: RecoveryAttemptResponseDto[];

  @ApiPropertyOptional({ description: 'Payment information' })
  payment?: {
    id: string;
    amountInPaise: number;
    currency: string;
    status: string;
    gatewayErrorCode?: string | null;
    failureReason?: string | null;
  };
}
