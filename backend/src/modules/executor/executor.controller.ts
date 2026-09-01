import {
  Controller,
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
import { ExecutorService } from './services/executor.service';
import { ExecuteRecoveryDto } from './dto/execute-recovery.dto';
import { ExecutionResultDto } from './dto/execution-result.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { AuthenticatedUser } from '../auth/types/auth.types';

@ApiTags('Recovery Executor')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('executor')
export class ExecutorController {
  constructor(private readonly executorService: ExecutorService) {}

  @Post('execute')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.ADMIN, UserRole.OPERATOR)
  @ApiOperation({
    summary: 'Idempotently Execute Authorized Recovery Action',
    description:
      'Executes a payment recovery action against the Sandbox Provider. Requires a cryptographically valid Policy Guard Authorization Token and a client UUID idempotency key. (ADMIN, OPERATOR only)',
  })
  @ApiResponse({
    status: 200,
    description: 'Execution result (or deduplicated existing result for identical idempotency key)',
    type: ExecutionResultDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid execution parameters or token mismatch' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden: Invalid/expired authorization token or insufficient role' })
  @ApiResponse({ status: 404, description: 'Recovery case not found' })
  @ApiResponse({ status: 409, description: 'Case is in terminal state' })
  async execute(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ExecuteRecoveryDto,
  ): Promise<ExecutionResultDto> {
    return this.executorService.executeRecovery({
      organizationId: user.organizationId,
      recoveryCaseId: dto.recoveryCaseId,
      authorizationToken: dto.authorizationToken,
      idempotencyKey: dto.idempotencyKey,
      attemptNumber: dto.attemptNumber,
      channel: dto.channel,
    });
  }
}
