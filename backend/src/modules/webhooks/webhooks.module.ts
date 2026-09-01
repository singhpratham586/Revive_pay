import { Module } from '@nestjs/common';
import { WebhooksController } from './webhooks.controller';
import { WebhookVerificationService } from './services/webhook-verification.service';
import { WebhookDeduplicationService } from './services/webhook-deduplication.service';
import { WebhookIngestionService } from './services/webhook-ingestion.service';
import { AuthModule } from '../auth/auth.module';
import { QueuesModule } from '../../queues/queues.module';

@Module({
  imports: [AuthModule, QueuesModule],
  controllers: [WebhooksController],
  providers: [
    WebhookVerificationService,
    WebhookDeduplicationService,
    WebhookIngestionService,
  ],
  exports: [
    WebhookVerificationService,
    WebhookIngestionService,
  ],
})
export class WebhooksModule {}
