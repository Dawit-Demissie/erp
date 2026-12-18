// Room Types Definition
export interface Room {
  id: string;
  nameEn: string;
  nameAm: string;
  categoryEn: string;
  categoryAm: string;
  price: number;
  image: string;
  sizeEn: string;
  sizeAm: string;
  capacityEn: string;
  capacityAm: string;
  amenitiesAm: string[];
  amenitiesEn: string[];
  descriptionEn: string;
  descriptionAm: string;
  rating?: number;
  badge?: { en: string; am: string };
}

// Food & Drink Types Definition
export interface MenuItem {
  id: string;
  nameEn: string;
  nameAm: string;
  category: 'food' | 'drink' | 'ethiopian';
  categoryLabelEn: string;
  categoryLabelAm: string;
  price: number;
  image: string;
  tagsEn: string[];
  tagsAm: string[];
  descriptionEn: string;
  descriptionAm: string;
  prepTime?: string;
  prepTimeAm?: string;
  badge?: string;
  badgeAm?: string;
}

export const getRoomImage = (roomType?: string, customImage?: string) => {
  if (customImage && customImage.trim()) return customImage;
  const t = (roomType || '').toLowerCase();
  if (t.includes('vip') || t.includes('suite') || t.includes('president')) return '/images/room_presidential.jpg';
  if (t.includes('double') || t.includes('deluxe')) return '/images/room_deluxe.jpg';
  if (t.includes('penthouse')) return 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=600&q=80';
  return 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=600&q=80';
};

export const getRoomTypeNames = (type?: string) => {
  const t = (type || '').toLowerCase();
  if (t.includes('single') || t.includes('ነጠላ')) return { en: 'Single Room', am: 'ነጠላ ክፍል', catEn: 'SINGLE', catAm: 'ነጠላ' };
  if (t.includes('double') || t.includes('ድርብ')) return { en: 'Double Room', am: 'ድርብ ክፍል', catEn: 'DOUBLE', catAm: 'ድርብ' };
  if (t.includes('deluxe') || t.includes('ዴሉክስ')) return { en: 'Deluxe Suite', am: 'ዴሉክስ ሱይት', catEn: 'DELUXE', catAm: 'ዴሉክስ' };
  if (t.includes('president') || t.includes('ፕሬዝዳንት')) return { en: 'Presidential Suite', am: 'ፕሬዝዳንታዊ ሱይት', catEn: 'PRESIDENTIAL', catAm: 'ፕሬዝዳንታዊ' };
  if (t.includes('vip') || t.includes('ቪአይፒ')) return { en: 'VIP Suite', am: 'ቪአይፒ ሱይት', catEn: 'VIP SUITE', catAm: 'ቪአይፒ' };
  if (t.includes('penthouse') || t.includes('ፔንት')) return { en: 'Royal Penthouse', am: 'ሮያል ፔንትሃውስ', catEn: 'ROYAL PENTHOUSE', catAm: 'ሮያል ፔንትሃውስ' };
  if (t.includes('suite') || t.includes('ሱይት')) return { en: 'Executive Suite', am: 'ኤግዚክዩቲቭ ሱይት', catEn: 'EXECUTIVE SUITE', catAm: 'ኤግዚክዩቲቭ' };
  return { en: type || 'Standard Room', am: type || 'መደበኛ ክፍል', catEn: (type || 'STANDARD').toUpperCase(), catAm: type || 'መደበኛ' };
};

