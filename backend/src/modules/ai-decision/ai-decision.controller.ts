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
import { AIDecisionService } from './ai-decision.service';
import { AIDecisionRequestDto } from './dto/ai-decision-request.dto';
import { AIDecisionResponseDto } from './dto/ai-decision-response.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { AuthenticatedUser } from '../auth/types/auth.types';

@ApiTags('AI Decision Engine')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('ai-decisions')
export class AIDecisionController {
  constructor(private readonly aiDecisionService: AIDecisionService) {}

  @Post('analyze')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.ADMIN, UserRole.OPERATOR)
  @ApiOperation({
    summary: 'Analyze Recovery Case via AI / Fallback Matrix',
    description:
      'Performs diagnostic root-cause analysis on a failed payment case using Gemini 2.5 Flash with automated deterministic fallback. Advisory only: does NOT execute money movement. (ADMIN, OPERATOR only)',
  })
  @ApiResponse({
    status: 200,
    description: 'Structured recovery strategy recommendation',
    type: AIDecisionResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid case request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden: Insufficient role' })
  @ApiResponse({ status: 404, description: 'Recovery case not found in your organization' })
  async analyze(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: AIDecisionRequestDto,
  ): Promise<AIDecisionResponseDto> {
    return this.aiDecisionService.analyzeCase(user.organizationId, dto);
  }

  @Get('cases/:caseId')
  @Roles(UserRole.ADMIN, UserRole.OPERATOR, UserRole.AUDITOR, UserRole.VIEWER)
  @ApiOperation({
    summary: 'Get Latest AI Decision for Recovery Case',
    description:
      'Retrieves the explainable AI strategy recommendation, problem summary, and decision factors for a specific recovery case.',
  })
  @ApiParam({ name: 'caseId', description: 'Unique recovery case identifier' })
  @ApiResponse({ status: 200, type: AIDecisionResponseDto })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'No decision found for this case' })
  async getByCase(
    @CurrentUser() user: AuthenticatedUser,
    @Param('caseId') caseId: string,
  ): Promise<AIDecisionResponseDto> {
    return this.aiDecisionService.getDecisionByCaseId(caseId, user.organizationId);
  }
}
