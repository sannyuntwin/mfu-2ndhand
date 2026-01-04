import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { AdminModule } from './admin/admin.module';
import { BuyerModule } from './buyer/buyer.module';
import { ProductsModule } from './products/products.module';
import { SellerModule } from './seller/seller.module';
import { PaymentsModule } from './payments/payments.module';
import { CartModule } from './cart/cart.module';
import { CategoriesModule } from './categories/categories.module';
import { ShippingModule } from './shipping/shipping.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    PrismaModule,
    AuthModule,
    AdminModule,
    BuyerModule,
    ProductsModule,
    SellerModule,
    PaymentsModule,
    CartModule,
    CategoriesModule,
    ShippingModule,
  ],
})
export class AppModule {}