export const ROOMS_DATA: Room[] = [
  {
    id: 'room-101',
    nameEn: 'Single #101',
    nameAm: 'ነጠላ ክፍል #101',
    categoryEn: 'SINGLE',
    categoryAm: 'ነጠላ',
    price: 1500,
    image: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=600&q=80',
    sizeEn: '1st Floor',
    sizeAm: '1ኛ ፎቅ',
    capacityEn: 'Up to 1',
    capacityAm: 'እስከ 1 እንግዳ',
    amenitiesEn: ['Breakfast included', 'High-speed Wi-Fi', '1 king bed'],
    amenitiesAm: ['ቁርስ ተካቷል', 'ፈጣን ዋይፋይ', '1 ንጉሣዊ አልጋ'],
    descriptionEn: 'Standard single room with modern amenities and luxury comfort.',
    descriptionAm: 'ምቹና ዘመናዊ ነጠላ ክፍል ከሁሉም መገልገያዎች ጋር::',
    rating: 4.9,
    badge: { en: 'Guest favorite', am: 'የእንግዶች ተወዳጅ' },
  },
  {
    id: 'room-102',
    nameEn: 'Single #102',
    nameAm: 'ነጠላ ክፍል #102',
    categoryEn: 'SINGLE',
    categoryAm: 'ነጠላ',
    price: 1500,
    image: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=600&q=80',
    sizeEn: '1st Floor',
    sizeAm: '1ኛ ፎቅ',
    capacityEn: 'Up to 1',
    capacityAm: 'እስከ 1 እንግዳ',
    amenitiesEn: ['Breakfast included', 'High-speed Wi-Fi', '1 king bed'],
    amenitiesAm: ['ቁርስ ተካቷል', 'ፈጣን ዋይፋይ', '1 ንጉሣዊ አልጋ'],
    descriptionEn: 'Standard single room with modern amenities and luxury comfort.',
    descriptionAm: 'ምቹና ዘመናዊ ነጠላ ክፍል ከሁሉም መገልገያዎች ጋር::',
    rating: 4.9,
    badge: { en: 'Guest favorite', am: 'የእንግዶች ተወዳጅ' },
  },
  {
    id: 'room-201',
    nameEn: 'Double #201',
    nameAm: 'ድርብ ክፍል #201',
    categoryEn: 'DOUBLE',
    categoryAm: 'ድርብ',
    price: 2500,
    image: '/images/room_deluxe.jpg',
    sizeEn: '2nd Floor',
    sizeAm: '2ኛ ፎቅ',
    capacityEn: 'Up to 2',
    capacityAm: 'እስከ 2 እንግዶች',
    amenitiesEn: ['Breakfast included', 'High-speed Wi-Fi', '2 king bed'],
    amenitiesAm: ['ቁርስ ተካቷል', 'ፈጣን ዋይፋይ', '2 ንጉሣዊ አልጋ'],
    descriptionEn: 'Double occupancy room with scenic views and premium bedding.',
    descriptionAm: 'ሰፊና ማራኪ ድርብ ክፍል ከሁለት ንጉሣዊ አልጋዎች ጋር::',
    rating: 4.9,
    badge: { en: 'Guest favorite', am: 'የእንግዶች ተወዳጅ' },
  },
  {
    id: 'room-204',
    nameEn: 'Double #204',
    nameAm: 'ድርብ ክፍል #204',
    categoryEn: 'DOUBLE',
    categoryAm: 'ድርብ',
    price: 2500,
    image: '/images/room_deluxe.jpg',
    sizeEn: '2nd Floor',
    sizeAm: '2ኛ ፎቅ',
    capacityEn: 'Up to 2',
    capacityAm: 'እስከ 2 እንግዶች',
    amenitiesEn: ['Breakfast included', 'High-speed Wi-Fi', '2 king bed'],
    amenitiesAm: ['ቁርስ ተካቷል', 'ፈጣን ዋይፋይ', '2 ንጉሣዊ አልጋ'],
    descriptionEn: 'Double occupancy room with scenic views and premium bedding.',
    descriptionAm: 'ሰፊና ማራኪ ድርብ ክፍል ከሁለት ንጉሣዊ አልጋዎች ጋር::',
    rating: 4.9,
    badge: { en: 'Guest favorite', am: 'የእንግዶች ተወዳጅ' },
  },
  {
    id: 'room-302',
    nameEn: 'Double #302',
    nameAm: 'ድርብ ክፍል #302',
    categoryEn: 'DOUBLE',
    categoryAm: 'ድርብ',
    price: 2500,
    image: '/images/room_deluxe.jpg',
    sizeEn: '3rd Floor',
    sizeAm: '3ኛ ፎቅ',
    capacityEn: 'Up to 2',
    capacityAm: 'እስከ 2 እንግዶች',
    amenitiesEn: ['Breakfast included', 'High-speed Wi-Fi', '2 king bed'],
    amenitiesAm: ['ቁርስ ተካቷል', 'ፈጣን ዋይፋይ', '2 ንጉሣዊ አልጋ'],
    descriptionEn: 'Double occupancy room on the 3rd floor with panoramic balcony view.',
    descriptionAm: 'በ 3ኛ ፎቅ ላይ የሚገኝ ማራኪ ድርብ ክፍል ከበረንዳ እይታ ጋር::',
    rating: 4.9,
    badge: { en: 'Guest favorite', am: 'የእንግዶች ተወዳጅ' },
  },
  {
    id: 'room-501',
    nameEn: 'VIP Suite #501',
    nameAm: 'ቪአይፒ ሱይት #501',
    categoryEn: 'VIP SUITE',
    categoryAm: 'ቪአይፒ ሱይት',
    price: 5000,
    image: '/images/room_presidential.jpg',
    sizeEn: '5th Floor',
    sizeAm: '5ኛ ፎቅ',
    capacityEn: 'Up to 4',
    capacityAm: 'እስከ 4 እንግዶች',
    amenitiesEn: ['Marble Jacuzzi', 'Private Balcony', '24/7 Butler Service'],
    amenitiesAm: ['የመርመር ጃኩዚ', 'የግል በረንዳ', 'የ24 ሰዓት የግል ረዳት'],
    descriptionEn: 'Royal presidential suite with private lounge & jacuzzi on the 5th floor.',
    descriptionAm: 'የተንጣለለ እይታ፣ ንጉሣዊ ማርብል ዲዛይን እና የ24 ሰዓት የግል ረዳት አገልግሎት ያካተተ::',
    rating: 5.0,
    badge: { en: 'Signature Suite', am: 'የሆቴሉ መለያ ሱይት' },
  },
  {
    id: 'room-ph-1',
    nameEn: 'Royal Penthouse PH-1',
    nameAm: 'ሮያል ፔንትሃውስ PH-1',
    categoryEn: 'ROYAL PENTHOUSE',
    categoryAm: 'ሮያል ፔንትሃውስ',
    price: 9500,
    image: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80',
    sizeEn: '6th Floor',
    sizeAm: '6ኛ ፎቅ',
    capacityEn: 'Up to 6',
    capacityAm: 'እስከ 6 እንግዶች',
    amenitiesEn: ['Private Infinity Pool', '360° Terrace', 'Private Chef Kitchen'],
    amenitiesAm: ['የግል ዋና ገንዳ', '360° ሰፊ በረንዳ', 'የግል ሼፍ ማብሰያ'],
    descriptionEn: 'Top floor penthouse with 360 private terrace & butler service.',
    descriptionAm: 'የራሱ የዋና ገንዳ እና የከተማው 360° ማራኪ እይታ ያለው ቪላ::',
    rating: 4.9,
    badge: { en: 'Exclusive Villa', am: 'ልዩ ቪላ' },
  }
];

