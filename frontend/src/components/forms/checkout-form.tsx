'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { buyerService } from '@/services/buyer.service'

interface CheckoutFormProps {
  onSubmit: (data: any) => void
  loading?: boolean
}

interface ShippingFormData {
  // Contact Information
  fullName: string
  phoneNumber: string
  email: string
  
  // Shipping Address
  streetAddress: string
  buildingName?: string
  roomNumber?: string
  floorNumber?: string
  district: string
  subDistrict: string
  province: string
  postalCode: string
  
  // Additional Information
  deliveryInstructions?: string
  preferredDeliveryTime?: string
  
  // Delivery Option
  deliveryOption?: 'buyer-address' | 'seller-pickup' | 'seller-delivery' | 'university'
}

export function CheckoutForm({ onSubmit, loading }: CheckoutFormProps) {
  const [formData, setFormData] = useState<ShippingFormData>({
    fullName: '',
    phoneNumber: '',
    email: '',
    streetAddress: '',
    buildingName: '',
    roomNumber: '',
    floorNumber: '',
    district: '',
    subDistrict: '',
    province: '',
    postalCode: '',
    deliveryInstructions: '',
    preferredDeliveryTime: '',
    deliveryOption: 'buyer-address'
  })
  
  const [language, setLanguage] = useState<'th' | 'en'>('th')

  // Thai provinces list (no duplicates)
  const thaiProvinces = [
    'กรุงเทพมหานคร', 'กรุงเทพฯ', 'สมุทรปราการ', 'สมุทรสาคร', 'สมุทรสงคราม',
    'นนทบุรี', 'ปทุมธานี', 'พระนครศรีอยุธยา', 'อ่างทอง', 'ลพบุรี',
    'สิงห์บุรี', 'ชัยนาท', 'สระบุรี', 'ชลบุรี', 'ระยอง', 'จันทบุรี',
    'ตราด', 'ฉะเชิงเทรา', 'ปราจีนบุรี', 'นครนายก', 'สระแก้ว',
    'นครราชสีมา', 'บุรีรัมย์', 'สุรินทร์', 'ศรีสะเกษ', 'อุบลราชธานี',
    'ยโสธร', 'ชัยภูมิ', 'อำนาจเจริญ', 'หนองบัวลำภู', 'ขอนแก่น',
    'อุดรธานี', 'เลย', 'หนองคาย', 'บึงกาฬ', 'นครพนม', 'มุกดาหาร',
    'ยะลา', 'กาฬสินธุ์', 'มหาสารคาม', 'ร้อยเอ็ด', 'สกลนคร', 'นครศรีธรรมราช',
    'กระบี่', 'พังงา', 'ภูเก็ต', 'สุราษฎร์ธานี', 'ระนอง', 'ชุมพร',
    'นครสวรรค์', 'อุทัยธานี', 'กำแพงเพชร', 'สุโขทัย', 'ตาก', 'สงขลา',
    'สตูล', 'ตรัง', 'พัทลุง', 'ปัตตานี', 'เชียงราย', 'เชียงใหม่',
    'แม่ฮ่องสอน', 'น่าน', 'แพร่', 'ลำปาง', 'ลำพูน', 'อุตรดิตถ์',
    'พิจิตร', 'เพชรบูรณ์'
  ]

  // English provinces list (no duplicates)
  const englishProvinces = [
    'Bangkok', 'Samut Prakan', 'Samut Sakhon', 'Samut Songkhram', 'Nonthaburi',
    'Pathum Thani', 'Ayutthaya', 'Ang Thong', 'Lopburi', 'Sing Buri',
    'Chai Nat', 'Saraburi', 'Chonburi', 'Rayong', 'Chanthaburi',
    'Trat', 'Chachoengsao', 'Prachinburi', 'Nakhon Nayok', 'Sa Kaeo',
    'Nakhon Ratchasima', 'Buriram', 'Surin', 'Sisaket', 'Ubon Ratchathani',
    'Yasothon', 'Chaiyaphum', 'Amnat Charoen', 'Nong Bua Lam Phu', 'Khon Kaen',
    'Udon Thani', 'Loei', 'Nong Khai', 'Bueng Kan', 'Nakhon Phanom', 'Mukdahan',
    'Yala', 'Kalasin', 'Maha Sarakham', 'Roi Et', 'Sakon Nakhon', 'Nakhon Si Thammarat',
    'Krabi', 'Phang Nga', 'Phuket', 'Surat Thani', 'Ranong', 'Chumphon',
    'Nakhon Sawan', 'Uthai Thani', 'Kamphaeng Phet', 'Sukhothai', 'Tak', 'Songkhla',
    'Satun', 'Trang', 'Phatthalung', 'Pattani', 'Chiang Rai', 'Chiang Mai',
    'Mae Hong Son', 'Nan', 'Phrae', 'Lampang', 'Lamphun', 'Uttaradit',
    'Phichit', 'Phetchabun'
  ]

  // Load user profile data and delivery option on component mount
  useEffect(() => {
    loadUserProfile()
    loadDeliveryOption()
  }, [])

  const loadDeliveryOption = () => {
    const savedDeliveryOption = sessionStorage.getItem('selectedDeliveryOption') as 'buyer-address' | 'seller-pickup' | 'seller-delivery' | 'university'
    if (savedDeliveryOption) {
      setFormData(prev => ({ ...prev, deliveryOption: savedDeliveryOption }))
    }
  }

  const loadUserProfile = async () => {
    try {
      const profile = await buyerService.getProfile()
      if (profile) {
        setFormData(prev => ({
          ...prev,
          fullName: profile.fullName || '',
          phoneNumber: profile.phoneNumber || '',
          email: profile.email || ''
        }))
      }
    } catch (error) {
      console.error('Error loading user profile:', error)
    }
  }

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    // For university delivery and seller pickup, only require contact information
    if (formData.deliveryOption === 'university' || formData.deliveryOption === 'seller-pickup') {
      const shippingData = {
        // Contact Information
        fullName: formData.fullName,
        phoneNumber: formData.phoneNumber,
        email: formData.email,
        
        // For university delivery, we can store a special marker
        shippingAddress: formData.deliveryOption === 'university' ? 'Mae Fah Luang University Campus' : 'Seller Pickup Location',
        
        // Additional delivery information (stored as notes in backend if needed)
        deliveryInstructions: formData.deliveryInstructions,
        preferredDeliveryTime: formData.preferredDeliveryTime,
        
        // Include delivery option for university delivery
        deliveryOption: formData.deliveryOption
      }

      onSubmit(shippingData)
      return
    }

    // For buyer-address and seller-delivery, require full address
    const fullShippingAddress = [
      formData.roomNumber ? `ห้อง ${formData.roomNumber}` : '',
      formData.floorNumber ? `ชั้น ${formData.floorNumber}` : '',
      formData.buildingName ? `${formData.buildingName}` : '',
      formData.streetAddress,
      `แขวง/ตำบล ${formData.subDistrict}`,
      `เขต/อำเภอ ${formData.district}`,
      `จังหวัด ${formData.province}`,
      `รหัสไปรษณีย์ ${formData.postalCode}`
    ].filter(Boolean).join(', ')

    const shippingData = {
      // Contact Information
      fullName: formData.fullName,
      phoneNumber: formData.phoneNumber,
      email: formData.email,
      
      // Full Address Information
      streetAddress: formData.streetAddress,
      buildingName: formData.buildingName,
      roomNumber: formData.roomNumber,
      floorNumber: formData.floorNumber,
      district: formData.district,
      subDistrict: formData.subDistrict,
      province: formData.province,
      postalCode: formData.postalCode,
      shippingAddress: fullShippingAddress,
      
      // Additional delivery information (stored as notes in backend if needed)
      deliveryInstructions: formData.deliveryInstructions,
      preferredDeliveryTime: formData.preferredDeliveryTime,
      
      // Include delivery option for university delivery
      deliveryOption: formData.deliveryOption
    }

    onSubmit(shippingData)
  }

  const t = {
    th: {
      title: 'ข้อมูลการจัดส่ง',
      contactTitle: 'ข้อมูลติดต่อ',
      addressTitle: 'ที่อยู่จัดส่ง',
      preferencesTitle: 'ความต้องการเพิ่มเติม',
      name: 'ชื่อ-นามสกุล',
      phone: 'เบอร์โทรศัพท์',
      email: 'อีเมล',
      room: 'หมายเลขห้อง',
      floor: 'ชั้น',
      building: 'อาคาร/คอนโด',
      street: 'ที่อยู่',
      subDistrict: 'แขวง/ตำบล',
      district: 'เขต/อำเภอ',
      province: 'จังหวัด',
      postal: 'รหัสไปรษณีย์',
      instructions: 'หมายเหตุการจัดส่ง',
      deliveryTime: 'เวลาที่ต้องการรับสินค้า',
      morning: 'เช้า (8:00-12:00 น.)',
      afternoon: 'บ่าย (12:00-17:00 น.)',
      evening: 'เย็น (17:00-20:00 น.)',
      anytime: 'ทุกเวลา',
      notSpecified: 'ไม่ระบุ',
      placeOrder: 'ยืนยันคำสั่งซื้อ',
      processing: 'กำลังดำเนินการ...',
      infoTitle: 'ข้อมูลสำคัญ',
      info1: 'กรุณาตรวจสอบข้อมูลให้ถูกต้องก่อนยืนยันคำสั่งซื้อ',
      info2: 'ทีมจัดส่งจะติดต่อคุณที่เบอร์โทรศัพท์ที่ระบุก่อนจัดส่ง',
      info3: 'ระยะเวลาจัดส่งประมาณ 2-5 วันทำการ',
      info4: 'จัดส่งฟรีสำหรับยอดซื้อตั้งแต่ ฿500 ขึ้นไป',
      selectProvince: 'เลือกจังหวัด',
      required: 'จำเป็น',
      universityDelivery: 'จัดส่งฟรีมหาวิทยาลัยแม่ฟ้าหลวง',
      universityInfo: 'สำหรับนักศึกษาและบุคลากรในมหาวิทยาลัย'
    },
    en: {
      title: 'Shipping Information',
      contactTitle: 'Contact Information',
      addressTitle: 'Shipping Address',
      preferencesTitle: 'Additional Preferences',
      name: 'Full Name',
      phone: 'Phone Number',
      email: 'Email',
      room: 'Room Number',
      floor: 'Floor',
      building: 'Building/Condo',
      street: 'Street Address',
      subDistrict: 'Sub-District',
      district: 'District',
      province: 'Province',
      postal: 'Postal Code',
      instructions: 'Delivery Instructions',
      deliveryTime: 'Preferred Delivery Time',
      morning: 'Morning (8:00-12:00)',
      afternoon: 'Afternoon (12:00-17:00)',
      evening: 'Evening (17:00-20:00)',
      anytime: 'Anytime',
      notSpecified: 'Not specified',
      placeOrder: 'Place Order',
      processing: 'Processing...',
      infoTitle: 'Important Information',
      info1: 'Please verify all information is correct before confirming your order',
      info2: 'Our delivery team will contact you at the provided phone number before delivery',
      info3: 'Delivery time is approximately 2-5 business days',
      info4: 'Free delivery for orders over ฿500',
      selectProvince: 'Select Province',
      required: 'Required',
      universityDelivery: 'FREE Mae Fah Luang University Delivery',
      universityInfo: 'For students and university staff'
    }
  }

  const currentText = t[language]
  const provinces = language === 'th' ? thaiProvinces : englishProvinces

  return (
    <div className="space-y-6">
      {/* Language Toggle */}
      <div className="flex justify-end">
        <div className="bg-gray-100 rounded-lg p-1 flex">
          <button
            type="button"
            onClick={() => setLanguage('th')}
            className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
              language === 'th' 
                ? 'bg-white text-gray-900 shadow-sm' 
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            🇹🇭 ไทย
          </button>
          <button
            type="button"
            onClick={() => setLanguage('en')}
            className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
              language === 'en' 
                ? 'bg-white text-gray-900 shadow-sm' 
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            🇺🇸 English
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Contact Information Section */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{currentText.contactTitle}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">
                  {currentText.name} *
                </label>
                <Input
                  type="text"
                  value={formData.fullName}
                  onChange={(e) => handleInputChange('fullName', e.target.value)}
                  placeholder={language === 'th' ? 'กรอกชื่อ-นามสกุล' : 'Enter full name'}
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1">
                  {currentText.phone} *
                </label>
                <Input
                  type="tel"
                  value={formData.phoneNumber}
                  onChange={(e) => handleInputChange('phoneNumber', e.target.value)}
                  placeholder="08X-XXX-XXXX"
                  required
                />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-1">
                {currentText.email}
              </label>
              <Input
                type="email"
                value={formData.email}
                onChange={(e) => handleInputChange('email', e.target.value)}
                placeholder="example@email.com"
              />
            </div>
          </CardContent>
        </Card>

        {/* Conditional Display: University Delivery Info */}
        {formData.deliveryOption === 'university' && (
          <Card className="bg-purple-50 border-purple-200">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="text-2xl">🎓</div>
                <div>
                  <h3 className="font-semibold text-purple-900">Mae Fah Luang University Delivery</h3>
                  <p className="text-sm text-purple-700">Free delivery to university campus. Only contact information required.</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Conditional Display: Seller Pickup Info */}
        {formData.deliveryOption === 'seller-pickup' && (
          <Card className="bg-green-50 border-green-200">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="text-2xl">📍</div>
                <div>
                  <h3 className="font-semibold text-green-900">Seller Pickup</h3>
                  <p className="text-sm text-green-700">Contact information only. Seller will provide pickup location details.</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Shipping Address Section - Only for buyer-address and seller-delivery */}
        {(formData.deliveryOption === 'buyer-address' || formData.deliveryOption === 'seller-delivery') && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">{currentText.addressTitle}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">
                    {currentText.room}
                  </label>
                  <Input
                    type="text"
                    value={formData.roomNumber}
                    onChange={(e) => handleInputChange('roomNumber', e.target.value)}
                    placeholder="123"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-1">
                    {currentText.floor}
                  </label>
                  <Input
                    type="text"
                    value={formData.floorNumber}
                    onChange={(e) => handleInputChange('floorNumber', e.target.value)}
                    placeholder="5"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-1">
                    {currentText.building}
                  </label>
                  <Input
                    type="text"
                    value={formData.buildingName}
                    onChange={(e) => handleInputChange('buildingName', e.target.value)}
                    placeholder={language === 'th' ? 'อาคารเอ' : 'Building A'}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  {currentText.street} *
                </label>
                <Input
                  type="text"
                  value={formData.streetAddress}
                  onChange={(e) => handleInputChange('streetAddress', e.target.value)}
                  placeholder={language === 'th' ? '123 ถนนสุขุมวิท แขวงคลองเตย' : '123 Sukhumvit Road, Khlong Toei'}
                  required
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">
                    {currentText.subDistrict} *
                  </label>
                  <Input
                    type="text"
                    value={formData.subDistrict}
                    onChange={(e) => handleInputChange('subDistrict', e.target.value)}
                    placeholder={language === 'th' ? 'คลองเตย' : 'Khlong Toei'}
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-1">
                    {currentText.district} *
                  </label>
                  <Input
                    type="text"
                    value={formData.district}
                    onChange={(e) => handleInputChange('district', e.target.value)}
                    placeholder={language === 'th' ? 'คลองเตย' : 'Khlong Toei'}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">
                    {currentText.province} *
                  </label>
                  <select
                    value={formData.province}
                    onChange={(e) => handleInputChange('province', e.target.value)}
                    className="w-full border p-2 rounded-md"
                    required
                  >
                    <option value="">{currentText.selectProvince}</option>
                    {provinces.map((province) => (
                      <option key={province} value={province}>
                        {province}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-1">
                    {currentText.postal} *
                  </label>
                  <Input
                    type="text"
                    value={formData.postalCode}
                    onChange={(e) => handleInputChange('postalCode', e.target.value)}
                    placeholder="10110"
                    maxLength={5}
                    required
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Delivery Preferences */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{currentText.preferencesTitle}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">
                {currentText.instructions}
              </label>
              <textarea
                value={formData.deliveryInstructions}
                onChange={(e) => handleInputChange('deliveryInstructions', e.target.value)}
                placeholder={language === 'th' 
                  ? 'คำแนะนำเพิ่มเติมสำหรับการจัดส่ง เช่น วิธีการติดต่อเมื่อถึงที่หมาย'
                  : 'Additional delivery instructions, e.g., how to contact when arriving at destination'
                }
                className="w-full border p-2 rounded-md min-h-[80px]"
                rows={3}
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-1">
                {currentText.deliveryTime}
              </label>
              <select
                value={formData.preferredDeliveryTime}
                onChange={(e) => handleInputChange('preferredDeliveryTime', e.target.value)}
                className="w-full border p-2 rounded-md"
              >
                <option value="">{currentText.notSpecified}</option>
                <option value="morning">{currentText.morning}</option>
                <option value="afternoon">{currentText.afternoon}</option>
                <option value="evening">{currentText.evening}</option>
                <option value="anytime">{currentText.anytime}</option>
              </select>
            </div>
          </CardContent>
        </Card>

        {/* Order Summary Note */}
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <div className="w-5 h-5 text-blue-600 mt-0.5">ℹ️</div>
              <div className="text-sm text-blue-800">
                <p className="font-medium mb-1">{currentText.infoTitle}:</p>
                <ul className="list-disc list-inside space-y-1">
                  <li>{currentText.info1}</li>
                  <li>{currentText.info2}</li>
                  <li>{currentText.info3}</li>
                  <li>{currentText.info4}</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Submit Button */}
        <Button 
          type="submit" 
          disabled={loading}
          className="w-full py-3 text-lg"
        >
          {loading ? (
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              {currentText.processing}
            </div>
          ) : (
            currentText.placeOrder
          )}
        </Button>
      </form>
    </div>
  )
}