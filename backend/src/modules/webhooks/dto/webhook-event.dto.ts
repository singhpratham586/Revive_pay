import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsObject, IsOptional, IsString } from 'class-validator';

export class InboundWebhookDto {
  @ApiProperty({ example: 'evt_rzp_99901', description: 'Provider unique event identifier' })
  @IsString()
  @IsNotEmpty()
  eventId: string;

  @ApiProperty({
    example: 'payment.failed',
    description: 'Event type (e.g. payment.failed, payment.succeeded, payment.pending)',
  })
  @IsString()
  @IsNotEmpty()
  eventType: string;

  @ApiPropertyOptional({ example: 'org_acme_01', description: 'Organization identifier if provided in webhook metadata' })
  @IsOptional()
  @IsString()
  organizationId?: string;

  @ApiProperty({
    example: {
      payment: {
        id: 'pay_99901',
        amount: 249900,
        currency: 'INR',
        errorCode: 'BAD_REQUEST_INSUFFICIENT_FUNDS',
      },
    },
    description: 'Raw payload object from the payment gateway',
  })
  @IsObject()
  payload: Record<string, any>;
}

export class WebhookResponseDto {
  @ApiProperty({ example: true })
  accepted: boolean;

  @ApiProperty({ example: false, description: 'Whether this event was already processed previously' })
  duplicate: boolean;

  @ApiProperty({ example: 'evt_rzp_99901' })
  eventId: string;

  @ApiProperty({ example: 'Webhook event processed successfully' })
  message: string;
}
