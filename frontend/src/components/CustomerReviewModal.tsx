'use client';

import React, { useState, useEffect } from 'react';
import {
  Star,
  X,
  Sparkles,
  Utensils,
  Coffee,
  BedDouble,
  Building,
  CheckCircle2,
  Heart,
  Send,
  MessageSquare,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

export interface CustomerReview {
  id: string;
  category: 'Room' | 'Food' | 'Drink' | 'General';
  item_name?: string;
  room_number?: string;
  guest_name: string;
  guest_email?: string;
  rating: number;
  title: string;
  comment: string;
  created_at: string;
  verified_stay?: boolean;
}

interface CustomerReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialCategory?: 'Room' | 'Food' | 'Drink' | 'General';
  initialItemName?: string;
  initialRoomNumber?: string;
  onReviewSubmitted?: (newReview: CustomerReview) => void;
}

const CATEGORY_CONFIG = {
  Food: {
    en: 'Food & Dining',
    am: 'ምግብ እና ሬስቶራንት',
    icon: Utensils,
    placeholderItemEn: 'e.g. Artisan Truffle Avocado Toast, Special Tibs...',
    placeholderItemAm: 'ምሳሌ፦ ልዩ ጥብስ፣ ትረፍል አቮካዶ ቶስት...',
  },
  Drink: {
    en: 'Drinks & Beverages',
    am: 'መጠጥ እና ቡና',
    icon: Coffee,
    placeholderItemEn: 'e.g. Yirgacheffe Pour-Over, Signature Golden Cocktail...',
    placeholderItemAm: 'ምሳሌ፦ ይርጋጨፌ ቡና፣ ጎልደን ኮክቴል...',
  },
  Room: {
    en: 'Rooms & Suites',
    am: 'ክፍሎች እና ስዊት',
    icon: BedDouble,
    placeholderItemEn: 'e.g. Presidential VIP Suite, Deluxe Double Room...',
    placeholderItemAm: 'ምሳሌ፦ ፕሬዝዳንሻል ቪአይፒ ስዊት፣ ዴሉክስ ክፍል...',
  },
  General: {
    en: 'Hotel Service & Amenities',
    am: 'አጠቃላይ የሆቴል አገልግሎት',
    icon: Building,
    placeholderItemEn: 'e.g. Pool & Spa, Front Desk Hospitality, Valet...',
    placeholderItemAm: 'ምሳሌ፦ ስፓ እና ዋና ገንዳ፣ ሪሴፕሽን መስተንግዶ...',
  },
};

const RATING_DESCRIPTIONS = [
  { rating: 1, en: 'Needs Improvement', am: 'መሻሻል አለበት' },
  { rating: 2, en: 'Fair', am: 'መጠነኛ' },
  { rating: 3, en: 'Good & Satisfactory', am: 'ጥሩ እና አጥጋቢ' },
  { rating: 4, en: 'Very Good & Pleasant', am: 'በጣም ጥሩ እና አስደሳች' },
  { rating: 5, en: 'Exceptional & Luxurious (5 Stars)', am: 'ድንቅ እና የላቀ የ 5 ኮከብ ደረጃ!' },
];

