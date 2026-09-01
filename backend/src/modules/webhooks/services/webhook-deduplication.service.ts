import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { WebhookEvent } from '@prisma/client';

export interface WebhookDeduplicationResult {
  isDuplicate: boolean;
  event: WebhookEvent;
}

@Injectable()
export class WebhookDeduplicationService {
  private readonly logger = new Logger(WebhookDeduplicationService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Enforces database-backed exactly-once ingestion for inbound webhook events
   */
  async acquireOrCheck(
    provider: string,
    eventId: string,
    eventType: string,
    organizationId: string,
    payload: Record<string, any>,
  ): Promise<WebhookDeduplicationResult> {
    const existing = await this.prisma.webhookEvent.findUnique({
      where: {
        provider_eventId: {
          provider,
          eventId,
        },
      },
    });

    if (existing) {
      this.logger.log(
        `[WebhookDeduplication] Duplicate webhook event received: Provider '${provider}', Event ID '${eventId}'. Skipping execution.`,
      );
      return { isDuplicate: true, event: existing };
    }

    try {
      const created = await this.prisma.webhookEvent.create({
        data: {
          provider,
          eventId,
          eventType,
          organizationId,
          payload,
          processed: false,
        },
      });

      return { isDuplicate: false, event: created };
    } catch (err: any) {
      // Race condition safety: Another concurrent worker just saved it
      const raceExisting = await this.prisma.webhookEvent.findUnique({
        where: {
          provider_eventId: {
            provider,
            eventId,
          },
        },
      });
      if (raceExisting) {
        return { isDuplicate: true, event: raceExisting };
      }
      throw err;
    }
  }

  /**
   * Marks a webhook event as successfully processed
   */
  async markProcessed(id: string): Promise<void> {
    await this.prisma.webhookEvent.update({
      where: { id },
      data: { processed: true },
    });
  }
}
