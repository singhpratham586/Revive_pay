import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Headers,
  Req,
  UseGuards,
  HttpStatus,
  HttpCode,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiHeader,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { WebhookIngestionService } from './services/webhook-ingestion.service';
import { InboundWebhookDto, WebhookResponseDto } from './dto/webhook-event.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { AuthenticatedUser } from '../auth/types/auth.types';
import { UserRole } from '@prisma/client';
import { Request } from 'express';

@ApiTags('Webhooks Ingestion')
@Controller('webhooks')
export class WebhooksController {
  constructor(private readonly webhookService: WebhookIngestionService) {}

  @Post(':provider')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Ingest Inbound Payment Gateway Webhook',
    description:
      'Secured via HMAC-SHA256 signature in the x-webhook-signature header. Deduplicates on (provider, eventId) for exactly-once execution safety.',
  })
  @ApiHeader({
    name: 'x-webhook-signature',
    description: 'HMAC-SHA256 signature of the raw JSON body calculated using PAYMENT_WEBHOOK_SECRET',
    required: true,
  })
  @ApiResponse({ status: 200, type: WebhookResponseDto })
  @ApiResponse({ status: 401, description: 'Unauthorized: Invalid or missing webhook signature' })
  async handleWebhook(
    @Param('provider') provider: string,
    @Body() dto: InboundWebhookDto,
    @Headers('x-webhook-signature') signature: string,
    @Req() req: Request,
  ): Promise<WebhookResponseDto> {
    // Stringify body for HMAC verification
    const rawBodyString = JSON.stringify(dto);
    return this.webhookService.ingestWebhook(
      provider,
      dto,
      signature,
      rawBodyString,
    );
  }

  @Get(':eventId')
  @ApiBearerAuth('JWT-auth')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.OPERATOR, UserRole.AUDITOR, UserRole.VIEWER)
  @ApiOperation({
    summary: 'Inspect Webhook Event Record',
    description:
      'Retrieves the deduplication record and processing status for an inbound webhook event. (Requires JWT)',
  })
  @ApiResponse({ status: 200, description: 'Webhook event record' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getEvent(
    @Param('eventId') eventId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.webhookService.getWebhookEvent(eventId, user.organizationId);
  }
}
