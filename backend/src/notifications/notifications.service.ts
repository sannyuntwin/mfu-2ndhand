import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { EmailService } from '../auth/email.service';

@Injectable()
export class NotificationsService {
  constructor(
    private prisma: PrismaService,
    private emailService: EmailService,
  ) {}

  // Get user notifications
  async getUserNotifications(userId: number, limit = 50) {
    return this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  // Create a notification
  async createNotification(userId: number, data: {
    title: string;
    message: string;
    type: 'ORDER' | 'REVIEW' | 'SYSTEM' | 'MESSAGE';
  }) {
    const notification = await this.prisma.notification.create({
      data: {
        userId,
        title: data.title,
        message: data.message,
        type: data.type,
      },
    });

    // Send email notification for order-related notifications
    if (data.type === 'ORDER') {
      await this.sendOrderNotificationEmail(userId, data.title, data.message);
    }

    return notification;
  }

  // Send order notification email
  private async sendOrderNotificationEmail(userId: number, title: string, message: string) {
    try {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { email: true, name: true },
      });

      if (user?.email) {
        await this.emailService.sendEmail({
          to: user.email,
          subject: `Order Update: ${title}`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #333;">Hello ${user.name},</h2>
              <p style="font-size: 16px; line-height: 1.5;">${message}</p>
              <p style="font-size: 14px; color: #666;">Please check your seller dashboard for more details.</p>
              <hr style="margin: 20px 0;">
              <p style="font-size: 12px; color: #999;">This is an automated notification from your marketplace.</p>
            </div>
          `,
        });
      }
    } catch (error) {
      console.error('Failed to send order notification email:', error);
    }
  }

  // Mark notification as read
  async markAsRead(notificationId: number, userId: number) {
    const notification = await this.prisma.notification.findFirst({
      where: { id: notificationId, userId },
    });

    if (!notification) {
      throw new Error('Notification not found');
    }

    return this.prisma.notification.update({
      where: { id: notificationId },
      data: { isRead: true },
    });
  }

  // Mark all notifications as read
  async markAllAsRead(userId: number) {
    return this.prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });
  }

  // Delete notification
  async deleteNotification(notificationId: number, userId: number) {
    const notification = await this.prisma.notification.findFirst({
      where: { id: notificationId, userId },
    });

    if (!notification) {
      throw new Error('Notification not found');
    }

    return this.prisma.notification.delete({
      where: { id: notificationId },
    });
  }

  // Get unread count
  async getUnreadCount(userId: number) {
    return this.prisma.notification.count({
      where: { userId, isRead: false },
    });
  }

  // Send order notification to seller
  async notifySellerOfNewOrder(orderId: number, sellerId: number) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        buyer: { select: { name: true } },
        items: {
          include: { product: { select: { title: true } } },
        },
      },
    });

    if (!order) return;

    const items = order.items.map((item: any) => item.product.title).join(', ');
    const message = `You have a new order #${orderId} from ${order.buyer.name}. Items: ${items}. Total: $${order.totalAmount}`;

    await this.createNotification(sellerId, {
      title: 'New Order Received',
      message,
      type: 'ORDER',
    });
  }

  // Notify seller of order status change
  async notifySellerOfStatusChange(orderId: number, sellerId: number, status: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        buyer: { select: { name: true } },
      },
    });

    if (!order) return;

    const message = `Order #${orderId} status has been updated to ${status} by ${order.buyer.name}`;

    await this.createNotification(sellerId, {
      title: 'Order Status Updated',
      message,
      type: 'ORDER',
    });
  }
}