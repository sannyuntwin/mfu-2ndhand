'use client';

import { useEffect, useState } from 'react';
import { notFound } from "next/navigation";
import AuthGuard from "@/components/common/auth-guard";
import OrderDetailsClient from "./client";
import { useCart } from '@/context/cart.context';

export default function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ success?: string; session_id?: string }>;
}) {
  const [resolvedParams, setResolvedParams] = useState<{ id: string } | null>(null);
  const [resolvedSearchParams, setResolvedSearchParams] = useState<{ success?: string; session_id?: string } | null>(null);
  const { refreshCart } = useCart();

  useEffect(() => {
    // Unwrap both params and searchParams Promises
    Promise.all([params, searchParams]).then(([p, sp]) => {
      setResolvedParams(p);
      setResolvedSearchParams(sp);
    });
  }, [params, searchParams]);

  // Refresh cart when payment is successful
  useEffect(() => {
    const paymentSuccess = resolvedSearchParams?.success === "true";
    if (paymentSuccess && resolvedParams) {
      refreshCart().catch(console.error);
    }
  }, [resolvedSearchParams?.success, resolvedParams, refreshCart]);

  if (!resolvedParams?.id || !resolvedSearchParams) {
    return (
      <div className="min-h-screen bg-gray-50 py-8 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-gray-900 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!resolvedParams.id) notFound();

  return (
    <AuthGuard requireAuth={true}>
      <OrderDetailsClient orderId={resolvedParams.id} searchParams={resolvedSearchParams} />
    </AuthGuard>
  );
}
