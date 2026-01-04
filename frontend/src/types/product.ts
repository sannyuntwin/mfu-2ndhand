export interface Product {
  id: number
  title: string
  description: string
  price: number
  createdAt: string
  categoryId?: number
  imageUrl?: string
  sellerId: number
  isActive: boolean
  isApproved: boolean
  brand?: string
  condition?: string
  tags?: string
  updatedAt: string
  views: number
  stock: number
  seller: {
    id: number
    name: string
  }
  category?: {
    id: number
    name: string
  }
  images?: {
    id: number
    url: string
  }[]
}