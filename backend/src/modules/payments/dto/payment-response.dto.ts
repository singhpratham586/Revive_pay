import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaymentStatus } from '@prisma/client';
import { SemanticFailureCategory } from '../types/payment.types';

export class PaymentResponseDto {
  @ApiProperty({ example: 'pay_failed_recoverable_02', description: 'Unique payment identifier' })
  id: string;

  @ApiProperty({ example: 'org_revivepay_acme_01', description: 'Tenant organization identifier' })
  organizationId: string;

  @ApiProperty({ example: 'sub_02', description: 'Associated subscription ID' })
  subscriptionId: string;

  @ApiProperty({ example: 249900, description: 'Amount in integer paise (₹2,499.00)' })
  amountInPaise: number;

  @ApiProperty({ example: 'INR', description: 'Currency code' })
  currency: string;

  @ApiProperty({ enum: PaymentStatus, example: PaymentStatus.FAILED, description: 'Payment settlement status' })
  status: PaymentStatus;

  @ApiPropertyOptional({
    example: 'BAD_REQUEST_INSUFFICIENT_FUNDS',
    description: 'Raw error code returned by payment switch/gateway',
  })
  gatewayErrorCode?: string | null;

  @ApiPropertyOptional({
    example: 'Insufficient balance in customer linked account',
    description: 'Human-readable failure explanation',
  })
  failureReason?: string | null;

  @ApiPropertyOptional({
    enum: SemanticFailureCategory,
    example: SemanticFailureCategory.TRANSIENT_FINANCIAL,
    description: 'Domain-level classified semantic failure category for recovery reasoning',
  })
  failureCategory?: SemanticFailureCategory;

  @ApiPropertyOptional({
    example: true,
    description: 'Indicates whether the failure is classified as recoverable/retryable',
  })
  isRetryable?: boolean;

  @ApiPropertyOptional({
    example: 'idemp_pay_8f29e102_001',
    description: 'Idempotency key associated with this payment',
  })
  idempotencyKey?: string | null;

  @ApiProperty({ example: '2026-09-01T08:30:00.000Z', description: 'Payment creation timestamp' })
  createdAt: Date;
}
