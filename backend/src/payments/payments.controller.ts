import {
  Controller,
  Post,
  Body,
  UseGuards,
  Req,
  Headers,
} from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('payments')
export class PaymentsController {
  constructor(private paymentsService: PaymentsService) {}

  // Stripe checkout session with PromptPay
  @Post('create-stripe-checkout')
  @UseGuards(JwtAuthGuard)
  async createStripeCheckout(@Req() req: any, @Body() body: { 
    productId: number; 
    quantity: number;
    orderId?: number;
  }) {
    return this.paymentsService.createStripeCheckout(req.user.id, body.productId, body.quantity, body.orderId);
  }

  // Stripe webhook to handle payment completion
  @Post('webhook')
  async handleStripeWebhook(
    @Headers('stripe-signature') signature: string,
    @Body() body: any
  ) {
    try {
      // For development/testing, we'll handle this directly
      // In production, you would verify the webhook signature
      console.log('📦 Webhook received:', body.type);
      
      if (body.type === 'checkout.session.completed') {
        const sessionId = body.data.object.id;
        console.log('💳 Payment completed for session:', sessionId);
        
        // Handle payment success and send email notifications
        await this.paymentsService.handlePaymentSuccess(sessionId);
        
        return { received: true };
      }
      
      return { received: true };
    } catch (error) {
      console.error('❌ Webhook error:', error);
      throw error;
    }
  }
}