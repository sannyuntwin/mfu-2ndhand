'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { sellerService } from '@/services/seller.service';
import { categoryService } from '@/services/category.service';
import AuthGuard from '@/components/common/auth-guard';
import { 
  Calculator, 
  DollarSign, 
  Percent, 
  TrendingDown, 
  Upload, 
  X, 
  Sparkles,
  ShoppingBag,
  Tag,
  Layers,
  Star,
  Image as ImageIcon,
  Eye,
  Plus,
  ArrowRight,
  Loader2,
  FileText,
  Award,
  Hash
} from 'lucide-react';

export default function NewProductPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [categories, setCategories] = useState<{ id: number; name: string }[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [dragOver, setDragOver] = useState(false);
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    price: '',
    stock: '1',
    categoryId: '',
    condition: '',
    brand: '',
    tags: ''
  });
  
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Commission configuration - 5% standard rate
  const COMMISSION_RATE = 0.05; // 5% commission
  
  // Calculate commission and net amount
  const grossPrice = parseFloat(formData.price) || 0;
  const commissionAmount = grossPrice * COMMISSION_RATE;
  const netAmount = grossPrice - commissionAmount;

  // Fetch categories from backend
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const data = await categoryService.getAll();
        setCategories(data || []);
      } catch (err) {
        console.error('Failed to fetch categories', err);
      }
    };
    fetchCategories();
  }, []);

  // Create image previews when files are selected
  useEffect(() => {
    if (selectedFiles.length > 0) {
      const previews: string[] = [];
      selectedFiles.forEach(file => {
        const reader = new FileReader();
        reader.onload = (e) => {
          if (e.target?.result) {
            previews.push(e.target.result as string);
            setImagePreviews([...previews]);
          }
        };
        reader.readAsDataURL(file);
      });
    } else {
      setImagePreviews([]);
    }
  }, [selectedFiles]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrors({});

    try {
      // First upload images
      setUploadingImages(true);
      const uploadedUrls: string[] = [];
      for (const file of selectedFiles) {
        const response = await sellerService.uploadImage(file);
        uploadedUrls.push(response.url);
      }
      setUploadingImages(false);

      const productData = {
        title: formData.title,
        description: formData.description,
        price: parseFloat(formData.price),
        stock: parseInt(formData.stock),
        categoryId: formData.categoryId ? parseInt(formData.categoryId) : undefined,
        condition: formData.condition || undefined,
        brand: formData.brand || undefined,
        tags: formData.tags ? formData.tags.split(',').map(tag => tag.trim()) : undefined,
        images: uploadedUrls
      };

      await sellerService.createProduct(productData);
      router.push('/dashboard/products');
    } catch (error: any) {
      console.error(error);
      setErrors({ general: 'Failed to create product. Please check fields and try again.' });
    } finally {
      setLoading(false);
      setUploadingImages(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setSelectedFiles(Array.from(e.target.files));
    }
  };

  const removeImage = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const files = Array.from(e.dataTransfer.files);
    setSelectedFiles(prev => [...prev, ...files]);
  };

  return (
    <AuthGuard requireAuth sellerOnly>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 py-8">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          
          {/* Header */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center gap-3 mb-4">
              <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg">
                <ShoppingBag className="w-8 h-8 text-white" />
              </div>
              <div className="text-left">
                <h1 className="text-4xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                  Add New Product
                </h1>
                <p className="text-gray-600 text-lg">Create your listing and see your earnings breakdown</p>
              </div>
            </div>
          </div>

          <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-2xl border border-white/20 overflow-hidden">
            
            <form onSubmit={handleSubmit} className="space-y-8 p-8">
              {errors.general && (
                <div className="bg-gradient-to-r from-red-50 to-pink-50 border-2 border-red-200 rounded-2xl p-6">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-red-500 rounded-full flex items-center justify-center">
                      <X className="w-4 h-4 text-white" />
                    </div>
                    <p className="text-red-700 font-medium">{errors.general}</p>
                  </div>
                </div>
              )}

              {/* Product Title */}
              <div className="space-y-2">
                <label className="block text-sm font-bold text-gray-900 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-blue-600" />
                  Product Title *
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={e => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  required
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 bg-white/50 backdrop-blur-sm"
                  placeholder="Enter your product title..."
                />
              </div>

              {/* Description */}
              <div className="space-y-2">
                <label className="block text-sm font-bold text-gray-900 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-blue-600" />
                  Description *
                </label>
                <textarea
                  rows={4}
                  value={formData.description}
                  onChange={e => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  required
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 bg-white/50 backdrop-blur-sm resize-none"
                  placeholder="Describe your product in detail..."
                />
              </div>

              {/* Product Details Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* Price */}
                <div className="space-y-2">
                  <label className="block text-sm font-bold text-gray-900 flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-green-600" />
                    Price (฿) *
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.price}
                      onChange={e => setFormData(prev => ({ ...prev, price: e.target.value }))}
                      required
                      className="w-full pl-8 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 bg-white/50 backdrop-blur-sm"
                      placeholder="0.00"
                    />
                    <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                  </div>
                </div>

                {/* Stock */}
                <div className="space-y-2">
                  <label className="block text-sm font-bold text-gray-900 flex items-center gap-2">
                    <Layers className="w-4 h-4 text-purple-600" />
                    Stock *
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.stock}
                    onChange={e => setFormData(prev => ({ ...prev, stock: e.target.value }))}
                    required
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 bg-white/50 backdrop-blur-sm"
                    placeholder="1"
                  />
                </div>

                {/* Category */}
                <div className="space-y-2">
                  <label className="block text-sm font-bold text-gray-900 flex items-center gap-2">
                    <Tag className="w-4 h-4 text-orange-600" />
                    Category
                  </label>
                  <select
                    value={formData.categoryId}
                    onChange={e => setFormData(prev => ({ ...prev, categoryId: e.target.value }))}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 bg-white/50 backdrop-blur-sm"
                  >
                    <option value="">Select a category</option>
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Additional Details Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* Condition */}
                <div className="space-y-2">
                  <label className="block text-sm font-bold text-gray-900 flex items-center gap-2">
                    <Star className="w-4 h-4 text-yellow-600" />
                    Condition
                  </label>
                  <select
                    value={formData.condition}
                    onChange={e => setFormData(prev => ({ ...prev, condition: e.target.value }))}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 bg-white/50 backdrop-blur-sm"
                  >
                    <option value="">Select condition</option>
                    <option value="NEW">New</option>
                    <option value="GOOD">Good</option>
                    <option value="USED">Used</option>
                  </select>
                </div>

                {/* Brand */}
                <div className="space-y-2">
                  <label className="block text-sm font-bold text-gray-900 flex items-center gap-2">
                    <Award className="w-4 h-4 text-indigo-600" />
                    Brand
                  </label>
                  <input
                    type="text"
                    value={formData.brand}
                    onChange={e => setFormData(prev => ({ ...prev, brand: e.target.value }))}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 bg-white/50 backdrop-blur-sm"
                    placeholder="Brand name..."
                  />
                </div>

                {/* Platform Commission */}
                <div className="space-y-2">
                  <label className="block text-sm font-bold text-gray-900 flex items-center gap-2">
                    <TrendingDown className="w-4 h-4 text-red-600" />
                    Platform Commission
                  </label>
                  <div className="w-full px-4 py-3 border-2 border-red-200 rounded-xl bg-gradient-to-r from-red-50 to-pink-50">
                    <div className="flex items-center gap-2">
                      <TrendingDown className="w-5 h-5 text-red-600" />
                      <span className="text-sm font-bold text-red-800">5% Commission</span>
                    </div>
                    <p className="text-xs text-red-700 mt-1">
                      Standard platform fee for all successful orders
                    </p>
                  </div>
                </div>
              </div>

              {/* Tags */}
              <div className="space-y-2">
                <label className="block text-sm font-bold text-gray-900 flex items-center gap-2">
                  <Hash className="w-4 h-4 text-teal-600" />
                  Tags (comma separated)
                </label>
                <input
                  type="text"
                  value={formData.tags}
                  onChange={e => setFormData(prev => ({ ...prev, tags: e.target.value }))}
                  placeholder="tag1, tag2, tag3"
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 bg-white/50 backdrop-blur-sm"
                />
              </div>

              {/* Commission Calculator Section */}
              {grossPrice > 0 && (
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-3xl p-8 shadow-lg">
                  <div className="flex items-center gap-4 mb-6">
                    <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg">
                      <Calculator className="w-7 h-7 text-white" />
                    </div>
                    <div>
                      <h3 className="text-2xl font-bold text-gray-900">Commission Breakdown</h3>
                      <p className="text-gray-600">See how much you'll earn from each sale</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Gross Price */}
                    <div className="bg-white rounded-2xl p-6 border-2 border-blue-200 shadow-lg hover:shadow-xl transition-all duration-200">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center">
                          <DollarSign className="w-5 h-5 text-green-600" />
                        </div>
                        <span className="text-sm font-bold text-gray-700">Gross Price</span>
                      </div>
                      <p className="text-3xl font-black text-green-600 mb-2">฿{grossPrice.toFixed(2)}</p>
                      <p className="text-xs text-gray-500">Customer pays this amount</p>
                    </div>

                    {/* Commission Fee */}
                    <div className="bg-white rounded-2xl p-6 border-2 border-red-200 shadow-lg hover:shadow-xl transition-all duration-200">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center">
                          <TrendingDown className="w-5 h-5 text-red-600" />
                        </div>
                        <span className="text-sm font-bold text-gray-700">Platform Fee</span>
                        <span className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded-full font-bold">
                          5%
                        </span>
                      </div>
                      <p className="text-3xl font-black text-red-600 mb-2">-฿{commissionAmount.toFixed(2)}</p>
                      <p className="text-xs text-gray-500">Commission deducted by platform</p>
                    </div>

                    {/* Net Amount */}
                    <div className="bg-gradient-to-br from-emerald-500 to-green-600 rounded-2xl p-6 text-white shadow-lg hover:shadow-xl transition-all duration-200">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                          <DollarSign className="w-5 h-5 text-white" />
                        </div>
                        <span className="text-sm font-bold">You Earn</span>
                      </div>
                      <p className="text-3xl font-black mb-2">฿{netAmount.toFixed(2)}</p>
                      <p className="text-xs text-emerald-100">Amount you'll receive after sale</p>
                    </div>
                  </div>

                  <div className="mt-6 p-4 bg-blue-100 rounded-2xl border border-blue-200">
                    <div className="flex items-center gap-3">
                      <Percent className="w-5 h-5 text-blue-600" />
                      <span className="text-sm font-bold text-blue-800">
                        Calculation: Gross Price - Commission = Your Earnings
                      </span>
                    </div>
                    <p className="text-sm text-blue-700 mt-2 ml-8 font-mono bg-white/50 rounded-lg px-3 py-2">
                      ฿{grossPrice.toFixed(2)} - ฿{commissionAmount.toFixed(2)} = ฿{netAmount.toFixed(2)}
                    </p>
                  </div>
                </div>
              )}

              {/* Enhanced Image Upload Section */}
              <div className="space-y-4">
                <label className="block text-sm font-bold text-gray-900 flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-purple-600" />
                  Product Images
                </label>
                
                <div 
                  className={`relative border-2 border-dashed rounded-2xl p-8 text-center transition-all duration-200 ${
                    dragOver 
                      ? 'border-blue-500 bg-blue-50' 
                      : 'border-gray-300 bg-gray-50/50 hover:bg-gray-100/50'
                  }`}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                >
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handleFileChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <div className="space-y-4">
                    <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-pink-600 rounded-2xl flex items-center justify-center mx-auto">
                      <Upload className="w-8 h-8 text-white" />
                    </div>
                    <div>
                      <p className="text-lg font-semibold text-gray-700">
                        {dragOver ? 'Drop your images here' : 'Upload Product Images'}
                      </p>
                      <p className="text-sm text-gray-500">
                        Drag and drop or click to select • JPG, PNG, GIF up to 10MB
                      </p>
                    </div>
                    <div className="flex items-center justify-center gap-2">
                      <Eye className="w-4 h-4 text-blue-600" />
                      <span className="text-sm text-blue-600 font-medium">
                        First image will be the main product photo
                      </span>
                    </div>
                  </div>
                </div>

                {/* Image Previews */}
                {imagePreviews.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                      <ImageIcon className="w-4 h-4 text-purple-600" />
                      Image Previews ({imagePreviews.length})
                    </h4>
                    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                      {imagePreviews.map((preview, index) => (
                        <div key={index} className="relative group">
                          <div className="aspect-square rounded-xl overflow-hidden border-2 border-gray-200 shadow-lg hover:shadow-xl transition-all duration-200">
                            <img
                              src={preview}
                              alt={`Preview ${index + 1}`}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => removeImage(index)}
                            className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-200 shadow-lg hover:bg-red-600"
                          >
                            <X className="w-3 h-3" />
                          </button>
                          {index === 0 && (
                            <div className="absolute bottom-1 left-1 bg-blue-500 text-white text-xs px-2 py-1 rounded-full font-bold">
                              Main
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-4 pt-8 border-t-2 border-gray-200">
                <button 
                  type="button" 
                  onClick={() => router.back()} 
                  className="flex-1 px-6 py-4 border-2 border-gray-300 rounded-xl hover:border-gray-400 hover:bg-gray-50 transition-all duration-200 font-semibold text-gray-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || uploadingImages}
                  className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white px-6 py-4 rounded-xl font-bold shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                >
                  {uploadingImages ? (
                    <div className="flex items-center justify-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Uploading Images...
                    </div>
                  ) : loading ? (
                    <div className="flex items-center justify-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Creating Product...
                    </div>
                  ) : (
                    <div className="flex items-center justify-center gap-2">
                      <Plus className="w-4 h-4" />
                      Create Product
                      <ArrowRight className="w-4 h-4" />
                    </div>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </AuthGuard>
  );
}
