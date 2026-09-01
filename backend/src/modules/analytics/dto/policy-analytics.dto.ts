import { ApiProperty } from '@nestjs/swagger';

export class BlockedRuleCountDto {
  @ApiProperty({ example: 'MAX_RETRY_CAP' })
  ruleCode: string;

  @ApiProperty({ example: 4 })
  count: number;
}

export class PolicyAnalyticsDto {
  @ApiProperty({ example: 25, description: 'Total policy evaluations executed' })
  totalEvaluations: number;

  @ApiProperty({ example: 21, description: 'Total proposals approved' })
  approvedCount: number;

  @ApiProperty({ example: 4, description: 'Total proposals blocked' })
  blockedCount: number;

  @ApiProperty({ example: 84.0, description: 'Approval rate percentage' })
  approvalRate: number;

  @ApiProperty({ example: 16.0, description: 'Block rate percentage' })
  blockRate: number;

  @ApiProperty({ type: [BlockedRuleCountDto] })
  topBlockedRules: BlockedRuleCountDto[];
}
