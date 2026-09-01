import { Test, TestingModule } from '@nestjs/testing';
import { AuditLedgerService } from './audit-ledger.service';
import { AuditVerifierService } from './audit-verifier.service';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { GENESIS_HASH, AuditActor, AuditAction } from '../audit.constants';
import {
  canonicalizeJson,
  computeAuditSignatureHash,
} from '../utils/canonical-json';

describe('Audit Ledger & Hash-Chain Verifier (Unit Tests)', () => {
  let ledgerService: AuditLedgerService;
  let verifierService: AuditVerifierService;
  let prisma: PrismaService;

  const mockOrgA = 'org_acme_01';
  const mockOrgB = 'org_other_02';

  let auditDb: any[];

  beforeEach(async () => {
    auditDb = [];

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuditLedgerService,
        AuditVerifierService,
        {
          provide: PrismaService,
          useValue: {
            auditLog: {
              findFirst: jest.fn(async ({ where, orderBy }) => {
                const filtered = auditDb.filter(
                  (a) => a.organizationId === where.organizationId,
                );
                if (filtered.length === 0) return null;
                return filtered[filtered.length - 1];
              }),
              findMany: jest.fn(async ({ where }) => {
                return auditDb.filter(
                  (a) => a.organizationId === where.organizationId,
                );
              }),
              create: jest.fn(async ({ data }) => {
                const record = {
                  id: `aud_${Date.now()}_${auditDb.length}`,
                  ...data,
                };
                auditDb.push(record);
                return record;
              }),
              count: jest.fn(async ({ where }) => {
                return auditDb.filter(
                  (a) => a.organizationId === where.organizationId,
                ).length;
              }),
            },
          },
        },
      ],
    }).compile();

    ledgerService = module.get<AuditLedgerService>(AuditLedgerService);
    verifierService = module.get<AuditVerifierService>(AuditVerifierService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('Req 1: Genesis hash (all zeros) is used as previousHash for 1st record in organization', async () => {
    const entry = await ledgerService.appendEntry({
      organizationId: mockOrgA,
      actor: AuditActor.RECOVERY_ENGINE,
      action: AuditAction.PAYMENT_FAILED,
      rationale: 'Inbound failed payment detected',
    });

    expect(entry.previousHash).toBe(GENESIS_HASH);
    expect(entry.signatureHash).toBeDefined();
  });

  it('Req 2 & 11: Sequential records chain correctly via SHA-256 hashes and verify cleanly', async () => {
    // 1st entry
    const entry1 = await ledgerService.appendEntry({
      organizationId: mockOrgA,
      actor: AuditActor.RECOVERY_ENGINE,
      action: AuditAction.PAYMENT_FAILED,
      rationale: 'Payment failed for sub_01',
    });

    // 2nd entry
    const entry2 = await ledgerService.appendEntry({
      organizationId: mockOrgA,
      actor: AuditActor.AI_AGENT,
      action: AuditAction.AI_DECISION_CREATED,
      rationale: 'AI recommended DELAYED_RETRY',
      metadata: { confidence: 92, window: 'T+4h' },
    });

    // 3rd entry
    const entry3 = await ledgerService.appendEntry({
      organizationId: mockOrgA,
      actor: AuditActor.POLICY_GUARD,
      action: AuditAction.POLICY_CHECK_APPROVED,
      rationale: 'Policy Guard verified dual auth and cooldown',
    });

    expect(entry2.previousHash).toBe(entry1.signatureHash);
    expect(entry3.previousHash).toBe(entry2.signatureHash);

    const verification = await verifierService.verifyChain(mockOrgA);
    expect(verification.valid).toBe(true);
    expect(verification.recordsChecked).toBe(3);
    expect(verification.corruptionDetected).toBeUndefined();
  });

  it('Req 3: Deterministic Canonical JSON — same content with different key order produces identical hash', () => {
    const metadataA = { zebra: 1, alpha: 'test', beta: { z: 9, a: 1 } };
    const metadataB = { alpha: 'test', beta: { a: 1, z: 9 }, zebra: 1 };

    const jsonA = canonicalizeJson(metadataA);
    const jsonB = canonicalizeJson(metadataB);

    expect(jsonA).toBe(jsonB);

    const hashA = computeAuditSignatureHash({
      previousHash: GENESIS_HASH,
      organizationId: mockOrgA,
      caseId: 'case_01',
      action: 'POLICY_APPROVED',
      actor: 'POLICY_GUARD',
      timestamp: '2026-09-01T10:00:00.000Z',
      metadata: metadataA,
    });

    const hashB = computeAuditSignatureHash({
      previousHash: GENESIS_HASH,
      organizationId: mockOrgA,
      caseId: 'case_01',
      action: 'POLICY_APPROVED',
      actor: 'POLICY_GUARD',
      timestamp: '2026-09-01T10:00:00.000Z',
      metadata: metadataB,
    });

    expect(hashA).toBe(hashB);
  });

  it('Req 4-8: Changing action, actor, previousHash, or metadata changes signatureHash', () => {
    const baseParams = {
      previousHash: GENESIS_HASH,
      organizationId: mockOrgA,
      caseId: 'case_01',
      action: 'POLICY_APPROVED',
      actor: 'POLICY_GUARD',
      timestamp: '2026-09-01T10:00:00.000Z',
      metadata: { key: 'value' },
    };

    const baseHash = computeAuditSignatureHash(baseParams);

    const diffAction = computeAuditSignatureHash({ ...baseParams, action: 'POLICY_BLOCKED' });
    const diffActor = computeAuditSignatureHash({ ...baseParams, actor: 'AI_AGENT' });
    const diffPrev = computeAuditSignatureHash({ ...baseParams, previousHash: 'abc123' });
    const diffMeta = computeAuditSignatureHash({ ...baseParams, metadata: { key: 'tampered' } });

    expect(diffAction).not.toBe(baseHash);
    expect(diffActor).not.toBe(baseHash);
    expect(diffPrev).not.toBe(baseHash);
    expect(diffMeta).not.toBe(baseHash);
  });

  it('Req 9: Dedicated Tampering Test — Modifying record content causes verification failure', async () => {
    await ledgerService.appendEntry({
      organizationId: mockOrgA,
      actor: AuditActor.RECOVERY_ENGINE,
      action: AuditAction.PAYMENT_FAILED,
      rationale: 'Original valid entry',
    });

    await ledgerService.appendEntry({
      organizationId: mockOrgA,
      actor: AuditActor.POLICY_GUARD,
      action: AuditAction.POLICY_CHECK_APPROVED,
      rationale: 'Original valid approval',
    });

    // Verify before tampering
    const beforeTamper = await verifierService.verifyChain(mockOrgA);
    expect(beforeTamper.valid).toBe(true);

    // Intentionally TAMPER with 1st record in database
    auditDb[0].action = AuditAction.POLICY_CHECK_BLOCKED; // Tampered action!

    // Verify after tampering
    const afterTamper = await verifierService.verifyChain(mockOrgA);
    expect(afterTamper.valid).toBe(false);
    expect(afterTamper.corruptionDetected).toBe(true);
    expect(afterTamper.corruptedRecordId).toBe(auditDb[0].id);
  });

  it('Req 10: Empty audit chain returns valid with 0 records checked', async () => {
    const res = await verifierService.verifyChain('org_empty_99');
    expect(res.valid).toBe(true);
    expect(res.recordsChecked).toBe(0);
  });

  it('Req 14: Multi-Tenant Isolation — Organization A cannot verify or view Organization B records', async () => {
    await ledgerService.appendEntry({
      organizationId: mockOrgA,
      actor: AuditActor.RECOVERY_ENGINE,
      action: AuditAction.PAYMENT_FAILED,
      rationale: 'Org A event',
    });

    await ledgerService.appendEntry({
      organizationId: mockOrgB,
      actor: AuditActor.RECOVERY_ENGINE,
      action: AuditAction.PAYMENT_FAILED,
      rationale: 'Org B event',
    });

    const verifyA = await verifierService.verifyChain(mockOrgA);
    const verifyB = await verifierService.verifyChain(mockOrgB);

    expect(verifyA.recordsChecked).toBe(1);
    expect(verifyB.recordsChecked).toBe(1);

    const logsA = await ledgerService.getAuditLogs(mockOrgA, {});
    expect(logsA.total).toBe(1);
    expect(logsA.items[0].organizationId).toBe(mockOrgA);
  });
});
