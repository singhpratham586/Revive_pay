import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { RecoveryStage } from '@prisma/client';

export class TransitionRecoveryCaseDto {
  @ApiProperty({
    enum: RecoveryStage,
    example: RecoveryStage.DIAGNOSING,
    description: 'Target recovery lifecycle stage to transition into',
  })
  @IsEnum(RecoveryStage, {
    message:
      'toStage must be one of: DETECTED, DIAGNOSING, DECIDING, COMPLIANCE_CHECK, ACTION_SCHEDULED, ACTION_EXECUTING, VERIFYING, RECOVERED, ESCALATED, STOPPED',
  })
  @IsNotEmpty({ message: 'toStage is required' })
  toStage: RecoveryStage;

  @ApiPropertyOptional({
    example: 'Starting deep AI and gateway failure diagnosis',
    description: 'Optional operational reason explaining the transition',
  })
  @IsOptional()
  @IsString()
  reason?: string;
}
