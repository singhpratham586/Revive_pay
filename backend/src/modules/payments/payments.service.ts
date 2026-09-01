import {
  Injectable,
  Inject,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import {
  PaymentProvider,
  PAYMENT_PROVIDER,
} from './interfaces/payment-provider.interface';
import { PaymentFailureClassifier } from './services/payment-failure-classifier.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { PaymentResponseDto } from './dto/payment-response.dto';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(PAYMENT_PROVIDER)
    private readonly paymentProvider: PaymentProvider,
    private readonly failureClassifier: PaymentFailureClassifier,
  ) {}

  /**
   * Creates and processes a payment within the authenticated tenant context
   */
  async createPayment(
    organizationId: string,
    dto: CreatePaymentDto,
  ): Promise<PaymentResponseDto> {
    // 1. Amount validation
    if (!dto.amountInPaise || dto.amountInPaise <= 0 || !Number.isInteger(dto.amountInPaise)) {
      throw new BadRequestException('Payment amount must be a positive integer in paise');
    }

    // 2. Multi-tenant subscription verification
    const subscription = await this.prisma.subscription.findFirst({
      where: {
        id: dto.subscriptionId,
        organizationId,
      },
      include: {
        customer: true,
      },
    });

    if (!subscription) {
      throw new NotFoundException(
        `Subscription '${dto.subscriptionId}' not found within your organization`,
      );
    }

    // 3. Idempotency check: Return existing payment if duplicate key presented
    if (dto.idempotencyKey) {
      const existingPayment = await this.prisma.payment.findUnique({
        where: {
          idempotencyKey: dto.idempotencyKey,
        },
      });

      if (existingPayment) {
        // Enforce tenant boundary on existing payment
        if (existingPayment.organizationId !== organizationId) {
          throw new NotFoundException('Payment not found');
        }

        this.logger.log(
          `[PaymentsService] Idempotent request detected for key '${dto.idempotencyKey}'. Returning existing payment ${existingPayment.id}`,
        );
        return this.mapToResponseDto(existingPayment);
      }
    }

    // 4. Call PaymentProvider abstraction
    const currency = dto.currency || 'INR';
    const providerResult = await this.paymentProvider.createPayment({
      amountInPaise: dto.amountInPaise,
      currency,
      subscriptionId: subscription.id,
      customerId: subscription.customerId,
      idempotencyKey: dto.idempotencyKey,
      simulationScenario: dto.simulationScenario,
    });

    // 5. Persist payment record
    const payment = await this.prisma.payment.create({
      data: {
        organizationId,
        subscriptionId: subscription.id,
        amountInPaise: dto.amountInPaise,
        currency,
        status: providerResult.status,
        gatewayErrorCode: providerResult.gatewayErrorCode || null,
        failureReason: providerResult.failureReason || null,
        idempotencyKey: dto.idempotencyKey || null,
        rawPayload: providerResult.rawPayload as any,
      },
    });

    return this.mapToResponseDto(payment);
  }

  /**
   * Retrieves a single payment by ID strictly within the authenticated tenant context
   */
  async findById(
    id: string,
    organizationId: string,
  ): Promise<PaymentResponseDto> {
    const payment = await this.prisma.payment.findFirst({
      where: {
        id,
        organizationId,
      },
    });

    if (!payment) {
      throw new NotFoundException(`Payment '${id}' not found within your organization`);
    }

    return this.mapToResponseDto(payment);
  }

  /**
   * Lists all payments belonging exclusively to the authenticated tenant organization
   */
  async findAllByOrg(
    organizationId: string,
  ): Promise<PaymentResponseDto[]> {
    const payments = await this.prisma.payment.findMany({
      where: {
        organizationId,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return payments.map((payment) => this.mapToResponseDto(payment));
  }

  /**
   * Maps Prisma database entity to clean domain response DTO with semantic classification
   */
  private mapToResponseDto(payment: any): PaymentResponseDto {
    const classification = payment.gatewayErrorCode
      ? this.failureClassifier.classify(payment.gatewayErrorCode)
      : undefined;

    return {
      id: payment.id,
      organizationId: payment.organizationId,
      subscriptionId: payment.subscriptionId,
      amountInPaise: payment.amountInPaise,
      currency: payment.currency,
      status: payment.status,
      gatewayErrorCode: payment.gatewayErrorCode,
      failureReason: payment.failureReason,
      failureCategory: classification?.category,
      isRetryable: classification?.isRetryable,
      idempotencyKey: payment.idempotencyKey,
      createdAt: payment.createdAt,
    };
  }
}
