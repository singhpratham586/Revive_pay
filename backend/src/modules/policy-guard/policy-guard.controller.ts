import {
  Controller,
  Get,
  Post,
  Patch,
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
import { PolicyGuardService } from './policy-guard.service';
import { EvaluatePolicyDto } from './dto/evaluate-policy.dto';
import {
  PolicyDecisionResponseDto,
  PolicyCheckResultDto,
} from './dto/policy-decision-response.dto';
import {
  UpdateComplianceRuleDto,
  ComplianceRuleResponseDto,
} from './dto/compliance-rule.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { AuthenticatedUser } from '../auth/types/auth.types';

@ApiTags('Policy Guard & Compliance')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('policy-guard')
export class PolicyGuardController {
  constructor(private readonly policyGuardService: PolicyGuardService) {}

  @Post('evaluate')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.ADMIN, UserRole.OPERATOR)
  @ApiOperation({
    summary: 'Evaluate Recovery Proposal against Policy Guard',
    description:
      'Evaluates untrusted AI/operator proposal against all 5 deterministic safety rules. Issues a signed authorization token ONLY if all rules pass. (ADMIN, OPERATOR only)',
  })
  @ApiResponse({
    status: 200,
    description: 'Deterministic policy evaluation result (APPROVED or BLOCKED)',
    type: PolicyDecisionResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid proposal parameters' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden: Insufficient role' })
  @ApiResponse({ status: 404, description: 'Recovery case not found in your organization' })
  async evaluate(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: EvaluatePolicyDto,
  ): Promise<PolicyDecisionResponseDto> {
    return this.policyGuardService.evaluateProposal(user.organizationId, dto);
  }

  @Get('cases/:caseId/checks')
  @Roles(UserRole.ADMIN, UserRole.OPERATOR, UserRole.AUDITOR, UserRole.VIEWER)
  @ApiOperation({
    summary: 'Get Historical Policy Checks for Case',
    description:
      'Retrieves all historical deterministic PolicyCheck evaluations for a specific recovery case. (Accessible by all roles)',
  })
  @ApiParam({ name: 'caseId', description: 'Unique recovery case identifier' })
  @ApiResponse({ status: 200, type: [PolicyCheckResultDto] })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getCaseChecks(
    @CurrentUser() user: AuthenticatedUser,
    @Param('caseId') caseId: string,
  ): Promise<PolicyCheckResultDto[]> {
    return this.policyGuardService.getCaseChecks(caseId, user.organizationId);
  }

  @Get('rules')
  @Roles(UserRole.ADMIN, UserRole.OPERATOR, UserRole.AUDITOR, UserRole.VIEWER)
  @ApiOperation({
    summary: 'List Compliance Rules',
    description:
      'Returns all active and configured compliance rules and enforcement thresholds for the tenant organization.',
  })
  @ApiResponse({ status: 200, type: [ComplianceRuleResponseDto] })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getRules(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<ComplianceRuleResponseDto[]> {
    return this.policyGuardService.getRules(user.organizationId);
  }

  @Patch('rules/:id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Update Compliance Rule Configuration',
    description:
      'Updates thresholds or enforcement mode of a compliance rule for the tenant organization. (ADMIN only)',
  })
  @ApiParam({ name: 'id', description: 'Unique compliance rule identifier' })
  @ApiResponse({ status: 200, type: ComplianceRuleResponseDto })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden: ADMIN role required' })
  @ApiResponse({ status: 404, description: 'Rule not found' })
  async updateRule(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateComplianceRuleDto,
  ): Promise<ComplianceRuleResponseDto> {
    return this.policyGuardService.updateRule(id, user.organizationId, dto);
  }
}
