import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { EmailVerificationController } from './email-verification.controller';
import { PrismaService } from '../prisma/prisma.service';
import { EmailService } from './email.service';
import { OtpService } from './otp.service';
import { CloudinaryService } from './cloudinary.service';
import { FileUploadController } from './file-upload.controller';
import { JwtStrategy } from './strategies/jwt.strategy';
import { GoogleStrategy } from './strategies/google.strategy';

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.register({
      secret: process.env.JWT_SECRET,
      signOptions: { expiresIn: '1d' },
    }),
  ],
  controllers: [
    AuthController,
    EmailVerificationController,
    FileUploadController
  ],
  providers: [
    AuthService,
    PrismaService,
    EmailService,
    OtpService,
    CloudinaryService,
    JwtStrategy,
    GoogleStrategy,
  ],
  exports: [
    AuthService,
    PrismaService,
    EmailService,
    OtpService,
    CloudinaryService,
    JwtStrategy,
    GoogleStrategy,
    PassportModule,
  ],
})
export class AuthModule {}
