'use client';
import React, { createContext, useContext, useState, useEffect } from 'react';

export type Language = 'am' | 'en';

interface Translations {
  [key: string]: { am: string; en: string };
}

const translations: Translations = {
  // Brand & Header
  brandName: { am: 'ወርቃማው ሆቴል', en: 'Golden Hotel & Resort' },
  tagline: { am: 'የላቀ የኢትዮጵያ መስተንግዶ እና ንጉሣዊ ምቾት', en: 'Royal Ethiopian Hospitality & Ultimate Luxury' },
  navHome: { am: 'ዋና ገጽ', en: 'Home' },
  navRooms: { am: 'ክፍሎች', en: 'Rooms & Suites' },
  navDining: { am: 'ምግቦች እና መጠጦች', en: 'Dining & Bar' },
  navAmenities: { am: 'አገልግሎቶች', en: 'Amenities' },
  navCareers: { am: 'ሥራዎች', en: 'Careers' },
  navGuestApp: { am: 'የእንግዳ መተግበሪያ', en: 'Guest App' },
  navStaffLogin: { am: 'የሰራተኛ መግቢያ', en: 'Staff Login' },
  bookNow: { am: 'አሁኑኑ ይዘዙ', en: 'Book Your Stay' },

  // Hero section
  heroBadge: { am: 'ባለ 5 ኮከብ የቅንጦት ሆቴል', en: '5-Star Luxury Destination' },
  heroTitle: { am: 'ወደ ንጉሣዊው ወርቃማው ሆቴል እንኳን ደህና መጡ', en: 'Experience Unmatched Elegance at Golden Hotel' },
  heroSubtitle: { am: 'ዘመናዊ የቅንጦት ክፍሎች፣ ተወዳጅ የሀገር ውስጥ እና የውጭ ምግቦች፣ ልዩ መጠጦች እና የማይረሳ የእረፍት ጊዜ::', en: 'World-class rooms, exquisite cuisine, artisanal beverages, and legendary hospitality.' },
  checkIn: { am: 'የመግቢያ ቀን', en: 'Check-In Date' },
  checkOut: { am: 'የመውጫ ቀን', en: 'Check-Out Date' },
  guests: { am: 'የእንግዶች ቁጥር', en: 'Guests' },
  roomTypeSelect: { am: 'የክፍል ዓይነት', en: 'Select Room Type' },
  searchRooms: { am: 'ክፍል ፈልግ', en: 'Search Availability' },

  // Rooms section
  accommodations: { am: 'ምቹ እና ንጉሣዊ መኝታዎች', en: 'Accommodations' },
  roomsTitle: { am: 'ንጉሣዊ ክፍሎቻችን', en: 'Luxury Rooms & Suites' },
  roomsSubtitle: { am: 'ለእርስዎ እረፍትና ምቾት በጥንቃቄ የተዘጋጁ የተንጣለሉ ክፍሎች::', en: 'Crafted with premium marble, plush linens, and panoramic views.' },
  perNight: { am: 'በሌሊት', en: 'per night' },
  viewDetails: { am: 'ዝርዝር ይመልከቱ', en: 'View Details' },
  bookRoomBtn: { am: 'ክፍል ያዙ', en: 'Book Room' },
  roomFeatures: { am: 'የክፍሉ አገልግሎቶች', en: 'Room Features' },
  close: { am: 'ዝጋ', en: 'Close' },
  guestCount1: { am: '1 እንግዳ', en: '1 Guest' },
  guestCount2: { am: '2 እንግዶች', en: '2 Guests' },
  guestCount3: { am: '3 እንግዶች', en: '3 Guests' },
  guestCount4: { am: '4+ እንግዶች (ሱይት)', en: '4+ Guests (Suite)' },

  // Dining section
  fineDiningCategory: { am: 'የቅንጦት ምግቦች እና መጠጦች', en: 'Fine Gastronomy & Artisanal Cocktails' },
  diningTitle: { am: 'ምግቦች እና መጠጦች', en: 'Culinary & Beverage Showcase' },
  diningSubtitle: { am: 'በታዋቂ ሼፎች የተዘጋጁ ጣፋጭ ምግቦች እና የተመረጡ መጠጦች::', en: 'Indulge in Michelin-inspired gourmet dining and craft drinks.' },
  filterAll: { am: 'ሁሉም', en: 'All Items' },
  filterFoods: { am: 'ምግቦች', en: 'Gourmet Foods' },
  filterDrinks: { am: 'መጠጦች', en: 'Craft Drinks' },
  filterEthiopian: { am: 'የሀበሻ ባህላዊ', en: 'Ethiopian Specialties' },
  orderToRoom: { am: 'ወደ ክፍል ይዘዙ', en: 'Order to Room' },
  reserveTable: { am: 'ጠረጴዛ ይዘዙ', en: 'Reserve Table' },
  serviceType: { am: 'የአገልግሎት ዓይነት:', en: 'Service Type:' },
  serviceTypeVal: { am: 'የ24 ሰዓት የክፍል ውስጥ ማቅረብ', en: '24/7 Room Delivery or Dining Room' },
  prepTime: { am: 'የማዘጋጃ ጊዜ:', en: 'Preparation Time:' },
  prepTimeVal: { am: 'ከ 15 - 25 ደቂቃዎች', en: '15 - 25 mins' },

  // Amenities
  resortHighlights: { am: 'የተሟላ አገልግሎት', en: 'Resort Highlights' },
  amenitiesTitle: { am: 'የሆቴሉ መገልገያዎች', en: 'World-Class Amenities' },
  amenityPoolTitle: { am: 'የኢንፊኒቲ ዋና ገንዳ', en: 'Infinity Pool & Lounge' },
  amenityPoolDesc: { am: 'የፀሐይ መግቢያ ማራኪ እይታ ያለው ሞቅ ያለ የዋና ገንዳ እና የመጠጥ አገልግሎት::', en: 'Heated panoramic pool overlooking sunset horizon with poolside cocktail service.' },
  amenitySpaTitle: { am: 'ወርቃማ የስፓ እና ሳውና ማዕከል', en: 'Royal Spa & Sauna' },
  amenitySpaDesc: { am: 'የተፈጥሮ እፅዋት ትንፋሽ፣ ማሳጅ እና ዘና የሚያደርግ የስፓ ህክምና::', en: 'Traditional herbal steam, deep tissue massage, and facial gold wraps.' },
  amenityInRoomTitle: { am: 'የ24 ሰዓት የክፍል ውስጥ ምግብ', en: '24/7 Smart In-Room Dining' },
  amenityInRoomDesc: { am: 'ከክፍልዎ ሳይወጡ በድምፅ ወይም በመተግበሪያ ምግብ እና መጠጥ ማዘዝ::', en: 'Order gourmet meals directly from your suite using our AI voice concierge.' },
  amenityLimousineTitle: { am: 'የቪ-አይ-ፒ ሊሙዚን ትራንስፖርት', en: 'Executive Chauffeured Fleet' },
  amenityLimousineDesc: { am: 'ከኤርፖርት እስከ ሆቴል የሚደረግ የከፍተኛ ደረጃ መኪኖች ትራንስፖርት::', en: 'Private Mercedes Maybach transfers to and from airports and executive meetings.' },

  // Booking Modal
  fullName: { am: 'ሙሉ ስም', en: 'Full Name' },
  emailAddr: { am: 'ኢሜል አድራሻ', en: 'Email Address' },
  phoneNo: { am: 'ስልክ ቁጥር', en: 'Phone Number' },
  selectSuite: { am: 'ክፍል ይምረጡ', en: 'Select Suite / Room' },
  confirmBookingBtn: { am: 'ቦታ ማስያዝን አረጋግጥ', en: 'Confirm Reservation & Generate Code' },
  bookingConfirmed: { am: 'ቦታ ማስያዝዎ ተረጋግጧል!', en: 'Reservation Confirmed!' },
  bookingRefCode: { am: 'የማስያዣ ቁጥርዎ:', en: 'Your reservation reference code is:' },
  bookingConfirmationSent: { am: 'የማረጋገጫ ዝርዝሩ ወደ ስልክዎ እና ኢሜልዎ ተልኳል::', en: 'Confirmation details have been sent to your contact information.' },
  done: { am: 'ጨርስ', en: 'Done' },

  // Login page specific
  title: { am: 'ወርቃማው ሆቴል', en: 'Golden Hotel ERP' },
  subtitle: { am: 'ወደ ማናጀር ዳሽቦርድ ይግቡ', en: 'Login to Manager Dashboard' },
  emailLabel: { am: 'ኢሜል አድራሻ', en: 'Email Address' },
  passwordLabel: { am: 'የይለፍ ቃል', en: 'Password' },
  loginBtn: { am: 'ግባ', en: 'Login' },
  orText: { am: 'ወይም', en: 'OR' },
  googleLoginBtn: { am: 'በጉግል ይግቡ', en: 'Login with Google' },
  demoAccountsTitle: { am: 'የሙከራ መለያዎች (ለመሞከር ይጫኑ):', en: 'Demo Accounts (Click to test):' },

  // Footer
  navigationHeader: { am: 'ፈጣን ማጣቀሻ', en: 'Navigation' },
  contactUsHeader: { am: 'አድራሻ', en: 'Contact Us' },
  staffPortalTitle: { am: 'የሆቴል ማናጀር ፖርታል', en: 'Staff ERP System' },
  staffPortalDesc: { am: 'የሆቴል ሰራተኞች ቦታ ማስያዣን፣ ፖስ፣ ሪፖርቶችን እና ክፍሎችን የሚያስተዳድሩበት::', en: 'Access staff dashboard for reservations, POS, reports, and room controls.' },
  footerAbout: { am: 'ወርቃማው ሆቴል - የላቀ አገልግሎት እና የንግድ አስተዳደር ሥርዓት።', en: 'Golden Hotel & Resort - Luxury hospitality powered by cloud-native ERP.' },
  copyright: { am: '© 2026 ወርቃማው ሆቴል. መብቱ በሕግ የተጠበቀ ነው።', en: '© 2026 Golden Hotel & Resort. All Rights Reserved.' },
  privacyPolicy: { am: 'የግላዊነት ፖሊሲ', en: 'Privacy Policy' },
  termsOfService: { am: 'የአገልግሎት ውሎች', en: 'Terms of Service' },
};

interface LanguageContextType {
  lang: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider = ({ children }: { children: React.ReactNode }) => {
  const [lang, setLangState] = useState<Language>('am');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedLang = localStorage.getItem('golden_hotel_lang') as Language;
      if (savedLang === 'am' || savedLang === 'en') {
        setLangState(savedLang);
      }
    }
  }, []);

  const setLanguage = (newLang: Language) => {
    setLangState(newLang);
    if (typeof window !== 'undefined') {
      localStorage.setItem('golden_hotel_lang', newLang);
    }
  };

  const toggleLanguage = () => {
    const nextLang = lang === 'am' ? 'en' : 'am';
    setLanguage(nextLang);
  };

  const t = (key: string) => translations[key]?.[lang] || key;

  return (
    <LanguageContext.Provider value={{ lang, setLanguage, toggleLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be used within a LanguageProvider');
  return context;
};
