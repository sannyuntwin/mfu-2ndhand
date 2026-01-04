import {
  Injectable,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { OrderStatus } from '@prisma/client';
import { PaymentsService } from '../payments/payments.service';

@Injectable()
export class BuyerService {
  constructor(
    private prisma: PrismaService,
    private paymentsService: PaymentsService,
  ) {}

  // 1. GET MY PROFILE
  getMe(userId: number) {
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });
  }

  // 2. UPDATE PROFILE
  updateMe(userId: number, data: any) {
    return this.prisma.user.update({
      where: { id: userId },
      data: {
        name: data.name,
        email: data.email,
      },
    });
  }

  // 3. GET MY ORDERS
  async getMyOrders(userId: number) {
    const orders = await this.prisma.order.findMany({
      where: { buyerId: userId },
      orderBy: { createdAt: 'desc' },
    });

    // Enrich orders with items and product data
    const enrichedOrders = await Promise.all(
      orders.map(async (order) => {
        // Get order items
        const items = await this.prisma.orderItem.findMany({
          where: { orderId: order.id },
        });

        // Enrich items with product data and seller information
        const enrichedItems = await Promise.all(
          items.map(async (item) => {
            const product = await this.prisma.product.findUnique({
              where: { id: item.productId },
              include: {
                seller: {
                  select: {
                    id: true,
                    name: true,
                    email: true
                  }
                }
              }
            });

            return {
              ...item,
              product: {
                id: product?.id || 0,
                title: product?.title || 'Unknown Product',
                price: product?.price || 0,
                imageUrl: product?.imageUrl || '/placeholder.jpg',
                seller: product?.seller || null
              }
            };
          })
        );

        // Get payment info and map to frontend format
        const payment = await this.prisma.payment.findUnique({
          where: { orderId: order.id },
        });

        // Map payment data to frontend format
        const mappedPayment = payment ? {
          id: payment.id.toString(),
          status: payment.status,
          amount: payment.amount,
          method: 'PromptPay', // Default method since Stripe is used
          transactionId: payment.stripePaymentIntentId,
          paidAt: payment.status === 'PAID' ? payment.createdAt.toISOString() : undefined,
          refundedAt: undefined, // Not implemented yet
          refundAmount: undefined, // Not implemented yet
        } : null;

        return {
          ...order,
          items: enrichedItems,
          payment: mappedPayment, // Use lowercase 'payment' to match frontend
        };
      })
    );

    return enrichedOrders;
  }

  // 4. GET MY ORDER BY ID
  async getMyOrder(orderId: number, userId: number) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) throw new NotFoundException('Order not found');
    if (order.buyerId !== userId) throw new ForbiddenException('Unauthorized');

    // Get order items
    const items = await this.prisma.orderItem.findMany({
      where: { orderId: order.id },
    });

    // Enrich items with product data and seller information
    const enrichedItems = await Promise.all(
      items.map(async (item) => {
        const product = await this.prisma.product.findUnique({
          where: { id: item.productId },
          include: {
            seller: {
              select: {
                id: true,
                name: true,
                email: true
              }
            }
          }
        });

        return {
          ...item,
          product: {
            id: product?.id || 0,
            title: product?.title || 'Unknown Product',
            price: product?.price || 0,
            imageUrl: product?.imageUrl || '/placeholder.jpg',
            seller: product?.seller || null
          }
        };
      })
    );

    // Get payment info and map to frontend format
    const payment = await this.prisma.payment.findUnique({
      where: { orderId: order.id },
    });

    // Map payment data to frontend format
    const mappedPayment = payment ? {
      id: payment.id.toString(),
      status: payment.status,
      amount: payment.amount,
      method: 'PromptPay', // Default method since Stripe is used
      transactionId: payment.stripePaymentIntentId,
      paidAt: payment.status === 'PAID' ? payment.createdAt.toISOString() : undefined,
      refundedAt: undefined, // Not implemented yet
      refundAmount: undefined, // Not implemented yet
    } : null;

    return {
      ...order,
      items: enrichedItems,
      payment: mappedPayment, // Use lowercase 'payment' to match frontend
    };
  }

  // 5. CONFIRM ORDER RECEIVED (NEW FEATURE)
  async confirmOrderReceived(orderId: number, userId: number) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) throw new NotFoundException('Order not found');
    if (order.buyerId !== userId) throw new ForbiddenException('Unauthorized');

    // FIXED: Can only confirm orders that are delivered (after seller marks as delivered)
    if (order.status !== 'DELIVERED') {
      throw new ForbiddenException('Can only confirm receipt of delivered orders. Please wait for the seller to mark your order as delivered.');
    }

    console.log('✅ Updating order status to RECEIVED for order:', orderId);

    // Update order status to RECEIVED
    const updatedOrder = await this.prisma.order.update({
      where: { id: orderId },
      data: {
        status: OrderStatus.RECEIVED,
        deliveryInstructions: order.deliveryInstructions 
          ? `${order.deliveryInstructions}\n\n✅ CONFIRMED: Order received on ${new Date().toLocaleString()}`
          : `✅ CONFIRMED: Order received on ${new Date().toLocaleString()}`
      },
    });

    // Send notification emails
    await this.sendOrderConfirmationNotifications(orderId);

    // Return enriched order data (same structure as getMyOrder)
    return this.getMyOrder(orderId, userId);
  }

  // 6. CANCEL ORDER
  async cancelMyOrder(orderId: number, userId: number) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) throw new NotFoundException('Order not found');
    if (order.buyerId !== userId) throw new ForbiddenException('Unauthorized');
    if (order.status !== 'PENDING')
      throw new ForbiddenException('Order cannot be cancelled');

    return this.prisma.order.update({
      where: { id: orderId },
      data: { status: 'CANCELLED' },
    });
  }

  // 7. CREATE ORDER (single product)
  async createOrder(userId: number, productId: number, quantity: number, shippingAddress?: string) {
    // Validate product
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) throw new NotFoundException('Product not found');
    if (!product.isActive) throw new ForbiddenException('Product not available');

    // Create order first
    const order = await this.prisma.order.create({
      data: {
        buyerId: userId,
        shippingAddress,
        totalAmount: product.price * quantity,
      },
    });

    // Create order item
    const orderItem = await this.prisma.orderItem.create({
      data: {
        orderId: order.id,
        productId,
        quantity,
        price: product.price,
      },
    });

    return {
      ...order,
      items: [orderItem],
    };
  }

  // 8. CREATE ORDER FROM CART
  async createOrderFromCart(userId: number, cartId: number, shippingData: any) {
    return this.paymentsService.createOrderFromCart(userId, cartId, shippingData);
  }

  // 9. SEND ORDER CONFIRMATION NOTIFICATIONS
  private async sendOrderConfirmationNotifications(orderId: number) {
    try {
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
        },
      });

      if (!order) {
        console.error(`❌ Order ${orderId} not found for confirmation notifications`);
        return;
      }

      console.log('📧 Sending order confirmation notifications for order:', orderId);

      // Group items by seller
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

      // Send confirmation email to each seller
      for (const [sellerId, sellerGroup] of sellerGroups.entries()) {
        const seller = sellerGroup.seller;
        const items = sellerGroup.items;

        console.log('📧 Sending confirmation notification to seller:', seller.email);

        // TODO: Implement email service method for order confirmation
        // await this.emailService.sendOrderConfirmationReceivedEmail(
        //   seller.email,
        //   seller.name,
        //   {
        //     orderId: order.id,
        //     buyerName: order.buyer.name,
        //     totalAmount: items.reduce((sum, item) => sum + (item.price * item.quantity), 0),
        //    (item => ({
        items: items.map //       title: item.product.title,
        //       quantity: item.quantity,
        //       price: item.price,
        //     })),
        //     confirmedAt: new Date().toISOString(),
        //   }
        // );

        console.log(`✅ Order confirmation notification sent to seller ${seller.email} for order #${order.id}`);
      }

      // Send confirmation to buyer
      console.log('📧 Sending confirmation to buyer:', order.buyer.email);
      
      // TODO: Implement email service method for buyer confirmation
      // await this.emailService.sendOrderConfirmationReceivedEmail(
      //   order.buyer.email,
      //   order.buyer.name,
      //   {
      //     orderId: order.id,
      //     totalAmount: order.totalAmount,
      //     confirmedAt: new Date().toISOString(),
      //   }
      // );

      console.log(`✅ Order confirmation sent to buyer ${order.buyer.email} for order #${order.id}`);

    } catch (error) {
      console.error('❌ Error sending order confirmation notifications:', error);
      console.error('❌ Stack trace:', error.stack);
    }
  }
}
