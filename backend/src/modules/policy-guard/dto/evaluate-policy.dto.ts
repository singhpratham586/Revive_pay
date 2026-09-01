import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsInt,
  Min,
  IsDateString,
  IsNumber,
} from 'class-validator';

export class EvaluatePolicyDto {
  @ApiProperty({
    example: 'case_rec_01',
    description: 'Target recovery case identifier for policy evaluation',
  })
  @IsString({ message: 'recoveryCaseId must be a string' })
  @IsNotEmpty({ message: 'recoveryCaseId is required' })
  recoveryCaseId: string;

  @ApiProperty({
    example: 'DELAYED_RETRY_PAYDAY_WINDOW',
    description: 'Proposed recovery action or retry channel strategy code',
  })
  @IsString({ message: 'proposedAction must be a string' })
  @IsNotEmpty({ message: 'proposedAction is required' })
  proposedAction: string;

  @ApiPropertyOptional({
    example: 249900,
    description: 'Proposed transaction amount in integer paise (₹2,499.00)',
  })
  @IsOptional()
  @IsInt({ message: 'proposedAmountInPaise must be an integer' })
  @Min(100, { message: 'proposedAmountInPaise must be at least 100 paise' })
  proposedAmountInPaise?: number;

  @ApiPropertyOptional({
    example: '2026-09-02T10:00:00.000Z',
    description: 'Proposed execution timestamp (ISO 8601 string)',
  })
  @IsOptional()
  @IsDateString({}, { message: 'proposedExecutionTime must be a valid ISO 8601 date string' })
  proposedExecutionTime?: string;

  @ApiPropertyOptional({
    example: 0.87,
    description: 'Untrusted caller/AI confidence score (Policy Guard does NOT rely on this for authorization)',
  })
  @IsOptional()
  @IsNumber()
  confidenceScore?: number;
}
