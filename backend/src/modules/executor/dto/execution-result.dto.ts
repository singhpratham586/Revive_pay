import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { RecoveryAttemptStatus } from '@prisma/client';

export class ExecutionResultDto {
  @ApiProperty({ example: true })
  success: boolean;

  @ApiProperty({ example: 'att_8f29e102', description: 'Persisted recovery attempt identifier' })
  attemptId: string;

  @ApiProperty({ example: 'case_rec_01', description: 'Recovery case ID' })
  caseId: string;

  @ApiProperty({ enum: RecoveryAttemptStatus, example: RecoveryAttemptStatus.SUCCESS })
  status: RecoveryAttemptStatus;

  @ApiPropertyOptional({ example: 'sim_tx_8f29e102', description: 'Gateway transaction reference' })
  gatewayRefId?: string | null;

  @ApiPropertyOptional({ example: 249900, description: 'Recovered amount in integer paise' })
  recoveredAmountInPaise?: number;

  @ApiProperty({
    example: false,
    description: 'Whether this request returned a deduplicated existing execution result',
  })
  isDuplicate: boolean;

  @ApiProperty({ example: 'Payment recovery executed successfully via Sandbox Provider' })
  message: string;

  @ApiProperty({ example: '2026-09-01T10:00:00.000Z' })
  completedAt: Date;
}
