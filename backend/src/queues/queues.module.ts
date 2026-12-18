import { Module } from '@nestjs/common';
import { QueueFactory } from './queue.factory';
import { RecoveryQueueService } from './services/recovery-queue.service';
import { RetrySchedulerService } from './services/retry-scheduler.service';
import { QueueHealthService } from './services/queue-health.service';
import { RecoveryEvaluationProcessor } from './processors/recovery-evaluation.processor';
import { ScheduledRetryProcessor } from './processors/scheduled-retry.processor';
import { CooldownTimerProcessor } from './processors/cooldown-timer.processor';
import { BatchProcessorProcessor } from './processors/batch-processor.processor';
import { QueuesController } from './queues.controller';
import { ExecutorModule } from '../modules/executor/executor.module';
import { AuthModule } from '../modules/auth/auth.module';
import { RecoveryModule } from '../modules/recovery/recovery.module';
import { PolicyGuardModule } from '../modules/policy-guard/policy-guard.module';
import { AIDecisionModule } from '../modules/ai-decision/ai-decision.module';

@Module({
  imports: [
    AuthModule,
    RecoveryModule,
    PolicyGuardModule,
    AIDecisionModule,
    ExecutorModule,
  ],
  controllers: [QueuesController],
  providers: [
    QueueFactory,
    RecoveryQueueService,
    RetrySchedulerService,
    QueueHealthService,
    RecoveryEvaluationProcessor,
    ScheduledRetryProcessor,
    CooldownTimerProcessor,
    BatchProcessorProcessor,
  ],
  exports: [
    QueueFactory,
    RecoveryQueueService,
    RetrySchedulerService,
    QueueHealthService,
  ],
})
export class QueuesModule {}
