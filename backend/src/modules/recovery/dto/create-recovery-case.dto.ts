import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class CreateRecoveryCaseDto {
  @ApiProperty({
    example: 'pay_failed_recoverable_02',
    description: 'Unique identifier of the failed payment to initialize recovery for',
  })
  @IsString({ message: 'paymentId must be a string' })
  @IsNotEmpty({ message: 'paymentId is required' })
  paymentId: string;
}
