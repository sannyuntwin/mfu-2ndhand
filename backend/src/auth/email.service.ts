import { Injectable } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

@Injectable()
export class EmailService {
  private transporter: nodemailer.Transporter;
  private isDevelopmentMode: boolean;

  constructor() {
    // Check if we have email credentials
    this.isDevelopmentMode = !process.env.EMAIL_HOST_USER || !process.env.EMAIL_HOST_PASSWORD;

    if (this.isDevelopmentMode) {
      console.log('📧 Email service running in development mode - emails will be logged to console');
      return;
    }

    // Create transporter with improved timeout and error handling
    this.transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.EMAIL_PORT) || 587,
      secure: true, // true for 465, false for other ports
      auth: {
        user: process.env.EMAIL_HOST_USER,
        pass: process.env.EMAIL_HOST_PASSWORD,
      },
      // Improved timeout settings for better reliability
      connectionTimeout: 60000, // 60 seconds
      greetingTimeout: 60000, // 60 seconds
      socketTimeout: 60000, // 60 seconds
      // Additional settings for better reliability
      pool: true, // Use connection pooling
      maxConnections: 5,
      maxMessages: 100,
      rateDelta: 1000, // Rate limiting
      rateLimit: 5, // Max 5 messages per second
      // TLS options
      tls: {
        rejectUnauthorized: false, // Accept self-signed certificates
      },
    });

    // Don't verify connection immediately to avoid blocking startup
    setTimeout(() => this.verifyConnection(), 2000);
  }

  private async verifyConnection() {
    try {
      await this.transporter.verify();
      console.log('✅ Email service connected successfully');
    } catch (error) {
      console.warn('⚠️ Email service connection failed:', error.message);
      console.log('📧 Falling back to development mode - emails will be logged to console');
      this.isDevelopmentMode = true;
    }
  }

  async sendOTPEmail(email: string, otp: string, name: string) {
    // Check if we're in development mode
    if (this.isDevelopmentMode || !process.env.EMAIL_HOST_USER || !process.env.EMAIL_HOST_PASSWORD) {
      console.log('📧 DEVELOPMENT MODE - OTP Email would be sent to:', email);
      console.log('🎯 OTP Code:', otp);
      console.log('👤 For user:', name);
      return;
    }

    const mailOptions = {
      from: process.env.EMAIL_HOST_USER,
      to: email,
      subject: 'Email Verification - MFU 2ndHand',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Email Verification</title>
          <style>
            body { 
              font-family: Arial, sans-serif; 
              line-height: 1.6; 
              color: #333; 
              max-width: 600px; 
              margin: 0 auto; 
              padding: 20px; 
            }
            .container { 
              background: #f9f9f9; 
              padding: 30px; 
              border-radius: 10px; 
              border: 1px solid #ddd; 
            }
            .header { 
              text-align: center; 
              margin-bottom: 30px; 
            }
            .logo { 
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
              color: white; 
              padding: 15px; 
              border-radius: 8px; 
              font-size: 24px; 
              font-weight: bold; 
            }
            .otp-box { 
              background: #fff; 
              border: 2px solid #667eea; 
              border-radius: 8px; 
              padding: 20px; 
              text-align: center; 
              margin: 20px 0; 
            }
            .otp-code { 
              font-size: 32px; 
              font-weight: bold; 
              color: #667eea; 
              letter-spacing: 5px; 
            }
            .info { 
              background: #e8f4fd; 
              padding: 15px; 
              border-radius: 5px; 
              margin: 20px 0; 
            }
            .footer { 
              text-align: center; 
              margin-top: 30px; 
              color: #666; 
              font-size: 14px; 
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="logo">MFU 2ndHand</div>
              <h2>Email Verification Required</h2>
            </div>
            
            <p>Hello ${name},</p>
            
            <p>Thank you for registering with MFU 2ndHand! To complete your registration and secure your account, please verify your email address.</p>
            
            <div class="otp-box">
              <p>Your verification code is:</p>
              <div class="otp-code">${otp}</div>
            </div>
            
            <div class="info">
              <p><strong>Important:</strong></p>
              <ul>
                <li>This code will expire in 10 minutes</li>
                <li>Enter this code on the verification page to activate your account</li>
                <li>If you didn't create this account, please ignore this email</li>
              </ul>
            </div>
            
            <p>If you're having trouble with the code, you can request a new one from the verification page.</p>
            
            <div class="footer">
              <p>This is an automated message from MFU 2ndHand.</p>
              <p>© 2024 MFU 2ndHand Marketplace. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `,
    };

    try {
      await this.transporter.sendMail(mailOptions);
      console.log('✅ OTP email sent successfully to:', email);
    } catch (error) {
      console.error('❌ Failed to send OTP email:', error.message);
      
      // Log the OTP for development testing
      console.log('📧 EMAIL FALLBACK - OTP for', email, 'is:', otp);
      
      // Don't throw error, just log it for development
      console.log('🔄 Continuing with fallback logging...');
    }
  }

  async sendWelcomeEmail(email: string, name: string) {
    // Check if we're in development mode
    if (this.isDevelopmentMode || !process.env.EMAIL_HOST_USER || !process.env.EMAIL_HOST_PASSWORD) {
      console.log('📧 DEVELOPMENT MODE - Welcome Email would be sent to:', email);
      console.log('👤 For user:', name);
      return;
    }

    const mailOptions = {
      from: process.env.EMAIL_HOST_USER,
      to: email,
      subject: 'Welcome to MFU 2ndHand!',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Welcome to MFU 2ndHand</title>
          <style>
            body { 
              font-family: Arial, sans-serif; 
              line-height: 1.6; 
              color: #333; 
              max-width: 600px; 
              margin: 0 auto; 
              padding: 20px; 
            }
            .container { 
              background: #f9f9f9; 
              padding: 30px; 
              border-radius: 10px; 
              border: 1px solid #ddd; 
            }
            .header { 
              text-align: center; 
              margin-bottom: 30px; 
            }
            .logo { 
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
              color: white; 
              padding: 15px; 
              border-radius: 8px; 
              font-size: 24px; 
              font-weight: bold; 
            }
            .success { 
              background: #d4edda; 
              color: #155724; 
              padding: 15px; 
              border-radius: 5px; 
              margin: 20px 0; 
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="logo">MFU 2ndHand</div>
            </div>
            
            <div class="success">
              <h2>🎉 Email Verified Successfully!</h2>
              <p>Your email has been verified and your account is now active.</p>
            </div>
            
            <p>Hello ${name},</p>
            
            <p>Welcome to MFU 2ndHand! Your account has been successfully created and verified.</p>
            
            <p>You can now:</p>
            <ul>
              <li>Browse amazing second-hand products</li>
              <li>Create your seller profile to start selling</li>
              <li>Add items to your cart and make purchases</li>
              <li>Connect with other community members</li>
            </ul>
            
            <p>Start exploring our marketplace today!</p>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="http://localhost:3000" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold;">Visit Marketplace</a>
            </div>
            
            <div class="footer">
              <p>© 2024 MFU 2ndHand Marketplace. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `,
    };

    try {
      await this.transporter.sendMail(mailOptions);
      console.log('✅ Welcome email sent successfully to:', email);
    } catch (error) {
      console.error('❌ Failed to send welcome email:', error.message);
      
      // Log for development
      if (this.isDevelopmentMode || process.env.NODE_ENV === 'development') {
        console.log('📧 EMAIL FALLBACK - Welcome email for', email, 'would be sent');
      }
    }
  }

  async sendEmail(options: {
    to: string;
    subject: string;
    html: string;
    text?: string;
  }) {
    // Check if we're in development mode
    if (this.isDevelopmentMode || !process.env.EMAIL_HOST_USER || !process.env.EMAIL_HOST_PASSWORD) {
      console.log('📧 DEVELOPMENT MODE - Email would be sent to:', options.to);
      console.log('📋 Subject:', options.subject);
      console.log('📝 Full email content:');
      console.log('================================');
      console.log(options.html);
      console.log('================================');
      return;
    }

    const mailOptions = {
      from: process.env.EMAIL_HOST_USER,
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text,
    };

    try {
      await this.transporter.sendMail(mailOptions);
      console.log('✅ Email sent successfully to:', options.to);
    } catch (error) {
      console.error('❌ Failed to send email:', error.message);
      
      // Log for development
      if (this.isDevelopmentMode || process.env.NODE_ENV === 'development') {
        console.log('📧 EMAIL FALLBACK - Email for', options.to, 'would be sent');
      }
    }
  }

  async sendOrderNotificationEmail(
    sellerEmail: string,
    sellerName: string,
    orderData: {
      orderId: number;
      buyerName: string;
      buyerEmail: string;
      totalAmount: number;
      items: Array<{
        title: string;
        quantity: number;
        price: number;
      }>;
      shippingAddress?: string;
      paymentStatus: string;
    }
  ) {
    const mailOptions = {
      from: process.env.EMAIL_HOST_USER,
      to: sellerEmail,
      subject: `New Order Received - Order #${orderData.orderId}`,
      html: this.generateOrderNotificationHTML(sellerName, orderData),
    };

    await this.sendEmail(mailOptions);
  }

  // Order Rejection Email
  async sendOrderRejectionEmail(
    buyerEmail: string,
    buyerName: string,
    orderData: {
      orderId: number;
      sellerName: string;
      totalAmount: number;
      items: Array<{
        title: string;
        quantity: number;
        price: number;
      }>;
      rejectionReason: string;
      rejectionNotes?: string;
    }
  ) {
    const mailOptions = {
      from: process.env.EMAIL_HOST_USER,
      to: buyerEmail,
      subject: `Order Cancelled - Order #${orderData.orderId}`,
      html: this.generateOrderRejectionHTML(buyerName, orderData),
    };

    await this.sendEmail(mailOptions);
  }

  // NEW METHOD: Order Confirmation Email
  async sendOrderConfirmationEmail(
    buyerEmail: string,
    buyerName: string,
    orderData: {
      orderId: number;
      sellerName: string;
      totalAmount: number;
      items: Array<{
        title: string;
        quantity: number;
        price: number;
      }>;
      estimatedDelivery?: string;
    }
  ) {
    const mailOptions = {
      from: process.env.EMAIL_HOST_USER,
      to: buyerEmail,
      subject: `Order Confirmed - Order #${orderData.orderId}`,
      html: this.generateOrderConfirmationHTML(buyerName, orderData),
    };

    await this.sendEmail(mailOptions);
  }

  // NEW METHOD: Order Status Update Email
  async sendOrderStatusUpdateEmail(
    buyerEmail: string,
    buyerName: string,
    orderData: {
      orderId: number;
      sellerName: string;
      totalAmount: number;
      newStatus: string;
      items: Array<{
        title: string;
        quantity: number;
        price: number;
      }>;
      trackingNumber?: string;
      estimatedDelivery?: string;
    }
  ) {
    const mailOptions = {
      from: process.env.EMAIL_HOST_USER,
      to: buyerEmail,
      subject: `Order Update - ${orderData.newStatus} - Order #${orderData.orderId}`,
      html: this.generateOrderStatusUpdateHTML(buyerName, orderData),
    };

    await this.sendEmail(mailOptions);
  }

  private generateOrderNotificationHTML(
    sellerName: string,
    orderData: {
      orderId: number;
      buyerName: string;
      buyerEmail: string;
      totalAmount: number;
      items: Array<{
        title: string;
        quantity: number;
        price: number;
      }>;
      shippingAddress?: string;
      paymentStatus: string;
    }
  ): string {
    const itemsHTML = orderData.items.map(item => `
      <tr>
        <td style="padding: 10px; border: 1px solid #ddd;">${item.title}</td>
        <td style="padding: 10px; border: 1px solid #ddd; text-align: center;">${item.quantity}</td>
        <td style="padding: 10px; border: 1px solid #ddd; text-align: right;">฿${item.price.toFixed(2)}</td>
        <td style="padding: 10px; border: 1px solid #ddd; text-align: right;">฿${(item.price * item.quantity).toFixed(2)}</td>
      </tr>
    `).join('');

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>New Order Notification</title>
        <style>
          body { 
            font-family: Arial, sans-serif; 
            line-height: 1.6; 
            color: #333; 
            max-width: 600px; 
            margin: 0 auto; 
            padding: 20px; 
          }
          .container { 
            background: #f9f9f9; 
            padding: 30px; 
            border-radius: 10px; 
            border: 1px solid #ddd; 
          }
          .header { 
            text-align: center; 
            margin-bottom: 30px; 
          }
          .logo { 
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
            color: white; 
            padding: 15px; 
            border-radius: 8px; 
            font-size: 24px; 
            font-weight: bold; 
          }
          .order-info { 
            background: #fff; 
            border: 1px solid #ddd; 
            border-radius: 8px; 
            padding: 20px; 
            margin: 20px 0; 
          }
          .action-buttons { 
            text-align: center; 
            margin: 30px 0; 
          }
          .btn {
            display: inline-block;
            padding: 12px 24px;
            margin: 0 10px;
            text-decoration: none;
            border-radius: 6px;
            font-weight: bold;
            color: white;
          }
          .btn-approve { 
            background: #28a745; 
          }
          .btn-reject { 
            background: #dc3545; 
          }
          .order-table { 
            width: 100%; 
            border-collapse: collapse; 
            margin: 20px 0; 
          }
          .order-table th { 
            background: #f8f9fa; 
            padding: 12px; 
            border: 1px solid #ddd; 
            font-weight: bold; 
          }
          .total-row { 
            background: #f8f9fa; 
            font-weight: bold; 
          }
          .highlight { 
            background: #fff3cd; 
            border: 1px solid #ffeaa7; 
            padding: 15px; 
            border-radius: 5px; 
            margin: 20px 0; 
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="logo">MFU 2ndHand</div>
            <h2>🎉 New Order Received!</h2>
          </div>
          
          <p>Hello ${sellerName},</p>
          
          <div class="highlight">
            <p><strong>Great news!</strong> You've received a new order that requires your confirmation.</p>
          </div>
          
          <div class="order-info">
            <h3>Order Details</h3>
            <p><strong>Order ID:</strong> #${orderData.orderId}</p>
            <p><strong>Buyer:</strong> ${orderData.buyerName} (${orderData.buyerEmail})</p>
            <p><strong>Payment Status:</strong> <span style="color: #28a745; font-weight: bold;">${orderData.paymentStatus}</span></p>
            ${orderData.shippingAddress ? `<p><strong>Shipping Address:</strong> ${orderData.shippingAddress}</p>` : ''}
          </div>
          
          <h3>Order Items</h3>
          <table class="order-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Quantity</th>
                <th>Unit Price</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              ${itemsHTML}
              <tr class="total-row">
                <td colspan="3" style="padding: 10px; border: 1px solid #ddd; text-align: right; font-weight: bold;">Total Amount:</td>
                <td style="padding: 10px; border: 1px solid #ddd; text-align: right; font-weight: bold;">฿${orderData.totalAmount.toFixed(2)}</td>
              </tr>
            </tbody>
          </table>
          
          <div class="highlight">
            <p><strong>Action Required:</strong> Please review the order and confirm or reject it within 24 hours.</p>
          </div>
          
          <div class="action-buttons">
            <a href="http://localhost:3000/dashboard/orders" class="btn btn-approve">
              View & Manage Order
            </a>
          </div>
          
          <p style="font-size: 14px; color: #666; margin-top: 30px;">
            You can manage this order and all your orders from your seller dashboard.
          </p>
          
          <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
            <p style="font-size: 12px; color: #666;">
              © 2024 MFU 2ndHand Marketplace. All rights reserved.<br>
              This is an automated notification. Please do not reply to this email.
            </p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  private generateOrderRejectionHTML(
    buyerName: string,
    orderData: {
      orderId: number;
      sellerName: string;
      totalAmount: number;
      items: Array<{
        title: string;
        quantity: number;
        price: number;
      }>;
      rejectionReason: string;
      rejectionNotes?: string;
    }
  ): string {
    const itemsHTML = orderData.items.map(item => `
      <tr>
        <td style="padding: 10px; border: 1px solid #ddd;">${item.title}</td>
        <td style="padding: 10px; border: 1px solid #ddd; text-align: center;">${item.quantity}</td>
        <td style="padding: 10px; border: 1px solid #ddd; text-align: right;">฿${item.price.toFixed(2)}</td>
        <td style="padding: 10px; border: 1px solid #ddd; text-align: right;">฿${(item.price * item.quantity).toFixed(2)}</td>
      </tr>
    `).join('');

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Order Cancelled</title>
        <style>
          body { 
            font-family: Arial, sans-serif; 
            line-height: 1.6; 
            color: #333; 
            max-width: 600px; 
            margin: 0 auto; 
            padding: 20px; 
          }
          .container { 
            background: #f9f9f9; 
            padding: 30px; 
            border-radius: 10px; 
            border: 1px solid #ddd; 
          }
          .header { 
            text-align: center; 
            margin-bottom: 30px; 
          }
          .logo { 
            background: linear-gradient(135deg, #dc3545 0%, #c82333 100%); 
            color: white; 
            padding: 15px; 
            border-radius: 8px; 
            font-size: 24px; 
            font-weight: bold; 
          }
          .alert { 
            background: #f8d7da; 
            color: #721c24; 
            padding: 15px; 
            border-radius: 5px; 
            margin: 20px 0; 
            border: 1px solid #f5c6cb; 
          }
          .order-info { 
            background: #fff; 
            border: 1px solid #ddd; 
            border-radius: 8px; 
            padding: 20px; 
            margin: 20px 0; 
          }
          .order-table { 
            width: 100%; 
            border-collapse: collapse; 
            margin: 20px 0; 
          }
          .order-table th { 
            background: #f8f9fa; 
            padding: 12px; 
            border: 1px solid #ddd; 
            font-weight: bold; 
          }
          .total-row { 
            background: #f8f9fa; 
            font-weight: bold; 
          }
          .rejection-details { 
            background: #fff3cd; 
            border: 1px solid #ffeaa7; 
            padding: 15px; 
            border-radius: 5px; 
            margin: 20px 0; 
          }
          .action-buttons { 
            text-align: center; 
            margin: 30px 0; 
          }
          .btn {
            display: inline-block;
            padding: 12px 24px;
            margin: 0 10px;
            text-decoration: none;
            border-radius: 6px;
            font-weight: bold;
            color: white;
            background: #6c757d;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="logo">MFU 2ndHand</div>
            <h2>❌ Order Cancelled</h2>
          </div>
          
          <div class="alert">
            <p><strong>We're sorry!</strong> Your order has been cancelled by the seller.</p>
          </div>
          
          <p>Hello ${buyerName},</p>
          
          <p>We wanted to inform you that your order #${orderData.orderId} has been cancelled by the seller (${orderData.sellerName}).</p>
          
          <div class="rejection-details">
            <h3>Cancellation Details</h3>
            <p><strong>Reason:</strong> ${orderData.rejectionReason}</p>
            ${orderData.rejectionNotes ? `<p><strong>Additional Notes:</strong> ${orderData.rejectionNotes}</p>` : ''}
          </div>
          
          <div class="order-info">
            <h3>Order Details</h3>
            <p><strong>Order ID:</strong> #${orderData.orderId}</p>
            <p><strong>Seller:</strong> ${orderData.sellerName}</p>
          </div>
          
          <h3>Order Items</h3>
          <table class="order-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Quantity</th>
                <th>Unit Price</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              ${itemsHTML}
              <tr class="total-row">
                <td colspan="3" style="padding: 10px; border: 1px solid #ddd; text-align: right; font-weight: bold;">Order Total:</td>
                <td style="padding: 10px; border: 1px solid #ddd; text-align: right; font-weight: bold;">฿${orderData.totalAmount.toFixed(2)}</td>
              </tr>
            </tbody>
          </table>
          
          <div class="alert">
            <p><strong>What happens next:</strong></p>
            <ul>
              <li>Your payment will be refunded automatically</li>
              <li>You can browse similar products from other sellers</li>
              <li>Contact customer support if you need assistance</li>
            </ul>
          </div>
          
          <div class="action-buttons">
            <a href="http://localhost:3000/orders" class="btn">
              View My Orders
            </a>
            <a href="http://localhost:3000/products" class="btn">
              Continue Shopping
            </a>
          </div>
          
          <p style="font-size: 14px; color: #666; margin-top: 30px;">
            We apologize for any inconvenience. Thank you for understanding and for choosing MFU 2ndHand.
          </p>
          
          <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
            <p style="font-size: 12px; color: #666;">
              © 2024 MFU 2ndHand Marketplace. All rights reserved.<br>
              This is an automated notification. Please do not reply to this email.
            </p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  private generateOrderConfirmationHTML(
    buyerName: string,
    orderData: {
      orderId: number;
      sellerName: string;
      totalAmount: number;
      items: Array<{
        title: string;
        quantity: number;
        price: number;
      }>;
      estimatedDelivery?: string;
    }
  ): string {
    const itemsHTML = orderData.items.map(item => `
      <tr>
        <td style="padding: 10px; border: 1px solid #ddd;">${item.title}</td>
        <td style="padding: 10px; border: 1px solid #ddd; text-align: center;">${item.quantity}</td>
        <td style="padding: 10px; border: 1px solid #ddd; text-align: right;">฿${item.price.toFixed(2)}</td>
        <td style="padding: 10px; border: 1px solid #ddd; text-align: right;">฿${(item.price * item.quantity).toFixed(2)}</td>
      </tr>
    `).join('');

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Order Confirmed</title>
        <style>
          body { 
            font-family: Arial, sans-serif; 
            line-height: 1.6; 
            color: #333; 
            max-width: 600px; 
            margin: 0 auto; 
            padding: 20px; 
          }
          .container { 
            background: #f9f9f9; 
            padding: 30px; 
            border-radius: 10px; 
            border: 1px solid #ddd; 
          }
          .header { 
            text-align: center; 
            margin-bottom: 30px; 
          }
          .logo { 
            background: linear-gradient(135deg, #28a745 0%, #20c997 100%); 
            color: white; 
            padding: 15px; 
            border-radius: 8px; 
            font-size: 24px; 
            font-weight: bold; 
          }
          .success { 
            background: #d4edda; 
            color: #155724; 
            padding: 15px; 
            border-radius: 5px; 
            margin: 20px 0; 
            border: 1px solid #c3e6cb; 
          }
          .order-info { 
            background: #fff; 
            border: 1px solid #ddd; 
            border-radius: 8px; 
            padding: 20px; 
            margin: 20px 0; 
          }
          .order-table { 
            width: 100%; 
            border-collapse: collapse; 
            margin: 20px 0; 
          }
          .order-table th { 
            background: #f8f9fa; 
            padding: 12px; 
            border: 1px solid #ddd; 
            font-weight: bold; 
          }
          .total-row { 
            background: #f8f9fa; 
            font-weight: bold; 
          }
          .action-buttons { 
            text-align: center; 
            margin: 30px 0; 
          }
          .btn {
            display: inline-block;
            padding: 12px 24px;
            margin: 0 10px;
            text-decoration: none;
            border-radius: 6px;
            font-weight: bold;
            color: white;
            background: #6c757d;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="logo">MFU 2ndHand</div>
            <h2>✅ Order Confirmed!</h2>
          </div>
          
          <div class="success">
            <p><strong>Great news!</strong> Your order has been confirmed by the seller.</p>
          </div>
          
          <p>Hello ${buyerName},</p>
          
          <p>We're pleased to inform you that your order #${orderData.orderId} has been confirmed by ${orderData.sellerName}.</p>
          
          ${orderData.estimatedDelivery ? `<div class="success"><p><strong>Estimated Delivery:</strong> ${orderData.estimatedDelivery}</p></div>` : ''}
          
          <div class="order-info">
            <h3>Order Details</h3>
            <p><strong>Order ID:</strong> #${orderData.orderId}</p>
            <p><strong>Seller:</strong> ${orderData.sellerName}</p>
          </div>
          
          <h3>Order Items</h3>
          <table class="order-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Quantity</th>
                <th>Unit Price</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              ${itemsHTML}
              <tr class="total-row">
                <td colspan="3" style="padding: 10px; border: 1px solid #ddd; text-align: right; font-weight: bold;">Order Total:</td>
                <td style="padding: 10px; border: 1px solid #ddd; text-align: right; font-weight: bold;">฿${orderData.totalAmount.toFixed(2)}</td>
              </tr>
            </tbody>
          </table>
          
          <div class="success">
            <p><strong>What's next:</strong></p>
            <ul>
              <li>The seller will prepare your order for shipment</li>
              <li>You'll receive another email when your order ships</li>
              <li>Track your order status from your account</li>
            </ul>
          </div>
          
          <div class="action-buttons">
            <a href="http://localhost:3000/orders" class="btn">
              View My Orders
            </a>
          </div>
          
          <p style="font-size: 14px; color: #666; margin-top: 30px;">
            Thank you for your purchase! We hope you enjoy your items.
          </p>
          
          <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
            <p style="font-size: 12px; color: #666;">
              © 2024 MFU 2ndHand Marketplace. All rights reserved.<br>
              This is an automated notification. Please do not reply to this email.
            </p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  private generateOrderStatusUpdateHTML(
    buyerName: string,
    orderData: {
      orderId: number;
      sellerName: string;
      totalAmount: number;
      newStatus: string;
      items: Array<{
        title: string;
        quantity: number;
        price: number;
      }>;
      trackingNumber?: string;
      estimatedDelivery?: string;
    }
  ): string {
    const itemsHTML = orderData.items.map(item => `
      <tr>
        <td style="padding: 10px; border: 1px solid #ddd;">${item.title}</td>
        <td style="padding: 10px; border: 1px solid #ddd; text-align: center;">${item.quantity}</td>
        <td style="padding: 10px; border: 1px solid #ddd; text-align: right;">฿${item.price.toFixed(2)}</td>
        <td style="padding: 10px; border: 1px solid #ddd; text-align: right;">฿${(item.price * item.quantity).toFixed(2)}</td>
      </tr>
    `).join('');

    const getStatusColor = (status: string) => {
      switch (status) {
        case 'SHIPPED': return '#007bff';
        case 'DELIVERED': return '#28a745';
        case 'CONFIRMED': return '#17a2b8';
        default: return '#6c757d';
      }
    };

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Order Status Update</title>
        <style>
          body { 
            font-family: Arial, sans-serif; 
            line-height: 1.6; 
            color: #333; 
            max-width: 600px; 
            margin: 0 auto; 
            padding: 20px; 
          }
          .container { 
            background: #f9f9f9; 
            padding: 30px; 
            border-radius: 10px; 
            border: 1px solid #ddd; 
          }
          .header { 
            text-align: center; 
            margin-bottom: 30px; 
          }
          .logo { 
            background: linear-gradient(135deg, ${getStatusColor(orderData.newStatus)} 0%, ${getStatusColor(orderData.newStatus)}dd 100%); 
            color: white; 
            padding: 15px; 
            border-radius: 8px; 
            font-size: 24px; 
            font-weight: bold; 
          }
          .status-update { 
            background: #e8f4fd; 
            color: #0c5460; 
            padding: 15px; 
            border-radius: 5px; 
            margin: 20px 0; 
            border: 1px solid #b8daff; 
          }
          .order-info { 
            background: #fff; 
            border: 1px solid #ddd; 
            border-radius: 8px; 
            padding: 20px; 
            margin: 20px 0; 
          }
          .order-table { 
            width: 100%; 
            border-collapse: collapse; 
            margin: 20px 0; 
          }
          .order-table th { 
            background: #f8f9fa; 
            padding: 12px; 
            border: 1px solid #ddd; 
            font-weight: bold; 
          }
          .total-row { 
            background: #f8f9fa; 
            font-weight: bold; 
          }
          .tracking-info { 
            background: #fff3cd; 
            border: 1px solid #ffeaa7; 
            padding: 15px; 
            border-radius: 5px; 
            margin: 20px 0; 
          }
          .action-buttons { 
            text-align: center; 
            margin: 30px 0; 
          }
          .btn {
            display: inline-block;
            padding: 12px 24px;
            margin: 0 10px;
            text-decoration: none;
            border-radius: 6px;
            font-weight: bold;
            color: white;
            background: #6c757d;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="logo">MFU 2ndHand</div>
            <h2>📦 Order Status Update</h2>
          </div>
          
          <div class="status-update">
            <p><strong>Status Update:</strong> Your order #${orderData.orderId} is now <strong>${orderData.newStatus}</strong></p>
          </div>
          
          <p>Hello ${buyerName},</p>
          
          <p>Your order #${orderData.orderId} from ${orderData.sellerName} has been updated to <strong>${orderData.newStatus}</strong>.</p>
          
          ${orderData.trackingNumber ? `
            <div class="tracking-info">
              <h3>Tracking Information</h3>
              <p><strong>Tracking Number:</strong> ${orderData.trackingNumber}</p>
              ${orderData.estimatedDelivery ? `<p><strong>Estimated Delivery:</strong> ${orderData.estimatedDelivery}</p>` : ''}
            </div>
          ` : ''}
          
          <div class="order-info">
            <h3>Order Details</h3>
            <p><strong>Order ID:</strong> #${orderData.orderId}</p>
            <p><strong>Seller:</strong> ${orderData.sellerName}</p>
            <p><strong>Current Status:</strong> <span style="color: ${getStatusColor(orderData.newStatus)}; font-weight: bold;">${orderData.newStatus}</span></p>
          </div>
          
          <h3>Order Items</h3>
          <table class="order-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Quantity</th>
                <th>Unit Price</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              ${itemsHTML}
              <tr class="total-row">
                <td colspan="3" style="padding: 10px; border: 1px solid #ddd; text-align: right; font-weight: bold;">Order Total:</td>
                <td style="padding: 10px; border: 1px solid #ddd; text-align: right; font-weight: bold;">฿${orderData.totalAmount.toFixed(2)}</td>
              </tr>
            </tbody>
          </table>
          
          ${orderData.newStatus === 'DELIVERED' ? `
            <div class="status-update">
              <p><strong>Your order has been delivered!</strong> Please confirm receipt and consider leaving a review for the seller.</p>
            </div>
          ` : ''}
          
          <div class="action-buttons">
            <a href="http://localhost:3000/orders" class="btn">
              View My Orders
            </a>
          </div>
          
          <p style="font-size: 14px; color: #666; margin-top: 30px;">
            Thank you for your patience! We'll keep you updated on any further changes.
          </p>
          
          <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
            <p style="font-size: 12px; color: #666;">
              © 2024 MFU 2ndHand Marketplace. All rights reserved.<br>
              This is an automated notification. Please do not reply to this email.
            </p>
          </div>
        </div>
      </body>
      </html>
    `;
  }
}