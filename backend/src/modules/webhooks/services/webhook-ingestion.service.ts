import {
  Injectable,
  UnauthorizedException,
  ServiceUnavailableException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { WebhookVerificationService } from './webhook-verification.service';
import { WebhookDeduplicationService } from './webhook-deduplication.service';
import { RecoveryQueueService } from '../../../queues/services/recovery-queue.service';
import { InboundWebhookDto, WebhookResponseDto } from '../dto/webhook-event.dto';
import { PaymentStatus, RecoveryStage } from '@prisma/client';

@Injectable()
export class WebhookIngestionService {
  private readonly logger = new Logger(WebhookIngestionService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly verificationService: WebhookVerificationService,
    private readonly deduplicationService: WebhookDeduplicationService,
    private readonly recoveryQueueService: RecoveryQueueService,
  ) {}

  /**
   * Ingests, verifies, deduplicates, and securely routes an inbound payment gateway webhook
   */
  async ingestWebhook(
    provider: string,
    dto: InboundWebhookDto,
    signature: string | undefined,
    rawBodyString: string,
  ): Promise<WebhookResponseDto> {
    // 1. HARD SECURITY BARRIER: Verify cryptographic HMAC-SHA256 signature
    const isValidSignature = this.verificationService.verifySignature(
      rawBodyString,
      signature,
    );

    if (!isValidSignature) {
      this.logger.warn(
        `[WebhookIngestion] Rejected webhook from provider '${provider}' due to invalid/missing signature.`,
      );
      throw new UnauthorizedException('Invalid or missing webhook signature.');
    }

    // 2. Resolve organization ID
    let organizationId = dto.organizationId;
    if (!organizationId) {
      const defaultOrg = await this.prisma.organization.findFirst();
      organizationId = defaultOrg?.id || 'org_default';
    }

    // 3. Deduplicate event (Exactly-once delivery guarantee)
    const dedup = await this.deduplicationService.acquireOrCheck(
      provider.toUpperCase(),
      dto.eventId,
      dto.eventType,
      organizationId,
      dto.payload,
    );

    // A previous delivery may have persisted the event before Redis went offline.
    // Redeliveries can resume only their own unprocessed event.
    const event = dedup.event;
    if (dedup.isDuplicate && (event.processed !== false || event.organizationId !== organizationId)) {
      return {
        accepted: true,
        duplicate: true,
        eventId: dto.eventId,
        message: 'Duplicate webhook event received; idempotently acknowledged without re-execution.',
      };
    }

    // 4. Secure event routing
    try {
      await this.routeEvent(event.eventType, event.payload as Record<string, any>, organizationId);
      await this.deduplicationService.markProcessed(event.id);
    } catch (err: any) {
      this.logger.warn(`Error processing webhook event '${dto.eventId}': ${err.message}`);
      throw new ServiceUnavailableException('Webhook processing incomplete. Retry delivery.');
    }

    return {
      accepted: true,
      duplicate: false,
      eventId: dto.eventId,
      message: 'Webhook event verified, deduplicated, and processed successfully.',
    };
  }

  /**
   * Routes standard event types safely without allowing direct unauthorized debits
   */
  private async routeEvent(
    eventType: string,
    payload: Record<string, any>,
    organizationId: string,
  ): Promise<void> {
    const paymentId = payload.paymentId || payload.payment?.id;

    if (eventType === 'payment.failed' && paymentId) {
      this.logger.log(`[WebhookIngestion] Ingesting payment.failed for payment '${paymentId}'`);

      // Update payment status to FAILED if found
      const payment = await this.prisma.payment.findFirst({
        where: { id: paymentId, organizationId },
      });

      if (payment && payment.status !== PaymentStatus.SUCCESS) {
        const updated = await this.prisma.payment.updateMany({
          where: { id: payment.id, organizationId, status: { not: PaymentStatus.SUCCESS } },
          data: {
            status: PaymentStatus.FAILED,
            gatewayErrorCode: payload.errorCode || 'GATEWAY_DECLINED',
            failureReason: payload.failureReason || 'Declined by card switch',
          },
        });

        if (!updated.count) return;

        // Check if a recovery case exists, or create if missing
        let recCase = await this.prisma.recoveryCase.findUnique({
          where: { paymentId: payment.id },
        });

        if (!recCase) {
          recCase = await this.prisma.recoveryCase.create({
            data: {
              organizationId,
              paymentId: payment.id,
              currentStage: RecoveryStage.DETECTED,
            },
          });
        }

        // Enqueue background evaluation
        await this.recoveryQueueService.enqueueEvaluation({
          caseId: recCase.id,
          organizationId,
          paymentId: payment.id,
          correlationId: `wh_${Date.now()}`,
          createdAt: Date.now(),
        });
      }
    } else if (eventType === 'payment.succeeded' && paymentId) {
      this.logger.log(`[WebhookIngestion] Ingesting payment.succeeded for payment '${paymentId}'`);

      const payment = await this.prisma.payment.findFirst({
        where: { id: paymentId, organizationId },
      });

      if (payment) {
        await this.prisma.payment.update({
          where: { id: payment.id },
          data: { status: PaymentStatus.SUCCESS },
        });

        const recCase = await this.prisma.recoveryCase.findUnique({
          where: { paymentId: payment.id },
        });

        if (recCase && recCase.currentStage !== RecoveryStage.RECOVERED) {
          await this.prisma.recoveryCase.update({
            where: { id: recCase.id },
            data: {
              currentStage: RecoveryStage.RECOVERED,
              status: 'RECOVERED' as any,
              outcome: RecoveryStage.RECOVERED,
              recoveredAmountInPaise: payment.amountInPaise,
              resolvedAt: new Date(),
            },
          });
        }
      }
    } else {
      this.logger.log(
        `[WebhookIngestion] Acknowledged informational/unhandled event '${eventType}' without action.`,
      );
    }
  }

  /**
   * Retrieves a webhook event record by eventId
   */
  async getWebhookEvent(eventId: string, organizationId: string) {
    return this.prisma.webhookEvent.findFirst({
      where: { eventId, organizationId },
    });
  }
}
