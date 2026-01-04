'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useCart } from '@/context/cart.context';
import { shippingService } from '@/services/shipping.service';
import { 
  ShoppingCart, 
  Plus, 
  Minus, 
  Trash2, 
  Heart, 
  ArrowLeft, 
  Shield, 
  Truck, 
  Clock,
  Gift,
  Star,
  MapPin,
  Building2,
  Check,
  Loader2
} from 'lucide-react';

export const dynamic = 'force-dynamic';

// Types for shipping options
interface ShippingOption {
  method: 'PICKUP' | 'DELIVERY';
  cost: number;
  estimatedDays: number;
  instructions?: string;
  available: boolean;
  locations?: ShippingLocation[];
}

interface ShippingLocation {
  id: string;
  name: string;
  address: string;
  instructions?: string;
  operatingHours?: string;
  contactPhone?: string;
}

interface ShippingCalculation {
  totalCost: number;
  options: ShippingOption[];
  freeShippingEligible: boolean;
  discountApplied: number;
}

export default function CartPage() {
  const router = useRouter();
  const { cart, updateQuantity, removeFromCart, clearCart, getTotal, loading, error } = useCart();
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [selectedShippingMethod, setSelectedShippingMethod] = useState<'MFU' | 'PICKUP' | 'HOME'>('HOME');
  const [buyerAddress, setBuyerAddress] = useState('');
  const [buyerProvince, setBuyerProvince] = useState('');
  const [shippingCalculation, setShippingCalculation] = useState<ShippingCalculation | null>(null);
  const [isCalculatingShipping, setIsCalculatingShipping] = useState(false);
  const [pickupLocations, setPickupLocations] = useState<{[key: number]: ShippingLocation[]}>({});
  const [showAddressForm, setShowAddressForm] = useState(false);

  // Calculate shipping when cart changes or address changes
  useEffect(() => {
    if (cart && cart.items.length > 0) {
      calculateShippingOptions();
    }
  }, [cart, buyerAddress, buyerProvince]);

  const calculateShippingOptions = async () => {
    if (!cart || cart.items.length === 0) return;
    
    setIsCalculatingShipping(true);
    try {
      // Prepare request data
      const requestData = {
        buyerAddress: buyerAddress || 'Default Address',
        buyerProvince: buyerProvince || 'Bangkok',
        items: cart.items.map(item => ({
          productId: item.product.id,
          quantity: item.quantity,
          sellerId: item.product.sellerId
        }))
      };

      // Call shipping calculation using service
      const calculation = await shippingService.calculateShipping(requestData);
      setShippingCalculation(calculation);
      
      // Load pickup locations for each seller (kept for potential future use)
      const uniqueSellerIds = [...new Set(cart.items.map(item => item.product.sellerId))];
      await loadPickupLocations(uniqueSellerIds);
    } catch (error) {
      console.error('Error calculating shipping:', error);
    } finally {
      setIsCalculatingShipping(false);
    }
  };

  const loadPickupLocations = async (sellerIds: number[]) => {
    const locations: {[key: number]: ShippingLocation[]} = {};
    
    for (const sellerId of sellerIds) {
      try {
        const sellerLocations = await shippingService.getPickupLocations(sellerId);
        locations[sellerId] = sellerLocations;
      } catch (error) {
        console.error(`Error loading pickup locations for seller ${sellerId}:`, error);
      }
    }
    
    setPickupLocations(locations);
  };

  const handleCheckout = () => {
    setIsCheckingOut(true);
    
    // Map shipping method to delivery option for checkout form
    const deliveryOptionMap = {
      'MFU': 'university',
      'PICKUP': 'seller-pickup',
      'HOME': 'buyer-address'
    };
    
    const deliveryOption = deliveryOptionMap[selectedShippingMethod];
    
    // Store both the shipping method and delivery option
    localStorage.setItem('selectedShippingMethod', selectedShippingMethod);
    sessionStorage.setItem('selectedDeliveryOption', deliveryOption);
    
    router.push('/checkout');
  };

  const isMaeFahLuangUniversity = () => {
    const universityProvinces = ['เชียงราย', 'Chiang Rai', 'จังหวัดเชียงราย', 'Chiang Rai Province'];
    return universityProvinces.some(province => 
      buyerProvince.toLowerCase().includes(province.toLowerCase())
    );
  };

  const shouldShowMFUOption = () => {
    return isMaeFahLuangUniversity() || selectedShippingMethod === 'MFU';
  };

  const getCurrentShippingCost = () => {
    switch (selectedShippingMethod) {
      case 'MFU':
        return 0; // Free for Mae Fah Luang University
      case 'PICKUP':
        return 0; // Free pickup
      case 'HOME':
        return 50; // ฿50 delivery fee
      default:
        return 50;
    }
  };

  const getCurrentTotal = () => {
    const subtotal = getTotal();
    // const tax = subtotal * 0.08;
    const shipping = getCurrentShippingCost();
    return subtotal + shipping;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-600">Loading your cart...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center py-12 bg-white rounded-3xl border border-gray-200">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Shield className="w-8 h-8 text-red-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Error Loading Cart</h2>
            <p className="text-gray-600 mb-6">{error}</p>
            <Button onClick={() => window.location.reload()} className="btn-primary">
              Try Again
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center py-20 bg-white rounded-3xl border border-gray-200">
            <div className="w-32 h-32 mx-auto mb-8 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full flex items-center justify-center">
              <ShoppingCart className="w-16 h-16 text-gray-400" />
            </div>
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Your cart is empty</h2>
            <p className="text-xl text-gray-600 mb-8 max-w-md mx-auto">
              Looks like you haven't added anything to your cart yet. Start exploring our amazing products!
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/products">
                <Button className="btn-primary px-8 py-3">
                  Start Shopping
                </Button>
              </Link>
              <Link href="/">
                <Button variant="outline" className="px-8 py-3">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back to Home
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const subtotal = getTotal();
  // const tax = subtotal * 0.08;
  const shipping = getCurrentShippingCost();
  const total = getCurrentTotal();

  // Get all pickup locations from all sellers (kept for potential future use)
  const allPickupLocations = Object.values(pickupLocations).flat();

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-4">
            <Link href="/products" className="p-2 text-gray-600 hover:text-primary-600 hover:bg-white rounded-xl transition-all duration-200">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <h1 className="text-3xl font-bold text-gray-900">Shopping Cart</h1>
          </div>
          <p className="text-gray-600">{cart.items.length} item(s) in your cart</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Cart Items */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Mae Fah Luang University Special Banner */}
            {shouldShowMFUOption() && (
              <div className="bg-gradient-to-r from-blue-500 to-blue-600 text-white p-4 rounded-2xl">
                <div className="flex items-center gap-3">
                  <Building2 className="w-6 h-6" />
                  <div>
                    <p className="font-semibold">🎓 Free Delivery for Mae Fah Luang University!</p>
                    <p className="text-sm opacity-90">Special free delivery for university students and staff</p>
                  </div>
                </div>
              </div>
            )}

            <Card className="border-0 shadow-lg">
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xl">Cart Items</CardTitle>
                  <Button 
                    variant="ghost" 
                    onClick={clearCart}
                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Clear All
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {cart.items.map((item) => (
                  <div key={item.id} className="group flex items-center gap-6 p-4 bg-gray-50 rounded-2xl hover:bg-gray-100 transition-all duration-200">
                    
                    {/* Product Image */}
                    <Link href={`/products/${item.product.id}`} className="flex-shrink-0">
                      <div className="w-24 h-24 bg-white rounded-xl overflow-hidden border border-gray-200 group-hover:shadow-md transition-shadow duration-200">
                        <Image
                          src={item.product.imageUrl || "/placeholder.jpg"}
                          alt={item.product.title}
                          width={96}
                          height={96}
                          className="object-cover w-full h-full"
                        />
                      </div>
                    </Link>

                    {/* Product Details */}
                    <div className="flex-1 min-w-0">
                      <Link 
                        href={`/products/${item.product.id}`}
                        className="block group-hover:text-primary-600 transition-colors duration-200"
                      >
                        <h3 className="font-semibold text-lg text-gray-900 line-clamp-2 mb-1">
                          {item.product.title}
                        </h3>
                      </Link>
                      <p className="text-gray-600 text-sm mb-2">
                        In stock • Quality guaranteed
                      </p>
                      <div className="flex items-center gap-4 text-sm">
                        <span className="text-lg font-bold text-primary-600">
                          ฿{item.product.price.toFixed(2)}
                        </span>
                        <div className="flex items-center gap-1 text-yellow-500">
                          <Star className="w-4 h-4 fill-current" />
                          <span className="text-gray-600">4.8</span>
                        </div>
                      </div>
                    </div>

                    {/* Item Total */}
                    <div className="text-right min-w-0">
                      <p className="font-bold text-lg text-gray-900">
                        ฿{(item.product.price * item.quantity).toFixed(2)}
                      </p>
                      <p className="text-sm text-gray-500">
                        ฿{item.product.price.toFixed(2)} each
                      </p>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-col gap-2">
                      <button className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all duration-200">
                        <Heart className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => removeFromCart(item.product.id)}
                        className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all duration-200"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Recommended Products */}
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Gift className="w-5 h-5 text-primary-600" />
                  You might also like
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="flex gap-3 p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors duration-200 cursor-pointer">
                      <div className="w-16 h-16 bg-gray-200 rounded-lg"></div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium text-gray-900 line-clamp-2 text-sm mb-1">
                          Sample Product {i}
                        </h4>
                        <p className="text-primary-600 font-semibold">฿{(Math.random() * 100 + 10).toFixed(2)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <div className="sticky top-8 space-y-6">
              
              {/* Delivery Options */}
              <Card className="border-0 shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Truck className="w-5 h-5 text-primary-600" />
                    Delivery Options
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  
                  {/* Address Form Toggle */}
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-700">Delivery Address</span>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => setShowAddressForm(!showAddressForm)}
                      className="text-primary-600"
                    >
                      {showAddressForm ? 'Hide' : 'Edit'}
                    </Button>
                  </div>

                  {/* Address Form */}
                  {showAddressForm && (
                    <div className="space-y-3 p-3 bg-gray-50 rounded-lg">
                      <Input
                        placeholder="Province (e.g., Chiang Rai, Bangkok)"
                        value={buyerProvince}
                        onChange={(e) => setBuyerProvince(e.target.value)}
                        className="text-sm"
                      />
                      <Input
                        placeholder="Address details"
                        value={buyerAddress}
                        onChange={(e) => setBuyerAddress(e.target.value)}
                        className="text-sm"
                      />
                    </div>
                  )}

                  {/* Delivery Method Selection */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        id="mfu"
                        name="shippingMethod"
                        value="MFU"
                        checked={selectedShippingMethod === 'MFU'}
                        onChange={(e) => setSelectedShippingMethod(e.target.value as 'MFU')}
                        className="text-primary-600"
                      />
                      <label htmlFor="mfu" className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                        <Building2 className="w-4 h-4" />
                        Mae Fah Luang University (FREE)
                      </label>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        id="pickup"
                        name="shippingMethod"
                        value="PICKUP"
                        checked={selectedShippingMethod === 'PICKUP'}
                        onChange={(e) => setSelectedShippingMethod(e.target.value as 'PICKUP')}
                        className="text-primary-600"
                      />
                      <label htmlFor="pickup" className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                        <MapPin className="w-4 h-4" />
                        Pick Up from Seller (FREE)
                      </label>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        id="home"
                        name="shippingMethod"
                        value="HOME"
                        checked={selectedShippingMethod === 'HOME'}
                        onChange={(e) => setSelectedShippingMethod(e.target.value as 'HOME')}
                        className="text-primary-600"
                      />
                      <label htmlFor="home" className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                        <Truck className="w-4 h-4" />
                        Home Delivery (฿50)
                      </label>
                    </div>
                  </div>

                  {/* Pickup Information */}
                  {selectedShippingMethod === 'PICKUP' && (
                    <div className="p-3 bg-blue-50 rounded-lg">
                      <div className="text-sm">
                        <p className="font-medium text-blue-900">Pickup from Seller</p>
                        <p className="text-blue-700 mt-1">The seller will contact you to arrange pickup location and time.</p>
                        <p className="text-blue-600 mt-2 text-xs">Please ensure your contact information is up to date.</p>
                      </div>
                    </div>
                  )}

                  {/* University Information */}
                  {selectedShippingMethod === 'MFU' && (
                    <div className="p-3 bg-purple-50 rounded-lg">
                      <div className="text-sm">
                        <p className="font-medium text-purple-900">Mae Fah Luang University Delivery</p>
                        <p className="text-purple-700 mt-1">Free delivery to university campus. Only contact information required at checkout.</p>
                      </div>
                    </div>
                  )}

                  {/* Shipping Cost Display */}
                  {isCalculatingShipping ? (
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Calculating shipping...
                    </div>
                  ) : (
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">
                        {selectedShippingMethod === 'MFU' ? 'University Delivery' : 
                         selectedShippingMethod === 'PICKUP' ? 'Pickup Fee' : 'Home Delivery Fee'}
                      </span>
                      <span className={`font-bold ${shipping === 0 ? 'text-green-600' : 'text-gray-900'}`}>
                        {shipping === 0 ? 'FREE' : `฿${shipping.toFixed(2)}`}
                      </span>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Summary Card */}
              <Card className="border-0 shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Shield className="w-5 h-5 text-primary-600" />
                    Order Summary
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  
                  <div className="space-y-3">
                    <div className="flex justify-between text-gray-600">
                      <span>Subtotal ({cart.items.length} items)</span>
                      <span>฿{subtotal.toFixed(2)}</span>
                    </div>
                    {/* <div className="flex justify-between text-gray-600">
                      <span>Tax</span>
                      <span>฿{tax.toFixed(2)}</span>
                    </div> */}
                    <div className="flex justify-between text-gray-600">
                      <span>
                        {selectedShippingMethod === 'MFU' ? 'University Delivery' : 
                         selectedShippingMethod === 'PICKUP' ? 'Pickup from Seller' : 'Home Delivery'}
                      </span>
                      <span className={shipping === 0 ? 'text-green-600 font-medium' : ''}>
                        {shipping === 0 ? 'FREE' : `฿${shipping.toFixed(2)}`}
                      </span>
                    </div>
                  </div>

                  <div className="border-t pt-4">
                    <div className="flex justify-between items-center">
                      <span className="text-lg font-bold text-gray-900">Total</span>
                      <span className="text-2xl font-bold text-primary-600">
                        ฿{total.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  <Button
                    onClick={handleCheckout}
                    disabled={isCheckingOut}
                    className="w-full btn-primary py-4 text-lg"
                  >
                    {isCheckingOut ? (
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        Processing...
                      </div>
                    ) : (
                      'Proceed to Checkout'
                    )}
                  </Button>

                  <Link href="/products">
                    <Button variant="outline" className="w-full py-3">
                      Continue Shopping
                    </Button>
                  </Link>
                </CardContent>
              </Card>

              {/* Security Features */}
              <Card className="border-0 shadow-lg">
                <CardContent className="p-6">
                  <h3 className="font-semibold text-gray-900 mb-4">Why shop with us?</h3>
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                        <Shield className="w-4 h-4 text-green-600" />
                      </div>
                      <div>
                        <p className="font-medium text-sm">Secure Payment</p>
                        <p className="text-xs text-gray-500">SSL encrypted checkout</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                        <Truck className="w-4 h-4 text-blue-600" />
                      </div>
                      <div>
                        <p className="font-medium text-sm">Fast Delivery</p>
                        <p className="text-xs text-gray-500">2-5 business days</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                        <Clock className="w-4 h-4 text-purple-600" />
                      </div>
                      <div>
                        <p className="font-medium text-sm">24/7 Support</p>
                        <p className="text-xs text-gray-500">Always here to help</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
