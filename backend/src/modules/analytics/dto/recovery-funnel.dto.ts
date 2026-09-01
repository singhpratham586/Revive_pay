import { ApiProperty } from '@nestjs/swagger';

export class FunnelStageDto {
  @ApiProperty({ example: 'DETECTED' })
  stage: string;

  @ApiProperty({ example: 'Payment Failed' })
  label: string;

  @ApiProperty({ example: 100 })
  count: number;

  @ApiProperty({ example: 100 })
  percentage: number;
}

export class RecoveryFunnelDto {
  @ApiProperty({ type: [FunnelStageDto] })
  stages: FunnelStageDto[];

  @ApiProperty({ example: 10 })
  totalCases: number;

  @ApiProperty({ example: 7 })
  recoveredCases: number;

  @ApiProperty({ example: 2 })
  escalatedCases: number;

  @ApiProperty({ example: 1 })
  stoppedCases: number;
}
