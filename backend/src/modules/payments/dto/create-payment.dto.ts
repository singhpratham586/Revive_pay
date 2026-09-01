import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { SimulationScenario } from '../types/payment.types';

export class CreatePaymentDto {
  @ApiProperty({ example: 'sub_01', description: 'Target subscription ID' })
  @IsString({ message: 'subscriptionId must be a string' })
  @IsNotEmpty({ message: 'subscriptionId is required' })
  subscriptionId: string;

  @ApiProperty({
    example: 249900,
    description: 'Payment amount in integer paise (₹2,499 = 249900 paise)',
  })
  @IsInt({ message: 'amountInPaise must be an integer number of paise' })
  @Min(100, { message: 'amountInPaise must be at least 100 paise (₹1.00)' })
  @Max(100000000, {
    message: 'amountInPaise exceeds maximum allowed limit (₹1,000,000)',
  })
  amountInPaise: number;

  @ApiPropertyOptional({ example: 'INR', default: 'INR', description: 'Three-letter ISO currency code' })
  @IsOptional()
  @IsString()
  currency?: string = 'INR';

  @ApiPropertyOptional({
    example: 'idemp_pay_8f29e102_001',
    description: 'Optional unique idempotency key preventing duplicate payment processing',
  })
  @IsOptional()
  @IsString()
  idempotencyKey?: string;

  @ApiPropertyOptional({
    enum: SimulationScenario,
    default: SimulationScenario.SUCCESS,
    description: 'Deterministic sandbox simulation scenario (SUCCESS, INSUFFICIENT_FUNDS, BANK_DECLINED, etc.)',
  })
  @IsOptional()
  @IsEnum(SimulationScenario, {
    message:
      'simulationScenario must be one of SUCCESS, PENDING, INSUFFICIENT_FUNDS, MANDATE_FAILED, BANK_DECLINED, NETWORK_TIMEOUT, GATEWAY_ERROR, AUTHENTICATION_FAILED, LIMIT_EXCEEDED, UNKNOWN_ERROR',
  })
  simulationScenario?: SimulationScenario = SimulationScenario.SUCCESS;
}
