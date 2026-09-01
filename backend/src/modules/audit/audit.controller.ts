import {
  Controller,
  Get,
  Param,
  Query,
  UseGuards,
  NotFoundException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { AuditLedgerService } from './services/audit-ledger.service';
import { AuditVerifierService } from './services/audit-verifier.service';
import { AuditQueryDto } from './dto/audit-query.dto';
import {
  PaginatedAuditResponseDto,
  AuditLogItemDto,
} from './dto/audit-log-response.dto';
import { AuditVerificationResponseDto } from './dto/audit-verification.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { AuthenticatedUser } from '../auth/types/auth.types';

@ApiTags('Audit Trail & Compliance Ledger')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('audit-trail')
export class AuditController {
  constructor(
    private readonly auditLedgerService: AuditLedgerService,
    private readonly auditVerifierService: AuditVerifierService,
  ) {}

  @Get('verify')
  @Roles(UserRole.ADMIN, UserRole.OPERATOR, UserRole.AUDITOR, UserRole.VIEWER)
  @ApiOperation({
    summary: 'Verify Cryptographic Hash-Chain Integrity',
    description:
      'Performs an end-to-end cryptographic verification of the organization audit ledger, verifying all SHA-256 links and canonical signatures.',
  })
  @ApiResponse({ status: 200, type: AuditVerificationResponseDto })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async verifyChain(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AuditVerificationResponseDto> {
    return this.auditVerifierService.verifyChain(user.organizationId);
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.OPERATOR, UserRole.AUDITOR, UserRole.VIEWER)
  @ApiOperation({
    summary: 'Get Chronological Audit Trail Records',
    description:
      'Retrieves paginated, immutable audit records for the authenticated organization with optional filters.',
  })
  @ApiResponse({ status: 200, type: PaginatedAuditResponseDto })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getAuditLogs(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: AuditQueryDto,
  ): Promise<PaginatedAuditResponseDto> {
    return this.auditLedgerService.getAuditLogs(user.organizationId, query);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.OPERATOR, UserRole.AUDITOR, UserRole.VIEWER)
  @ApiOperation({
    summary: 'Get Single Audit Log Entry by ID',
    description: 'Retrieves a single tamper-evident audit record scoped to the authenticated tenant.',
  })
  @ApiResponse({ status: 200, type: AuditLogItemDto })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Audit record not found' })
  async getAuditLogById(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AuditLogItemDto> {
    const log = await this.auditLedgerService.getAuditLogById(id, user.organizationId);
    if (!log) {
      throw new NotFoundException(`Audit record '${id}' not found in your organization`);
    }

    return {
      id: log.id,
      organizationId: log.organizationId,
      caseId: log.caseId,
      actor: log.actor,
      action: log.action,
      rationale: log.rationale,
      metadata: log.metadata as Record<string, any> | null,
      previousHash: log.previousHash,
      signatureHash: log.signatureHash,
      timestamp: log.timestamp,
    };
  }
}
