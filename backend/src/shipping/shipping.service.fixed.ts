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
    sellerId: number;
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
    
    // Get all unique sellers in the order
    const sellerIds = [...new Set(items.map(item => item.sellerId))];
    const sellers = await this.prisma.user.findMany({
      where: { id: { in: sellerIds } },
      include: { products: { where: { id: { in: items.map(i => i.productId) } } } }
    });

    let totalShippingCost = 0;
    const shippingOptions: ShippingOption[] = [];

    // Process each seller
    for (const seller of sellers) {
      const sellerItems = items.filter(item => item.sellerId === seller.id);
      const sellerProducts = seller.products;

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
    }

    // Determine free shipping eligibility
    const orderTotal = await this.calculateOrderTotal(items);
    const freeShippingEligible = this.checkFreeShippingEligibility(orderTotal, sellers, buyerProvince);
    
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
   * Check if seller can offer pickup
   */
  private canOfferPickup(seller: any, products: any[]): boolean {
    // Check seller's default shipping method (use type assertion for new fields)
    if ((seller as any).defaultShippingMethod === 'DELIVERY') {
      return false;
    }

    // Check if any product allows pickup (use type assertion for new fields)
    return products.some(product => (product as any).allowPickup);
  }

  /**
   * Check if seller can offer delivery
   */
  private canOfferDelivery(seller: any, products: any[]): boolean {
    // Check seller's default shipping method
    if ((seller as any).defaultShippingMethod === 'PICKUP') {
      return false;
    }

    // Check if any product allows delivery
    return products.some(product => (product as any).allowDelivery);
  }

  /**
   * Calculate pickup option
   */
  private async calculatePickupOption(seller: any, items: any[], buyerAddress: string): Promise<ShippingOption | null> {
    try {
      // Use type assertion for new fields
      const pickupLocations = (seller as any).pickupLocations ? JSON.parse((seller as any).pickupLocations) : [];
      
      if (pickupLocations.length === 0) {
        // Use seller's base location as pickup point
        pickupLocations.push({
          id: 'seller-location',
          name: seller.name + ' Location',
          address: seller.address || 'Address not provided',
          instructions: 'Please contact seller to arrange pickup'
        });
      }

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
      // Use type assertion for new fields
      const deliveryFeeStructure = (seller as any).deliveryFeeStructure ? JSON.parse((seller as any).deliveryFeeStructure) : {};
      
      // Calculate total weight
      const totalWeight = await this.calculateTotalWeight(items);
      
      // Calculate distance (simplified)
      const distance = this.calculateDistance((seller as any).baseLocation || seller.address, buyerAddress);
      
      // Apply delivery fee calculation
      let deliveryCost = this.calculateDeliveryCost(distance, totalWeight, deliveryFeeStructure);
      
      // Check for fixed shipping fee on products (use type assertion)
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
      
      // Use type assertion for new weight field
      const itemWeight = ((product as any)?.weight || 0.5) * item.quantity; // Default 0.5kg if not specified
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
   * Calculate delivery cost based on distance, weight, and fee structure
   */
  private calculateDeliveryCost(distance: number, weight: number, feeStructure: any): number {
    const baseRate = feeStructure.baseRate || 30; // Base delivery fee
    const perKmRate = feeStructure.perKmRate || 2; // Cost per km
    const perKgRate = feeStructure.perKgRate || 10; // Cost per kg
    
    let cost = baseRate + (distance * perKmRate) + (weight * perKgRate);
    
    // Apply minimum and maximum limits
    const minFee = feeStructure.minFee || 25;
    const maxFee = feeStructure.maxFee || 200;
    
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
  private checkFreeShippingEligibility(orderTotal: number, sellers: any[], buyerProvince?: string): boolean {
    // Special free delivery for Mae Fah Luang University
    if (this.isMaeFahLuangUniversity(buyerProvince)) {
      return true;
    }
    
    // Check if any seller offers free shipping threshold (use type assertion)
    return sellers.some(seller => 
      (seller as any).freeShippingThreshold && orderTotal >= (seller as any).freeShippingThreshold
    );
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
    const seller = await this.prisma.user.findUnique({
      where: { id: sellerId }
    });

    // Use type assertion for new pickupLocations field
    if (!seller || !(seller as any).pickupLocations) {
      return [];
    }

    try {
      return JSON.parse((seller as any).pickupLocations);
    } catch (error) {
      console.error('Error parsing pickup locations:', error);
      return [];
    }
  }

  /**
   * Update seller's pickup locations
   */
  async updatePickupLocations(sellerId: number, locations: ShippingLocation[]): Promise<void> {
    await this.prisma.user.update({
      where: { id: sellerId },
      data: {
        // Use type assertion for new pickupLocations field
        pickupLocations: JSON.stringify(locations) as any
      }
    });
  }

  /**
   * Update seller's shipping configuration
   */
  async updateShippingConfig(sellerId: number, config: {
    defaultShippingMethod?: ShippingMethod;
    baseLocation?: string;
    deliveryFeeStructure?: any;
    freeShippingThreshold?: number;
  }): Promise<void> {
    const updateData: any = {};
    
    if (config.defaultShippingMethod) {
      updateData.defaultShippingMethod = config.defaultShippingMethod;
    }
    
    if (config.baseLocation) {
      updateData.baseLocation = config.baseLocation;
    }
    
    if (config.deliveryFeeStructure) {
      updateData.deliveryFeeStructure = JSON.stringify(config.deliveryFeeStructure);
    }
    
    if (config.freeShippingThreshold !== undefined) {
      updateData.freeShippingThreshold = config.freeShippingThreshold;
    }

    await this.prisma.user.update({
      where: { id: sellerId },
      data: updateData
    });
  }
}