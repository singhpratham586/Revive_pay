import { Injectable, Logger } from '@nestjs/common';
import { RecoveryQueueService } from './recovery-queue.service';
import { ScheduledRetryJobPayload, CooldownTimerJobPayload } from '../queue.types';

@Injectable()
export class RetrySchedulerService {
  private readonly logger = new Logger(RetrySchedulerService.name);

  constructor(private readonly queueService: RecoveryQueueService) {}

  /**
   * Calculates milliseconds delay from optimal retry window string or date
   */
  calculateDelayMs(optimalRetryWindow?: string | null): number {
    if (!optimalRetryWindow) {
      return 10000; // Default 10 second delay for standard delayed retries
    }

    // If ISO date string
    const targetDate = new Date(optimalRetryWindow);
    if (!isNaN(targetDate.getTime())) {
      const diff = targetDate.getTime() - Date.now();
      return Math.max(1000, diff);
    }

    // If descriptor e.g. "T+4h", "T+24h", "T+18h"
    const hourMatch = optimalRetryWindow.match(/T\+(\d+)h/i);
    if (hourMatch) {
      const hours = parseInt(hourMatch[1], 10);
      return hours * 3600 * 1000;
    }

    // Default short backoff for demo and execution
    return 15000;
  }

  /**
   * Schedules a delayed retry job for a recovery case
   */
  async scheduleRetry(
    payload: Omit<ScheduledRetryJobPayload, 'scheduledFor'>,
    optimalRetryWindow?: string | null,
  ): Promise<string> {
    const delayMs = this.calculateDelayMs(optimalRetryWindow);
    return this.queueService.enqueueScheduledRetry({ ...payload, scheduledFor: Date.now() + delayMs }, delayMs);
  }

  /**
   * Schedules a cooldown timer job
   */
  async scheduleCooldown(
    payload: CooldownTimerJobPayload,
    cooldownMs = 60000, // default 60s
  ): Promise<string> {
    return this.queueService.enqueueCooldown(payload, cooldownMs);
  }
}
