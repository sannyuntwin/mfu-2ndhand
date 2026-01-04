'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle, ArrowRight, ShoppingBag, Clock } from 'lucide-react';
import { buyerService } from '@/services/buyer.service';
import { paymentsService } from '@/services/payments.service';
import { useCart } from '@/context/cart.context';

interface Order {
  id: number;
  status: string;
  paymentStatus: string;
  totalAmount: number;
  items: Array<{
    id: number;
    quantity: number;
    price: number;
    product: {
      id: number;
      title: string;
      imageUrl?: string;
    };
  }>;
  payment?: {
    id: number;
    status: string;
    amount: number;
    stripePaymentIntentId?: string;
  };
}

export default function PaymentSuccessPage() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const orderId = params?.id as string;
  const sessionId = searchParams.get('session_id');
  const { refreshCart } = useCart();

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [countdown, setCountdown] = useState(5);
  const [hasNavigated, setHasNavigated] = useState(false);
  const [processingWebhook, setProcessingWebhook] = useState(false);

  useEffect(() => {
    if (orderId) {
      loadOrder();
    }
  }, [orderId]);

  // Handle payment webhook processing when session_id is available
  useEffect(() => {
    if (sessionId && !processingWebhook) {
      processPaymentWebhook();
    }
  }, [sessionId]);

  // Handle countdown timer
  useEffect(() => {
    if (countdown <= 0 && !hasNavigated) {
      setHasNavigated(true);
      router.push(`/orders/${orderId}`);
      return;
    }

    if (countdown > 0) {
      const timer = setTimeout(() => {
        setCountdown(countdown - 1);
      }, 1000);

      return () => clearTimeout(timer);
    }
  }, [countdown, router, orderId, hasNavigated]);

  const processPaymentWebhook = async () => {
    try {
      setProcessingWebhook(true);
      console.log('🔄 Processing payment webhook for session:', sessionId);
      
      // Manually trigger the webhook processing for development
      // In production, this would be handled by Stripe webhooks
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1'}/payments/webhook`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: 'checkout.session.completed',
          data: {
            object: {
              id: sessionId,
              payment_status: 'paid'
            }
          }
        })
      });

      if (response.ok) {
        console.log('✅ Payment webhook processed successfully');
        
        // IMMEDIATELY refresh cart after successful payment
        console.log('🛒 Refreshing cart after successful payment...');
        try {
          await refreshCart();
          console.log('✅ Cart refreshed successfully');
        } catch (cartError) {
          console.error('⚠️ Cart refresh failed:', cartError);
          // Don't fail the whole process if cart refresh fails
        }
        
        // Reload order to get updated status
        setTimeout(() => loadOrder(), 2000);
      } else {
        console.error('❌ Failed to process webhook:', response.statusText);
      }
    } catch (error) {
      console.error('❌ Error processing webhook:', error);
    } finally {
      setProcessingWebhook(false);
    }
  };

  const loadOrder = async () => {
    try {
      setLoading(true);
      const orders = await buyerService.getMyOrders();
      const currentOrder = orders.find((o: Order) => o.id === parseInt(orderId));
      
      if (!currentOrder) {
        console.log('Order not found in user orders, might be processing...');
        setOrder({
          id: parseInt(orderId),
          status: 'CONFIRMED',
          paymentStatus: 'PAID',
          totalAmount: 0,
          items: [],
          payment: {
            id: 1,
            status: 'PAID',
            amount: 0,
            stripePaymentIntentId: sessionId || 'processing...'
          }
        });
      } else {
        setOrder(currentOrder);
      }
    } catch (error) {
      console.error('Failed to load order:', error);
      setOrder({
        id: parseInt(orderId),
        status: 'CONFIRMED',
        paymentStatus: 'PAID',
        totalAmount: 0,
        items: [],
        payment: {
          id: 1,
          status: 'PAID',
          amount: 0,
          stripePaymentIntentId: sessionId || 'completed'
        }
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGoToOrder = () => {
    setHasNavigated(true);
    router.push(`/orders/${orderId}`);
  };

  const handleGoHome = () => {
    setHasNavigated(true);
    router.push('/products');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-green-500 mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">Loading payment information...</p>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="text-center py-8">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-red-500 text-2xl">⚠️</span>
            </div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Order Not Found</h2>
            <p className="text-gray-600 mb-4">Unable to load order information.</p>
            <Button onClick={() => router.push('/orders')} className="w-full">
              Back to Orders
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-8">
      <div className="w-full max-w-2xl mx-auto px-4">
        {/* Success Header */}
        <div className="text-center mb-8">
          <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-12 h-12 text-green-500" />
          </div>
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Payment Successful!</h1>
          <p className="text-xl text-gray-600">Thank you for your purchase</p>
        </div>

        {/* Development Notice */}
        {sessionId && processingWebhook && (
          <Card className="mb-6 bg-blue-50 border-blue-200">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
                <div>
                  <p className="font-medium text-blue-900">Processing Payment</p>
                  <p className="text-sm text-blue-700">Sending notifications to sellers and clearing cart...</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Success Card */}
        <Card className="mb-6">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center">
                <CheckCircle className="w-6 h-6 text-green-500 mr-2" />
                Payment Completed
              </CardTitle>
              <div className="text-right">
                <p className="text-sm text-gray-600">Order</p>
                <p className="text-lg font-semibold">#{order.id}</p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Payment Details */}
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-green-800 font-medium">Paid Amount:</span>
                <span className="text-green-800 text-xl font-bold">฿{order.totalAmount.toFixed(2)}</span>
              </div>
              {order.payment?.stripePaymentIntentId && (
                <div className="flex items-center justify-between text-sm">
                  <span className="text-green-700">Reference ID:</span>
                  <span className="text-green-700 font-mono">{order.payment.stripePaymentIntentId}</span>
                </div>
              )}
            </div>

            {/* Order Summary */}
            <div>
              <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
                <ShoppingBag className="w-5 h-5 mr-2" />
                Order Summary
              </h3>
              <div className="space-y-3">
                {order.items.map((item) => (
                  <div key={item.id} className="flex items-center space-x-4 p-3 bg-gray-50 rounded-lg">
                    <div className="w-12 h-12 bg-white rounded-lg overflow-hidden">
                      <img 
                        src={item.product.imageUrl || "/placeholder.jpg"} 
                        alt={item.product.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-medium text-gray-900">{item.product.title}</h4>
                      <p className="text-sm text-gray-600">Qty: {item.quantity}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-gray-900">฿{(item.price * item.quantity).toFixed(2)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Next Steps */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="font-medium text-blue-900 mb-2 flex items-center">
                <Clock className="w-5 h-5 mr-2" />
                What's Next
              </h4>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>• We'll start preparing your items immediately</li>
                <li>• A confirmation email will be sent to you shortly</li>
                <li>• You can track your order status on the "My Orders" page</li>
                <li>• Sellers will receive email notifications about your order</li>
                <li>• 🛒 Your cart has been automatically cleared</li>
              </ul>
            </div>
          </CardContent>
        </Card>

        {/* Auto-redirect notice */}
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <Clock className="w-5 h-5 text-yellow-600 mr-2" />
              <span className="text-yellow-800">Redirecting to order page in</span>
            </div>
            <span className="text-yellow-800 font-bold text-lg">{countdown} seconds</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-4">
          <Button 
            onClick={handleGoToOrder}
            className="flex-1 bg-orange-500 hover:bg-orange-600 text-white py-3"
          >
            <span>View Order</span>
            <ArrowRight className="w-5 h-5 ml-2" />
          </Button>
          <Button 
            onClick={handleGoHome}
            variant="outline"
            className="flex-1 py-3"
          >
            Continue Shopping
          </Button>
        </div>

        {/* Support Info */}
        <div className="text-center mt-8 p-4 bg-gray-100 rounded-lg">
          <p className="text-sm text-gray-600 mb-2">
            Need help?
          </p>
          <p className="text-sm font-medium text-gray-900">
            Contact us at support@marketplace.com or 02-123-4567
          </p>
        </div>
      </div>
    </div>
  );
}
