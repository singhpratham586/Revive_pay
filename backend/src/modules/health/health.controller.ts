import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { HealthService } from './health.service';
import { HealthResponseDto } from './dto/health-response.dto';

@ApiTags('System')
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @ApiOperation({ summary: 'System Health Check', description: 'Verifies API status, PostgreSQL connection, and Redis connectivity.' })
  @ApiResponse({ status: 200, description: 'Health check response', type: HealthResponseDto })
  async getHealth(): Promise<HealthResponseDto> {
    return this.healthService.checkHealth();
  }
}
