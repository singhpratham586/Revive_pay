import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue, Worker, Processor, ConnectionOptions } from 'bullmq';
import {
  DEFAULT_MAX_ATTEMPTS,
  DEFAULT_BACKOFF_DELAY_MS,
} from './queue.constants';

@Injectable()
export class QueueFactory implements OnModuleDestroy {
  private readonly logger = new Logger(QueueFactory.name);
  private readonly connectionOptions: ConnectionOptions;
  private readonly queues = new Map<string, Queue>();
  private readonly workers = new Map<string, Worker>();

  constructor(private readonly configService: ConfigService) {
    const redisUrlStr = this.configService.get<string>(
      'REDIS_URL',
      'redis://localhost:6379',
    );

    try {
      const url = new URL(redisUrlStr);
      this.connectionOptions = {
        host: url.hostname || 'localhost',
        port: parseInt(url.port || '6379', 10),
        password: url.password || undefined,
        username: url.username || undefined,
        maxRetriesPerRequest: null,
      };
    } catch {
      this.connectionOptions = {
        host: 'localhost',
        port: 6379,
        maxRetriesPerRequest: null,
      };
    }
  }

  /**
   * Creates or returns a cached BullMQ Queue instance
   */
  getOrCreateQueue(queueName: string): Queue {
    if (this.queues.has(queueName)) {
      return this.queues.get(queueName)!;
    }

    const queue = new Queue(queueName, {
      connection: this.connectionOptions,
      defaultJobOptions: {
        attempts: DEFAULT_MAX_ATTEMPTS,
        backoff: {
          type: 'exponential',
          delay: DEFAULT_BACKOFF_DELAY_MS,
        },
        removeOnComplete: { count: 100 },
        removeOnFail: { count: 200 },
      },
    });

    this.queues.set(queueName, queue);
    return queue;
  }

  /**
   * Creates and registers a BullMQ Worker instance
   */
  createWorker<T = any, R = any>(
    queueName: string,
    processor: Processor<T, R>,
    concurrency = 5,
  ): Worker<T, R> {
    const worker = new Worker<T, R>(queueName, processor, {
      connection: this.connectionOptions,
      concurrency,
    });

    worker.on('error', (err) => {
      this.logger.debug(`[Worker ${queueName}] Worker error: ${err.message}`);
    });

    worker.on('failed', (job, err) => {
      this.logger.warn(
        `[Worker ${queueName}] Job ${job?.id} failed (attempt ${job?.attemptsMade}/${job?.opts.attempts}): ${err.message}`,
      );
    });

    this.workers.set(`${queueName}_${Date.now()}`, worker);
    return worker;
  }

  /**
   * Graceful shutdown of all active queues and workers
   */
  async onModuleDestroy() {
    this.logger.log('Gracefully closing all BullMQ workers and queues...');

    const workerCloses = Array.from(this.workers.values()).map((worker) =>
      worker.close(true).catch((err) => {
        this.logger.debug(`Error closing worker: ${err.message}`);
      }),
    );

    const queueCloses = Array.from(this.queues.values()).map((queue) =>
      queue.close().catch((err) => {
        this.logger.debug(`Error closing queue: ${err.message}`);
      }),
    );

    await Promise.all([...workerCloses, ...queueCloses]);

    this.workers.clear();
    this.queues.clear();
  }
}