export const MENU_DATA: MenuItem[] = [
  // ── Steaks & Seafood ──
  {
    id: '101',
    nameEn: 'A5 Miyazaki Wagyu Ribeye & Truffle',
    nameAm: 'ዋግዩ ስቴክ በትሩፍል ሶስ',
    category: 'food',
    categoryLabelEn: 'STEAKS & SEAFOOD',
    categoryLabelAm: 'ስቴክ እና ዓሳ',
    price: 185,
    image: '/images/food_steak.jpg',
    tagsEn: ['Chef Special', 'Aged Wagyu', 'Gluten Free'],
    tagsAm: ['የሼፉ ምርጥ', 'ዋግዩ የበሬ ሥጋ', 'ግሉተን ፉሪ'],
    descriptionEn: 'Prime dry-aged Wagyu beef medallion served with black truffle reduction, microgreens, and roasted heirloom roots.',
    descriptionAm: 'በልዩ ሁኔታ የታሸገ የዋግዩ የበሬ ስቴክ፣ በጥቁር ትሩፍል መረቅ እና ከተጠበሱ አትክልቶች ጋር የቀረበ::',
    prepTime: '15m prep',
    prepTimeAm: '15 ደቂቃ ዝግጅት',
    badge: 'Chef Special',
    badgeAm: 'የሼፉ ምርጥ',
  },
  {
    id: '102',
    nameEn: 'Atlantic Salmon Fillet & Asparagus',
    nameAm: 'የአትላንቲክ ሳልሞን ዓሳ ፊሌ',
    category: 'food',
    categoryLabelEn: 'STEAKS & SEAFOOD',
    categoryLabelAm: 'ስቴክ እና ዓሳ',
    price: 68,
    image: 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?auto=format&fit=crop&w=1200&q=80',
    tagsEn: ['Fresh Salmon', 'Lemon Butter', 'Healthy'],
    tagsAm: ['ትኩስ ሳልሞን', 'ቅቤ ሶስ', 'ጤናማ'],
    descriptionEn: 'Crispy skin Atlantic salmon pan-seared with herb garlic butter, baby asparagus, and lemon emulsion.',
    descriptionAm: 'በጥንቃቄ የተጠበሰ የአትላንቲክ ሳልሞን ዓሳ ከነጭ ሽንኩርት ቅቤና አትክልቶች ጋር::',
    prepTime: '18m prep',
    prepTimeAm: '18 ደቂቃ ዝግጅት',
    badge: 'Seafood',
    badgeAm: 'የባሕር ምግብ',
  },
  {
    id: '103',
    nameEn: 'Special Tibs & Awaze',
    nameAm: 'ስፔሻል ጥብስ ከአዋዜ ጋር',
    category: 'food',
    categoryLabelEn: 'STEAKS & SEAFOOD',
    categoryLabelAm: 'ስቴክ እና ጥብስ',
    price: 480,
    image: '/images/food_steak.jpg',
    tagsEn: ['Prime Beef', 'Sizzling', 'Fresh & Hot'],
    tagsAm: ['ጥሩ ስጋ', 'የጋለ ጥብስ', 'ትኩስ'],
    descriptionEn: 'Tender prime beef cubes sautéed with onions, rosemary, and jalapeño peppers, served sizzling hot.',
    descriptionAm: 'በጥሩ ስጋ፣ ፔፐር እና ሮዝመሪ የተጠበሰ የበሬ ጥብስ በሸክላ የቀረበ::',
    prepTime: '15m prep',
    prepTimeAm: '15 ደቂቃ ዝግጅት',
    badge: 'Fresh & Hot',
    badgeAm: 'ትኩስ',
  },

  // ── Fine Dining & Modern Gourmet ──
  {
    id: '104',
    nameEn: 'Royal Sovereign Caviar & Brioche',
    nameAm: 'ሮያል ካቪያር እና ብሪዮሽ',
    category: 'food',
    categoryLabelEn: 'FINE DINING',
    categoryLabelAm: 'የቅንጦት ምግብ',
    price: 52,
    image: 'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&w=1200&q=80',
    tagsEn: ['Beluga Caviar', 'Brioche', 'Gourmet'],
    tagsAm: ['ካቪያር', 'ብሪዮሽ', 'ልዩ ምግብ'],
    descriptionEn: 'Poached organic eggs, house-cured King salmon, saffron hollandaise, golden Ossetra caviar, brioche.',
    descriptionAm: 'በዛፍራን መረቅ የተሸለመ የጎልደን ኦሴትራ ካቪያር ከጣፋጭ ብሪዮሽ ጋር የቀረበ::',
    prepTime: '12m prep',
    prepTimeAm: '12 ደቂቃ ዝግጅት',
    badge: 'Fine Dining',
    badgeAm: 'የቅንጦት ምግብ',
  },
  {
    id: '105',
    nameEn: 'Italian Pasta al Pomodoro',
    nameAm: 'ጣሊያናዊ ፓስታ',
    category: 'food',
    categoryLabelEn: 'MODERN GOURMET',
    categoryLabelAm: 'ዘመናዊ ምግብ',
    price: 350,
    image: 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=600&q=80',
    tagsEn: ['Italian Recipe', 'Parmesan', 'Fresh Basil'],
    tagsAm: ['ጣሊያናዊ ምግብ', 'ፓርሜሳን', 'ፈጣን'],
    descriptionEn: 'Classic al dente Italian pasta prepared with rich vine-ripened pomodoro sauce, aged parmesan cheese, and basil.',
    descriptionAm: 'በቲማቲም ስስ፣ ፓርሜሳን ቺዝ እና ባሲል የተሰራ ጣሊያናዊ ፓስታ::',
    prepTime: '12m prep',
    prepTimeAm: '12 ደቂቃ ዝግጅት',
    badge: 'Fast Prep',
    badgeAm: 'ፈጣን',
  },

  // ── Breakfast ──
  {
    id: '106',
    nameEn: 'Avocado Tartine & Poached Eggs',
    nameAm: 'አቮካዶ ታርቲን ከእንቁላል ጋር',
    category: 'food',
    categoryLabelEn: 'BREAKFAST',
    categoryLabelAm: 'የጠዋት ቁርስ',
    price: 28,
    image: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=1200&q=80',
    tagsEn: ['Organic Sourdough', 'Poached Egg', 'Breakfast'],
    tagsAm: ['ኦርጋኒክ ዳቦ', 'እንቁላል', 'ቁርስ'],
    descriptionEn: 'Artisan sourdough, smashed Hass avocado, free-range poached eggs, microgreens, and white truffle oil.',
    descriptionAm: 'በኦርጋኒክ ዳቦ፣ በጣፋጭ አቮካዶ እና በእንቁላል የተዘጋጀ የጠዋት ቁርስ::',
    prepTime: '10m prep',
    prepTimeAm: '10 ደቂቃ ዝግጅት',
    badge: 'Breakfast',
    badgeAm: 'የጠዋት ቁርስ',
  },

  // ── Ethiopian Heritage ──
  {
    id: '107',
    nameEn: 'Royal Ethiopian Doro Wat Platter',
    nameAm: 'ንጉሣዊ የሆቴሉ ዶሮ ወጥ',
    category: 'ethiopian',
    categoryLabelEn: 'ETHIOPIAN HERITAGE',
    categoryLabelAm: 'ባህላዊ ምግብ',
    price: 500,
    image: '/images/food_ethiopian.jpg',
    tagsEn: ['Authentic', 'Organic Berbere', 'Royal Recipe'],
    tagsAm: ['ባህላዊ', 'ኦርጋኒክ በርበሬ', 'ንጉሣዊ ምግቦች'],
    descriptionEn: 'Slow-cooked organic chicken stew seasoned with family Berbere, spiced clarified butter, boiled eggs, and fresh Injera.',
    descriptionAm: 'ባህላዊ የሀበሻ ዶሮ ወጥ ከቤት ውስጥ ቅቤ፣ እንቁላል እና አዲስ እንጀራ ጋር የቀረበ::',
    prepTime: '20m prep',
    prepTimeAm: '20 ደቂቃ ዝግጅት',
    badge: 'Heritage',
    badgeAm: 'ባህላዊ ቅርስ',
  },
  {
    id: '108',
    nameEn: 'Special Kitfo Platter',
    nameAm: 'ልዩ የክትፎ ፍላጎት',
    category: 'ethiopian',
    categoryLabelEn: 'ETHIOPIAN HERITAGE',
    categoryLabelAm: 'ባህላዊ ምግብ',
    price: 450,
    image: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80',
    tagsEn: ['Prime Beef', 'Spiced Butter', 'Mitmita & Ayib'],
    tagsAm: ['ንጹህ ቅቤ', 'ሚጥሚጣ', 'አይብ'],
    descriptionEn: 'Finely minced prime lean beef seasoned with spiced clarified butter, mitmita, and served with cottage cheese and kocho.',
    descriptionAm: 'በንጹህ ቅቤ፣ ሚጥሚጣ እና አይብ የተዘጋጀ የሀበሻ ክትፎ::',
    prepTime: '15m prep',
    prepTimeAm: '15 ደቂቃ ዝግጅት',
    badge: 'AI Pick',
    badgeAm: 'ምርጥ ምርጫ',
  },
  {
    id: '109',
    nameEn: 'Special Shekla Tibs & Awaze',
    nameAm: 'ልዩ የሸክላ ጥብስ ከአዋዜ ጋር',
    category: 'ethiopian',
    categoryLabelEn: 'ETHIOPIAN HERITAGE',
    categoryLabelAm: 'ባህላዊ ምግብ',
    price: 340,
    image: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=1200&q=80',
    tagsEn: ['Sizzling Clay', 'Prime Beef', 'Spicy Awaze'],
    tagsAm: ['የሸክላ ጥብስ', 'የለመለመ ሥጋ', 'አዋዜ'],
    descriptionEn: 'Tender prime beef cubes sautéed with onions, rosemary, and jalapeño peppers, served in a fiery clay dish.',
    descriptionAm: 'በሸክላ የጋለ የለመለመ የጥብስ ሥጋ ከቃሪያ፣ ሽንኩርትና አዋዜ ጋር የቀረበ::',
    prepTime: '15m prep',
    prepTimeAm: '15 ደቂቃ ዝግጅት',
    badge: 'Heritage',
    badgeAm: 'ባህላዊ ቅርስ',
  },

  // ── Beverages, Vintage Wine & Cocktails ──
  {
    id: '110',
    nameEn: 'Dom Pérignon Vintage 2013 Brut',
    nameAm: 'ዶም ፔሪኞን የፈረንሳይ ሻምፓኝ',
    category: 'drink',
    categoryLabelEn: 'VINTAGE CELLAR',
    categoryLabelAm: 'የተመረጠ ሻምፓኝ',
    price: 360,
    image: '/images/drink_cocktail.jpg',
    tagsEn: ['2013 Brut', 'Champagne', 'Cellar Reserve'],
    tagsAm: ['2013', 'ሻምፓኝ', 'የተመረጠ'],
    descriptionEn: 'Épernay, Champagne, France. Crisp minerality, brioche nuances, exquisite effervescence.',
    descriptionAm: 'ከፈረንሳይ ሻምፓኝ ግዛት የተመረጠ፣ ዕድሜ ጠገብና ጣፋጭ የወይን ጠጅ::',
    prepTime: '5m prep',
    prepTimeAm: '5 ደቂቃ ዝግጅት',
    badge: 'Vintage Cellar',
    badgeAm: 'የተመረጠ ሻምፓኝ',
  },
  {
    id: '111',
    nameEn: 'Château Margaux Premier Grand Cru 2015',
    nameAm: 'ሻቶ ማርጎ ቀይ ወይን',
    category: 'drink',
    categoryLabelEn: 'VINTAGE CELLAR',
    categoryLabelAm: 'የተመረጠ ቀይ ወይን',
    price: 890,
    image: 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=1200&q=80',
    tagsEn: ['2015 Vintage', 'Grand Cru', 'Sommelier Pick'],
    tagsAm: ['2015 ወይን', 'የተመረጠ', 'ኦክ'],
    descriptionEn: 'Bordeaux, France. Intense blackberry, violet, tobacco leaf, velvety silky tannins.',
    descriptionAm: 'ከሆቴላችን ልዩ የወይን ማከማቻ የተመረጠ፣ ዕድሜ ጠገብና ጣፋጭ የፈረንሳይ ቀይ ወይን ጠጅ::',
    prepTime: '10m prep',
    prepTimeAm: '10 ደቂቃ ዝግጅት',
    badge: 'Vintage Cellar',
    badgeAm: 'የተመረጠ ወይን',
  },
  {
    id: '112',
    nameEn: 'Golden Sunset Smoked Bourbon Old Fashioned',
    nameAm: 'ጎልደን ሳንሴት ልዩ ኮክቴል',
    category: 'drink',
    categoryLabelEn: 'CRAFT COCKTAIL',
    categoryLabelAm: 'ልዩ ኮክቴል',
    price: 45,
    image: 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?auto=format&fit=crop&w=1200&q=80',
    tagsEn: ['Oak Smoked', 'Angostura Bitters', 'Orange Peel'],
    tagsAm: ['የተጨሰ', 'ቢተር', 'የብርቱካን ልጣጭ'],
    descriptionEn: 'Artisanal aged bourbon infused with spiced bitters, flamed orange peel, and hickory smoke.',
    descriptionAm: 'በልዩ ሁኔታ በኦክ ጭስ የተዘጋጀ፣ በብርቱካን መአዛ የተሸለመ የቅንጦት ኮክቴል::',
    prepTime: '8m prep',
    prepTimeAm: '8 ደቂቃ ዝግጅት',
    badge: 'Craft Drinks',
    badgeAm: 'ልዩ ኮክቴል',
  },
  {
    id: '113',
    nameEn: 'Royal Ethiopian Coffee Ceremony',
    nameAm: 'ንጉሣዊ የቡና ፍላት ሥነ-ሥርዓት',
    category: 'drink',
    categoryLabelEn: 'COFFEE CEREMONY',
    categoryLabelAm: 'የቡና ሥነ-ሥርዓት',
    price: 18,
    image: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=1200&q=80',
    tagsEn: ['Fresh Roast', 'Jebena Brew', 'Frankincense'],
    tagsAm: ['በእሳት የተቆላ', 'የጅበና ቡና', 'ዕጣን'],
    descriptionEn: 'Authentic live roasted Yirgacheffe Arabica coffee brewed in traditional clay Jebena with frankincense aromatherapy.',
    descriptionAm: 'በዓይነቱ ልዩ የሆነ የይርጋጨፌ ቡና በጅበና ተፈልቶ ከዕጣን ጠረን ጋር የሚቀርብ የሀበሻ ቡና::',
    prepTime: '15m prep',
    prepTimeAm: '15 ደቂቃ ዝግጅት',
    badge: 'Ceremony',
    badgeAm: 'የቡና ሥነ-ሥርዓት',
  },
  {
    id: '114',
    nameEn: 'Fresh Tropical Juice & Smoothie',
    nameAm: 'የፍራፍሬ ጭማቂ',
    category: 'drink',
    categoryLabelEn: 'BEVERAGES & DRINKS',
    categoryLabelAm: 'መጠጦች',
    price: 150,
    image: 'https://images.unsplash.com/photo-1613478223719-2ab802602423?auto=format&fit=crop&w=600&q=80',
    tagsEn: ['Avocado Mango Papaya', 'Fresh Lime', 'Cold Pressed'],
    tagsAm: ['አቮካዶ ማንጎ ፓፓያ', 'ትኩስ ሎሚ', 'ተፈጥሯዊ'],
    descriptionEn: 'Freshly blended Hass avocado, organic mango, and sun-ripened papaya with a zest of lime.',
    descriptionAm: 'ከአቮካዶ፣ ማንጎ እና ፓፓያ የተዘጋጀ ትኩስ የተፈጥሮ ጭማቂ::',
    prepTime: '5m prep',
    prepTimeAm: '5 ደቂቃ ዝግጅት',
    badge: 'Fresh Drink',
    badgeAm: 'ትኩስ ጭማቂ',
  },
  {
    id: '115',
    nameEn: 'Golden Cocktail - 24k Gold',
    nameAm: 'ወርቃማው ኤሊክሲር ኮክቴል',
    category: 'drink',
    categoryLabelEn: 'CRAFT COCKTAIL',
    categoryLabelAm: 'ልዩ ኮክቴል',
    price: 280,
    image: '/images/drink_cocktail.jpg',
    tagsEn: ['24k Edible Gold', 'Signature Drink', 'Tropical Fruit'],
    tagsAm: ['24ካ ወርቅ', 'የሆቴሉ መለያ', 'ፍራፍሬ'],
    descriptionEn: 'Handcrafted signature cocktail infused with 24-karat edible gold leaves and exotic tropical fruits.',
    descriptionAm: 'በ24 ካራት ወርቅ ቅጠልና በተመረጡ ፍራፍሬዎች የተዘጋጀ የሆቴሉ መለያ መጠጥ::',
    prepTime: '8m prep',
    prepTimeAm: '8 ደቂቃ ዝግጅት',
    badge: '24k Gold',
    badgeAm: '24ካ ወርቅ',
  },
];

