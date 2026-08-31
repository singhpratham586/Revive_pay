import { ApiProperty } from '@nestjs/swagger';

export class HealthResponseDto {
  @ApiProperty({ example: 'ok', description: 'Overall API health status' })
  status: 'ok' | 'degraded' | 'error';

  @ApiProperty({ example: 'RevivePay API', description: 'Service Name' })
  service: string;

  @ApiProperty({ example: '1.0.0', description: 'API Version' })
  version: string;

  @ApiProperty({ example: 'connected', description: 'PostgreSQL connection status' })
  database: 'connected' | 'disconnected';

  @ApiProperty({ example: 'connected', description: 'Redis cache connection status' })
  redis: 'connected' | 'disconnected';

  @ApiProperty({ example: '2026-08-31T22:30:00.000Z', description: 'Current Server Timestamp' })
  timestamp: string;
}
