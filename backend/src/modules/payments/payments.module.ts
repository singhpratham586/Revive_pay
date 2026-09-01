import { Module } from '@nestjs/common';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';
import { PaymentFailureClassifier } from './services/payment-failure-classifier.service';
import { SandboxPaymentProvider } from './providers/sandbox-payment.provider';
import { PAYMENT_PROVIDER } from './interfaces/payment-provider.interface';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [AuthModule],
  controllers: [PaymentsController],
  providers: [
    PaymentsService,
    PaymentFailureClassifier,
    SandboxPaymentProvider,
    {
      provide: PAYMENT_PROVIDER,
      useClass: SandboxPaymentProvider,
    },
  ],
  exports: [
    PaymentsService,
    PaymentFailureClassifier,
    PAYMENT_PROVIDER,
  ],
})
export class PaymentsModule {}
