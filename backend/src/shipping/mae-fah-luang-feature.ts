/**
 * MAE FAH LUANG UNIVERSITY SPECIAL SHIPPING FEATURE
 * 
 * This file contains the specific logic for providing free delivery
 * to students and staff at Mae Fah Luang University in Chiang Rai.
 */

export class MaeFahLuangShippingFeature {
  /**
   * Check if buyer is at Mae Fah Luang University
   */
  static isMaeFahLuangUniversity(buyerProvince?: string, buyerAddress?: string): boolean {
    if (!buyerProvince && !buyerAddress) return false;
    
    // Mae Fah Luang University indicators
    const universityIndicators = [
      // Province names
      'เชียงราย', 'Chiang Rai', 'จังหวัดเชียงราย', 'Chiang Rai Province',
      
      // University names in Thai and English
      'มหาวิทยาลัยแม่ฟ้าหลวง', 'Mae Fah Luang University', 'MFU',
      'มฟล.', 'แม่ฟ้าหลวง',
      
      // Common Chiang Rai area names where university is located
      'ดอยตอง', 'Doi Tung', 'เชียงราย', 'Chiang Rai',
      
      // University campus area
      'มหาวิทยาลัยแม่ฟ้าหลวง เชียงราย', 'Mae Fah Luang University Chiang Rai'
    ];
    
    const searchText = `${buyerProvince || ''} ${buyerAddress || ''}`.toLowerCase();
    
    return universityIndicators.some(indicator => 
      searchText.includes(indicator.toLowerCase())
    );
  }

  /**
   * Get shipping instructions for Mae Fah Luang University
   */
  static getUniversityShippingInstructions(): string {
    return `🎓 FREE DELIVERY for Mae Fah Luang University students and staff!
    
📍 University Address: 333 Moo 1, Thasud, Mueang Chiang Rai District, Chiang Rai 57100
🚚 Delivery to: Campus main gate or designated pickup points
⏰ Delivery Time: Same day (within university operating hours)
💰 Cost: FREE for all orders to university area

Contact us if you need delivery to specific building or dormitory.`;
  }

  /**
   * Calculate special pricing for university orders
   */
  static applyUniversityPricing(baseCost: number, isEligible: boolean): number {
    return isEligible ? 0 : baseCost; // Free delivery if eligible
  }
}