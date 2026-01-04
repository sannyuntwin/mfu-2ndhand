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

interface SavedAddress {
  id: string
  fullName: string
  phoneNumber: string
  email: string
  streetAddress: string
  buildingName?: string
  roomNumber?: string
  floorNumber?: string
  district: string
  subDistrict: string
  province: string
  postalCode: string
  isDefault?: boolean
  createdAt: string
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
  
  // Saved Addresses Management
  savedAddresses: SavedAddress[]
  useSavedAddress: boolean
  selectedAddressId: string
  showSaveAddressOption: boolean
  newAddressLabel: string
  
  // Delivery Option
  deliveryOption?: 'standard' | 'university'
}

export function CheckoutFormWithAddresses({ onSubmit, loading }: CheckoutFormProps) {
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
    savedAddresses: [],
    useSavedAddress: false,
    selectedAddressId: '',
    showSaveAddressOption: true,
    newAddressLabel: '',
    deliveryOption: 'standard'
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
    'แก่ง', 'กาญจนบุรี', 'ราชบุรี', 'เพชรบุรี', 'ประจวบคีรีขันธ์'
  ]

  // English provinces
  const englishProvinces = [
    'Bangkok', 'Nonthaburi', 'Samut Prakan', 'Samut Sakhon', 'Samut Songkhram',
    'Pathum Thani', 'Ayutthaya', 'Ang Thong', 'Lop Buri', 'Sing Buri',
    'Chai Nat', 'Saraburi', 'Chon Buri', 'Rayong', 'Chanthaburi',
    'Trat', 'Chachoengsao', 'Prachin Buri', 'Nakhon Nayok', 'Sa Kaeo',
    'Nakhon Ratchasima', 'Buriram', 'Surin', 'Sisaket', 'Ubon Ratchathani',
    'Yasothon', 'Chaiyaphum', 'Amnat Charoen', 'Nong Bua Lam Phu', 'Khon Kaen',
    'Udon Thani', 'Loei', 'Nong Khai', 'Bueng Kan', 'Nakhon Phanom', 'Mukdahan',
    'Yala', 'Kalasin', 'Maha Sarakham', 'Roi Et', 'Sakon Nakhon', 'Nakhon Si Thammarat',
    'Krabi', 'Phang Nga', 'Phuket', 'Surat Thani', 'Ranong', 'Chumphon',
    'Nakhon Sawan', 'Uthai Thani', 'Kamphaeng Phet', 'Sukhothai', 'Tak', 'Songkhla',
    'Satun', 'Trang', 'Phatthalung', 'Pattani', 'Chiang Rai', 'Chiang Mai',
    'Mae Hong Son', 'Nan', 'Phrae', 'Lampang', 'Lamphun', 'Uttaradit',
    'Phetchabun', 'Kanchanaburi', 'Ratchaburi', 'Phetchaburi', 'Prachuap Khiri Khan'
  ]

  useEffect(() => {
    // Load saved addresses on component mount
    loadSavedAddresses()
  }, [])

  const loadSavedAddresses = async () => {
    try {
      const addresses = await buyerService.getAddresses()
      setFormData(prev => ({ ...prev, savedAddresses: addresses }))
    } catch (error) {
      console.error('Error loading saved addresses:', error)
    }
  }

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const handleSavedAddressSelect = (addressId: string) => {
    const selectedAddress = formData.savedAddresses.find(addr => addr.id === addressId)
    if (selectedAddress) {
      setFormData(prev => ({
        ...prev,
        selectedAddressId: addressId,
        fullName: selectedAddress.fullName,
        phoneNumber: selectedAddress.phoneNumber,
        email: selectedAddress.email,
        streetAddress: selectedAddress.streetAddress,
        buildingName: selectedAddress.buildingName || '',
        roomNumber: selectedAddress.roomNumber || '',
        floorNumber: selectedAddress.floorNumber || '',
        district: selectedAddress.district,
        subDistrict: selectedAddress.subDistrict,
        province: selectedAddress.province,
        postalCode: selectedAddress.postalCode
      }))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    const submitData = {
      ...formData,
      savedAddresses: formData.savedAddresses,
      useSavedAddress: formData.useSavedAddress,
      selectedAddressId: formData.selectedAddressId,
      showSaveAddressOption: formData.showSaveAddressOption,
      newAddressLabel: formData.newAddressLabel
    }
    
    onSubmit(submitData)
  }

  const t = {
    th: {
      contactTitle: 'ข้อมูลการติดต่อ',
      addressTitle: 'ที่อยู่จัดส่ง',
      preferencesTitle: 'ความต้องการพิเศษ',
      name: 'ชื่อ-นามสกุล',
      phone: 'หมายเลขโทรศัพท์',
      email: 'อีเมล',
      room: 'ห้อง',
      floor: 'ชั้น',
      building: 'อาคาร',
      street: 'ที่อยู่ (บ้านเลขที่/ถนน)',
      subDistrict: 'แขวง/ตำบล',
      district: 'เขต/อำเภอ',
      province: 'จังหวัด',
      postal: 'รหัสไปรษณีย์',
      instructions: 'คำแนะนำการจัดส่ง',
      deliveryTime: 'เวลาที่ต้องการรับสินค้า',
      placeOrder: 'ยืนยันคำสั่งซื้อ',
      savedAddressesTitle: 'ที่อยู่ที่บันทึกไว้',
      useSavedAddress: 'ใช้ที่อยู่ที่บันทึกไว้',
      createNewAddress: 'สร้างที่อยู่ใหม่',
      notSpecified: 'ไม่ระบุ',
      morning: 'เช้า (8:00-12:00)',
      afternoon: 'บ่าย (12:00-17:00)',
      evening: 'เย็น (17:00-20:00)',
      anytime: 'ทุกเวลา',
      processing: 'กำลังดำเนินการ...',
      infoTitle: 'ข้อมูลสำคัญ',
      info1: 'กรุณาตรวจสอบข้อมูลให้ถูกต้องก่อนยืนยันคำสั่งซื้อ',
      info2: 'ทีมจัดส่งจะติดต่อที่หมายเลขโทรศัพท์ที่ให้ไว้ก่อนจัดส่ง',
      info3: 'เวลาจัดส่งประมาณ 2-5 วันทำการ',
      info4: 'จัดส่งฟรีสำหรับยอดซื้อตั้งแต่ 500 บาท',
      selectProvince: 'เลือกจังหวัด',
      required: 'จำเป็น',
      saveAddress: 'บันทึกที่อยู่นี้ไว้ใช้ในอนาคต',
      addressLabel: 'ชื่อที่อยู่ (เช่น บ้าน, ที่ทำงาน)',
      defaultAddress: 'ที่อยู่หลัก',
      universityDelivery: 'จัดส่งฟรี มหาวิทยาลัยแม่ฟ้าหลวง',
      universityInfo: 'สำหรับนักศึกษาและบุคลากรมหาวิทยาลัย'
    },
    en: {
      contactTitle: 'Contact Information',
      addressTitle: 'Shipping Address',
      preferencesTitle: 'Special Preferences',
      name: 'Full Name',
      phone: 'Phone Number',
      email: 'Email',
      room: 'Room',
      floor: 'Floor',
      building: 'Building',
      street: 'Street Address',
      subDistrict: 'Sub-district',
      district: 'District',
      province: 'Province',
      postal: 'Postal Code',
      instructions: 'Delivery Instructions',
      deliveryTime: 'Preferred Delivery Time',
      placeOrder: 'Place Order',
      savedAddressesTitle: 'Saved Addresses',
      useSavedAddress: 'Use saved address',
      createNewAddress: 'Create new address',
      notSpecified: 'Not specified',
      morning: 'Morning (8:00-12:00)',
      afternoon: 'Afternoon (12:00-17:00)',
      evening: 'Evening (17:00-20:00)',
      anytime: 'Any time',
      processing: 'Processing...',
      infoTitle: 'Important Information',
      info1: 'Please verify all information is correct before confirming your order',
      info2: 'Our delivery team will contact you at the provided phone number before delivery',
      info3: 'Delivery time is approximately 2-5 business days',
      info4: 'Free delivery for orders over ฿500',
      selectProvince: 'Select Province',
      required: 'Required',
      saveAddress: 'Save this address for future use',
      addressLabel: 'Address label (e.g., Home, Office)',
      defaultAddress: 'Default address',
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

      {/* University Delivery Info */}
      {formData.deliveryOption === 'university' && (
        <Card className="bg-purple-50 border-purple-200">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="text-2xl">🎓</div>
              <div>
                <h3 className="font-semibold text-purple-900">{currentText.universityDelivery}</h3>
                <p className="text-sm text-purple-700">{currentText.universityInfo}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Saved Addresses Section */}
        {formData.savedAddresses.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">{currentText.savedAddressesTitle}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-4">
                <label className="flex items-center">
                  <input
                    type="radio"
                    name="addressChoice"
                    checked={formData.useSavedAddress}
                    onChange={() => setFormData(prev => ({ ...prev, useSavedAddress: true }))}
                    className="mr-2"
                  />
                  {currentText.useSavedAddress}
                </label>
                <label className="flex items-center">
                  <input
                    type="radio"
                    name="addressChoice"
                    checked={!formData.useSavedAddress}
                    onChange={() => setFormData(prev => ({ ...prev, useSavedAddress: false }))}
                    className="mr-2"
                  />
                  {currentText.createNewAddress}
                </label>
              </div>
              
              {formData.useSavedAddress && (
                <div className="space-y-2">
                  {formData.savedAddresses.map((address) => (
                    <div
                      key={address.id}
                      className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                        formData.selectedAddressId === address.id
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                      onClick={() => handleSavedAddressSelect(address.id)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="font-medium">{address.fullName}</div>
                          <div className="text-sm text-gray-600">{address.phoneNumber}</div>
                          <div className="text-sm text-gray-600">{address.streetAddress}, {address.subDistrict}, {address.district}, {address.province} {address.postalCode}</div>
                        </div>
                        {address.isDefault && (
                          <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                            {currentText.defaultAddress}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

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

        {/* Shipping Address Section */}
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

            {/* Save Address Option */}
            <div className="border-t pt-4">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={formData.showSaveAddressOption}
                  onChange={(e) => handleInputChange('showSaveAddressOption', e.target.checked.toString())}
                  className="mr-2"
                />
                {currentText.saveAddress}
              </label>
              
              {formData.showSaveAddressOption && (
                <div className="mt-2">
                  <Input
                    type="text"
                    value={formData.newAddressLabel}
                    onChange={(e) => handleInputChange('newAddressLabel', e.target.value)}
                    placeholder={currentText.addressLabel}
                    className="w-full"
                  />
                </div>
              )}
            </div>
          </CardContent>
        </Card>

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