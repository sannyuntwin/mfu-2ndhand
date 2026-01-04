import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ConfigService } from '@nestjs/config';
import { EmailService } from '../auth/email.service';
import Stripe from 'stripe';

@Injectable()
export class PaymentsService {
  private stripe: Stripe;

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
    private emailService: EmailService,
  ) {
    const stripeKey = this.configService.get<string>('STRIPE_SECRET_KEY');
    
    if (!stripeKey) {
      console.log('💳 STRIPE_SECRET_KEY not found - running in development mode');
      // Create a mock Stripe instance for development
      this.stripe = new Stripe('sk_test_dummy_key_for_development_only', {
        apiVersion: '2025-11-17.clover',
      });
    } else {
      this.stripe = new Stripe(stripeKey, {
        apiVersion: '2025-11-17.clover',
      });
    }
  }

  // Stripe checkout session with PromptPay - Dynamic pricing based on product
  async createStripeCheckout(userId: number, productId: number, quantity: number, orderId?: number) {
    try {
      // Get product details
      const product = await this.prisma.product.findUnique({
        where: { id: productId },
      });

      if (!product) throw new BadRequestException('Product not found');

      // Calculate total amount based on product price and quantity
      const amount = product.price * quantity;

      // Get or create order
      let order;
      if (orderId) {
        order = await this.prisma.order.findUnique({
          where: { id: orderId },
        });
        if (!order || order.buyerId !== userId) {
          throw new BadRequestException('Order not found or unauthorized');
        }
      } else {
        // Create new order
        order = await this.prisma.order.create({
          data: {
            buyerId: userId,
            totalAmount: amount,
            status: 'PENDING',
          },
        });

        // Create order item
        await this.prisma.orderItem.create({
          data: {
            orderId: order.id,
            productId,
            quantity,
            price: product.price,
          },
        });
      }

      // Create Stripe checkout session with PromptPay
      const session = await this.stripe.checkout.sessions.create({
        payment_method_types: ['promptpay'],
        mode: 'payment',
        line_items: [
          {
            price_data: {
              currency: 'thb',
              product_data: {
                name: product.title,
                description: product.description,
              },
              unit_amount: Math.round(amount * 100), // Convert to satang (cents)
            },
            quantity,
          },
        ],
        success_url: `${this.configService.get<string>('NEXT_PUBLIC_BASE_URL') || 'http://localhost:3000'}/orders/${order.id}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${this.configService.get<string>('NEXT_PUBLIC_BASE_URL') || 'http://localhost:3000'}/orders/${order.id}?canceled=true`,
        metadata: {
          orderId: order.id.toString(),
          productId: productId.toString(),
          userId: userId.toString(),
        },
      });

      // Create payment record
      await this.prisma.payment.upsert({
        where: { orderId: order.id },
        update: {
          amount,
          status: 'PENDING',
          stripePaymentIntentId: session.id,
          stripeClientSecret: session.url || '',
        },
        create: {
          orderId: order.id,
          amount,
          status: 'PENDING',
          stripePaymentIntentId: session.id,
          stripeClientSecret: session.url || '',
        },
      });

      return {
        success: true,
        url: session.url,
        sessionId: session.id,
        orderId: order.id,
        amount,
      };
    } catch (error: any) {
      console.error('Stripe checkout creation failed:', error);
      throw new BadRequestException(error.message || 'Stripe checkout creation failed');
    }
  }

  // Create order from cart (required by buyer service)
  async createOrderFromCart(userId: number, cartId: number, shippingData: any) {
    const cart = await this.prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            product: true,
          },
        },
      },
    });

    if (!cart || cart.items.length === 0) {
      throw new BadRequestException('Cart is empty');
    }

    // Calculate total amount
    const totalAmount = cart.items.reduce(
      (total, item) => total + (item.product.price * item.quantity),
      0
    );

    // Create order
    const order = await this.prisma.order.create({
      data: {
        buyerId: userId,
        shippingAddress: shippingData?.shippingAddress,
        totalAmount,
        status: 'PENDING',
      },
    });

    // Create order items
    await this.prisma.orderItem.createMany({
      data: cart.items.map(item => ({
        orderId: order.id,
        productId: item.productId,
        quantity: item.quantity,
        price: item.price,
      })),
    });

    return order;
  }

  // Handle payment success and send email notification to seller
  async handlePaymentSuccess(sessionId: string) {
    try {
      console.log('🔄 Starting payment success handling for session:', sessionId);
      
      let orderId: number | null = null;
      
      if (this.configService.get<string>('STRIPE_SECRET_KEY')) {
        // Production mode - retrieve actual session from Stripe
        console.log('🔍 Production mode - retrieving session from Stripe...');
        const session = await this.stripe.checkout.sessions.retrieve(sessionId);
        console.log('📊 Session status:', session.payment_status);
        console.log('📦 Session metadata:', session.metadata);
        
        if (session.payment_status === 'paid') {
          orderId = session.metadata?.orderId ? parseInt(session.metadata.orderId) : null;
        }
      } else {
        // Development mode - find order by session ID in database
        console.log('🔍 Development mode - searching for order by session ID...');
        const payment = await this.prisma.payment.findFirst({
          where: {
            stripePaymentIntentId: sessionId
          }
        });
        
        if (payment) {
          orderId = payment.orderId;
          console.log('✅ Found order in development mode:', orderId);
        } else {
          console.log('⚠️ No payment record found for session ID:', sessionId);
        }
      }
      
      if (orderId) {
        console.log('📧 Sending order notification for order:', orderId);
        await this.sendOrderNotification(orderId);
        console.log('✅ Order notification completed successfully');
      } else {
        console.error('❌ No order ID found - cannot send notification');
      }
    } catch (error) {
      console.error('❌ Error handling payment success:', error);
      console.error('❌ Stack trace:', error.stack);
    }
  }

  // Send order notification email to seller
  private async sendOrderNotification(orderId: number) {
    try {
      console.log('📧 Processing order notification for order:', orderId);
      
      // Get order details with buyer and items
      const order = await this.prisma.order.findUnique({
        where: { id: orderId },
        include: {
          buyer: true,
          items: {
            include: {
              product: {
                include: {
                  seller: true,
                },
              },
            },
          },
          payment: true,
        },
      });

      if (!order) {
        console.error(`❌ Order ${orderId} not found`);
        return;
      }

      console.log('📋 Order found:', {
        id: order.id,
        buyer: order.buyer.name,
        items: order.items.length,
        total: order.totalAmount
      });

      // Group items by seller since one order might have items from multiple sellers
      const sellerGroups = new Map();
      
      for (const item of order.items) {
        const sellerId = item.product.sellerId;
        if (!sellerGroups.has(sellerId)) {
          sellerGroups.set(sellerId, {
            seller: item.product.seller,
            items: [],
          });
        }
        sellerGroups.get(sellerId).items.push(item);
      }

      // CRITICAL FIX: Update payment status to PAID BEFORE sending email
      console.log('💰 Updating payment status to PAID before sending email...');
      await this.prisma.payment.update({
        where: { orderId: order.id },
        data: {
          status: 'PAID',
        },
      });

      // Send email to each seller
      for (const [sellerId, sellerGroup] of sellerGroups.entries()) {
        const seller = sellerGroup.seller;
        const items = sellerGroup.items;

        const orderData = {
          orderId: order.id,
          buyerName: order.buyer.name,
          buyerEmail: order.buyer.email,
          totalAmount: items.reduce((sum, item) => sum + (item.price * item.quantity), 0),
          items: items.map(item => ({
            title: item.product.title,
            quantity: item.quantity,
            price: item.price,
          })),
          shippingAddress: order.shippingAddress,
          paymentStatus: 'PAID', // FIXED: Always show as PAID for successful payments
        };

        console.log('📧 Sending email to seller:', seller.email);

        // Send email notification to seller
        await this.emailService.sendOrderNotificationEmail(
          seller.email,
          seller.name,
          orderData
        );

        console.log(`✅ Order notification email sent to seller ${seller.email} for order #${order.id}`);
      }

      // Update order status to reflect payment completion
      console.log('📊 Updating order status...');
      await this.prisma.order.update({
        where: { id: orderId },
        data: {
          paymentStatus: 'PAID',
          // status remains 'PENDING' - seller must manually confirm
        },
      });

      // Clear buyer's cart after successful payment
      console.log('🛒 Clearing buyer cart...');
      await this.clearCartAfterOrder(order.buyerId);

    } catch (error) {
      console.error('❌ Error sending order notification:', error);
      console.error('❌ Stack trace:', error.stack);
    }
  }

  // Clear cart after successful order
  private async clearCartAfterOrder(userId: number) {
    try {
      console.log('🛒 Clearing cart for user:', userId);
      
      // Get user's cart
      const cart = await this.prisma.cart.findUnique({
        where: { userId },
        include: {
          items: true,
        },
      });

      if (cart && cart.items.length > 0) {
        // Delete all cart items
        await this.prisma.cartItem.deleteMany({
          where: { cartId: cart.id },
        });
        
        console.log(`✅ Cart cleared for user ${userId} after successful order`);
      } else {
        console.log('ℹ️ No cart items found to clear for user:', userId);
      }
    } catch (error) {
      console.error('❌ Error clearing cart after order:', error);
      // Don't throw error - cart clearing failure shouldn't affect order completion
    }
  }
}
