'use client';

import AuthGuard from "@/components/common/auth-guard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  CheckCircle, 
  Package, 
  Truck, 
  Clock, 
  CreditCard, 
  MapPin, 
  User, 
  Phone, 
  Mail, 
  Download, 
  MessageCircle, 
  Star,
  AlertCircle,
  Calendar,
  DollarSign,
  Shield,
  ExternalLink,
  MapIcon,
  Wallet,
  Receipt,
  PhoneCall,
  MessageSquare,
  CalendarDays,
  ShoppingBag,
  ArrowRight,
  Heart,
  Eye,
  Award,
  Zap,
  Gift,
  TrendingUp,
  Bell,
  Copy,
  HandHeart,
  CheckSquare,
  Loader2
} from "lucide-react";
import { useEffect, useState } from "react";
import Link from "next/link";

interface OrderItem {
  id: number;
  quantity: number;
  price: number;
  product: {
    id: number;
    title: string;
    price: number;
    imageUrl: string;
    seller: {
      id: number;
      name: string;
      email: string;
    };
  };
}

interface Payment {
  id: string;
  status: string;
  amount: number;
  method: string;
  transactionId?: string;
  paidAt?: string;
  refundedAt?: string;
  refundAmount?: number;
}

interface Order {
  id: number;
  status: string;
  createdAt: string;
  updatedAt: string;
  totalAmount: number;
  subtotal: number;
  shippingFee: number;
  taxAmount: number;
  shippingAddress?: string;
  deliveryInstructions?: string;
  items: OrderItem[];
  payment?: Payment;
  sellerInfo?: {
    name: string;
    email: string;
    phone?: string;
  };
}

interface OrderDetailsClientProps {
  orderId: string;
  searchParams: { success?: string; session_id?: string };
}

