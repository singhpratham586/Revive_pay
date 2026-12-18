import { Injectable, Logger, OnModuleDestroy, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue, Worker, Processor } from 'bullmq';
import { DEFAULT_MAX_ATTEMPTS, DEFAULT_BACKOFF_DELAY_MS } from './queue.constants';

@Injectable()
export class QueueFactory implements OnModuleDestroy {
  private readonly logger = new Logger(QueueFactory.name);
  private readonly url: string;
  private readonly prefix: string;
  private readonly queues = new Map<string, Promise<Queue>>();
  private readonly workers = new Map<string, Worker>();
  private readonly workerErrors = new Set<string>();

  constructor(config: ConfigService) {
    this.url = config.get<string>('REDIS_URL', 'redis://127.0.0.1:6379');
    this.prefix = config.get<string>('QUEUE_PREFIX', 'bull');
    if (!/^rediss?:\/\//i.test(this.url) || !URL.canParse(this.url) || !new URL(this.url).hostname) {
      throw new Error('REDIS_URL must be a valid redis:// or rediss:// URL');
    }
  }

  getOrCreateQueue(queueName: string): Promise<Queue> {
    const existing = this.queues.get(queueName);
    if (existing) return existing;

    const pending = this.connectQueue(queueName).catch(error => {
      this.queues.delete(queueName);
      throw error;
    });
    this.queues.set(queueName, pending);
    return pending;
  }

  private async connectQueue(queueName: string): Promise<Queue> {
    // Pass the complete URI to ioredis, including TLS, credentials and DB number.
    // Producers must return errors promptly so webhook deliveries can be retried.
    const queue = new Queue(queueName, {
      prefix: this.prefix,
      connection: { url: this.url, maxRetriesPerRequest: 1, enableOfflineQueue: false, commandTimeout: 5000 },
      defaultJobOptions: {
        attempts: DEFAULT_MAX_ATTEMPTS,
        backoff: { type: 'exponential', delay: DEFAULT_BACKOFF_DELAY_MS },
        removeOnComplete: { count: 100 },
        removeOnFail: { count: 200 },
      },
    });
    queue.on('error', err => this.logger.warn(`[Queue ${queueName}] ${err.message}`));
    // BullMQ's initial handshake can outlive ioredis command timeouts. Share
    // one bounded handshake and allow the next request to retry after failure.
    let timer: NodeJS.Timeout | undefined;
    try {
      await Promise.race([
        queue.waitUntilReady(),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error('Redis startup timed out')), 3000);
        }),
      ]);
      return queue;
    } catch (error) {
      await queue.close();
      throw new ServiceUnavailableException('Redis queue unavailable', { cause: error });
    } finally {
      clearTimeout(timer);
    }
  }

  createWorker<T = any, R = any>(
    queueName: string,
    processor: Processor<T, R>,
    concurrency = 5,
  ): Worker<T, R> {
    const worker = new Worker<T, R>(queueName, processor, {
      prefix: this.prefix,
      connection: { url: this.url, maxRetriesPerRequest: null },
      concurrency,
    });

    // Wait for both connections at startup. Later reconnects can happen while
    // a queue stays empty, in which case BullMQ won't emit another drained event.
    this.workerErrors.add(queueName);
    worker.once('ready', () => {
      this.workerErrors.delete(queueName);
      worker.getBackend().on('ready', () => this.workerErrors.delete(queueName));
    });
    worker.on('error', err => {
      this.workerErrors.add(queueName);
      this.logger.error(`[Worker ${queueName}] ${err.message}`);
    });
    // A Redis PING alone doesn't establish that the worker can run BullMQ's scripts.
    worker.on('active', () => this.workerErrors.delete(queueName));
    worker.on('drained', () => this.workerErrors.delete(queueName));
    worker.on('failed', (job, err) => {
      this.logger.warn(
        `[Worker ${queueName}] Job ${job?.id} failed (attempt ${job?.attemptsMade}/${job?.opts.attempts}): ${err.message}`,
      );
    });
    this.workers.set(queueName, worker);
    return worker;
  }

  isWorkerReady(queueName: string): boolean {
    const worker = this.workers.get(queueName);
    return !!worker && worker.isRunning() && !worker.isPaused() && !this.workerErrors.has(queueName);
  }

  async onModuleDestroy() {
    // An active batch or evaluation can still enqueue a downstream job.
    await Promise.all([...this.workers.values()].map(worker => worker.close()));
    const queues = await Promise.allSettled(this.queues.values());
    await Promise.all(queues.map(q => q.status === 'fulfilled' && q.value.close()));
    this.workers.clear();
    this.queues.clear();
    this.workerErrors.clear();
  }
}
