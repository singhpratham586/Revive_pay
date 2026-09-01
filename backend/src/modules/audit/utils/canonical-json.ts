import * as crypto from 'crypto';

/**
 * Deterministically serializes any JavaScript object or primitive into Canonical JSON
 * ensuring keys are strictly sorted in lexicographical order recursively.
 */
export function canonicalizeJson(obj: any): string {
  if (obj === null || typeof obj !== 'object') {
    return JSON.stringify(obj);
  }

  if (Array.isArray(obj)) {
    return `[${obj.map((item) => canonicalizeJson(item)).join(',')}]`;
  }

  const sortedKeys = Object.keys(obj).sort();
  const parts = sortedKeys.map((key) => {
    const val = canonicalizeJson(obj[key]);
    return `${JSON.stringify(key)}:${val}`;
  });

  return `{${parts.join(',')}}`;
}

export interface AuditHashParams {
  previousHash: string;
  organizationId: string;
  caseId?: string | null;
  action: string;
  actor: string;
  timestamp: string | Date;
  metadata?: Record<string, any> | null;
}

/**
 * Computes SHA-256 signatureHash over the canonical concatenation of all audit fields
 */
export function computeAuditSignatureHash(params: AuditHashParams): string {
  const timestampStr =
    params.timestamp instanceof Date
      ? params.timestamp.toISOString()
      : new Date(params.timestamp).toISOString();

  const caseIdStr = params.caseId || '';
  const canonicalMetadata = canonicalizeJson(params.metadata || {});

  const dataPayload = [
    params.previousHash,
    params.organizationId,
    caseIdStr,
    params.action,
    params.actor,
    timestampStr,
    canonicalMetadata,
  ].join('|');

  return crypto.createHash('sha256').update(dataPayload).digest('hex');
}