export default function CustomerReviewModal({
  isOpen,
  onClose,
  initialCategory = 'Food',
  initialItemName = '',
  initialRoomNumber = '',
  onReviewSubmitted,
}: CustomerReviewModalProps) {
  const { lang } = useLanguage();

  const [category, setCategory] = useState<'Room' | 'Food' | 'Drink' | 'General'>(initialCategory);
  const [itemName, setItemName] = useState(initialItemName);
  const [roomNumber, setRoomNumber] = useState(initialRoomNumber);
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setCategory(initialCategory);
      setItemName(initialItemName);
      setRoomNumber(initialRoomNumber);
      setRating(5);
      setSubmitted(false);
    }
  }, [isOpen, initialCategory, initialItemName, initialRoomNumber]);

  if (!isOpen) return null;

  const currentConfig = CATEGORY_CONFIG[category];
  const activeRating = hoverRating || rating;
  const ratingDesc = RATING_DESCRIPTIONS.find((r) => r.rating === activeRating);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestName.trim() || !comment.trim()) return;

    setIsSubmitting(true);

    const newReview: CustomerReview = {
      id: `rev-${Date.now()}`,
      category,
      item_name: itemName.trim() || (category === 'Room' ? `Room ${roomNumber}` : undefined),
      room_number: roomNumber.trim() || undefined,
      guest_name: guestName.trim(),
      guest_email: guestEmail.trim() || undefined,
      rating,
      title: title.trim() || (rating >= 4 ? (lang === 'am' ? 'ድንቅ ተሞክሮ!' : 'Wonderful Experience!') : (lang === 'am' ? 'የደንበኛ አስተያየት' : 'Guest Feedback')),
      comment: comment.trim(),
      created_at: new Date().toISOString(),
      verified_stay: !!roomNumber.trim(),
    };

    try {
      const existingRaw = typeof window !== 'undefined' ? localStorage.getItem('golden_hotel_customer_reviews') : null;
      let existingReviews: CustomerReview[] = [];
      if (existingRaw) {
        try {
          existingReviews = JSON.parse(existingRaw);
        } catch {
          existingReviews = [];
        }
      }
      const updated = [newReview, ...existingReviews];
      if (typeof window !== 'undefined') {
        localStorage.setItem('golden_hotel_customer_reviews', JSON.stringify(updated));
        window.dispatchEvent(new Event('storage'));
      }
      if (onReviewSubmitted) {
        onReviewSubmitted(newReview);
      }
      setSubmitted(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-[#FAF8F5] border border-[#E5DDD5] w-full max-w-xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-200">
        
        {/* Modal Top Header */}
        <div className="bg-[#183B36] text-white px-5 sm:px-6 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#D4AF37] text-[#183B36] flex items-center justify-center font-bold shadow-xs">
              <Star className="w-4 h-4 fill-current" />
            </div>
            <div>
              <h3 className="font-serif font-bold text-base sm:text-lg text-white">
                {lang === 'am' ? 'አስተያየት እና ደረጃ ይስጡ' : 'Share Your Golden Review'}
              </h3>
              <p className="text-[11px] text-[#D4AF37] font-medium">
                {lang === 'am' ? 'የምግብ፣ የመጠጥ እና የክፍል ተሞክሮዎን ያካፍሉ' : 'Rate your food, drinks, and room experience'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            type="button"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
          {submitted ? (
            <div className="py-10 text-center space-y-4 animate-in zoom-in-95 duration-300">
              <div className="w-16 h-16 rounded-full bg-emerald-100 border-2 border-emerald-400 text-emerald-700 flex items-center justify-center mx-auto shadow-md">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <div className="space-y-1">
                <h4 className="text-xl font-serif font-bold text-[#183B36]">
                  {lang === 'am' ? 'እናመሰግናለን! አስተያየትዎ ተመዝግቧል' : 'Thank You! Review Submitted'}
                </h4>
                <p className="text-xs text-[#6B5E55] max-w-sm mx-auto leading-relaxed">
                  {lang === 'am'
                    ? 'ስለ ሰጡን ጠቃሚ ግምገማ ከልብ እናመሰግናለን። አስተያየትዎ በሆቴላችን የክብር ሰሌዳ ላይ ወዲያውኑ ይታያል።'
                    : 'Your valuable review has been received and added to our Golden Hotel experiences board.'}
                </p>
              </div>
              <div className="flex items-center justify-center gap-1 text-amber-500 py-1">
                {[...Array(rating)].map((_, i) => (
                  <Star key={i} className="w-5 h-5 fill-current" />
                ))}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2.5 bg-[#183B36] hover:bg-[#122e2a] text-white font-bold rounded-xl text-xs shadow-md transition cursor-pointer"
              >
                {lang === 'am' ? 'ዝጋ' : 'Close'}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              
              {/* Category Selector Tabs */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#183B36]">
                  {lang === 'am' ? 'የግምገማው ዓይነት ይምረጡ *' : 'What are you reviewing? *'}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(Object.keys(CATEGORY_CONFIG) as (keyof typeof CATEGORY_CONFIG)[]).map((catKey) => {
                    const cfg = CATEGORY_CONFIG[catKey];
                    const Icon = cfg.icon;
                    const isSelected = category === catKey;
                    return (
                      <button
                        key={catKey}
                        type="button"
                        onClick={() => {
                          setCategory(catKey);
                          setItemName('');
                        }}
                        className={`p-2.5 rounded-2xl border text-xs font-bold transition flex flex-col items-center justify-center gap-1.5 cursor-pointer text-center ${
                          isSelected
                            ? 'bg-[#183B36] text-white border-[#183B36] shadow-sm'
                            : 'bg-white text-[#6B5E55] border-[#E5DDD5] hover:bg-[#EDE8DF]'
                        }`}
                      >
                        <Icon className={`w-4 h-4 ${isSelected ? 'text-[#D4AF37]' : 'text-[#8B7355]'}`} />
                        <span className="text-[11px] leading-tight">
                          {lang === 'am' ? cfg.am : cfg.en}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Specific Item or Room Name */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-[#183B36]">
                    {category === 'Room'
                      ? (lang === 'am' ? 'የክፍል ዓይነት / ስም' : 'Room or Suite Name')
                      : category === 'Food'
                      ? (lang === 'am' ? 'የምግቡ ስም' : 'Dish / Meal Name')
                      : category === 'Drink'
                      ? (lang === 'am' ? 'የመጠጡ ወይም የቡናው ስም' : 'Beverage / Drink Name')
                      : (lang === 'am' ? 'የአገልግሎት ዘርፍ' : 'Service Feature')}
                  </label>
                  <input
                    type="text"
                    value={itemName}
                    onChange={(e) => setItemName(e.target.value)}
                    placeholder={lang === 'am' ? currentConfig.placeholderItemAm : currentConfig.placeholderItemEn}
                    className="w-full px-3 py-2 bg-white border border-[#E5DDD5] rounded-xl text-xs text-[#183B36] placeholder-[#8B7355] focus:outline-none focus:border-[#183B36] transition shadow-2xs"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-bold text-[#183B36]">
                    {lang === 'am' ? 'የክፍል ቁጥር (አማራጭ)' : 'Room Number (Optional)'}
                  </label>
                  <input
                    type="text"
                    value={roomNumber}
                    onChange={(e) => setRoomNumber(e.target.value)}
                    placeholder={lang === 'am' ? 'ምሳሌ፦ 204, 305' : 'e.g. 204, 305'}
                    className="w-full px-3 py-2 bg-white border border-[#E5DDD5] rounded-xl text-xs text-[#183B36] placeholder-[#8B7355] focus:outline-none focus:border-[#183B36] transition shadow-2xs font-mono"
                  />
                </div>
              </div>

              {/* Interactive Star Rating */}
              <div className="bg-white border border-[#E5DDD5] rounded-2xl p-4 text-center space-y-2 shadow-2xs">
                <label className="block text-xs font-bold text-[#183B36]">
                  {lang === 'am' ? 'ደረጃዎን ይስጡ (ኮከብ ይጫኑ) *' : 'Your Rating (Click stars) *'}
                </label>
                <div className="flex items-center justify-center gap-2 py-1">
                  {[1, 2, 3, 4, 5].map((starVal) => {
                    const isFilled = (hoverRating || rating) >= starVal;
                    return (
                      <button
                        key={starVal}
                        type="button"
                        onClick={() => setRating(starVal)}
                        onMouseEnter={() => setHoverRating(starVal)}
                        onMouseLeave={() => setHoverRating(null)}
                        className="p-1 text-amber-400 hover:scale-125 transition-transform cursor-pointer focus:outline-none"
                      >
                        <Star
                          className={`w-7 h-7 sm:w-8 sm:h-8 transition-colors ${
                            isFilled ? 'fill-amber-400 text-amber-500' : 'text-gray-300'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
                {ratingDesc && (
                  <p className="text-xs font-bold text-[#A05C3B] animate-in fade-in duration-150">
                    {lang === 'am' ? ratingDesc.am : ratingDesc.en}
                  </p>
                )}
              </div>

              {/* Review Headline & Detailed Comment */}
              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-[#183B36]">
                    {lang === 'am' ? 'የአስተያየት አርዕስት' : 'Review Title / Headline'}
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={lang === 'am' ? 'ምሳሌ፦ ምርጥ ጣዕም እና ልዩ መስተንግዶ!' : 'e.g. Divine taste & immaculate service!'}
                    className="w-full px-3 py-2 bg-white border border-[#E5DDD5] rounded-xl text-xs text-[#183B36] placeholder-[#8B7355] focus:outline-none focus:border-[#183B36] transition shadow-2xs"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-bold text-[#183B36]">
                    {lang === 'am' ? 'ዝርዝር አስተያየትዎ *' : 'Detailed Review & Comments *'}
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder={
                      category === 'Food'
                        ? (lang === 'am' ? 'ስለ ምግቡ ጣዕም፣ አቀራረብ እና መስተንግዶ ዝርዝር አስተያየትዎን ይጻፉ...' : 'Describe the food flavor, culinary presentation, and dining service...')
                        : category === 'Drink'
                        ? (lang === 'am' ? 'ስለ መጠጡ ወይም ስለ ቡናው ጥራት እና እርካታዎ ይጻፉ...' : 'Describe the drink freshness, aroma, and bar service...')
                        : (lang === 'am' ? 'ስለ ክፍልዎ ንጽሕና፣ ምቾት እና የቆይታዎ እርካታ ይጻፉ...' : 'Describe room comfort, bed quality, hygiene, and room service...')
                    }
                    className="w-full px-3 py-2 bg-white border border-[#E5DDD5] rounded-xl text-xs text-[#183B36] placeholder-[#8B7355] focus:outline-none focus:border-[#183B36] transition shadow-2xs resize-none"
                  />
                </div>
              </div>

              {/* Customer Info (Name and Email) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-[#183B36]">
                    {lang === 'am' ? 'ሙሉ ስምዎ *' : 'Your Full Name *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder={lang === 'am' ? 'ምሳሌ፦ አበበ ቢቂላ' : 'e.g. Sara Mengistu'}
                    className="w-full px-3 py-2 bg-white border border-[#E5DDD5] rounded-xl text-xs text-[#183B36] placeholder-[#8B7355] focus:outline-none focus:border-[#183B36] transition shadow-2xs"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-bold text-[#183B36]">
                    {lang === 'am' ? 'ኢሜይል (አማራጭ)' : 'Email (Optional)'}
                  </label>
                  <input
                    type="email"
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                    placeholder="guest@example.com"
                    className="w-full px-3 py-2 bg-white border border-[#E5DDD5] rounded-xl text-xs text-[#183B36] placeholder-[#8B7355] focus:outline-none focus:border-[#183B36] transition shadow-2xs"
                  />
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 bg-white hover:bg-gray-100 border border-[#E5DDD5] text-[#6B5E55] font-bold rounded-xl text-xs transition cursor-pointer"
                >
                  {lang === 'am' ? 'ይቅር' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 bg-[#183B36] hover:bg-[#122e2a] text-[#D4AF37] font-bold rounded-xl text-xs shadow-md transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>
                    {isSubmitting
                      ? (lang === 'am' ? 'በመላክ ላይ...' : 'Submitting...')
                      : (lang === 'am' ? 'አስተያየት ይላኩ' : 'Submit Review')}
                  </span>
                </button>
              </div>

            </form>
          )}
        </div>

      </div>
    </div>
  );
}
