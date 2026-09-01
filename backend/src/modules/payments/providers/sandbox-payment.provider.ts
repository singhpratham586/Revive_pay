import { Injectable, Logger } from '@nestjs/common';
import { PaymentStatus } from '@prisma/client';
import * as crypto from 'crypto';
import {
  PaymentProvider,
  CreatePaymentRequest,
  PaymentProviderResult,
} from '../interfaces/payment-provider.interface';
import { SimulationScenario } from '../types/payment.types';

@Injectable()
export class SandboxPaymentProvider implements PaymentProvider {
  private readonly logger = new Logger(SandboxPaymentProvider.name);

  /**
   * Deterministically simulates a payment transaction without executing live financial debit
   */
  async createPayment(request: CreatePaymentRequest): Promise<PaymentProviderResult> {
    const scenario = request.simulationScenario || SimulationScenario.SUCCESS;
    const txId = `rzp_test_${crypto.randomBytes(8).toString('hex')}`;

    this.logger.log(
      `[SandboxPaymentProvider] Simulating payment of ₹${(request.amountInPaise / 100).toFixed(2)} for Sub ${request.subscriptionId} under Scenario: ${scenario}`,
    );

    switch (scenario) {
      case SimulationScenario.SUCCESS:
        return {
          success: true,
          status: PaymentStatus.SUCCESS,
          transactionId: txId,
          rawPayload: {
            gateway: 'razorpay_sandbox',
            status: 'captured',
            amount: request.amountInPaise,
            currency: request.currency,
            rzp_payment_id: txId,
            simulated: true,
          },
        };

      case SimulationScenario.PENDING:
        return {
          success: false,
          status: PaymentStatus.PENDING,
          transactionId: txId,
          rawPayload: {
            gateway: 'razorpay_sandbox',
            status: 'pending',
            amount: request.amountInPaise,
            currency: request.currency,
            rzp_payment_id: txId,
            simulated: true,
          },
        };

      case SimulationScenario.INSUFFICIENT_FUNDS:
        return {
          success: false,
          status: PaymentStatus.FAILED,
          transactionId: txId,
          gatewayErrorCode: 'BAD_REQUEST_INSUFFICIENT_FUNDS',
          failureReason: 'Insufficient balance in customer linked account',
          rawPayload: {
            gateway: 'razorpay_sandbox',
            status: 'failed',
            error: {
              code: 'BAD_REQUEST_INSUFFICIENT_FUNDS',
              description: 'Your payment could not be processed due to insufficient funds.',
            },
            rzp_payment_id: txId,
            simulated: true,
          },
        };

      case SimulationScenario.MANDATE_FAILED:
        return {
          success: false,
          status: PaymentStatus.FAILED,
          transactionId: txId,
          gatewayErrorCode: 'MANDATE_CUSTOMER_REVOKED',
          failureReason: 'Mandate is invalid, exhausted, or revoked by customer',
          rawPayload: {
            gateway: 'razorpay_sandbox',
            status: 'failed',
            error: {
              code: 'MANDATE_CUSTOMER_REVOKED',
              description: 'The recurring authorization mandate is no longer active.',
            },
            rzp_payment_id: txId,
            simulated: true,
          },
        };

      case SimulationScenario.BANK_DECLINED:
        return {
          success: false,
          status: PaymentStatus.FAILED,
          transactionId: txId,
          gatewayErrorCode: 'BANK_DECLINED_DO_NOT_HONOR',
          failureReason: 'Customer bank rejected debit transaction (Do not honor)',
          rawPayload: {
            gateway: 'razorpay_sandbox',
            status: 'failed',
            error: {
              code: 'BANK_DECLINED_DO_NOT_HONOR',
              description: 'Issuing bank refused to process the debit request.',
            },
            rzp_payment_id: txId,
            simulated: true,
          },
        };

      case SimulationScenario.NETWORK_TIMEOUT:
        return {
          success: false,
          status: PaymentStatus.FAILED,
          transactionId: txId,
          gatewayErrorCode: 'GATEWAY_NETWORK_TIMEOUT',
          failureReason: 'Switch network timeout occurred during bank communication',
          rawPayload: {
            gateway: 'razorpay_sandbox',
            status: 'failed',
            error: {
              code: 'GATEWAY_NETWORK_TIMEOUT',
              description: 'Network communication with NPCI / Bank switch timed out.',
            },
            rzp_payment_id: txId,
            simulated: true,
          },
        };

      case SimulationScenario.GATEWAY_ERROR:
        return {
          success: false,
          status: PaymentStatus.FAILED,
          transactionId: txId,
          gatewayErrorCode: 'GATEWAY_INTERNAL_ERROR',
          failureReason: 'Payment switch encountered an internal system error',
          rawPayload: {
            gateway: 'razorpay_sandbox',
            status: 'failed',
            error: {
              code: 'GATEWAY_INTERNAL_ERROR',
              description: 'Payment switch temporarily unavailable.',
            },
            rzp_payment_id: txId,
            simulated: true,
          },
        };

      case SimulationScenario.AUTHENTICATION_FAILED:
        return {
          success: false,
          status: PaymentStatus.FAILED,
          transactionId: txId,
          gatewayErrorCode: 'AUTHENTICATION_FAILED',
          failureReason: 'Customer two-factor authorization failed or timed out',
          rawPayload: {
            gateway: 'razorpay_sandbox',
            status: 'failed',
            error: {
              code: 'AUTHENTICATION_FAILED',
              description: '2FA authentication challenge was not completed successfully.',
            },
            rzp_payment_id: txId,
            simulated: true,
          },
        };

      case SimulationScenario.LIMIT_EXCEEDED:
        return {
          success: false,
          status: PaymentStatus.FAILED,
          transactionId: txId,
          gatewayErrorCode: 'LIMIT_EXCEEDED',
          failureReason: 'Customer card or account transaction limit exceeded',
          rawPayload: {
            gateway: 'razorpay_sandbox',
            status: 'failed',
            error: {
              code: 'LIMIT_EXCEEDED',
              description: 'Transaction amount exceeds permissible single/daily limit.',
            },
            rzp_payment_id: txId,
            simulated: true,
          },
        };

      default:
        return {
          success: false,
          status: PaymentStatus.FAILED,
          transactionId: txId,
          gatewayErrorCode: 'UNKNOWN_SWITCH_ERROR',
          failureReason: 'Unspecified payment processing failure',
          rawPayload: {
            gateway: 'razorpay_sandbox',
            status: 'failed',
            error: {
              code: 'UNKNOWN_SWITCH_ERROR',
              description: 'Unknown error occurred.',
            },
            rzp_payment_id: txId,
            simulated: true,
          },
        };
    }
  }

  async getPaymentStatus(transactionId: string): Promise<PaymentProviderResult> {
    return {
      success: true,
      status: PaymentStatus.SUCCESS,
      transactionId,
      rawPayload: {
        gateway: 'razorpay_sandbox',
        status: 'captured',
        rzp_payment_id: transactionId,
        simulated: true,
      },
    };
  }
}
