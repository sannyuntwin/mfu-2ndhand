import {
  Injectable,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { OrderStatus } from '@prisma/client';
import { EmailService } from '../auth/email.service';

@Injectable()
export class SellerService {
  constructor(
    private prisma: PrismaService,
    private emailService: EmailService
  ) {}

  // =============================
  // 1. Seller Profile
  // =============================
  async getMe(userId: number) {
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

  async updateMe(userId: number, data: any) {
    return this.prisma.user.update({
      where: { id: userId },
      data: {
        name: data.name,
        email: data.email,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });
  }

  // =============================
  // 2. Products (CRUD)
  // =============================
  async createProduct(userId: number, dto: any) {
    // Create product with main image and handle additional fields
    const product = await this.prisma.product.create({
      data: {
        title: dto.title,
        description: dto.description,
        price: dto.price,
        stock: dto.stock || 0,
        categoryId: dto.categoryId || null,
        condition: dto.condition || null,
        brand: dto.brand || null,
        tags: dto.tags ? dto.tags.join(', ') : null,
        imageUrl: dto.images && dto.images.length > 0 ? dto.images[0] : null, // Use first image as main image
        sellerId: userId,
      },
    });

    // Create additional product images if provided
    if (dto.images && dto.images.length > 1) {
      const additionalImages = dto.images.slice(1).map((url: string) => ({
        url,
        productId: product.id,
      }));

      await this.prisma.productImage.createMany({
        data: additionalImages,
      });
    }

    return product;
  }

  async getMyProducts(userId: number) {
    return this.prisma.product.findMany({
      where: { sellerId: userId },
      include: {
        ProductImage: true,
        Category: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getProductById(userId: number, id: number) {
    return this.prisma.product.findFirst({
      where: { id, sellerId: userId },
      include: {
        ProductImage: true,
        Category: true,
      },
    });
  }

  async updateProduct(userId: number, id: number, dto: any) {
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product) throw new NotFoundException();
    if (product.sellerId !== userId)
      throw new ForbiddenException('Not your product');

    // Handle images for update
    let imageUrl = dto.imageUrl;
    if (dto.images && dto.images.length > 0) {
      imageUrl = dto.images[0]; // Use first image as main image
      
      // Delete existing additional images if any
      await this.prisma.productImage.deleteMany({
        where: { productId: id }
      });

      // Create new additional images
      if (dto.images.length > 1) {
        const additionalImages = dto.images.slice(1).map((url: string) => ({
          url,
          productId: id,
        }));

        await this.prisma.productImage.createMany({
          data: additionalImages,
        });
      }
    }

    return this.prisma.product.update({
      where: { id },
      data: {
        title: dto.title,
        description: dto.description,
        price: dto.price,
        stock: dto.stock,
        categoryId: dto.categoryId,
        condition: dto.condition,
        brand: dto.brand,
        imageUrl,
        tags: dto.tags ? dto.tags.join(', ') : dto.tags,
      },
    });
  }

  async deleteProduct(userId: number, id: number) {
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product) throw new NotFoundException();
    if (product.sellerId !== userId)
      throw new ForbiddenException('Not your product');

    return this.prisma.product.delete({ where: { id } });
  }

  // =============================
  // 3. Seller Orders
  // =============================
  async getSellerOrders(userId: number) {
    return this.prisma.order.findMany({
      where: {
        items: {
          some: { product: { sellerId: userId } },
        },
      },
      include: {
        items: {
          include: { product: true },
        },
        buyer: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getOrderDetails(orderId: number, userId: number) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: {
          include: { product: true },
        },
        buyer: true,
        payment: true,
      },
    });

    if (!order) throw new NotFoundException('Order not found');

    // Check if seller owns any products in this order
    const sellerOwnsProduct = order.items.some(
      (item) => item.product.sellerId === userId,
    );

    if (!sellerOwnsProduct) {
      throw new ForbiddenException('Not authorized to view this order');
    }

    return order;
  }

  async rejectOrder(orderId: number, userId: number, data: { reason: string; notes?: string }) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { 
        items: { 
          include: { product: true } 
        },
        buyer: true
      },
    });

    if (!order) throw new NotFoundException('Order not found');

    // Check if seller owns any products in this order
    const sellerOwnsProduct = order.items.some(
      (item) => item.product.sellerId === userId,
    );

    if (!sellerOwnsProduct) {
      throw new ForbiddenException('Not authorized to reject this order');
    }

    // Can only reject pending orders
    if (order.status !== 'PENDING') {
      throw new ForbiddenException('Can only reject pending orders');
    }

    // Get seller info
    const seller = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { name: true }
    });

    // Update the order
    const updatedOrder = await this.prisma.order.update({
      where: { id: orderId },
      data: {
        status: 'CANCELLED',
        // Store rejection reason in deliveryInstructions field for now
        deliveryInstructions: `REJECTED: ${data.reason}${data.notes ? ` - Notes: ${data.notes}` : ''}`,
      },
    });

    // Send email notification to buyer
    try {
      await this.emailService.sendOrderRejectionEmail(
        order.buyer.email,
        order.buyer.name,
        {
          orderId: order.id,
          sellerName: seller?.name || 'Seller',
          totalAmount: order.totalAmount,
          items: order.items.map(item => ({
            title: item.product.title,
            quantity: item.quantity,
            price: item.price,
          })),
          rejectionReason: data.reason,
          rejectionNotes: data.notes,
        }
      );
      console.log('📧 Order rejection email sent successfully to:', order.buyer.email);
    } catch (emailError) {
      console.warn('⚠️ Failed to send order rejection email:', emailError.message);
      // Don't fail the order rejection if email fails
    }

    return updatedOrder;
  }

  async updateOrderStatus(orderId: number, userId: number, status: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { 
        items: { 
          include: { product: true } 
        },
        buyer: true
      },
    });

    if (!order) throw new NotFoundException();

    const sellerOwnsProduct = order.items.some(
      (item) => item.product.sellerId === userId,
    );

    if (!sellerOwnsProduct)
      throw new ForbiddenException('Not your order');

    // Validate status is a valid OrderStatus enum value
    const validStatuses: string[] = ['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
    if (!validStatuses.includes(status as OrderStatus)) {
      throw new ForbiddenException('Invalid order status');
    }

    // Get seller info for email
    const seller = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { name: true }
    });

    // Update the order
    const updatedOrder = await this.prisma.order.update({
      where: { id: orderId },
      data: { status: status as OrderStatus },
    });

    // Send email notification to buyer based on the new status
    try {
      if (status === 'CONFIRMED') {
        // Send confirmation email
        await this.emailService.sendOrderConfirmationEmail(
          order.buyer.email,
          order.buyer.name,
          {
            orderId: order.id,
            sellerName: seller?.name || 'Seller',
            totalAmount: order.totalAmount,
            items: order.items.map(item => ({
              title: item.product.title,
              quantity: item.quantity,
              price: item.price,
            })),
            estimatedDelivery: this.calculateEstimatedDelivery(),
          }
        );
        console.log('📧 Order confirmation email sent successfully to:', order.buyer.email);
      } else {
        // Send status update email for other status changes
        await this.emailService.sendOrderStatusUpdateEmail(
          order.buyer.email,
          order.buyer.name,
          {
            orderId: order.id,
            sellerName: seller?.name || 'Seller',
            totalAmount: order.totalAmount,
            newStatus: status,
            items: order.items.map(item => ({
              title: item.product.title,
              quantity: item.quantity,
              price: item.price,
            })),
            trackingNumber: status === 'SHIPPED' ? this.generateTrackingNumber() : undefined,
            estimatedDelivery: status === 'SHIPPED' ? this.calculateEstimatedDelivery() : undefined,
          }
        );
        console.log('📧 Order status update email sent successfully to:', order.buyer.email);
      }
    } catch (emailError) {
      console.warn('⚠️ Failed to send order status email:', emailError.message);
      // Don't fail the order update if email fails
    }

    return updatedOrder;
  }

  // Helper method to calculate estimated delivery (3-5 business days)
  private calculateEstimatedDelivery(): string {
    const today = new Date();
    const deliveryDate = new Date(today);
    deliveryDate.setDate(today.getDate() + 5); // Add 5 days for delivery estimate
    return deliveryDate.toLocaleDateString('en-US', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  }

  // Helper method to generate a simple tracking number
  private generateTrackingNumber(): string {
    const prefix = 'MFU';
    const timestamp = Date.now().toString().slice(-8);
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `${prefix}${timestamp}${random}`;
  }

  // =============================
  // 4. Dashboard
  // =============================
  async getDashboard(userId: number) {
    const totalProducts = await this.prisma.product.count({
      where: { sellerId: userId },
    });

    const orders = await this.prisma.order.findMany({
      where: {
        items: { some: { product: { sellerId: userId } } },
      },
      include: {
        items: true,
        buyer: { select: { name: true } }
      },
      orderBy: { createdAt: 'desc' },
    });

    const totalOrders = orders.length;

    const revenue = orders
      .filter(order => order.status === 'DELIVERED' as any)
      .reduce((total, order) => {
        const sum = order.items.reduce(
          (acc, item) => acc + item.price * item.quantity,
          0,
        );
        return total + sum;
      }, 0);

    const recentOrders = orders.slice(0, 5).map(order => ({
      id: order.id,
      total: order.totalAmount,
      status: order.status,
      createdAt: order.createdAt,
      buyer: order.buyer,
    }));

    return {
      totalProducts,
      totalOrders,
      totalRevenue: revenue,
      recentOrders,
    };
  }

  // =============================
  // 5. Conversations - Commented out for MVP
  // =============================
  // async getConversations(userId: number) {
  //   return this.prisma.conversation.findMany({
  //     where: { sellerId: userId },
  //     include: { buyer: true, product: true },
  //     orderBy: { updatedAt: 'desc' },
  //   });
  // }

  // async getMessages(conversationId: number, userId: number) {
  //   const convo = await this.prisma.conversation.findUnique({
  //     where: { id: conversationId },
  //   });

  //   if (!convo) throw new NotFoundException();
  //   if (convo.sellerId !== userId)
  //     throw new UnauthorizedException();

  //   return this.prisma.message.findMany({
  //     where: { conversationId },
  //     orderBy: { createdAt: 'asc' },
  //   });
  // }

  // async sendMessage(conversationId: number, userId: number, content: string) {
  //   const convo = await this.prisma.conversation.findUnique({
  //     where: { id: conversationId },
  //   });

  //   if (!convo) throw new NotFoundException();
  //   if (convo.sellerId !== userId)
  //     throw new ForbiddenException();

  //   return this.prisma.message.create({
  //     data: {
  //       conversationId,
  //       senderId: userId,
  //       content,
  //     },
  //   });
  // }
}
