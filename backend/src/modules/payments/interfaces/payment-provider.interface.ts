import { PaymentStatus } from '@prisma/client';
import { SimulationScenario } from '../types/payment.types';

export interface CreatePaymentRequest {
  amountInPaise: number;
  currency: string;
  subscriptionId: string;
  customerId: string;
  idempotencyKey?: string;
  simulationScenario?: SimulationScenario;
}

export interface PaymentProviderResult {
  success: boolean;
  status: PaymentStatus;
  transactionId: string;
  gatewayErrorCode?: string;
  failureReason?: string;
  rawPayload: Record<string, any>;
}

export interface PaymentProvider {
  createPayment(request: CreatePaymentRequest): Promise<PaymentProviderResult>;
  getPaymentStatus(transactionId: string): Promise<PaymentProviderResult>;
}

export const PAYMENT_PROVIDER = 'PAYMENT_PROVIDER';
