import { Injectable, Logger } from '@nestjs/common';
import { QueueFactory } from '../queue.factory';
import { QUEUE_NAMES } from '../queue.constants';

export interface QueueMetrics {
  name: string;
  isReady: boolean;
  waiting: number;
  active: number;
  delayed: number;
  failed: number;
  completed: number;
}

export interface QueuesHealthReport {
  status: 'healthy' | 'degraded' | 'down';
  queues: QueueMetrics[];
  timestamp: string;
}

@Injectable()
export class QueueHealthService {
  private readonly logger = new Logger(QueueHealthService.name);

  constructor(private readonly queueFactory: QueueFactory) {}

  /**
   * Retrieves queue metrics across all 4 logical queues without expensive blocking ops
   */
  async getQueuesHealth(): Promise<QueuesHealthReport> {
    const queueReports: QueueMetrics[] = [];
    let isAllHealthy = true;

    for (const queueName of QUEUE_NAMES) {
      try {
        const queue = this.queueFactory.getOrCreateQueue(queueName);
        const counts = await queue.getJobCounts(
          'waiting',
          'active',
          'delayed',
          'failed',
          'completed',
        );

        queueReports.push({
          name: queueName,
          isReady: true,
          waiting: counts.waiting || 0,
          active: counts.active || 0,
          delayed: counts.delayed || 0,
          failed: counts.failed || 0,
          completed: counts.completed || 0,
        });
      } catch (err: any) {
        this.logger.debug(`Queue ${queueName} health check failed: ${err.message}`);
        isAllHealthy = false;
        queueReports.push({
          name: queueName,
          isReady: false,
          waiting: 0,
          active: 0,
          delayed: 0,
          failed: 0,
          completed: 0,
        });
      }
    }

    return {
      status: isAllHealthy ? 'healthy' : 'degraded',
      queues: queueReports,
      timestamp: new Date().toISOString(),
    };
  }
}
