import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AdminService {
  constructor(private prisma: PrismaService) {}

  async getDashboardStats() {
    const [totalUsers, totalProducts, totalOrders, totalRevenue] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.product.count(),
      this.prisma.order.count(),
      this.prisma.order.aggregate({
        _sum: {
          totalAmount: true,
        },
      }),
    ]);

    return {
      totalUsers,
      totalProducts,
      totalOrders,
      totalRevenue: totalRevenue._sum.totalAmount || 0,
    };
  }

  async getAllUsers() {
    return this.prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });
  }

  async updateUserRole(userId: number, role: string) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { role: role as any },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });
  }

  async deleteUser(userId: number) {
    return this.prisma.user.delete({
      where: { id: userId },
    });
  }

  async createUser(data: { name: string; email: string; password: string; role: string }) {
    const bcrypt = require('bcrypt');
    const hashedPassword = await bcrypt.hash(data.password, 10);

    return this.prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        password: hashedPassword,
        role: data.role as any,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });
  }

  async getAllProducts(filters?: {
    search?: string;
    isActive?: boolean;
    isApproved?: boolean;
    categoryId?: number;
    sellerId?: number;
    minPrice?: number;
    maxPrice?: number;
    page?: number;
    limit?: number;
  }) {
    const where: any = {};
    
    // Apply search filter
    if (filters?.search) {
      where.OR = [
        { title: { contains: filters.search, mode: 'insensitive' } },
        { description: { contains: filters.search, mode: 'insensitive' } },
        { brand: { contains: filters.search, mode: 'insensitive' } },
      ];
    }
    
    // Apply approval status filter
    if (filters?.isApproved !== undefined) {
      where.isApproved = filters.isApproved;
    }
    
    // Apply active status filter
    if (filters?.isActive !== undefined) {
      where.isActive = filters.isActive;
    }
    
    // Apply category filter
    if (filters?.categoryId) {
      where.categoryId = filters.categoryId;
    }
    
    // Apply seller filter
    if (filters?.sellerId) {
      where.sellerId = filters.sellerId;
    }
    
    // Apply price range filter
    if (filters?.minPrice !== undefined || filters?.maxPrice !== undefined) {
      where.price = {};
      if (filters?.minPrice !== undefined) {
        where.price.gte = filters.minPrice;
      }
      if (filters?.maxPrice !== undefined) {
        where.price.lte = filters.maxPrice;
      }
    }
    
    const page = filters?.page || 1;
    const limit = filters?.limit || 12;
    const skip = (page - 1) * limit;
    
    const [products, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy: {
          createdAt: 'desc',
        },
        include: {
          seller: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          Category: {
            select: {
              id: true,
              name: true,
            },
          },
          _count: {
            select: {
              orderItems: true,
              Review: true,
            },
          },
        },
      }),
      this.prisma.product.count({ where }),
    ]);
    
    return {
      products,
      total,
      page,
      limit,
    };
  }

  async deleteProduct(productId: number) {
    return this.prisma.product.delete({
      where: { id: productId },
    });
  }

  async createProduct(data: { title: string; description: string; price: number; imageUrl?: string; sellerId: number }) {
    return this.prisma.product.create({
      data: {
        title: data.title,
        description: data.description,
        price: data.price,
        imageUrl: data.imageUrl,
        sellerId: data.sellerId,
      },
    });
  }

  async getAllOrders(filters?: {
    status?: string;
    paymentStatus?: string;
    page?: number;
    limit?: number;
  }) {
    const where: any = {};
    
    // Apply status filter
    if (filters?.status && filters.status !== 'ALL') {
      where.status = filters.status;
    }
    
    // Apply payment status filter
    if (filters?.paymentStatus && filters.paymentStatus !== 'ALL') {
      where.paymentStatus = filters.paymentStatus;
    }
    
    const page = filters?.page || 1;
    const limit = filters?.limit || 10;
    const skip = (page - 1) * limit;
    
    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        skip,
        take: limit,
        orderBy: {
          createdAt: 'desc',
        },
        include: {
          buyer: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          items: {
            include: {
              product: {
                include: {
                  seller: {
                    select: {
                      id: true,
                      name: true,
                    },
                  },
                },
              },
            },
          },
          payment: true,
        },
      }),
      this.prisma.order.count({ where }),
    ]);
    
    return {
      orders,
      total,
      page,
      limit,
    };
  }

  async updateOrderStatus(orderId: number, status: string) {
    return this.prisma.order.update({
      where: { id: orderId },
      data: { status: status as any },
    });
  }

  async cancelOrder(orderId: number) {
    return this.prisma.order.update({
      where: { id: orderId },
      data: { status: 'CANCELLED' as any },
    });
  }

  async createOrder(data: { buyerId: number; totalAmount: number; items: { productId: number; quantity: number; price: number }[] }) {
    return this.prisma.order.create({
      data: {
        buyerId: data.buyerId,
        totalAmount: data.totalAmount,
        items: {
          create: data.items,
        },
      },
      include: {
        items: true,
      },
    });
  }
}