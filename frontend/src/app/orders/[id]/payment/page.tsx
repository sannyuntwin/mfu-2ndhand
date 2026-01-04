'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { buyerService } from '@/services/buyer.service';
import { paymentsService, CreateStripeCheckoutRequest } from '@/services/payments.service';

interface Order {
  id: number;
  status: string;
  paymentStatus: string;
  totalAmount: number;
  shippingAddress?: string;
  items: Array<{
    id: number;
    quantity: number;
    price: number;
    product: {
      id: number;
      title: string;
      price: number;
    };
  }>;
  payment?: {
    id: number;
    status: string;
    amount: number;
    stripePaymentIntentId?: string;
  };
}

export default function PaymentPage() {
  const router = useRouter();
  const params = useParams();
  const orderId = params?.id as string;

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (orderId) {
      loadOrder();
    }
  }, [orderId]);

  const loadOrder = async () => {
    try {
      setLoading(true);
      const orders = await buyerService.getMyOrders();
      const currentOrder = orders.find((o: Order) => o.id === parseInt(orderId));

      if (!currentOrder) {
        router.push('/orders');
        return;
      }

      setOrder(currentOrder);
    } catch (error) {
      console.error('Failed to load order:', error);
      router.push('/orders');
    } finally {
      setLoading(false);
    }
  };

  const handlePayment = async () => {
    if (!order) return;

    try {
      setProcessing(true);

      const firstItem = order.items[0];
      if (!firstItem) {
        throw new Error('No items found in the order.');
      }

      const checkoutRequest: CreateStripeCheckoutRequest = {
        productId: firstItem.product.id,
        quantity: firstItem.quantity,
        orderId: order.id
      };

      console.log('Creating Stripe checkout session...');
      const stripeResult = await paymentsService.createStripeCheckout(checkoutRequest);

      if (stripeResult.success && stripeResult.url) {
        alert(
          `💳 Preparing your payment...\n\n` +
          `Order: #${order.id}\n` +
          `Amount: ฿${stripeResult.amount.toFixed(2)}\n\n` +
          `You will now be redirected to the Stripe Checkout page.`
        );

        window.location.href = stripeResult.url;
      } else {
        throw new Error('Unable to create Stripe checkout session.');
      }

    } catch (error: any) {
      console.error('Payment failed:', error);
      alert(`Payment failed: ${error.message || 'Unknown error occurred.'}`);
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 py-8 text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mx-auto mb-4"></div>
        <p className="text-gray-600">Loading payment details...</p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-gray-50 py-8 text-center">
        <p className="text-gray-600">Order not found</p>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PAID':
        return 'bg-green-100 text-green-800';
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-800';
      case 'FAILED':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'PAID':
        return 'Paid';
      case 'PENDING':
        return 'Pending Payment';
      case 'FAILED':
        return 'Payment Failed';
      default:
        return status;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold mb-8">Payment</h1>

        <Card>
          <CardHeader>
            <CardTitle>Order #{order.id}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">

            <div className="flex justify-between items-center">
              <span className="text-gray-600">Order Status:</span>
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(order.status)}`}>
                {getStatusText(order.status)}
              </span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-gray-600">Payment Status:</span>
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(order.paymentStatus)}`}>
                {getStatusText(order.paymentStatus)}
              </span>
            </div>

            <div>
              <h3 className="font-medium mb-3">Items</h3>
              <div className="space-y-2">
                {order.items.map((item) => (
                  <div key={item.id} className="flex justify-between items-center text-sm">
                    <span>{item.product.title} × {item.quantity}</span>
                    <span>฿{(item.price * item.quantity).toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-between items-center text-lg font-bold border-t pt-4">
              <span>Total Amount:</span>
              <span>฿{order.totalAmount.toFixed(2)}</span>
            </div>

            {order.shippingAddress && (
              <div>
                <span className="text-gray-600">Shipping Address:</span>
                <p className="mt-1 text-gray-900">{order.shippingAddress}</p>
              </div>
            )}

            {order.paymentStatus === 'PENDING' && (
              <div className="border-t pt-6">
                <h3 className="text-lg font-semibold mb-4">Payment Information</h3>

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                  <div className="flex items-center mb-2">
                    <div className="w-8 h-8 bg-blue-600 rounded text-white text-xs flex items-center justify-center font-bold mr-2">
                      💳
                    </div>
                    <h4 className="font-medium text-blue-800">Stripe Checkout (PromptPay Supported)</h4>
                  </div>
                  <p className="text-sm text-blue-800 mb-2">
                    Secure payment using Stripe and PromptPay
                  </p>
                  <div className="text-xs text-blue-700 bg-blue-100 rounded p-2">
                    <strong>Real Payment:</strong> You will be redirected to Stripe Checkout.<br />
                    Select PromptPay as your payment method.
                  </div>
                </div>

                <div className="bg-gray-50 rounded-lg p-4 mb-4">
                  <h4 className="font-medium mb-2">Payment Summary</h4>
                  <div className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span>Order #{order.id}</span>
                      <span>฿{order.totalAmount.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-xs text-gray-600">
                      <span>Stripe Fees</span>
                      <span>฿0.00</span>
                    </div>
                    <div className="flex justify-between font-bold border-t pt-1">
                      <span>Total</span>
                      <span>฿{order.totalAmount.toFixed(2)}</span>
                    </div>
                  </div>
                </div>

                <Button
                  onClick={handlePayment}
                  disabled={processing}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 text-lg font-medium"
                >
                  {processing ? 'Preparing payment...' : '💳 Proceed to Payment'}
                </Button>

                <p className="text-xs text-gray-500 text-center mt-2">
                  🔒 Secure payment via Stripe & PromptPay
                </p>
              </div>
            )}

            {order.paymentStatus === 'PAID' && (
              <div className="border-t pt-6">
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <div className="flex items-center mb-2">
                    <div className="w-6 h-6 bg-green-600 rounded-full flex items-center justify-center text-white text-xs mr-2">
                      ✓
                    </div>
                    <p className="text-green-800 font-medium">Payment Successful!</p>
                  </div>
                  {order.payment?.stripePaymentIntentId && (
                    <p className="text-sm text-green-600 mt-1">
                      Reference ID: {order.payment.stripePaymentIntentId}
                    </p>
                  )}
                </div>
              </div>
            )}

            {order.paymentStatus === 'FAILED' && (
              <div className="border-t pt-6">
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <p className="text-red-800">Payment failed. Please try again or contact support.</p>
                </div>
              </div>
            )}

            <div className="flex gap-4 pt-4">
              <Button
                variant="outline"
                onClick={() => router.push('/orders')}
                className="flex-1"
              >
                ← Back to Orders
              </Button>
              {order.paymentStatus === 'PAID' && (
                <Button
                  onClick={() => router.push('/products')}
                  className="flex-1 bg-orange-500 hover:bg-orange-600"
                >
                  Continue Shopping
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