export const translateTag = (tag: string, targetLang: 'en' | 'am'): string => {
  if (!tag) return targetLang === 'am' ? 'ምርጥ' : 'Gourmet';
  const clean = tag.trim().toLowerCase();

  const dict: Record<string, { en: string; am: string }> = {
    'ተወዳጅ': { en: 'Popular', am: 'ተወዳጅ' },
    'popular': { en: 'Popular', am: 'ተወዳጅ' },
    'ፈጣን': { en: 'Fast Prep', am: 'ፈጣን' },
    'fast': { en: 'Fast Prep', am: 'ፈጣን' },
    'fast prep': { en: 'Fast Prep', am: 'ፈጣን' },
    'ትኩስ': { en: 'Fresh & Hot', am: 'ትኩስ' },
    'fresh': { en: 'Fresh', am: 'ትኩስ' },
    'fresh & hot': { en: 'Fresh & Hot', am: 'ትኩስ' },
    'gourmet': { en: 'Gourmet', am: 'ልዩ ጣፋጭ' },
    'ልዩ': { en: 'Special', am: 'ልዩ' },
    'ልዩ ጣፋጭ': { en: 'Gourmet', am: 'ልዩ ጣፋጭ' },
    'ልዩ ምግብ': { en: 'Special Dish', am: 'ልዩ ምግብ' },
    'chef special': { en: 'Chef Special', am: 'የሼፉ ምርጥ' },
    'የሼፉ ምርጥ': { en: 'Chef Special', am: 'የሼፉ ምርጥ' },
    'heritage': { en: 'Heritage', am: 'ባህላዊ ቅርስ' },
    'ባህላዊ': { en: 'Heritage', am: 'ባህላዊ' },
    'ባህላዊ ቅርስ': { en: 'Heritage', am: 'ባህላዊ ቅርስ' },
    'ai pick': { en: 'AI Pick', am: 'ምርጥ ምርጫ' },
    'ምርጥ ምርጫ': { en: 'AI Pick', am: 'ምርጥ ምርጫ' },
    'seafood': { en: 'Seafood', am: 'የባሕር ምግብ' },
    'የባሕር ምግብ': { en: 'Seafood', am: 'የባሕር ምግብ' },
    'fine dining': { en: 'Fine Dining', am: 'የቅንጦት ምግብ' },
    'የቅንጦት ምግብ': { en: 'Fine Dining', am: 'የቅንጦት ምግብ' },
    'breakfast': { en: 'Breakfast', am: 'የጠዋት ቁርስ' },
    'ቁርስ': { en: 'Breakfast', am: 'የጠዋት ቁርስ' },
    'የጠዋት ቁርስ': { en: 'Breakfast', am: 'የጠዋት ቁርስ' },
    'ceremony': { en: 'Ceremony', am: 'ሥነ-ሥርዓት' },
    'ሥነ-ሥርዓት': { en: 'Ceremony', am: 'ሥነ-ሥርዓት' },
    'vintage cellar': { en: 'Vintage Cellar', am: 'የወይን ማከማቻ' },
    'የወይን ማከማቻ': { en: 'Vintage Cellar', am: 'የወይን ማከማቻ' },
    'craft drinks': { en: 'Craft Drinks', am: 'ልዩ መጠጥ' },
    'ልዩ መጠጥ': { en: 'Craft Drinks', am: 'ልዩ መጠጥ' },
    'ልዩ ኮክቴል': { en: 'Craft Cocktail', am: 'ልዩ ኮክቴል' },
    '24k gold': { en: '24k Gold', am: '24ካ ወርቅ' },
    'fresh drink': { en: 'Fresh Drink', am: 'ትኩስ ጭማቂ' },
    'ትኩስ ጭማቂ': { en: 'Fresh Drink', am: 'ትኩስ ጭማቂ' },
    'chilled': { en: 'Chilled', am: 'ቀዝቃዛ' },
    'ቀዝቃዛ': { en: 'Chilled', am: 'ቀዝቃዛ' },
  };

  if (dict[clean]) {
    return dict[clean][targetLang];
  }

  const hasEthiopic = /[\u1200-\u137F]/.test(tag);
  if (targetLang === 'en' && hasEthiopic) return 'Special';
  if (targetLang === 'am' && !hasEthiopic) return 'ልዩ ምርጫ';
  return tag;
};

