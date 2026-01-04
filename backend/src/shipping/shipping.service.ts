import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
// Temporary type until Prisma client is regenerated
type ShippingMethod = 'PICKUP' | 'DELIVERY';

export interface ShippingOption {
  method: ShippingMethod;
  cost: number;
  estimatedDays: number;
  instructions?: string;
  available: boolean;
  locations?: ShippingLocation[];
}

export interface ShippingLocation {
  id: string;
  name: string;
  address: string;
  instructions?: string;
  operatingHours?: string;
  contactPhone?: string;
}

export interface ShippingCalculation {
  totalCost: number;
  options: ShippingOption[];
  freeShippingEligible: boolean;
  discountApplied: number;
}

export interface ShippingRequest {
  buyerAddress: string;
  buyerProvince: string;
  items: Array<{
    productId: number;
    quantity: number;
    weight?: number;
    sellerId?: number; // Made optional since it might be undefined
  }>;
}

@Injectable()
export class ShippingService {
  constructor(private prisma: PrismaService) {}

  /**
   * Calculate shipping options for an order
   */
  async calculateShipping(request: ShippingRequest): Promise<ShippingCalculation> {
    const { buyerAddress, buyerProvince, items } = request;
    
    // Get all unique sellers in the order, filter out undefined values
    const sellerIds = [...new Set(items.map(item => item.sellerId).filter(id => id != null))];
    
    // If no valid sellerIds, return default options based on delivery method
    if (sellerIds.length === 0) {
      return this.getDefaultShippingOptions(buyerProvince);
    }
    
    let totalShippingCost = 0;
    const shippingOptions: ShippingOption[] = [];

    // For each seller, get their information
    for (const sellerId of sellerIds) {
      try {
        const seller = await this.prisma.user.findUnique({
          where: { id: sellerId }
        });

        if (!seller) continue;

        const sellerItems = items.filter(item => item.sellerId === sellerId);
        
        // Get seller's products
        const sellerProducts = await this.prisma.product.findMany({
          where: { sellerId: sellerId }
        });

        // Calculate pickup options
        if (this.canOfferPickup(seller, sellerProducts)) {
          const pickupOption = await this.calculatePickupOption(seller, sellerItems, buyerAddress);
          if (pickupOption) {
            shippingOptions.push(pickupOption);
          }
        }

        // Calculate delivery options
        if (this.canOfferDelivery(seller, sellerProducts)) {
          const deliveryOption = await this.calculateDeliveryOption(seller, sellerItems, buyerAddress, buyerProvince);
          if (deliveryOption) {
            shippingOptions.push(deliveryOption);
            totalShippingCost += deliveryOption.cost;
          }
        }
      } catch (error) {
        console.error(`Error processing seller ${sellerId}:`, error);
      }
    }

    // Determine free shipping eligibility
    const orderTotal = await this.calculateOrderTotal(items);
    const freeShippingEligible = this.checkFreeShippingEligibility(orderTotal, buyerProvince);
    
    // Apply free shipping if eligible
    if (freeShippingEligible) {
      shippingOptions.forEach(option => {
        if (option.method === 'DELIVERY') {
          option.cost = 0;
        }
      });
      totalShippingCost = 0;
    }

    return {
      totalCost: totalShippingCost,
      options: shippingOptions,
      freeShippingEligible,
      discountApplied: freeShippingEligible ? this.calculateShippingDiscount(shippingOptions) : 0
    };
  }

  /**
   * Get default shipping options when seller information is not available
   */
  private getDefaultShippingOptions(buyerProvince?: string): ShippingCalculation {
    const isMaeFahLuang = this.isMaeFahLuangUniversity(buyerProvince);
    
    const options: ShippingOption[] = [
      {
        method: 'DELIVERY',
        cost: isMaeFahLuang ? 0 : 50,
        estimatedDays: 2,
        available: true
      }
    ];

    return {
      totalCost: isMaeFahLuang ? 0 : 50,
      options,
      freeShippingEligible: isMaeFahLuang,
      discountApplied: isMaeFahLuang ? 50 : 0
    };
  }

