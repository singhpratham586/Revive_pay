import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  HttpStatus,
  HttpCode,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { RecoveryService } from './recovery.service';
import { CreateRecoveryCaseDto } from './dto/create-recovery-case.dto';
import { TransitionRecoveryCaseDto } from './dto/transition-recovery-case.dto';
import { CreateRecoveryAttemptDto } from './dto/create-recovery-attempt.dto';
import {
  RecoveryCaseResponseDto,
  RecoveryAttemptResponseDto,
} from './dto/recovery-case-response.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { AuthenticatedUser } from '../auth/types/auth.types';

@ApiTags('Recovery Engine')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('recovery/cases')
export class RecoveryController {
  constructor(private readonly recoveryService: RecoveryService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @Roles(UserRole.ADMIN, UserRole.OPERATOR)
  @ApiOperation({
    summary: 'Initialize Recovery Case',
    description:
      'Creates a new RecoveryCase in DETECTED stage for a failed payment. (ADMIN, OPERATOR only)',
  })
  @ApiResponse({
    status: 201,
    description: 'Recovery case initialized successfully',
    type: RecoveryCaseResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Payment is not in FAILED status' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden: Insufficient role' })
  @ApiResponse({ status: 404, description: 'Payment not found in your organization' })
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() createRecoveryCaseDto: CreateRecoveryCaseDto,
  ): Promise<RecoveryCaseResponseDto> {
    return this.recoveryService.createFromFailedPayment(
      user.organizationId,
      createRecoveryCaseDto,
    );
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.OPERATOR, UserRole.AUDITOR, UserRole.VIEWER)
  @ApiOperation({
    summary: 'Get Recovery Case Details',
    description:
      'Retrieves the full lifecycle state, attempt history, and permissible next transitions for a recovery case.',
  })
  @ApiParam({ name: 'id', description: 'Unique recovery case identifier' })
  @ApiResponse({ status: 200, type: RecoveryCaseResponseDto })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Recovery case not found in your organization' })
  async findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<RecoveryCaseResponseDto> {
    return this.recoveryService.findById(id, user.organizationId);
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.OPERATOR, UserRole.AUDITOR, UserRole.VIEWER)
  @ApiOperation({
    summary: 'List Organization Recovery Cases',
    description:
      'Returns all recovery cases belonging exclusively to the authenticated tenant organization in reverse chronological order.',
  })
  @ApiResponse({ status: 200, type: [RecoveryCaseResponseDto] })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async findAll(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<RecoveryCaseResponseDto[]> {
    return this.recoveryService.findAllByOrg(user.organizationId);
  }

  @Post(':id/transition')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.ADMIN, UserRole.OPERATOR)
  @ApiOperation({
    summary: 'Transition Recovery Case Stage',
    description:
      'Executes an atomic, deterministic state machine transition on a recovery case. (ADMIN, OPERATOR only)',
  })
  @ApiParam({ name: 'id', description: 'Unique recovery case identifier' })
  @ApiResponse({
    status: 200,
    description: 'Stage transition executed successfully',
    type: RecoveryCaseResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Illegal state transition rejected by state machine' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden: Insufficient role (Auditor/Viewer cannot transition)' })
  @ApiResponse({ status: 404, description: 'Recovery case not found in your organization' })
  @ApiResponse({ status: 409, description: 'Conflict: Concurrent state modification detected' })
  async transition(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: TransitionRecoveryCaseDto,
  ): Promise<RecoveryCaseResponseDto> {
    return this.recoveryService.transitionStage(
      id,
      user.organizationId,
      dto,
      user.email,
    );
  }

  @Post(':id/attempts')
  @HttpCode(HttpStatus.CREATED)
  @Roles(UserRole.ADMIN, UserRole.OPERATOR)
  @ApiOperation({
    summary: 'Record Recovery Attempt',
    description:
      'Records an execution attempt for a non-terminal recovery case. (ADMIN, OPERATOR only)',
  })
  @ApiParam({ name: 'id', description: 'Unique recovery case identifier' })
  @ApiResponse({
    status: 201,
    description: 'Attempt recorded successfully',
    type: RecoveryAttemptResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Cannot record attempts on terminal cases' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden: Insufficient role' })
  @ApiResponse({ status: 404, description: 'Recovery case not found in your organization' })
  async recordAttempt(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: CreateRecoveryAttemptDto,
  ): Promise<RecoveryAttemptResponseDto> {
    return this.recoveryService.recordAttempt(id, user.organizationId, dto);
  }
}
