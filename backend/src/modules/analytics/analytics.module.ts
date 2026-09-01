import { Module } from '@nestjs/common';
import { AnalyticsController } from './analytics.controller';
import { AnalyticsOverviewService } from './services/analytics-overview.service';
import { FunnelAnalyticsService } from './services/funnel-analytics.service';
import { DomainMetricsService } from './services/domain-metrics.service';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [AuthModule],
  controllers: [AnalyticsController],
  providers: [
    AnalyticsOverviewService,
    FunnelAnalyticsService,
    DomainMetricsService,
  ],
  exports: [
    AnalyticsOverviewService,
    FunnelAnalyticsService,
    DomainMetricsService,
  ],
})
export class AnalyticsModule {}
