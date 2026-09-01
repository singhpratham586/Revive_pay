import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsBoolean, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class TriggerEvaluationJobDto {
  @ApiProperty({ example: 'case_rec_01', description: 'Target recovery case ID to enqueue for background evaluation' })
  @IsString()
  @IsNotEmpty()
  caseId: string;

  @ApiPropertyOptional({ example: false, description: 'Force re-diagnosis with AI' })
  @IsOptional()
  @IsBoolean()
  forceRefreshAI?: boolean;
}

export class TriggerBatchJobDto {
  @ApiProperty({
    example: ['case_rec_01', 'case_rec_02'],
    description: 'List of recovery case IDs for batch evaluation',
  })
  @IsArray()
  @IsString({ each: true })
  caseIds: string[];
}

export class QueueMetricsDto {
  @ApiProperty({ example: 'recovery-evaluation' })
  name: string;

  @ApiProperty({ example: true })
  isReady: boolean;

  @ApiProperty({ example: 0 })
  waiting: number;

  @ApiProperty({ example: 1 })
  active: number;

  @ApiProperty({ example: 3 })
  delayed: number;

  @ApiProperty({ example: 0 })
  failed: number;

  @ApiProperty({ example: 42 })
  completed: number;
}

export class QueuesHealthResponseDto {
  @ApiProperty({ example: 'healthy' })
  status: string;

  @ApiProperty({ type: [QueueMetricsDto] })
  queues: QueueMetricsDto[];

  @ApiProperty({ example: '2026-09-01T10:00:00.000Z' })
  timestamp: string;
}
