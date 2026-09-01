import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateRecoveryAttemptDto {
  @ApiProperty({
    example: 'UPI_AUTOPAY_SWITCH',
    description: 'Execution channel or retry strategy name (e.g. UPI_AUTOPAY_SWITCH, PAYDAY_SYNC_RETRY, WHATSAPP_LINK)',
  })
  @IsString({ message: 'channel must be a string' })
  @IsNotEmpty({ message: 'channel is required' })
  channel: string;

  @ApiPropertyOptional({
    example: 'idemp_att_8f29e102_001',
    description: 'Optional unique idempotency key guaranteeing zero duplicate attempt recording',
  })
  @IsOptional()
  @IsString()
  idempotencyKey?: string;

  @ApiPropertyOptional({
    example: 'rzp_test_txn_8f2910',
    description: 'Optional gateway reference ID associated with this attempt',
  })
  @IsOptional()
  @IsString()
  gatewayRefId?: string;
}
