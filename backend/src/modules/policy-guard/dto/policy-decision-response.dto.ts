import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PolicyVerdict } from '@prisma/client';
import { PolicyRuleCode } from '../types/policy-guard.types';

export class PolicyCheckResultDto {
  @ApiProperty({ enum: PolicyRuleCode, example: PolicyRuleCode.MAX_RETRY_CAP })
  ruleCode: PolicyRuleCode;

  @ApiProperty({ example: 'Maximum Retry Cap' })
  ruleName: string;

  @ApiProperty({ enum: PolicyVerdict, example: PolicyVerdict.APPROVED })
  verdict: PolicyVerdict;

  @ApiProperty({ example: 'Current retry count (1) is within allowable limit of 3' })
  reason: string;

  @ApiPropertyOptional({ example: 'NPCI/AUTOPAY/RETRY-CAP-SEC3' })
  regulatoryCode?: string | null;
}

export class PolicyDecisionResponseDto {
  @ApiProperty({ example: 'dec_pol_8f29e102_001', description: 'Deterministic policy decision identifier' })
  decisionId: string;

  @ApiProperty({ example: 'case_rec_01', description: 'Recovery case ID' })
  recoveryCaseId: string;

  @ApiProperty({ example: 'org_revivepay_acme_01', description: 'Tenant organization ID' })
  organizationId: string;

  @ApiProperty({
    enum: PolicyVerdict,
    example: PolicyVerdict.APPROVED,
    description: 'Final aggregated policy decision verdict (APPROVED | BLOCKED)',
  })
  verdict: PolicyVerdict;

  @ApiPropertyOptional({
    example: 'revive_auth_8f29e102.eyJkZWNpc2lvbklkIjoiZGVjX3BvbF8...signature',
    description:
      'Cryptographically signed, case-bound authorization token issued ONLY when all rules pass. (Null if blocked)',
  })
  authorizationToken: string | null;

  @ApiProperty({
    type: [PolicyCheckResultDto],
    description: 'Detailed evaluation result for each individual deterministic rule',
  })
  checks: PolicyCheckResultDto[];

  @ApiProperty({
    enum: PolicyRuleCode,
    isArray: true,
    example: [],
    description: 'List of rule codes that failed and caused a BLOCKED verdict',
  })
  blockedRules: PolicyRuleCode[];

  @ApiProperty({ example: '2026-09-01T10:00:00.000Z', description: 'Evaluation UTC timestamp' })
  evaluatedAt: Date;

  @ApiPropertyOptional({
    example: '2026-09-01T11:00:00.000Z',
    description: 'Authorization token expiry UTC timestamp (1 hour validity)',
  })
  expiresAt: Date | null;
}
