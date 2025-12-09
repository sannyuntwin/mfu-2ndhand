import { Controller, Get, Post, Body, Param, UseGuards } from '@nestjs/common';
import { ShippingService, ShippingRequest } from './shipping.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('shipping')
@UseGuards(JwtAuthGuard)
export class ShippingController {
  constructor(private shippingService: ShippingService) {}

  /**
   * Calculate shipping options for cart/order
   * POST /shipping/calculate
   */
  @Post('calculate')
  async calculateShipping(@Body() request: ShippingRequest) {
    return this.shippingService.calculateShipping(request);
  }

  /**
   * Get seller's pickup locations
   * GET /shipping/seller/:sellerId/pickup-locations
   */
  @Get('seller/:sellerId/pickup-locations')
  async getPickupLocations(@Param('sellerId') sellerId: string) {
    return this.shippingService.getSellerPickupLocations(parseInt(sellerId));
  }

  /**
   * Update seller's pickup locations
   * POST /shipping/seller/:sellerId/pickup-locations
   */
  @Post('seller/:sellerId/pickup-locations')
  async updatePickupLocations(
    @Param('sellerId') sellerId: string,
    @Body() locations: any[]
  ) {
    await this.shippingService.updatePickupLocations(parseInt(sellerId), locations);
    return { success: true, message: 'Pickup locations updated successfully' };
  }

  /**
   * Update seller's shipping configuration
   * POST /shipping/seller/:sellerId/config
   */
  @Post('seller/:sellerId/config')
  async updateShippingConfig(
    @Param('sellerId') sellerId: string,
    @Body() config: any
  ) {
    await this.shippingService.updateShippingConfig(parseInt(sellerId), config);
    return { success: true, message: 'Shipping configuration updated successfully' };
  }
}