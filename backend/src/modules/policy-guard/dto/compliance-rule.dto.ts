import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ComplianceEnforcementMode } from '@prisma/client';
import { IsBoolean, IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class UpdateComplianceRuleDto {
  @ApiPropertyOptional({ example: '3', description: 'Configurable rule threshold value' })
  @IsOptional()
  @IsString()
  thresholdValue?: string;

  @ApiPropertyOptional({ enum: ComplianceEnforcementMode, example: ComplianceEnforcementMode.AUTOMATIC })
  @IsOptional()
  @IsEnum(ComplianceEnforcementMode)
  enforcementMode?: ComplianceEnforcementMode;

  @ApiPropertyOptional({ example: true, description: 'Whether this rule is actively enforced' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class ComplianceRuleResponseDto {
  @ApiProperty({ example: 'rule_max_retry' })
  id: string;

  @ApiProperty({ example: 'org_revivepay_acme_01' })
  organizationId: string;

  @ApiProperty({ example: 'MAX_RETRY_CAP' })
  code: string;

  @ApiProperty({ example: 'Maximum Retry Cap' })
  name: string;

  @ApiProperty({ example: 'Restricts recovery retry attempts to statutory NPCI limits' })
  description: string;

  @ApiProperty({ example: '3' })
  thresholdValue: string;

  @ApiProperty({ enum: ComplianceEnforcementMode, example: ComplianceEnforcementMode.AUTOMATIC })
  enforcementMode: ComplianceEnforcementMode;

  @ApiProperty({ example: true })
  isActive: boolean;

  @ApiProperty({ example: 0 })
  actionsBlockedCount: number;

  @ApiProperty({ example: '2026-09-01T06:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2026-09-01T06:00:00.000Z' })
  updatedAt: Date;
}
