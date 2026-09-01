import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { RecoveryAttempt } from '@prisma/client';

export interface IdempotencyCheckResult {
  isDuplicate: boolean;
  existingAttempt?: RecoveryAttempt | null;
}

@Injectable()
export class IdempotencyService {
  private readonly logger = new Logger(IdempotencyService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Checks database for existing recovery attempt registered with this unique idempotency key
   */
  async checkIdempotency(
    organizationId: string,
    idempotencyKey: string,
  ): Promise<IdempotencyCheckResult> {
    const existing = await this.prisma.recoveryAttempt.findUnique({
      where: { idempotencyKey },
    });

    if (existing) {
      this.logger.log(
        `[IdempotencyService] Duplicate execution detected for key '${idempotencyKey}'. Status: ${existing.status}`,
      );
      return {
        isDuplicate: true,
        existingAttempt: existing,
      };
    }

    return {
      isDuplicate: false,
      existingAttempt: null,
    };
  }
}
