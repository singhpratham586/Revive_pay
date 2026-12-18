import { Injectable, OnModuleDestroy, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private client: Redis | null = null;
  private pendingPing?: Promise<boolean>;

  constructor(private readonly configService: ConfigService) {
    const redisUrl = this.configService.get<string>('REDIS_URL', 'redis://127.0.0.1:6379');
    try {
      this.client = new Redis(redisUrl, {
        connectTimeout: 3000,
        commandTimeout: 3000,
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

  ping(): Promise<boolean> {
    // Concurrent health requests must share the lazy connection handshake.
    return this.pendingPing ??= this.checkConnection().finally(() => {
      this.pendingPing = undefined;
    });
  }

  private async checkConnection(): Promise<boolean> {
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
