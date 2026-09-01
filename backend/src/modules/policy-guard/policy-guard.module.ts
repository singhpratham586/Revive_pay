import { Module } from '@nestjs/common';
import { PolicyGuardController } from './policy-guard.controller';
import { PolicyGuardService } from './policy-guard.service';
import { PolicyEvaluatorService } from './services/policy-evaluator.service';
import { MaxRetryRule } from './rules/max-retry.rule';
import { RetryCooldownRule } from './rules/retry-cooldown.rule';
import { CustomerOptOutRule } from './rules/customer-opt-out.rule';
import { MandateStatusRule } from './rules/mandate-status.rule';
import { HighValueDualAuthRule } from './rules/high-value-dual-auth.rule';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [AuthModule],
  controllers: [PolicyGuardController],
  providers: [
    PolicyGuardService,
    PolicyEvaluatorService,
    MaxRetryRule,
    RetryCooldownRule,
    CustomerOptOutRule,
    MandateStatusRule,
    HighValueDualAuthRule,
  ],
  exports: [
    PolicyGuardService,
    PolicyEvaluatorService,
  ],
})
export class PolicyGuardModule {}