export const getCleanItemName = (item: MenuItem, targetLang: 'en' | 'am'): string => {
  const rawTarget = targetLang === 'am' ? item.nameAm : item.nameEn;
  const rawFallback = targetLang === 'am' ? item.nameEn : item.nameAm;
  const str = (rawTarget || rawFallback || '').trim();

  const mixedMatch = str.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
  if (mixedMatch) {
    const part1 = mixedMatch[1].trim();
    const part2 = mixedMatch[2].trim();
    const hasEthiopic1 = /[\u1200-\u137F]/.test(part1);
    const hasEthiopic2 = /[\u1200-\u137F]/.test(part2);

    if (targetLang === 'am') {
      if (hasEthiopic1) return part1;
      if (hasEthiopic2) return part2;
    } else {
      if (!hasEthiopic1 && part1) return part1;
      if (!hasEthiopic2 && part2) return part2;
    }
  }

  if (targetLang === 'en' && /[\u1200-\u137F]/.test(str)) {
    if (rawFallback && !/[\u1200-\u137F]/.test(rawFallback)) {
      return rawFallback.replace(/\s*\([^)]*\)\s*/g, '').trim();
    }
    const lower = str.toLowerCase();
    if (lower.includes('ዶሮ') || lower.includes('doro')) return 'Royal Ethiopian Doro Wat Platter';
    if (lower.includes('ጥብስ') || lower.includes('tibs')) return 'Special Beef Tibs & Awaze';
    if (lower.includes('ፓስታ') || lower.includes('pasta')) return 'Italian Pasta al Pomodoro';
    if (lower.includes('ክትፎ') || lower.includes('kitfo')) return 'Special Kitfo Platter';
    if (lower.includes('ጭማቂ') || lower.includes('juice')) return 'Fresh Seasonal Fruit Juice';
    if (lower.includes('ስቴክ') || lower.includes('steak') || lower.includes('wagyu')) return 'A5 Miyazaki Wagyu Ribeye & Truffle';
    if (lower.includes('ሳልሞን') || lower.includes('salmon')) return 'Atlantic Salmon Fillet & Asparagus';
    if (lower.includes('ካቪያር') || lower.includes('caviar')) return 'Royal Sovereign Caviar & Brioche';
    if (lower.includes('አቮካዶ') || lower.includes('avocado')) return 'Avocado Tartine & Poached Eggs';
    if (lower.includes('ቡና') || lower.includes('coffee')) return 'Royal Ethiopian Coffee Ceremony';
    if (lower.includes('ኮክቴል') || lower.includes('cocktail')) return 'Golden Cocktail - 24k Gold';
    if (lower.includes('ሻምፓኝ') || lower.includes('champagne') || lower.includes('perignon')) return 'Dom Pérignon Vintage 2013 Brut';
    if (lower.includes('ወይን') || lower.includes('wine') || lower.includes('margaux')) return 'Château Margaux Premier Grand Cru 2015';
  }

  if (targetLang === 'am' && !/[\u1200-\u137F]/.test(str)) {
    if (rawFallback && /[\u1200-\u137F]/.test(rawFallback)) {
      return rawFallback.replace(/\s*\([^)]*\)\s*/g, '').trim();
    }
    const lower = str.toLowerCase();
    if (lower.includes('doro') || lower.includes('chicken')) return 'ንጉሣዊ ዶሮ ወጥ';
    if (lower.includes('tibs') || lower.includes('beef')) return 'ልዩ የሸክላ ጥብስ';
    if (lower.includes('pasta')) return 'ጣሊያናዊ ፓስታ';
    if (lower.includes('kitfo')) return 'ልዩ የክትፎ ፍላጎት';
    if (lower.includes('juice') || lower.includes('smoothie')) return 'የፍራፍሬ ጭማቂ';
    if (lower.includes('wagyu') || lower.includes('steak')) return 'ዋግዩ ስቴክ በትሩፍል ሶስ';
    if (lower.includes('salmon')) return 'የአትላንቲክ ሳልሞን ዓሳ';
    if (lower.includes('caviar')) return 'ሮያል ካቪያር እና ብሪዮሽ';
    if (lower.includes('avocado')) return 'አቮካዶ ታርቲን ከእንቁላል ጋር';
    if (lower.includes('coffee')) return 'ንጉሣዊ የቡና ፍላት ሥነ-ሥርዓት';
    if (lower.includes('cocktail')) return 'ወርቃማው ኤሊክሲር ኮክቴል';
    if (lower.includes('perignon')) return 'ዶም ፔሪኞን የፈረንሳይ ሻምፓኝ';
    if (lower.includes('margaux')) return 'ሻቶ ማርጎ ቀይ ወይን';
  }

  return str.replace(/\s*\([^)]*\)\s*/g, '').trim();
};