  /**
   * Check if seller can offer pickup
   */
  private canOfferPickup(seller: any, products: any[]): boolean {
    // For now, allow pickup for all sellers as a default
    return true;
  }

  /**
   * Check if seller can offer delivery
   */
  private canOfferDelivery(seller: any, products: any[]): boolean {
    // For now, allow delivery for all sellers as a default
    return true;
  }

  /**
   * Calculate pickup option
   */
  private async calculatePickupOption(seller: any, items: any[], buyerAddress: string): Promise<ShippingOption | null> {
    try {
      // Use seller's address as pickup location for now
      const pickupLocations = [{
        id: 'seller-location',
        name: seller.name + ' Location',
        address: seller.primaryAddress || seller.address || 'Address not provided',
        instructions: 'Please contact seller to arrange pickup'
      }];

      // Pickup is usually free
      const pickupCost = 0; // Free pickup

      return {
        method: 'PICKUP' as ShippingMethod,
        cost: pickupCost,
        estimatedDays: 0, // Immediate pickup possible
        instructions: 'Arrange pickup directly with seller',
        available: true,
        locations: pickupLocations
      };
    } catch (error) {
      console.error('Error calculating pickup option:', error);
      return null;
    }
  }

  /**
   * Calculate delivery option
   */
  private async calculateDeliveryOption(seller: any, items: any[], buyerAddress: string, buyerProvince: string): Promise<ShippingOption | null> {
    try {
      // Calculate total weight
      const totalWeight = await this.calculateTotalWeight(items);
      
      // Calculate distance (simplified)
      const distance = this.calculateDistance(seller.primaryAddress || seller.address, buyerAddress);
      
      // Simple delivery cost calculation
      let deliveryCost = this.calculateSimpleDeliveryCost(distance, totalWeight);
      
      // Check for fixed shipping fee on products
      const hasFixedFee = items.some(item => (item as any).shippingFee);
      if (hasFixedFee) {
        const fixedFees = items.filter(item => (item as any).shippingFee).map(item => (item as any).shippingFee);
        deliveryCost = Math.max(...fixedFees); // Use the highest fixed fee
      }

      return {
        method: 'DELIVERY' as ShippingMethod,
        cost: deliveryCost,
        estimatedDays: this.calculateDeliveryDays(distance),
        available: true
      };
    } catch (error) {
      console.error('Error calculating delivery option:', error);
      return null;
    }
  }

  /**
   * Calculate total weight of items
   */
  private async calculateTotalWeight(items: any[]): Promise<number> {
    let totalWeight = 0;
    
    for (const item of items) {
      const product = await this.prisma.product.findUnique({
        where: { id: item.productId }
      });
      
      // Use default weight if not specified
      const itemWeight = 0.5 * item.quantity; // Default 0.5kg if not specified
      totalWeight += itemWeight;
    }
    
    return totalWeight;
  }

  /**
   * Calculate distance between two addresses (simplified)
   */
  private calculateDistance(sellerAddress: string, buyerAddress: string): number {
    // Simple distance estimation
    if (sellerAddress && buyerAddress) {
      const distance = Math.abs(sellerAddress.length - buyerAddress.length) / 10;
      return Math.max(1, Math.min(distance, 500)); // Between 1-500 km
    }
    
    return 50; // Default 50km
  }

  /**
   * Simple delivery cost calculation
   */
  private calculateSimpleDeliveryCost(distance: number, weight: number): number {
    const baseRate = 30; // Base delivery fee
    const perKmRate = 2; // Cost per km
    const perKgRate = 10; // Cost per kg
    
    let cost = baseRate + (distance * perKmRate) + (weight * perKgRate);
    
    // Apply minimum and maximum limits
    const minFee = 25;
    const maxFee = 200;
    
    return Math.max(minFee, Math.min(cost, maxFee));
  }

