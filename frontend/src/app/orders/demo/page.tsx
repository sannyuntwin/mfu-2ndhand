'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

// Mock data to demonstrate the order details functionality
const mockOrders = [
  {
    id: 10,
    totalAmount: 100,
    status: 'PENDING',
    createdAt: '2025-12-09T19:14:17.935Z',
    items: [
      {
        id: 10,
        quantity: 1,
        price: 100,
        product: {
          id: 1,
          title: 'Product 1',
          price: 100,
          imageUrl: '/placeholder.jpg'
        }
      }
    ]
  },
  {
    id: 11,
    totalAmount: 250,
    status: 'CONFIRMED',
    createdAt: '2025-12-08T10:30:00.000Z',
    items: [
      {
        id: 11,
        quantity: 2,
        price: 125,
        product: {
          id: 2,
          title: 'Product 2',
          price: 125,
          imageUrl: '/placeholder.jpg'
        }
      }
    ]
  }
];

interface OrderItem {
  id: number;
  quantity: number;
  price: number;
  product: {
    id: number;
    title: string;
    price: number;
    imageUrl?: string;
  };
}

interface Order {
  id: number;
  totalAmount: number;
  status: string;
  createdAt: string;
  items: OrderItem[];
}

export default function DemoOrdersPage() {
  const [orders] = useState<Order[]>(mockOrders);

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'confirmed':
        return 'bg-blue-100 text-blue-800';
      case 'shipped':
        return 'bg-purple-100 text-purple-800';
      case 'delivered':
        return 'bg-green-100 text-green-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">My Orders (Demo)</h1>
          <p className="text-gray-600">
            This is a demo page showing how order details navigation works. 
            <Link href="/orders" className="text-blue-600 hover:underline ml-1">
              Go to real orders page
            </Link>
          </p>
        </div>

        <div className="space-y-6">
          {orders.map((order) => (
            <Card key={order.id}>
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-semibold">Order #{order.id}</h3>
                    <p className="text-sm text-gray-600">
                      Placed on {new Date(order.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="text-right">
                    <Badge className={getStatusColor(order.status)}>
                      {order.status.toUpperCase()}
                    </Badge>
                    <p className="text-lg font-bold mt-2">฿{order.totalAmount.toFixed(2)}</p>
                  </div>
                </div>

                <div className="space-y-4">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex items-center space-x-4">
                      <div className="w-16 h-16 bg-gray-100 rounded-lg overflow-hidden">
                        <img
                          src={item.product.imageUrl || "/placeholder.jpg"}
                          alt={item.product.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-medium">{item.product.title}</h4>
                        <p className="text-sm text-gray-600">Qty: {item.quantity}</p>
                      </div>
                      <p className="font-medium">
                        ฿{(item.price * item.quantity).toFixed(2)}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-6 pt-4 border-t">
                  <Link href={`/orders/${order.id}`}>
                    <Button variant="outline" className="w-full">
                      View Order Details
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="mt-8 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <h3 className="font-semibold text-blue-800 mb-2">Navigation Test</h3>
          <p className="text-blue-700 text-sm">
            Click the "View Order Details" buttons above to test the navigation to individual order pages.
            The navigation should work and take you to <code className="bg-blue-100 px-1 rounded">/orders/10</code> or <code className="bg-blue-100 px-1 rounded">/orders/11</code>.
          </p>
        </div>
      </div>
    </div>
  );
}