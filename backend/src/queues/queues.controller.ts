import {
  Controller,
  Get,
  Post,
  Body,
  UseGuards,
  HttpStatus,
  HttpCode,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { RecoveryQueueService } from './services/recovery-queue.service';
import { QueueHealthService, QueuesHealthReport } from './services/queue-health.service';
import {
  TriggerEvaluationJobDto,
  TriggerBatchJobDto,
  QueuesHealthResponseDto,
} from './dto/queue-job.dto';
import { JwtAuthGuard } from '../modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '../modules/auth/guards/roles.guard';
import { Roles } from '../modules/auth/decorators/roles.decorator';
import { CurrentUser } from '../modules/auth/decorators/current-user.decorator';
import { AuthenticatedUser } from '../modules/auth/types/auth.types';
import * as crypto from 'crypto';

@ApiTags('Queues & Schedulers')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('queues')
export class QueuesController {
  constructor(
    private readonly queueService: RecoveryQueueService,
    private readonly healthService: QueueHealthService,
  ) {}

  @Get('health')
  @Roles(UserRole.ADMIN, UserRole.OPERATOR, UserRole.AUDITOR, UserRole.VIEWER)
  @ApiOperation({
    summary: 'Get BullMQ Queues Operational Status & Job Counts',
    description:
      'Reports waiting, active, delayed, and completed job counts across all 4 logical recovery queues.',
  })
  @ApiResponse({ status: 200, type: QueuesHealthResponseDto })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getHealth(): Promise<QueuesHealthReport> {
    return this.healthService.getQueuesHealth();
  }

  @Post('evaluate')
  @HttpCode(HttpStatus.ACCEPTED)
  @Roles(UserRole.ADMIN, UserRole.OPERATOR)
  @ApiOperation({
    summary: 'Enqueue Recovery Case for Background Evaluation',
    description:
      'Dispatches an asynchronous recovery evaluation job to BullMQ with deterministic deduplication.',
  })
  @ApiResponse({ status: 202, description: 'Job enqueued successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden: ADMIN or OPERATOR required' })
  async triggerEvaluation(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: TriggerEvaluationJobDto,
  ): Promise<{ success: boolean; jobId: string; caseId: string }> {
    const correlationId = `corr_${crypto.randomBytes(6).toString('hex')}`;
    const jobId = await this.queueService.enqueueEvaluation({
      caseId: dto.caseId,
      organizationId: user.organizationId,
      paymentId: 'pay_trigger',
      forceRefreshAI: dto.forceRefreshAI,
      correlationId,
      createdAt: Date.now(),
    });

    return { success: true, jobId, caseId: dto.caseId };
  }

  @Post('batch')
  @HttpCode(HttpStatus.ACCEPTED)
  @Roles(UserRole.ADMIN, UserRole.OPERATOR)
  @ApiOperation({
    summary: 'Dispatch Batch Recovery Cases to Queue',
    description:
      'Enqueues a batch of recovery cases for background processing with bounded concurrency.',
  })
  @ApiResponse({ status: 202, description: 'Batch job dispatched' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden: ADMIN or OPERATOR required' })
  async triggerBatch(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: TriggerBatchJobDto,
  ): Promise<{ success: boolean; jobId: string; count: number }> {
    const correlationId = `corr_batch_${crypto.randomBytes(6).toString('hex')}`;
    const batchId = `batch_${crypto.randomBytes(6).toString('hex')}`;

    const jobId = await this.queueService.enqueueBatch({
      organizationId: user.organizationId,
      caseIds: dto.caseIds,
      batchId,
      correlationId,
      createdAt: Date.now(),
    });

    return { success: true, jobId, count: dto.caseIds.length };
  }
}
