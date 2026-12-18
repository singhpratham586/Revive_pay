import { Module } from '@nestjs/common';
import { ExecutorController } from './executor.controller';
import { ExecutorService } from './services/executor.service';
import { IdempotencyService } from './services/idempotency.service';
import { AuditModule } from '../audit/audit.module';
import { AuthModule } from '../auth/auth.module';
import { PolicyGuardModule } from '../policy-guard/policy-guard.module';
import { RecoveryModule } from '../recovery/recovery.module';
import { PaymentsModule } from '../payments/payments.module';

@Module({
  imports: [
    AuthModule,
    AuditModule,
    PolicyGuardModule,
    RecoveryModule,
    PaymentsModule,
  ],
  controllers: [ExecutorController],
  providers: [ExecutorService, IdempotencyService],
  exports: [ExecutorService, IdempotencyService],
})
export class ExecutorModule {}
