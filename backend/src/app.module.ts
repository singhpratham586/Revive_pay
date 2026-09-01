import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './common/prisma/prisma.module';
import { RedisModule } from './common/redis/redis.module';
import { HealthModule } from './modules/health/health.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { RecoveryModule } from './modules/recovery/recovery.module';
import { PolicyGuardModule } from './modules/policy-guard/policy-guard.module';
import { AIDecisionModule } from './modules/ai-decision/ai-decision.module';
import { QueuesModule } from './queues/queues.module';
import { ExecutorModule } from './modules/executor/executor.module';
import { WebhooksModule } from './modules/webhooks/webhooks.module';
import { AuditModule } from './modules/audit/audit.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env'],
    }),
    PrismaModule,
    RedisModule,
    HealthModule,
    AuthModule,
    UsersModule,
    PaymentsModule,
    RecoveryModule,
    PolicyGuardModule,
    AIDecisionModule,
    QueuesModule,
    ExecutorModule,
    WebhooksModule,
    AuditModule,
    AnalyticsModule,
  ],
})
export class AppModule {}
