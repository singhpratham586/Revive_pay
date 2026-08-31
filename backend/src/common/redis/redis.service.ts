import { Injectable, OnModuleDestroy, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private client: Redis | null = null;

  constructor(private readonly configService: ConfigService) {
    const redisUrl = this.configService.get<string>('REDIS_URL', 'redis://localhost:6379');
    try {
      this.client = new Redis(redisUrl, {
        maxRetriesPerRequest: 1,
        enableOfflineQueue: false,
        retryStrategy: () => null, // Do not spam retries if offline
        lazyConnect: true,
      });

      this.client.on('connect', () => this.logger.log('Redis connected successfully'));
      this.client.on('error', (err) => this.logger.debug(`Redis connection error: ${err.message}`));
    } catch (error) {
      this.logger.warn(`Redis initialization failed: ${error.message}`);
    }
  }

  async ping(): Promise<boolean> {
    if (!this.client) return false;
    try {
      if (this.client.status !== 'ready' && this.client.status !== 'connecting') {
        await this.client.connect();
      }
      const response = await this.client.ping();
      return response === 'PONG';
    } catch (error) {
      this.logger.debug(`Redis ping failed: ${error.message}`);
      return false;
    }
  }

  getClient(): Redis | null {
    return this.client;
  }

  async onModuleDestroy() {
    if (this.client) {
      try {
        await this.client.quit();
      } catch {
        this.client.disconnect();
      }
    }
  }
}