  /**
   * Calculate estimated delivery days
   */
  private calculateDeliveryDays(distance: number): number {
    if (distance <= 50) return 1; // Same day/next day
    if (distance <= 200) return 2; // 1-2 days
    if (distance <= 500) return 3; // 2-3 days
    return 5; // 3-5 days for long distance
  }

  /**
   * Calculate order total
   */
  private async calculateOrderTotal(items: any[]): Promise<number> {
    let total = 0;
    
    for (const item of items) {
      const product = await this.prisma.product.findUnique({
        where: { id: item.productId }
      });
      
      if (product) {
        total += product.price * item.quantity;
      }
    }
    
    return total;
  }

  /**
   * Check free shipping eligibility (includes Mae Fah Luang University feature)
   */
  private checkFreeShippingEligibility(orderTotal: number, buyerProvince?: string): boolean {
    // Special free delivery for Mae Fah Luang University
    if (this.isMaeFahLuangUniversity(buyerProvince)) {
      return true;
    }
    
    // Check if order total is high enough for free shipping
    return orderTotal >= 500; // Free shipping for orders over 500 THB
  }

  /**
   * Check if buyer is at Mae Fah Luang University
   */
  private isMaeFahLuangUniversity(buyerProvince?: string): boolean {
    if (!buyerProvince) return false;
    
    // Mae Fah Luang University is in Chiang Rai province
    const universityProvinces = [
      'เชียงราย', 'Chiang Rai', 'จังหวัดเชียงราย', 'Chiang Rai Province'
    ];
    
    return universityProvinces.some(province => 
      buyerProvince.toLowerCase().includes(province.toLowerCase())
    );
  }

  /**
   * Calculate shipping discount
   */
  private calculateShippingDiscount(options: ShippingOption[]): number {
    const deliveryOption = options.find(option => option.method === 'DELIVERY');
    return deliveryOption ? deliveryOption.cost : 0;
  }

  /**
   * Get seller's pickup locations
   */
  async getSellerPickupLocations(sellerId: number): Promise<ShippingLocation[]> {
    // Handle undefined or invalid sellerId
    if (!sellerId || typeof sellerId !== 'number' || isNaN(sellerId)) {
      return [{
        id: 'default-location',
        name: 'Default Pickup Location',
        address: 'Contact seller for pickup location',
        instructions: 'Please contact seller to arrange pickup'
      }];
    }

    try {
      const seller = await this.prisma.user.findUnique({
        where: { id: sellerId }
      });

      if (!seller) {
        return [{
          id: 'seller-location',
          name: 'Seller Location',
          address: 'Contact seller for exact pickup location',
          instructions: 'Please contact seller to arrange pickup'
        }];
      }

      // Return default pickup location based on seller's address
      return [{
        id: 'seller-location',
        name: seller.name + ' Location',
        address: seller.primaryAddress || seller.address || 'Address not provided',
        instructions: 'Please contact seller to arrange pickup'
      }];
    } catch (error) {
      console.error('Error fetching seller pickup locations:', error);
      return [{
        id: 'error-location',
        name: 'Pickup Location',
        address: 'Contact seller for pickup details',
        instructions: 'Please contact seller to arrange pickup'
      }];
    }
  }

  /**
   * Update seller's pickup locations (placeholder for future implementation)
   */
  async updatePickupLocations(sellerId: number, locations: ShippingLocation[]): Promise<void> {
    // For now, this is a placeholder
    // In the future, this could store pickup locations in a separate table or JSON field
    console.log('Updating pickup locations for seller:', sellerId, locations);
  }

  /**
   * Update seller's shipping configuration (placeholder for future implementation)
   */
  async updateShippingConfig(sellerId: number, config: {
    defaultShippingMethod?: ShippingMethod;
    baseLocation?: string;
    deliveryFeeStructure?: any;
    freeShippingThreshold?: number;
  }): Promise<void> {
    // For now, this is a placeholder
    // In the future, this could update seller-specific shipping preferences
    console.log('Updating shipping config for seller:', sellerId, config);
  }
}