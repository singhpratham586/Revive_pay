import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

@Injectable()
export class WebhookVerificationService {
  private readonly logger = new Logger(WebhookVerificationService.name);
  private readonly webhookSecret: string;

  constructor(private readonly configService: ConfigService) {
    this.webhookSecret = this.configService.get<string>(
      'PAYMENT_WEBHOOK_SECRET',
      'dev_webhook_secret_revivepay_2026',
    );
  }

  /**
   * Cryptographically verifies HMAC-SHA256 signature using timing-safe buffer comparison
   */
  verifySignature(rawPayload: string, signature: string | undefined): boolean {
    if (!signature || typeof signature !== 'string') {
      return false;
    }

    try {
      const expectedSignature = crypto
        .createHmac('sha256', this.webhookSecret)
        .update(rawPayload)
        .digest('hex');

      const sigBuffer = Buffer.from(signature, 'hex');
      const expectedBuffer = Buffer.from(expectedSignature, 'hex');

      if (sigBuffer.length !== expectedBuffer.length) {
        return false;
      }

      return crypto.timingSafeEqual(sigBuffer, expectedBuffer);
    } catch (err: any) {
      this.logger.debug(`Webhook signature verification error: ${err.message}`);
      return false;
    }
  }

  /**
   * Helper to generate a valid signature for testing
   */
  signPayload(payloadString: string): string {
    return crypto
      .createHmac('sha256', this.webhookSecret)
      .update(payloadString)
      .digest('hex');
  }
}
