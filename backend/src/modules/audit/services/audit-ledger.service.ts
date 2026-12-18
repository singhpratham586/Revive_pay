import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { GENESIS_HASH } from '../audit.constants';
import { computeAuditSignatureHash } from '../utils/canonical-json';
import { AuditQueryDto } from '../dto/audit-query.dto';
import { PaginatedAuditResponseDto } from '../dto/audit-log-response.dto';
import { AuditLog, Prisma } from '@prisma/client';

export interface AppendAuditEntryParams {
  organizationId: string;
  caseId?: string | null;
  actor: string;
  action: string;
  rationale: string;
  metadata?: Record<string, any> | null;
}

@Injectable()
export class AuditLedgerService {
  private readonly logger = new Logger(AuditLedgerService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Appends an immutable cryptographic record to the organization's hash chain
   */
  async appendEntry(
    params: AppendAuditEntryParams,
    db: Prisma.TransactionClient = this.prisma,
  ): Promise<AuditLog> {
    const { organizationId, caseId, actor, action, rationale, metadata } = params;

    // Load latest audit entry in the organization's chain
    const prev = await db.auditLog.findFirst({
      where: { organizationId },
      orderBy: [
        { timestamp: 'desc' },
        { id: 'desc' },
      ],
    });

    const previousHash = prev ? prev.signatureHash : GENESIS_HASH;
    // Preserve the verifier's chronological ordering for rapid queue completions.
    const now = new Date(Math.max(Date.now(), (prev?.timestamp?.getTime() ?? 0) + 1));

    const signatureHash = computeAuditSignatureHash({
      previousHash,
      organizationId,
      caseId,
      action,
      actor,
      timestamp: now,
      metadata,
    });

    const created = await db.auditLog.create({
      data: {
        organizationId,
        caseId: caseId || null,
        actor,
        action,
        rationale,
        metadata: metadata || undefined,
        previousHash,
        signatureHash,
        timestamp: now,
      },
    });

    this.logger.debug(
      `[AuditLedger] Appended audit entry '${created.id}' for action '${action}'. Hash: ${signatureHash.slice(0, 16)}...`,
    );

    return created;
  }

  /**
   * Retrieves paginated, chronological audit trail scoped to the organization
   */
  async getAuditLogs(
    organizationId: string,
    query: AuditQueryDto,
  ): Promise<PaginatedAuditResponseDto> {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: any = { organizationId };

    if (query.caseId) {
      where.caseId = query.caseId;
    }

    if (query.action) {
      where.action = query.action;
    }

    if (query.from || query.to) {
      where.timestamp = {};
      if (query.from) where.timestamp.gte = new Date(query.from);
      if (query.to) where.timestamp.lte = new Date(query.to);
    }

    const [items, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        orderBy: [
          { timestamp: 'desc' },
          { id: 'desc' },
        ],
        skip,
        take: limit,
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return {
      items: items.map((i) => ({
        id: i.id,
        organizationId: i.organizationId,
        caseId: i.caseId,
        actor: i.actor,
        action: i.action,
        rationale: i.rationale,
        metadata: i.metadata as Record<string, any> | null,
        previousHash: i.previousHash,
        signatureHash: i.signatureHash,
        timestamp: i.timestamp,
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  /**
   * Retrieves single audit log by ID scoped to tenant
   */
  async getAuditLogById(id: string, organizationId: string): Promise<AuditLog | null> {
    return this.prisma.auditLog.findFirst({
      where: { id, organizationId },
    });
  }
}
