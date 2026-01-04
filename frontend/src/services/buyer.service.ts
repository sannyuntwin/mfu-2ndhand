import { api } from "./api";

export const buyerService = {
  getProfile: () => api.get("/buyer/me"),
  updateProfile: (data: any) => api.put("/buyer/me", data),

  getMyOrders: () => api.get("/buyer/orders"),
  getMyOrder: (id: number) => api.get(`/buyer/orders/${id}`),
  cancelOrder: (id: number) => api.put(`/buyer/orders/${id}/cancel`, {}),

  // ADDRESS MANAGEMENT
  getAddresses: () => api.get("/buyer/addresses"),
  createAddress: (data: any) => api.post("/buyer/addresses", data),
  updateAddress: (id: number, data: any) => api.put(`/buyer/addresses/${id}`, data),
  deleteAddress: (id: number) => api.delete(`/buyer/addresses/${id}`),

  // ORDER CHECKOUT
  createOrder: (data: any) => api.post("/buyer/orders", data),
  createOrderFromCart: (data: { cartId: number; shippingData?: any }) => 
    api.post("/buyer/orders/from-cart", data),
};
