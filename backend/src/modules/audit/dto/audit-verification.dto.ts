import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AuditVerificationResponseDto {
  @ApiProperty({ example: true, description: 'True if all hash links and canonical signatures in chain are cryptographically valid' })
  valid: boolean;

  @ApiProperty({ example: 'org_acme_01' })
  organizationId: string;

  @ApiProperty({ example: 42, description: 'Total records verified in sequence' })
  recordsChecked: number;

  @ApiProperty({ example: '2026-09-01T10:00:00.000Z' })
  verifiedAt: string;

  @ApiPropertyOptional({ example: '0000000000000000000000000000000000000000000000000000000000000000' })
  firstRecordPreviousHash?: string;

  @ApiPropertyOptional({ example: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855' })
  latestSignatureHash?: string;

  @ApiPropertyOptional({ example: false })
  corruptionDetected?: boolean;

  @ApiPropertyOptional({ example: 'aud_corrupted_id' })
  corruptedRecordId?: string;

  @ApiPropertyOptional({ example: 'HASH_MISMATCH: Computed signature does not match stored signatureHash' })
  reason?: string;
}
