import { api } from "./api";

export interface ShippingOption {
  method: 'PICKUP' | 'DELIVERY';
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
    sellerId: number;
  }>;
}

export const shippingService = {
  // Calculate shipping options for an order
  calculateShipping: (request: ShippingRequest): Promise<ShippingCalculation> =>
    api.post("/shipping/calculate", request),

  // Get seller's pickup locations
  getPickupLocations: (sellerId: number): Promise<ShippingLocation[]> =>
    api.get(`/shipping/seller/${sellerId}/pickup-locations`),

  // Update seller's pickup locations
  updatePickupLocations: (sellerId: number, locations: ShippingLocation[]): Promise<any> =>
    api.post(`/shipping/seller/${sellerId}/pickup-locations`, locations),

  // Update seller's shipping configuration
  updateShippingConfig: (sellerId: number, config: any): Promise<any> =>
    api.post(`/shipping/seller/${sellerId}/config`, config),
};