export const getCleanDescription = (item: MenuItem, targetLang: 'en' | 'am'): string => {
  const rawTarget = targetLang === 'am' ? item.descriptionAm : item.descriptionEn;
  const str = (rawTarget || '').trim();

  if (targetLang === 'en' && /[\u1200-\u137F]/.test(str)) {
    const lower = (item.nameEn || item.nameAm || '').toLowerCase();
    if (lower.includes('doro')) return 'Slow-cooked organic chicken stew seasoned with spiced butter, boiled eggs, and fresh injera.';
    if (lower.includes('tibs')) return 'Tender prime beef cubes sautéed with onions, rosemary, and jalapeño peppers in clay dish.';
    if (lower.includes('pasta')) return 'Classic Italian pasta prepared with rich pomodoro sauce, fresh basil, and parmesan.';
    if (lower.includes('kitfo')) return 'Finely minced lean beef seasoned with spiced clarified butter, mitmita, and cottage cheese.';
    if (lower.includes('juice')) return 'Fresh blended tropical avocado, mango, and papaya fruit smoothie with lime.';
    return 'Deliciously prepared with authentic ingredients by our master chefs.';
  }

  if (targetLang === 'am' && !/[\u1200-\u137F]/.test(str)) {
    const lower = (item.nameEn || item.nameAm || '').toLowerCase();
    if (lower.includes('doro')) return 'በጥንቃቄ በተዘጋጀ በርበሬ እና የሀበሻ ቅቤ የተሰራ ጣፋጭ የዶሮ ወጥ ከእንቁላል እና ከአዲስ እንጀራ ጋር የቀረበ::';
    if (lower.includes('tibs')) return 'በሸክላ የጋለ የለመለመ የጥብስ ሥጋ ከቃሪያ፣ ሽንኩርትና አዋዜ ጋር የቀረበ::';
    if (lower.includes('pasta')) return 'በቲማቲም ስስ፣ ፓርሜሳን ቺዝ እና ባሲል የተሰራ ጣሊያናዊ ፓስታ::';
    if (lower.includes('kitfo')) return 'በንጹህ ቅቤ፣ ሚጥሚጣ እና አይብ የተዘጋጀ የሀበሻ ክትፎ::';
    if (lower.includes('juice')) return 'ከአቮካዶ፣ ማንጎ እና ፓፓያ የተዘጋጀ ትኩስ የተፈጥሮ ጭማቂ::';
    return 'በሆቴላችን ዋና ሼፎች በጥንቃቄ የተዘጋጀ ልዩና ጣፋጭ ምግብ::';
  }

  return str || (targetLang === 'am' ? 'በሆቴላችን ዋና ሼፎች በጥንቃቄ የተዘጋጀ ልዩና ጣፋጭ ምግብ::' : 'Deliciously prepared with authentic ingredients by our master chefs.');
};

export const getTodayDateString = (offsetDays = 0): string => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

export const addDaysToDateString = (dateStr: string, days: number): string => {
  if (!dateStr) return getTodayDateString(days);
  const parts = dateStr.split('-');
  if (parts.length !== 3) return getTodayDateString(days);
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  d.setDate(d.getDate() + days);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};
