import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { RedisService } from '../../common/redis/redis.service';
import { HealthResponseDto } from './dto/health-response.dto';

@Injectable()
export class HealthService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly redisService: RedisService,
  ) {}

  async checkHealth(): Promise<HealthResponseDto> {
    const [dbHealthy, redisHealthy] = await Promise.all([
      this.prismaService.ping(),
      this.redisService.ping(),
    ]);

    const databaseStatus = dbHealthy ? 'connected' : 'disconnected';
    const redisStatus = redisHealthy ? 'connected' : 'disconnected';

    let overallStatus: 'ok' | 'degraded' | 'error' = 'ok';
    if (!dbHealthy && !redisHealthy) {
      overallStatus = 'error';
    } else if (!dbHealthy || !redisHealthy) {
      overallStatus = 'degraded';
    }

    return {
      status: overallStatus,
      service: 'RevivePay API',
      version: '1.0.0',
      database: databaseStatus,
      redis: redisStatus,
      timestamp: new Date().toISOString(),
    };
  }
}
