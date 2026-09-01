import { Controller, Get, UseGuards } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { AnalyticsOverviewService } from './services/analytics-overview.service';
import { FunnelAnalyticsService } from './services/funnel-analytics.service';
import { DomainMetricsService } from './services/domain-metrics.service';
import { AnalyticsOverviewDto } from './dto/analytics-overview.dto';
import { RecoveryFunnelDto } from './dto/recovery-funnel.dto';
import { PolicyAnalyticsDto } from './dto/policy-analytics.dto';
import { ExecutionAnalyticsDto } from './dto/execution-analytics.dto';
import { AIAnalyticsDto } from './dto/ai-analytics.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { AuthenticatedUser } from '../auth/types/auth.types';

@ApiTags('Analytics & Real-Time KPIs')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('analytics')
export class AnalyticsController {
  constructor(
    private readonly overviewService: AnalyticsOverviewService,
    private readonly funnelService: FunnelAnalyticsService,
    private readonly domainMetricsService: DomainMetricsService,
  ) {}

  @Get('overview')
  @Roles(UserRole.ADMIN, UserRole.OPERATOR, UserRole.AUDITOR, UserRole.VIEWER)
  @ApiOperation({
    summary: 'Get Real-Time Executive Recovery Overview',
    description:
      'Calculates real-time at-risk revenue, recovered revenue, recovery rate, and case counts using integer paise precision.',
  })
  @ApiResponse({ status: 200, type: AnalyticsOverviewDto })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getOverview(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AnalyticsOverviewDto> {
    return this.overviewService.getOverview(user.organizationId);
  }

  @Get('funnel')
  @Roles(UserRole.ADMIN, UserRole.OPERATOR, UserRole.AUDITOR, UserRole.VIEWER)
  @ApiOperation({
    summary: 'Get Multi-Stage Recovery Funnel',
    description:
      'Returns the complete pipeline funnel from Payment Failed to Revenue Recovered derived from live database records.',
  })
  @ApiResponse({ status: 200, type: RecoveryFunnelDto })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getFunnel(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<RecoveryFunnelDto> {
    return this.funnelService.getFunnel(user.organizationId);
  }

  @Get('policy')
  @Roles(UserRole.ADMIN, UserRole.OPERATOR, UserRole.AUDITOR, UserRole.VIEWER)
  @ApiOperation({
    summary: 'Get Policy Guard & Compliance Analytics',
    description:
      'Returns approval vs block rates and frequency distribution of blocked rules.',
  })
  @ApiResponse({ status: 200, type: PolicyAnalyticsDto })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getPolicyAnalytics(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<PolicyAnalyticsDto> {
    return this.domainMetricsService.getPolicyAnalytics(user.organizationId);
  }

  @Get('execution')
  @Roles(UserRole.ADMIN, UserRole.OPERATOR, UserRole.AUDITOR, UserRole.VIEWER)
  @ApiOperation({
    summary: 'Get Executor Performance & Idempotency Telemetry',
    description:
      'Returns attempt counts, success rates, and count of duplicate executions safely prevented.',
  })
  @ApiResponse({ status: 200, type: ExecutionAnalyticsDto })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getExecutionAnalytics(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<ExecutionAnalyticsDto> {
    return this.domainMetricsService.getExecutionAnalytics(user.organizationId);
  }

  @Get('ai')
  @Roles(UserRole.ADMIN, UserRole.OPERATOR, UserRole.AUDITOR, UserRole.VIEWER)
  @ApiOperation({
    summary: 'Get AI Decision Engine Performance & Fallback Rates',
    description:
      'Returns AI model invocation statistics, fallback matrix triggers, and confidence averages.',
  })
  @ApiResponse({ status: 200, type: AIAnalyticsDto })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getAIAnalytics(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AIAnalyticsDto> {
    return this.domainMetricsService.getAIAnalytics(user.organizationId);
  }

  @Get('recovery')
  @Roles(UserRole.ADMIN, UserRole.OPERATOR, UserRole.AUDITOR, UserRole.VIEWER)
  @ApiOperation({
    summary: 'Get Recovery Timing & Duration Metrics',
    description: 'Calculates average time to recovery for successfully recovered cases.',
  })
  @ApiResponse({ status: 200, description: 'Recovery duration telemetry' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getRecoveryTiming(@CurrentUser() user: AuthenticatedUser) {
    return this.domainMetricsService.getRecoveryTiming(user.organizationId);
  }
}
