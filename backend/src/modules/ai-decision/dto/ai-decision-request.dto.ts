import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class AIDecisionRequestDto {
  @ApiProperty({
    example: 'case_rec_01',
    description: 'Target recovery case ID to diagnose and generate strategy recommendation for',
  })
  @IsString({ message: 'recoveryCaseId must be a string' })
  @IsNotEmpty({ message: 'recoveryCaseId is required' })
  recoveryCaseId: string;

  @ApiPropertyOptional({
    example: false,
    description: 'Bypasses cached AI decision for this case and forces a fresh diagnosis',
  })
  @IsOptional()
  @IsBoolean()
  forceRefresh?: boolean;
}
