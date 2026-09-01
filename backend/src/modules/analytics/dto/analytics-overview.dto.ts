import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AnalyticsOverviewDto {
  @ApiProperty({ example: 420000, description: 'Total revenue at risk in integer paise' })
  revenueAtRiskPaise: number;

  @ApiProperty({ example: '₹4,200.00', description: 'Formatted INR revenue at risk' })
  revenueAtRiskFormatted: string;

  @ApiProperty({ example: 280000, description: 'Total revenue recovered in integer paise' })
  revenueRecoveredPaise: number;

  @ApiProperty({ example: '₹2,800.00', description: 'Formatted INR revenue recovered' })
  revenueRecoveredFormatted: string;

  @ApiProperty({ example: 66.67, description: 'Recovery rate percentage (0 - 100)' })
  recoveryRate: number;

  @ApiProperty({ example: 10, description: 'Total failed payments detected' })
  totalFailedPayments: number;

  @ApiProperty({ example: 10, description: 'Total recovery cases created' })
  totalRecoveryCases: number;

  @ApiProperty({ example: 7, description: 'Total successfully recovered cases' })
  recoveredCases: number;

  @ApiProperty({ example: 2, description: 'Total escalated cases requiring human intervention' })
  escalatedCases: number;

  @ApiProperty({ example: 1, description: 'Total stopped cases (opted out or capped)' })
  stoppedCases: number;

  @ApiProperty({ example: 0, description: 'Active cases currently in progress' })
  inProgressCases: number;

  @ApiProperty({ example: 3, description: 'Duplicate executions safely prevented by idempotency engine' })
  duplicateExecutionsPrevented: number;

  @ApiProperty({ example: 0, description: 'Statutory compliance violations (always 0 by policy design)' })
  complianceViolations: number;
}
