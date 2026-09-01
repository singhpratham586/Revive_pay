import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { GENESIS_HASH } from '../audit.constants';
import { computeAuditSignatureHash } from '../utils/canonical-json';
import { AuditVerificationResponseDto } from '../dto/audit-verification.dto';

@Injectable()
export class AuditVerifierService {
  private readonly logger = new Logger(AuditVerifierService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Cryptographically verifies the entire tamper-evident audit ledger chain for an organization
   */
  async verifyChain(organizationId: string): Promise<AuditVerificationResponseDto> {
    const records = await this.prisma.auditLog.findMany({
      where: { organizationId },
      orderBy: [
        { timestamp: 'asc' },
        { id: 'asc' },
      ],
    });

    if (records.length === 0) {
      return {
        valid: true,
        organizationId,
        recordsChecked: 0,
        verifiedAt: new Date().toISOString(),
        firstRecordPreviousHash: GENESIS_HASH,
        latestSignatureHash: GENESIS_HASH,
      };
    }

    let expectedPreviousHash = GENESIS_HASH;

    for (let i = 0; i < records.length; i++) {
      const record = records[i];

      // 1. Verify link to previous block
      if (record.previousHash !== expectedPreviousHash) {
        this.logger.warn(
          `[AuditVerifier] Chain broken at record '${record.id}'. Expected previousHash '${expectedPreviousHash}', found '${record.previousHash}'.`,
        );
        return {
          valid: false,
          organizationId,
          recordsChecked: i,
          verifiedAt: new Date().toISOString(),
          corruptionDetected: true,
          corruptedRecordId: record.id,
          reason: `PREVIOUS_HASH_MISMATCH: Chain broken at record ${record.id}`,
        };
      }

      // 2. Re-compute canonical SHA-256 signature hash
      const computedSignature = computeAuditSignatureHash({
        previousHash: record.previousHash,
        organizationId: record.organizationId,
        caseId: record.caseId,
        action: record.action,
        actor: record.actor,
        timestamp: record.timestamp,
        metadata: record.metadata as Record<string, any> | null,
      });

      if (computedSignature !== record.signatureHash) {
        this.logger.warn(
          `[AuditVerifier] Tampering detected at record '${record.id}'. Computed signature does not match stored signatureHash!`,
        );
        return {
          valid: false,
          organizationId,
          recordsChecked: i,
          verifiedAt: new Date().toISOString(),
          corruptionDetected: true,
          corruptedRecordId: record.id,
          reason: `SIGNATURE_HASH_MISMATCH: Content of record ${record.id} has been tampered with or corrupted`,
        };
      }

      // Advance expected link
      expectedPreviousHash = record.signatureHash;
    }

    return {
      valid: true,
      organizationId,
      recordsChecked: records.length,
      verifiedAt: new Date().toISOString(),
      firstRecordPreviousHash: records[0].previousHash,
      latestSignatureHash: records[records.length - 1].signatureHash,
    };
  }
}
