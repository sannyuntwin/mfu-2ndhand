import { api } from "./api";

export interface PaymentIntentResponse {
  clientSecret: string;
  paymentIntentId: string;
}

export interface CreatePaymentIntentRequest {
  orderId: number;
}

export interface PromptPayResponse {
  success: boolean;
  referenceId: string;
  qrCode: string;
  promptPayData: {
    promptPayId: string;
    amount: string;
    referenceId: string;
    description: string;
  };
  message: string;
}

export interface TestPaymentResponse {
  success: boolean;
  referenceId: string;
  message: string;
  amount: number;
}

export interface StripeCheckoutResponse {
  success: boolean;
  url: string;
  sessionId: string;
  orderId: number;
  amount: number;
}

export interface CreateStripeCheckoutRequest {
  productId: number;
  quantity: number;
  orderId?: number;
}

export const paymentsService = {
  // Stripe checkout with PromptPay
  createStripeCheckout: (request: CreateStripeCheckoutRequest): Promise<StripeCheckoutResponse> =>
    api.post("/payments/create-stripe-checkout", request),

  // Legacy methods (kept for compatibility)
  createPromptPayPayment: (orderId: number): Promise<PromptPayResponse> =>
    api.post("/payments/create-promptpay", { orderId }),

  simulatePromptPayPayment: (orderId: number): Promise<TestPaymentResponse> =>
    api.post("/payments/simulate-promptpay", { orderId }),

  handlePromptPayWebhook: (payload: any) =>
    api.post("/payments/promptpay-webhook", payload),

  createPaymentIntent: (orderId: number): Promise<PaymentIntentResponse> =>
    api.post("/payments/create-intent", { orderId }),

  createQR: (amount: number) =>
    api.post("/payments/create-qr", { amount }),
};