export default function OrderDetailsClient({ orderId, searchParams }: OrderDetailsClientProps) {
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmingOrder, setConfirmingOrder] = useState(false);

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem("token");
        
        if (!token) {
          setError("No authentication token found");
          setLoading(false);
          return;
        }

        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1'}/buyer/orders/${orderId}`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!res.ok) {
          const text = await res.text();
          console.log("Fetch error:", res.status, text);
          setError(`Order not found: ${orderId}`);
          setLoading(false);
          return;
        }

        const orderData = await res.json();
        setOrder(orderData);
        setError(null);
      } catch (err) {
        console.error("Order fetch failed:", err);
        setError("Failed to load order");
      } finally {
        setLoading(false);
      }
    };

    fetchOrder();
  }, [orderId]);

  // Handle order confirmation with improved error handling
  const handleConfirmOrderReceived = async () => {
    if (!confirmingOrder && order) {
      try {
        setConfirmingOrder(true);
        setError(null); // Clear previous errors
        const token = localStorage.getItem("token");
        
        console.log('🔄 Confirming order receipt for order:', order.id);
        
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1'}/buyer/orders/${order.id}/confirm-received`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
        });

        console.log('📡 Response status:', res.status);
        console.log('📡 Response ok:', res.ok);

        if (res.ok) {
          // Refresh the order data
          const updatedOrder = await res.json();
          console.log('✅ Order updated successfully:', updatedOrder);
          setOrder(updatedOrder);
          setError(null); // Clear any previous errors
          
          // Show success feedback
          console.log('✅ Order confirmation successful!');
        } else {
          const errorText = await res.text();
          console.error("Failed to confirm order receipt:", {
            status: res.status,
            statusText: res.statusText,
            body: errorText
          });
          
          // Show user-friendly error message
          let errorMessage = "Failed to confirm order receipt";
          try {
            const errorData = JSON.parse(errorText);
            if (errorData.message) {
              errorMessage = errorData.message;
            }
          } catch {
            // Use status-based error messages
            if (res.status === 403) {
              errorMessage = "You can only confirm receipt of shipped orders";
            } else if (res.status === 404) {
              errorMessage = "Order not found";
            } else if (res.status === 401) {
              errorMessage = "Authentication required. Please log in again.";
            } else if (res.status === 500) {
              errorMessage = "Server error. Please try again later.";
            }
          }
          
          setError(errorMessage);
        }
      } catch (error) {
        console.error("Error confirming order:", error);
        setError("Network error. Please check your connection and try again.");
      } finally {
        setConfirmingOrder(false);
      }
    }
  };

  const paymentSuccess = searchParams.success === "true";
  const sessionId = searchParams.session_id;

  const getStatusColor = (status: string) => {
    switch (status) {
      case "PENDING":
        return "bg-gradient-to-r from-amber-100 to-yellow-100 text-amber-800 border-amber-200 shadow-amber-200/50";
      case "CONFIRMED":
        return "bg-gradient-to-r from-blue-100 to-cyan-100 text-blue-800 border-blue-200 shadow-blue-200/50";
      case "PROCESSING":
        return "bg-gradient-to-r from-purple-100 to-indigo-100 text-purple-800 border-purple-200 shadow-purple-200/50";
      case "SHIPPED":
        return "bg-gradient-to-r from-indigo-100 to-blue-100 text-indigo-800 border-indigo-200 shadow-indigo-200/50";
      case "RECEIVED":
        return "bg-gradient-to-r from-green-100 to-emerald-100 text-green-800 border-green-200 shadow-green-200/50";
      case "DELIVERED":
      case "COMPLETED":
        return "bg-gradient-to-r from-emerald-100 to-green-100 text-emerald-800 border-emerald-200 shadow-emerald-200/50";
      case "CANCELLED":
        return "bg-gradient-to-r from-red-100 to-pink-100 text-red-800 border-red-200 shadow-red-200/50";
      default:
        return "bg-gradient-to-r from-gray-100 to-slate-100 text-gray-800 border-gray-200 shadow-gray-200/50";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "PENDING":
        return <Clock className="w-5 h-5 animate-pulse" />;
      case "CONFIRMED":
        return <CheckCircle className="w-5 h-5" />;
      case "PROCESSING":
        return <Package className="w-5 h-5 animate-bounce" />;
      case "SHIPPED":
        return <Truck className="w-5 h-5" />;
      case "RECEIVED":
        return <HandHeart className="w-5 h-5" />;
      case "DELIVERED":
      case "COMPLETED":
        return <Award className="w-5 h-5" />;
      case "CANCELLED":
        return <AlertCircle className="w-5 h-5" />;
      default:
        return <Clock className="w-5 h-5" />;
    }
  };

  const getOrderTimeline = () => {
    if (!order) return [];
    
    const timeline = [
      { 
        status: 'PENDING', 
        label: 'Order Placed', 
        date: order.createdAt,
        completed: true,
        color: 'from-amber-400 to-orange-400',
        icon: <Package className="w-4 h-4" />
      },
      { 
        status: 'CONFIRMED', 
        label: 'Order Confirmed', 
        date: order.updatedAt,
        completed: ['CONFIRMED', 'PROCESSING', 'SHIPPED', 'RECEIVED', 'DELIVERED', 'COMPLETED'].includes(order.status),
        color: 'from-blue-400 to-cyan-400',
        icon: <CheckCircle className="w-4 h-4" />
      },
      { 
        status: 'PROCESSING', 
        label: 'Processing', 
        date: order.updatedAt,
        completed: ['PROCESSING', 'SHIPPED', 'RECEIVED', 'DELIVERED', 'COMPLETED'].includes(order.status),
        color: 'from-purple-400 to-indigo-400',
        icon: <Package className="w-4 h-4" />
      },
      { 
        status: 'SHIPPED', 
        label: 'Shipped', 
        date: order.updatedAt,
        completed: ['SHIPPED', 'RECEIVED', 'DELIVERED', 'COMPLETED'].includes(order.status),
        color: 'from-indigo-400 to-blue-400',
        icon: <Truck className="w-4 h-4" />
      },
      { 
        status: 'RECEIVED', 
        label: 'Order Received', 
        date: order.updatedAt,
        completed: ['RECEIVED', 'DELIVERED', 'COMPLETED'].includes(order.status),
        color: 'from-green-400 to-emerald-400',
        icon: <HandHeart className="w-4 h-4" />
      },
      { 
        status: 'DELIVERED', 
        label: 'Delivered', 
        date: order.updatedAt,
        completed: ['DELIVERED', 'COMPLETED'].includes(order.status),
        color: 'from-emerald-400 to-green-400',
        icon: <Award className="w-4 h-4" />
      }
    ];

    return timeline.filter(item => 
      order.status === item.status || 
      (order.status === 'COMPLETED' && (item.status === 'RECEIVED' || item.status === 'DELIVERED')) ||
      (order.status === 'CANCELLED' && item.status === 'PENDING')
    );
  };

  const getPaymentStatusColor = (status: string) => {
    switch (status) {
      case "PAID":
        return "bg-gradient-to-r from-emerald-500 to-green-500 text-white";
      case "PENDING":
        return "bg-gradient-to-r from-amber-500 to-orange-500 text-white";
      case "FAILED":
        return "bg-gradient-to-r from-red-500 to-pink-500 text-white";
      default:
        return "bg-gradient-to-r from-gray-500 to-slate-500 text-white";
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const canLeaveReview = order?.status === 'DELIVERED' || order?.status === 'COMPLETED';
  const canContactSeller = order?.status !== 'CANCELLED';
  const canDownloadInvoice = order?.payment?.status === 'PAID';
  const canConfirmReceipt = order?.status === 'DELIVERED';
  const isOrderReceived = order?.status === 'RECEIVED' || order?.status === 'DELIVERED' || order?.status === 'COMPLETED';

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 py-8">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex items-center justify-center h-64">
            <div className="text-center bg-white/80 backdrop-blur-sm rounded-3xl p-12 shadow-2xl border border-white/20">
              <div className="relative">
                <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-6"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <ShoppingBag className="w-6 h-6 text-blue-600 animate-pulse" />
                </div>
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Loading Your Order</h3>
              <p className="text-gray-600">Getting all the details ready...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-red-50 to-pink-50 py-8">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center py-20">
            <div className="bg-white/80 backdrop-blur-sm rounded-3xl p-16 shadow-2xl border border-red-200 max-w-md mx-auto">
              <div className="w-20 h-20 bg-gradient-to-br from-red-400 to-pink-400 rounded-full flex items-center justify-center mx-auto mb-6">
                <AlertCircle className="w-10 h-10 text-white" />
              </div>
              <h1 className="text-3xl font-bold text-gray-900 mb-4">Order Not Found</h1>
              <p className="text-gray-600 mb-8">{error || `Order ${orderId} could not be found`}</p>
              <Link href="/orders">
                <Button className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white px-8 py-3 rounded-xl font-semibold shadow-lg transform hover:scale-105 transition-all duration-200">
                  <ArrowRight className="w-4 h-4 mr-2" />
                  Back to Orders
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <AuthGuard>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 py-8">
        <div className="max-w-6xl mx-auto px-4">
          
          {/* Enhanced Header */}
          <div className="mb-8">
            <div className="bg-white/80 backdrop-blur-sm rounded-3xl p-8 shadow-2xl border border-white/20">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center">
                    <Receipt className="w-8 h-8 text-white" />
                  </div>
                  <div>
                    <h1 className="text-3xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                      Order #{order.id}
                    </h1>
                    <p className="text-gray-600 mt-1 flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      Placed on {new Date(order.createdAt).toLocaleDateString('en-US', { 
                        weekday: 'long', 
                        year: 'numeric', 
                        month: 'long', 
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <Badge className={`${getStatusColor(order.status)} px-6 py-3 text-sm font-bold border-2 shadow-lg`}>
                    {getStatusIcon(order.status)}
                    <span className="ml-2">{order.status}</span>
                  </Badge>
                  <Link href="/orders">
                    <Button variant="outline" className="border-2 border-gray-200 hover:border-gray-300 rounded-xl px-6 py-2 font-semibold">
                      <ArrowRight className="w-4 h-4 mr-2" />
                      Back to Orders
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Error Alert */}
          {error && (
            <div className="mb-8 p-6 bg-gradient-to-r from-red-50 to-pink-50 border-2 border-red-200 rounded-3xl shadow-2xl">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-pink-600 rounded-xl flex items-center justify-center">
                  <AlertCircle className="h-6 w-6 text-white" />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-bold text-red-800 mb-1">Error</h3>
                  <p className="text-red-700">{error}</p>
                </div>
                <Button 
                  variant="ghost" 
                  onClick={() => setError(null)}
                  className="text-red-600 hover:text-red-800"
                >
                  ×
                </Button>
              </div>
            </div>
          )}

          {/* Enhanced Payment Success Alert */}
          {paymentSuccess && (
            <div className="mb-8 p-8 bg-gradient-to-r from-emerald-50 to-green-50 border-2 border-emerald-200 rounded-3xl shadow-2xl">
              <div className="flex items-center space-x-4">
                <div className="w-16 h-16 bg-gradient-to-br from-emerald-500 to-green-600 rounded-2xl flex items-center justify-center">
                  <CheckCircle className="h-8 w-8 text-white" />
                </div>
                <div className="flex-1">
                  <h3 className="text-2xl font-bold text-emerald-800 mb-2">
                    🎉 Payment Successful!
                  </h3>
                  <p className="text-emerald-700 text-lg">Thank you for your purchase. Your order is confirmed and being processed.</p>
                  {sessionId && (
                    <div className="mt-4 p-4 bg-white/60 rounded-2xl border border-emerald-200">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-emerald-800">Transaction ID:</span>
                        <div className="flex items-center gap-2">
                          <code className="text-sm font-mono bg-white/80 px-3 py-1 rounded-lg">{sessionId}</code>
                          <Button 
                            size="sm" 
                            variant="ghost" 
                            className="text-emerald-600 hover:text-emerald-800"
                            onClick={() => copyToClipboard(sessionId)}
                          >
                            <Copy className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Order Confirmation Alert for Shipped Orders */}
          {canConfirmReceipt && (
            <div className="mb-8 p-8 bg-gradient-to-r from-blue-50 to-cyan-50 border-2 border-blue-200 rounded-3xl shadow-2xl">
              <div className="flex items-center space-x-4">
                <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-2xl flex items-center justify-center">
                  <HandHeart className="h-8 w-8 text-white" />
                </div>
                <div className="flex-1">
                  <h3 className="text-2xl font-bold text-blue-800 mb-2">
                    📦 Order Has Been Shipped!
                  </h3>
                  <p className="text-blue-700 text-lg mb-4">Your order is on its way. Please confirm receipt once you receive your items.</p>
                  <Button 
                    onClick={handleConfirmOrderReceived}
                    disabled={confirmingOrder}
                    className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white px-8 py-3 rounded-xl font-bold shadow-lg transform hover:scale-105 transition-all duration-200"
                  >
                    {confirmingOrder ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Confirming...
                      </>
                    ) : (
                      <>
                        <CheckSquare className="w-4 h-4 mr-2" />
                        I Received My Order
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-8">
              
              {/* Enhanced Order Timeline */}
              <Card className="bg-white/80 backdrop-blur-sm border-2 border-white/20 shadow-2xl rounded-3xl overflow-hidden">
                <CardHeader className="bg-gradient-to-r from-indigo-50 to-purple-50 border-b border-indigo-100">
                  <CardTitle className="flex items-center gap-3 text-xl font-bold text-gray-900">
                    <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center">
                      <Zap className="w-5 h-5 text-white" />
                    </div>
                    Order Progress
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-8">
                  <div className="space-y-6">
                    {getOrderTimeline().map((item, index) => (
                      <div key={item.status} className="flex items-center gap-6">
                        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg ${
                          item.completed 
                            ? `bg-gradient-to-br ${item.color} text-white` 
                            : 'bg-gradient-to-br from-gray-100 to-gray-200 text-gray-400'
                        }`}>
                          {item.icon}
                        </div>
                        <div className="flex-1">
                          <p className={`font-bold text-lg ${item.completed ? 'text-gray-900' : 'text-gray-500'}`}>
                            {item.label}
                          </p>
                          <p className="text-sm text-gray-500 flex items-center gap-1 mt-1">
                            <Calendar className="w-3 h-3" />
                            {new Date(item.date).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </p>
                        </div>
                        {item.completed && (
                          <div className="w-8 h-8 bg-gradient-to-br from-emerald-400 to-green-500 rounded-full flex items-center justify-center">
                            <CheckCircle className="w-4 h-4 text-white" />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Enhanced Order Items */}
              <Card className="bg-white/80 backdrop-blur-sm border-2 border-white/20 shadow-2xl rounded-3xl overflow-hidden">
                <CardHeader className="bg-gradient-to-r from-blue-50 to-cyan-50 border-b border-blue-100">
                  <CardTitle className="flex items-center gap-3 text-xl font-bold text-gray-900">
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-xl flex items-center justify-center">
                      <Package className="w-5 h-5 text-white" />
                    </div>
                    Items Ordered
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-8">
                  <div className="space-y-6">
                    {order.items.map((item) => (
                      <div key={item.id} className="flex items-center gap-6 p-6 bg-gradient-to-r from-gray-50 to-blue-50 rounded-2xl border border-gray-200 shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-[1.02]">
                        <img
                          src={item.product.imageUrl || "/placeholder.jpg"}
                          className="w-24 h-24 object-cover rounded-2xl shadow-lg border-2 border-white"
                          alt={item.product.title}
                        />
                        <div className="flex-1">
                          <Link 
                            href={`/products/${item.product.id}`}
                            className="font-bold text-xl text-gray-900 hover:text-blue-600 transition-colors duration-200 flex items-center gap-2"
                          >
                            {item.product.title}
                            <ExternalLink className="w-4 h-4" />
                          </Link>
                          <div className="flex items-center gap-4 mt-3 text-gray-600">
                            <span className="flex items-center gap-1 font-semibold">
                              <Package className="w-4 h-4" />
                              Qty: {item.quantity}
                            </span>
                            <span className="flex items-center gap-1 font-semibold">
                              <DollarSign className="w-4 h-4" />
                              ฿{item.price.toFixed(2)} each
                            </span>
                          </div>
                          <div className="mt-3 flex items-center gap-2">
                            <User className="w-4 h-4 text-gray-500" />
                            <span className="text-sm font-semibold text-gray-700">
                              Sold by: {item.product.seller?.name || 'Unknown Seller'}
                            </span>
                            {item.product.seller && (
                              <div className="flex items-center gap-1 ml-2 px-3 py-1 bg-green-100 text-green-800 rounded-full text-xs font-semibold">
                                <CheckCircle className="w-3 h-3" />
                                Verified
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-2xl bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                            ฿{(item.price * item.quantity).toFixed(2)}
                          </p>
                          <div className="flex items-center gap-1 mt-2 text-sm text-gray-500">
                            <Heart className="w-4 h-4" />
                            <span>Favorite</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Enhanced Shipping Address */}
              {order.shippingAddress && (
                <Card className="bg-white/80 backdrop-blur-sm border-2 border-white/20 shadow-2xl rounded-3xl overflow-hidden">
                  <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50 border-b border-green-100">
                    <CardTitle className="flex items-center gap-3 text-xl font-bold text-gray-900">
                      <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl flex items-center justify-center">
                        <MapIcon className="w-5 h-5 text-white" />
                      </div>
                      Shipping Address
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-8">
                    <div className="bg-gradient-to-r from-blue-50 to-cyan-50 p-6 rounded-2xl border border-blue-200 shadow-lg">
                      <div className="flex items-start gap-4">
                        <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-xl flex items-center justify-center">
                          <MapPin className="w-6 h-6 text-white" />
                        </div>
                        <div className="flex-1">
                          <p className="text-gray-800 text-lg leading-relaxed whitespace-pre-line font-medium">{order.shippingAddress}</p>
                          {order.deliveryInstructions && (
                            <div className="mt-4 p-4 bg-white/60 rounded-xl border border-blue-200">
                              <p className="text-sm text-gray-600 flex items-center gap-2 font-semibold">
                                <MessageSquare className="w-4 h-4" />
                                <strong>Delivery Instructions:</strong>
                              </p>
                              <p className="text-gray-700 mt-1 font-medium">{order.deliveryInstructions}</p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Enhanced Sidebar */}
            <div className="space-y-8">
              
              {/* Enhanced Payment Information */}
              <Card className="bg-white/80 backdrop-blur-sm border-2 border-white/20 shadow-2xl rounded-3xl overflow-hidden">
                <CardHeader className="bg-gradient-to-r from-emerald-50 to-green-50 border-b border-emerald-100">
                  <CardTitle className="flex items-center gap-3 text-xl font-bold text-gray-900">
                    <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-green-600 rounded-xl flex items-center justify-center">
                      <Wallet className="w-5 h-5 text-white" />
                    </div>
                    Payment Details
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-8">
                  {order.payment ? (
                    <div className="space-y-6">
                      <div className="flex items-center justify-between">
                        <span className="text-gray-600 font-semibold flex items-center gap-2">
                          <CreditCard className="w-4 h-4" />
                          Status
                        </span>
                        <Badge className={`${getPaymentStatusColor(order.payment.status)} px-4 py-2 font-bold shadow-lg`}>
                          {order.payment.status}
                        </Badge>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <span className="text-gray-600 font-semibold flex items-center gap-2">
                          <Zap className="w-4 h-4" />
                          Method
                        </span>
                        <span className="font-bold text-lg bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                          {order.payment.method}
                        </span>
                      </div>
                      
                      {order.payment.transactionId && (
                        <div className="flex items-center justify-between">
                          <span className="text-gray-600 font-semibold flex items-center gap-2">
                            <Receipt className="w-4 h-4" />
                            Transaction ID
                          </span>
                          <div className="flex items-center gap-2">
                            <code className="text-sm font-mono bg-gray-100 px-3 py-1 rounded-lg border">{order.payment.transactionId}</code>
                            <Button 
                              size="sm" 
                              variant="ghost" 
                              className="text-gray-500 hover:text-gray-700"
                              onClick={() => copyToClipboard(order.payment?.transactionId || '')}
                            >
                              <Copy className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>
                      )}
                      
                      {order.payment.paidAt && (
                        <div className="flex items-center justify-between">
                          <span className="text-gray-600 font-semibold flex items-center gap-2">
                            <Calendar className="w-4 h-4" />
                            Paid On
                          </span>
                          <span className="font-semibold text-gray-900">
                            {new Date(order.payment.paidAt).toLocaleDateString()}
                          </span>
                        </div>
                      )}

                      {order.payment.status === 'REFUNDED' && (
                        <div className="bg-gradient-to-r from-red-50 to-pink-50 p-4 rounded-2xl border border-red-200">
                          <p className="text-sm text-red-800 font-bold flex items-center gap-2">
                            <AlertCircle className="w-4 h-4" />
                            <strong>Refunded:</strong> ฿{order.payment.refundAmount?.toFixed(2)}
                          </p>
                          {order.payment.refundedAt && (
                            <p className="text-xs text-red-600 mt-2 flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {new Date(order.payment.refundedAt).toLocaleDateString()}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <div className="w-16 h-16 bg-gradient-to-br from-amber-400 to-orange-500 rounded-2xl flex items-center justify-center mx-auto mb-4">
                        <AlertCircle className="w-8 h-8 text-white" />
                      </div>
                      <p className="text-gray-600 font-semibold">No payment information available</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Enhanced Order Summary */}
              <Card className="bg-white/80 backdrop-blur-sm border-2 border-white/20 shadow-2xl rounded-3xl overflow-hidden">
                <CardHeader className="bg-gradient-to-r from-purple-50 to-pink-50 border-b border-purple-100">
                  <CardTitle className="flex items-center gap-3 text-xl font-bold text-gray-900">
                    <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl flex items-center justify-center">
                      <DollarSign className="w-5 h-5 text-white" />
                    </div>
                    Order Summary
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-8">
                  <div className="space-y-4">
                    <div className="flex justify-between items-center py-2 border-b border-gray-100">
                      <span className="text-gray-600 font-semibold flex items-center gap-2">
                        <ShoppingBag className="w-4 h-4" />
                        Subtotal
                      </span>
                      <span className="font-bold text-lg">฿{order.subtotal?.toFixed(2) || order.totalAmount.toFixed(2)}</span>
                    </div>
                    {order.shippingFee > 0 && (
                      <div className="flex justify-between items-center py-2 border-b border-gray-100">
                        <span className="text-gray-600 font-semibold flex items-center gap-2">
                          <Truck className="w-4 h-4" />
                          Shipping
                        </span>
                        <span className="font-bold text-lg">฿{order.shippingFee.toFixed(2)}</span>
                      </div>
                    )}
                    {order.taxAmount > 0 && (
                      <div className="flex justify-between items-center py-2 border-b border-gray-100">
                        <span className="text-gray-600 font-semibold flex items-center gap-2">
                          <Receipt className="w-4 h-4" />
                          Tax
                        </span>
                        <span className="font-bold text-lg">฿{order.taxAmount.toFixed(2)}</span>
                      </div>
                    )}
                    <hr className="my-4 border-2 border-gray-200" />
                    <div className="flex justify-between items-center">
                      <span className="text-xl font-bold text-gray-900 flex items-center gap-2">
                        <TrendingUp className="w-5 h-5 text-green-600" />
                        Total
                      </span>
                      <span className="text-2xl font-black bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                        ฿{order.totalAmount.toFixed(2)}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Enhanced Seller Information */}
              {order.items.length > 0 && order.items[0].product?.seller && (
                <Card className="bg-white/80 backdrop-blur-sm border-2 border-white/20 shadow-2xl rounded-3xl overflow-hidden">
                  <CardHeader className="bg-gradient-to-r from-indigo-50 to-purple-50 border-b border-indigo-100">
                    <CardTitle className="flex items-center gap-3 text-xl font-bold text-gray-900">
                      <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center">
                        <User className="w-5 h-5 text-white" />
                      </div>
                      Seller Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-8">
                    <div className="text-center">
                      <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-4">
                        <User className="w-8 h-8 text-white" />
                      </div>
                      <p className="font-bold text-xl text-gray-900 mb-2">{order.items[0].product?.seller?.name || 'Unknown Seller'}</p>
                      <p className="text-sm text-gray-600 flex items-center justify-center gap-2 mb-6">
                        <Mail className="w-4 h-4" />
                        {order.items[0].product?.seller?.email || 'N/A'}
                      </p>
                      
                      {canContactSeller && (
                        <div className="space-y-3">
                          <Button className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold py-3 rounded-xl shadow-lg transform hover:scale-105 transition-all duration-200">
                            <MessageCircle className="w-4 h-4 mr-2" />
                            Contact Seller
                          </Button>
                          <div className="flex items-center justify-center gap-4 text-sm text-gray-500">
                            <div className="flex items-center gap-1">
                              <Star className="w-4 h-4 text-yellow-400 fill-current" />
                              <span>4.8 (23)</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Eye className="w-4 h-4" />
                              <span>156 sales</span>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Enhanced Action Buttons */}
              <Card className="bg-white/80 backdrop-blur-sm border-2 border-white/20 shadow-2xl rounded-3xl overflow-hidden">
                <CardHeader className="bg-gradient-to-r from-rose-50 to-pink-50 border-b border-rose-100">
                  <CardTitle className="flex items-center gap-3 text-xl font-bold text-gray-900">
                    <div className="w-10 h-10 bg-gradient-to-br from-rose-500 to-pink-600 rounded-xl flex items-center justify-center">
                      <Zap className="w-5 h-5 text-white" />
                    </div>
                    Quick Actions
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-8">
                  <div className="space-y-4">
                    {canDownloadInvoice && (
                      <Button variant="outline" className="w-full border-2 border-gray-200 hover:border-blue-300 hover:bg-blue-50 font-semibold py-3 rounded-xl transition-all duration-200 group">
                        <Download className="w-4 h-4 mr-2 group-hover:animate-bounce" />
                        Download Invoice
                      </Button>
                    )}
                    
                    {canLeaveReview && (
                      <Button className="w-full bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600 text-white font-semibold py-3 rounded-xl shadow-lg transform hover:scale-105 transition-all duration-200">
                        <Star className="w-4 h-4 mr-2 fill-current" />
                        Leave Review
                      </Button>
                    )}
                    
                    {order.status === 'DELIVERED' && (
                      <Button variant="outline" className="w-full border-2 border-red-200 hover:border-red-300 hover:bg-red-50 text-red-700 font-semibold py-3 rounded-xl transition-all duration-200">
                        <Shield className="w-4 h-4 mr-2" />
                        Report Issue
                      </Button>
                    )}
                    
                    <Link href="/products" className="block">
                      <Button variant="outline" className="w-full border-2 border-gray-200 hover:border-gray-300 hover:bg-gray-50 font-semibold py-3 rounded-xl transition-all duration-200 group">
                        <ExternalLink className="w-4 h-4 mr-2 group-hover:animate-pulse" />
                        Continue Shopping
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>

              {/* Enhanced Help & Support */}
              <Card className="bg-white/80 backdrop-blur-sm border-2 border-white/20 shadow-2xl rounded-3xl overflow-hidden">
                <CardHeader className="bg-gradient-to-r from-slate-50 to-gray-50 border-b border-slate-100">
                  <CardTitle className="flex items-center gap-3 text-xl font-bold text-gray-900">
                    <div className="w-10 h-10 bg-gradient-to-br from-slate-500 to-gray-600 rounded-xl flex items-center justify-center">
                      <Bell className="w-5 h-5 text-white" />
                    </div>
                    Need Help?
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-8">
                  <div className="space-y-3">
                    <Button variant="ghost" className="w-full justify-start hover:bg-blue-50 hover:text-blue-700 font-semibold py-3 rounded-xl transition-all duration-200 group">
                      <PhoneCall className="w-4 h-4 mr-3 group-hover:animate-pulse" />
                      Contact Support
                    </Button>
                    <Button variant="ghost" className="w-full justify-start hover:bg-green-50 hover:text-green-700 font-semibold py-3 rounded-xl transition-all duration-200 group">
                      <MessageSquare className="w-4 h-4 mr-3 group-hover:animate-bounce" />
                      Live Chat
                    </Button>
                    <Button variant="ghost" className="w-full justify-start hover:bg-purple-50 hover:text-purple-700 font-semibold py-3 rounded-xl transition-all duration-200 group">
                      <CalendarDays className="w-4 h-4 mr-3 group-hover:animate-pulse" />
                      Schedule Call
                    </Button>
                  </div>
                  
                  <div className="mt-6 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl border border-blue-200">
                    <div className="flex items-center gap-3 mb-2">
                      <Gift className="w-5 h-5 text-blue-600" />
                      <span className="font-bold text-blue-800">Pro Tip</span>
                    </div>
                    <p className="text-sm text-blue-700">
                      {canConfirmReceipt 
                        ? "Confirm receipt when you get your items to complete the transaction and release payment to the seller."
                        : "Track your order in real-time and get instant notifications about shipping updates."
                      }
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </AuthGuard>
  );
}