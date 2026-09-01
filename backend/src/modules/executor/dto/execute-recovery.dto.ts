import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';

export class ExecuteRecoveryDto {
  @ApiProperty({
    example: 'case_rec_01',
    description: 'Target recovery case identifier',
  })
  @IsString({ message: 'recoveryCaseId must be a string' })
  @IsNotEmpty({ message: 'recoveryCaseId is required' })
  recoveryCaseId: string;

  @ApiProperty({
    example: 'revive_auth_8f29e102.eyJkZWNpc2lvbklkIjoiZGVjX3BvbF8...signature',
    description:
      'Cryptographically signed, case-and-tenant bound Authorization Token issued by Policy Guard in Phase 6.',
  })
  @IsString({ message: 'authorizationToken must be a string' })
  @IsNotEmpty({ message: 'authorizationToken is required' })
  authorizationToken: string;

  @ApiProperty({
    example: 'idemp_8f29e102-1234-5678-abcd-ef0123456789',
    description: 'UUID-based client idempotency key (strictly prevents duplicate financial executions)',
  })
  @IsString({ message: 'idempotencyKey must be a string' })
  @IsNotEmpty({ message: 'idempotencyKey is required' })
  idempotencyKey: string;

  @ApiPropertyOptional({ example: 1, description: 'Attempt sequence number' })
  @IsOptional()
  @IsInt()
  @Min(1)
  attemptNumber?: number;

  @ApiPropertyOptional({
    example: 'UPI_AUTOPAY_SWITCH',
    description: 'Execution retry channel descriptor',
  })
  @IsOptional()
  @IsString()
  channel?: string;
}
