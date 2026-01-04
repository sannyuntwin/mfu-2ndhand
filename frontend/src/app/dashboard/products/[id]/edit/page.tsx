'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { sellerService } from '@/services/seller.service';
 import { categoryService } from '@/services/category.service';
import AuthGuard from '@/components/common/auth-guard';

export default function EditProductPage() {
  const router = useRouter();
  const params = useParams();
  const productId = Number(params.id);

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [categories, setCategories] = useState<{ id: number; name: string }[]>([]);
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [newImagePreviews, setNewImagePreviews] = useState<string[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [debugInfo, setDebugInfo] = useState<any>({});
  const [showOriginalPreview, setShowOriginalPreview] = useState(false);
  const [originalProductData, setOriginalProductData] = useState<any>(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    price: '',
    stock: '',
    categoryId: '',
    condition: '',
    brand: '',
    tags: ''
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Load product and categories
  useEffect(() => {
    const loadData = async () => {
      try {
        const [product, cats] = await Promise.all([
          sellerService.getProductById(productId),
          categoryService.getAll()
        ]);

        setFormData({
          title: product.title,
          description: product.description,
          price: product.price.toString(),
          stock: product.stock?.toString() || '0',
          categoryId: product.categoryId?.toString() || '',
          condition: product.condition || '',
          brand: product.brand || '',
          tags: product.tags || ''
        });

        // Load existing images with debugging
        const imageUrls: string[] = [];
        console.log('=== IMAGE DEBUGGING ===');
        console.log('Product:', product);
        console.log('Product imageUrl:', product.imageUrl);
        console.log('Product ProductImage:', product.ProductImage);
        
        // Helper function to validate URLs
        const isValidUrl = (url: string) => {
          return url && url.trim() !== '' && (url.startsWith('http://') || url.startsWith('https://'));
        };
        
        if (isValidUrl(product.imageUrl)) {
          imageUrls.push(product.imageUrl);
          console.log('Added main image:', product.imageUrl);
        }
        if (product.ProductImage && product.ProductImage.length > 0) {
          const additionalUrls = product.ProductImage
            .map((img: { url: string }) => img.url)
            .filter((url: string) => isValidUrl(url));
          imageUrls.push(...additionalUrls);
          console.log('Added additional images:', additionalUrls);
        }
        
        // Add placeholder if no images
        if (imageUrls.length === 0) {
          const svgContent = '<svg width="300" height="200" viewBox="0 0 300 200" fill="none" xmlns="http://www.w3.org/2000/svg"><rect width="300" height="200" fill="#F3F4F6"/><text x="150" y="100" text-anchor="middle" fill="#9CA3AF" font-family="Arial" font-size="16">No Image</text></svg>';
          const placeholderDataUri = 'data:image/svg+xml;base64,' + btoa(svgContent);
          imageUrls.push(placeholderDataUri);
        }
        
        console.log('Total image URLs:', imageUrls);
        setDebugInfo({
          product,
          imageUrls,
          hasImageUrl: !!product.imageUrl,
          hasProductImage: !!(product.ProductImage && product.ProductImage.length > 0),
          productImageCount: product.ProductImage?.length || 0
        });
        setExistingImages(imageUrls);
        setOriginalProductData(product); // Store original product data

        setCategories(cats || []);
      } catch (error) {
        console.error('Error loading product:', error);
        alert('Failed to load product');
        router.push('/dashboard/products');
      } finally {
        setFetching(false);
      }
    };
    loadData();
  }, [productId]);

  // Create previews for new images
  useEffect(() => {
    if (selectedFiles.length > 0) {
      const previews: string[] = [];
      selectedFiles.forEach(file => {
        const reader = new FileReader();
        reader.onload = (e) => {
          if (e.target?.result) {
            previews.push(e.target.result as string);
            setNewImagePreviews([...previews]);
          }
        };
        reader.readAsDataURL(file);
      });
    } else {
      setNewImagePreviews([]);
    }
  }, [selectedFiles]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrors({});

    try {
      // Upload new images first
      const allImageUrls: string[] = [];
      
      // Keep existing images that weren't deleted
      const remainingExistingImages = existingImages.filter((_, index) => {
        const element = document.getElementById(`existing-image-${index}`) as HTMLInputElement;
        return element?.checked !== false;
      });
      
      allImageUrls.push(...remainingExistingImages);

      // Upload new images
      if (selectedFiles.length > 0) {
        setUploadingImages(true);
        for (const file of selectedFiles) {
          const response = await sellerService.uploadImage(file);
          allImageUrls.push(response.url);
        }
        setUploadingImages(false);
      }

      const productData = {
        title: formData.title,
        description: formData.description,
        price: parseFloat(formData.price),
        stock: parseInt(formData.stock),
        categoryId: formData.categoryId ? parseInt(formData.categoryId) : undefined,
        condition: formData.condition || undefined,
        brand: formData.brand || undefined,
        tags: formData.tags ? formData.tags.split(',').map(tag => tag.trim()) : undefined,
        images: allImageUrls
      };

      await sellerService.updateProduct(productId, productData);
      router.push('/dashboard/products');
    } catch (error) {
      console.error('Error updating product:', error);
      setErrors({ general: 'Failed to update product. Please try again.' });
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

  const removeExistingImage = (index: number) => {
    setExistingImages(prev => prev.filter((_, i) => i !== index));
  };

  const removeNewImage = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const addImageUrl = () => {
    setFormData(prev => ({ ...prev, additionalImages: [...(prev as any).additionalImages || ['', '']] }));
  };

  const ImageWithErrorHandling = ({ src, alt, className }: { src: string; alt: string; className: string }) => {
    const [imageError, setImageError] = useState(false);
    const [imageLoading, setImageLoading] = useState(true);

    const handleImageError = () => {
      console.error('Image failed to load:', src);
      setImageError(true);
      setImageLoading(false);
    };

    const handleImageLoad = () => {
      console.log('Image loaded successfully:', src);
      setImageLoading(false);
    };

    if (imageError) {
      return (
        <div className={`${className} bg-gray-200 flex items-center justify-center border border-gray-300 rounded-lg`}>
          <div className="text-center text-gray-500">
            <div className="text-2xl mb-2">🖼️</div>
            <div className="text-xs">Image failed to load</div>
            <div className="text-xs mt-1 break-all">{src}</div>
          </div>
        </div>
      );
    }

    return (
      <div className="relative">
        {imageLoading && (
          <div className={`${className} bg-gray-200 animate-pulse flex items-center justify-center border border-gray-300 rounded-lg`}>
            <div className="text-gray-500">Loading...</div>
          </div>
        )}
        <img
          src={src}
          alt={alt}
          className={`${className} ${imageLoading ? 'hidden' : ''} rounded-lg border border-gray-300`}
          onError={handleImageError}
          onLoad={handleImageLoad}
        />
      </div>
    );
  };

  if (fetching) {
    return (
      <AuthGuard sellerOnly>
        <div className="flex justify-center items-center h-64">
          <div className="text-lg">Loading product...</div>
        </div>
      </AuthGuard>
    );
  }

  return (
    <AuthGuard sellerOnly>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Edit Product</h1>
        <p className="text-gray-600 mb-6">Update your product information</p>

        {/* Debug Info */}
        {/* <div className="bg-yellow-50 border border-yellow-200 rounded p-4 mb-6">
          <h3 className="text-sm font-medium text-yellow-800 mb-2">Debug Info (Images):</h3>
          <pre className="text-xs text-yellow-700 whitespace-pre-wrap">{JSON.stringify(debugInfo, null, 2)}</pre>
        </div> */}

        <div className="bg-white rounded-lg shadow p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {errors.general && (
              <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
                {errors.general}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Product Title *</label>
              <input
                type="text"
                value={formData.title}
                onChange={e => setFormData(prev => ({ ...prev, title: e.target.value }))}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Description *</label>
              <textarea
                rows={4}
                value={formData.description}
                onChange={e => setFormData(prev => ({ ...prev, description: e.target.value }))}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Price (฿) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.price}
                  onChange={e => setFormData(prev => ({ ...prev, price: e.target.value }))}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Stock *</label>
                <input
                  type="number"
                  min="0"
                  value={formData.stock}
                  onChange={e => setFormData(prev => ({ ...prev, stock: e.target.value }))}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
                <select
                  value={formData.categoryId}
                  onChange={e => setFormData(prev => ({ ...prev, categoryId: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select a category</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Condition</label>
                <select
                  value={formData.condition}
                  onChange={e => setFormData(prev => ({ ...prev, condition: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select condition</option>
                  <option value="NEW">New</option>
                  <option value="GOOD">Good</option>
                  <option value="USED">Used</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Brand</label>
                <input
                  type="text"
                  value={formData.brand}
                  onChange={e => setFormData(prev => ({ ...prev, brand: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Tags (comma separated)</label>
                <input
                  type="text"
                  value={formData.tags}
                  onChange={e => setFormData(prev => ({ ...prev, tags: e.target.value }))}
                  placeholder="tag1, tag2, tag3"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* Existing Images */}
            {/* {existingImages.length > 0 && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Current Product Images</label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                  {existingImages.map((url, index) => (
                    <div key={index} className="relative group">
                      <ImageWithErrorHandling
                        src={url}
                        alt={`Current image ${index + 1}`}
                        className="w-full h-32 object-cover"
                      />
                      <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-all duration-200 rounded-lg flex items-center justify-center">
                        <label className="flex items-center gap-2 text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                          <input
                            type="checkbox"
                            id={`existing-image-${index}`}
                            defaultChecked={true}
                            className="rounded"
                          />
                          <span className="text-sm font-medium">Keep</span>
                        </label>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeExistingImage(index)}
                        className="absolute top-2 right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
                <p className="text-sm text-gray-600 mb-4">
                  Check "Keep" to retain images, or click the × button to remove them completely.
                </p>
              </div>
            )} */}

            {/* Add New Images */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Add New Images</label>
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={handleFileChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {selectedFiles.length > 0 && (
                <div className="mt-2 text-sm text-gray-600">
                  {selectedFiles.length} new file(s) selected
                </div>
              )}
              
              {/* New Image Previews */}
              {newImagePreviews.length > 0 && (
                <div className="mt-4">
                  <h4 className="text-sm font-medium text-gray-700 mb-2">New Image Previews:</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {newImagePreviews.map((preview, index) => (
                      <div key={index} className="relative group">
                        <img
                          src={preview}
                          alt={`New preview ${index + 1}`}
                          className="w-full h-32 object-cover rounded-lg border border-gray-300"
                        />
                        <button
                          type="button"
                          onClick={() => removeNewImage(index)}
                          className="absolute top-2 right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Preview Original Images */}
            {originalProductData && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex justify-between items-center mb-3">
                  <h3 className="text-lg font-medium text-blue-900">Original Product Images</h3>
                  <button
                    type="button"
                    onClick={() => setShowOriginalPreview(!showOriginalPreview)}
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                  >
                    {showOriginalPreview ? 'Hide' : 'Preview'} Original Images
                  </button>
                </div>
                {showOriginalPreview && (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {/* Original main image */}
                    {originalProductData.imageUrl && (
                      <div className="relative">
                        <img
                          src={originalProductData.imageUrl}
                          alt="Original main image"
                          className="w-full h-32 object-cover rounded-lg border border-gray-300"
                        />
                        <div className="absolute bottom-1 left-1 bg-black bg-opacity-75 text-white text-xs px-2 py-1 rounded">
                          Main Image
                        </div>
                      </div>
                    )}
                    {/* Original additional images */}
                    {originalProductData.ProductImage && originalProductData.ProductImage.map((img: any, index: number) => (
                      <div key={index} className="relative">
                        <img
                          src={img.url}
                          alt={`Original additional image ${index + 1}`}
                          className="w-full h-32 object-cover rounded-lg border border-gray-300"
                        />
                        <div className="absolute bottom-1 left-1 bg-black bg-opacity-75 text-white text-xs px-2 py-1 rounded">
                          Image {index + 2}
                        </div>
                      </div>
                    ))}
                    {!originalProductData.imageUrl && (!originalProductData.ProductImage || originalProductData.ProductImage.length === 0) && (
                      <div className="col-span-full text-center py-8 text-gray-500">
                        No original images found
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="flex space-x-4 pt-6 border-t">
              <button type="button" onClick={() => router.back()} className="px-6 py-2 border rounded-md">
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || uploadingImages}
                className="flex-1 bg-blue-600 text-white py-2 rounded-md disabled:opacity-50"
              >
                {uploadingImages ? 'Uploading Images...' : loading ? 'Updating Product...' : 'Update Product'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </AuthGuard>
  );
}
