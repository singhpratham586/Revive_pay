import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AuditLogItemDto {
  @ApiProperty({ example: 'aud_8f29e102-1234' })
  id: string;

  @ApiProperty({ example: 'org_acme_01' })
  organizationId: string;

  @ApiPropertyOptional({ example: 'case_rec_01' })
  caseId?: string | null;

  @ApiProperty({ example: 'POLICY_GUARD' })
  actor: string;

  @ApiProperty({ example: 'POLICY_CHECK_APPROVED' })
  action: string;

  @ApiProperty({ example: 'Policy Guard approved recovery proposal for case case_rec_01' })
  rationale: string;

  @ApiPropertyOptional({ example: { decisionId: 'dec_01', score: 95 } })
  metadata?: Record<string, any> | null;

  @ApiProperty({ example: '0000000000000000000000000000000000000000000000000000000000000000' })
  previousHash: string;

  @ApiProperty({ example: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855' })
  signatureHash: string;

  @ApiProperty({ example: '2026-09-01T10:00:00.000Z' })
  timestamp: Date;
}

export class PaginatedAuditResponseDto {
  @ApiProperty({ type: [AuditLogItemDto] })
  items: AuditLogItemDto[];

  @ApiProperty({ example: 42 })
  total: number;

  @ApiProperty({ example: 1 })
  page: number;

  @ApiProperty({ example: 20 })
  limit: number;

  @ApiProperty({ example: 3 })
  totalPages: number;
}
