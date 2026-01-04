import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CategoriesService {
  constructor(private prisma: PrismaService) {}

  async getAllCategories() {
    try {
      const categories = await this.prisma.category.findMany({
        orderBy: {
          name: 'asc'
        }
      });

      // If no categories exist in database, create default categories
      if (categories.length === 0) {
        const defaultCategories = [
          { name: 'Electronics', description: 'Electronic devices and gadgets' },
          { name: 'Fashion', description: 'Clothing and accessories' },
          { name: 'Home & Garden', description: 'Home improvement and gardening' },
          { name: 'Books', description: 'Books and educational materials' },
          { name: 'Sports', description: 'Sports equipment and gear' },
          { name: 'Health & Beauty', description: 'Health and beauty products' },
          { name: 'Automotive', description: 'Car parts and automotive accessories' },
          { name: 'Toys & Games', description: 'Toys and board games' }
        ];

        // Create default categories in database
        for (const categoryData of defaultCategories) {
          await this.prisma.category.create({
            data: {
              ...categoryData,
              updatedAt: new Date()
            } as any
          });
        }

        // Return the created categories
        return await this.prisma.category.findMany({
          orderBy: {
            name: 'asc'
          }
        });
      }

      return categories;
    } catch (error) {
      console.error('Error fetching categories:', error);
      throw error;
    }
  }

  async createCategory(data: any) {
    try {
      return await this.prisma.category.create({
        data: {
          ...data,
          updatedAt: new Date()
        }
      });
    } catch (error) {
      console.error('Error creating category:', error);
      throw error;
    }
  }

  async updateCategory(id: number, data: any) {
    try {
      return await this.prisma.category.update({
        where: { id },
        data: {
          ...data,
          updatedAt: new Date()
        }
      });
    } catch (error) {
      console.error('Error updating category:', error);
      throw error;
    }
  }

  async deleteCategory(id: number) {
    try {
      await this.prisma.category.delete({
        where: { id }
      });
      return { success: true };
    } catch (error) {
      console.error('Error deleting category:', error);
      throw error;
    }
  }
}
