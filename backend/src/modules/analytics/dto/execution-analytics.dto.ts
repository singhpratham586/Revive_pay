import { ApiProperty } from '@nestjs/swagger';

export class ExecutionAnalyticsDto {
  @ApiProperty({ example: 30, description: 'Total recovery execution attempts dispatched' })
  totalAttempts: number;

  @ApiProperty({ example: 25, description: 'Total successful execution attempts' })
  successfulAttempts: number;

  @ApiProperty({ example: 5, description: 'Total failed attempts' })
  failedAttempts: number;

  @ApiProperty({ example: 7, description: 'Total duplicate executions prevented by idempotency engine' })
  duplicateExecutionsPrevented: number;

  @ApiProperty({ example: 83.33, description: 'Execution success rate percentage' })
  executionSuccessRate: number;
}
