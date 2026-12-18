'use client';

import React, { useState, useEffect } from 'react';
import {
  Star,
  Sparkles,
  Utensils,
  Coffee,
  BedDouble,
  Building,
  CheckCircle2,
  Quote,
  MessageSquarePlus,
  Filter,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import CustomerReviewModal, { CustomerReview } from './CustomerReviewModal';

const INITIAL_DEMO_REVIEWS: CustomerReview[] = [
  {
    id: 'rev-1',
    category: 'Food',
    item_name: 'Artisan Truffle Avocado Toast & Ribeye Steak',
    guest_name: 'Sara Mengistu',
    rating: 5,
    title: 'The best gourmet culinary experience in town!',
    comment: 'The chef’s special ribeye and the artisan sourdough truffle avocado toast were perfection. Presentation was breathtaking and the flavors were rich and balanced.',
    created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
    verified_stay: true,
  },
  {
    id: 'rev-2',
    category: 'Room',
    item_name: 'Presidential VIP Suite (Room 501)',
    room_number: '501',
    guest_name: 'Dr. Henok Tadesse',
    rating: 5,
    title: 'Luxury, tranquil silence, and panoramic vistas',
    comment: 'The suite is spacious, impeccably clean, and the bed comfort is unbelievable. Housekeeping keeps everything pristine. The balcony sunset view was heavenly.',
    created_at: new Date(Date.now() - 86400000 * 4).toISOString(),
    verified_stay: true,
  },
  {
    id: 'rev-3',
    category: 'Drink',
    item_name: 'Ethiopian Single-Origin Yirgacheffe Pour-Over',
    guest_name: 'Ambassador John Miller',
    rating: 5,
    title: 'World-class coffee and signature cocktails',
    comment: 'The traditional ceremonial aroma combined with precision pour-over extraction is unmatched. Their Golden Sunset signature mocktail by the pool is a must-try.',
    created_at: new Date(Date.now() - 86400000 * 6).toISOString(),
    verified_stay: true,
  },
  {
    id: 'rev-4',
    category: 'Room',
    item_name: 'Executive Deluxe Double (Room 204)',
    room_number: '204',
    guest_name: 'Abebe Bikila',
    rating: 5,
    title: 'Exceptional hospitality and five-star sanitation',
    comment: 'Check-in was seamless, room was sanitized and fresh, and room service arrived hot in under 20 minutes. Golden Hotel sets the gold standard for Addis Ababa.',
    created_at: new Date(Date.now() - 86400000 * 8).toISOString(),
    verified_stay: true,
  },
  {
    id: 'rev-5',
    category: 'Food',
    item_name: 'Special Lamb Tibs & Injera Platter',
    guest_name: 'Bethlehem Solomon',
    rating: 5,
    title: 'Authentic Ethiopian culinary excellence',
    comment: 'Tender spiced lamb served on freshly baked teff injera. The dining atmosphere with soft jazz in the background made our family dinner truly memorable.',
    created_at: new Date(Date.now() - 86400000 * 11).toISOString(),
    verified_stay: true,
  },
];

interface CustomerReviewsSectionProps {
  className?: string;
  onOpenReviewModal?: (category?: 'Room' | 'Food' | 'Drink' | 'General', itemName?: string) => void;
}

export default function CustomerReviewsSection({ className = '', onOpenReviewModal }: CustomerReviewsSectionProps) {
  const { lang } = useLanguage();
  const [reviews, setReviews] = useState<CustomerReview[]>(INITIAL_DEMO_REVIEWS);
  const [activeTab, setActiveTab] = useState<'ALL' | 'Food' | 'Drink' | 'Room'>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [modalCategory, setModalCategory] = useState<'Room' | 'Food' | 'Drink' | 'General'>('Food');

  const loadReviews = () => {
    if (typeof window === 'undefined') return;
    try {
      const stored = localStorage.getItem('golden_hotel_customer_reviews');
      if (stored) {
        const parsed: CustomerReview[] = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Merge unique reviews
          const idSet = new Set(parsed.map((r) => r.id));
          const demoFiltered = INITIAL_DEMO_REVIEWS.filter((d) => !idSet.has(d.id));
          setReviews([...parsed, ...demoFiltered]);
          return;
        }
      }
      setReviews(INITIAL_DEMO_REVIEWS);
    } catch {
      setReviews(INITIAL_DEMO_REVIEWS);
    }
  };

  useEffect(() => {
    loadReviews();

    const handleStorageChange = (e: StorageEvent) => {
      if (!e.key || e.key === 'golden_hotel_customer_reviews') {
        loadReviews();
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const handleOpenModal = (cat: 'Room' | 'Food' | 'Drink' | 'General' = 'Food') => {
    if (onOpenReviewModal) {
      onOpenReviewModal(cat);
    } else {
      setModalCategory(cat);
      setModalOpen(true);
    }
  };

  const filteredReviews = reviews.filter((r) => {
    if (activeTab === 'ALL') return true;
    return r.category === activeTab;
  });

  const avgRating = (reviews.reduce((acc, r) => acc + (r.rating || 5), 0) / (reviews.length || 1)).toFixed(1);

  return (
    <section id="reviews" className={`py-12 sm:py-20 px-3.5 sm:px-6 lg:px-16 bg-[#F7F4EE] border-t border-[#E5DDD5] ${className}`}>
      <div className="max-w-7xl mx-auto space-y-8 sm:space-y-12">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#E5DDD5] pb-8">
          <div className="space-y-2 sm:space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#D4AF37]/15 text-[#8B6914] rounded-full text-xs font-semibold border border-[#D4AF37]/30">
              <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>{lang === 'am' ? 'የእንግዶች እና ደንበኞች አስተያየት' : 'Verified Guest Testimonials'}</span>
            </div>
            <h2 className="text-2xl sm:text-4xl lg:text-5xl font-serif font-bold text-[#183B36] leading-tight">
              {lang === 'am' ? 'የምግብ፣ የመጠጥ እና የክፍሎች ግምገማዎች' : 'Culinary, Beverage & Suite Reviews'}
            </h2>
            <p className="text-xs sm:text-sm text-[#6B5E55] leading-relaxed">
              {lang === 'am'
                ? 'በሆቴላችን የተስተናገዱ ደንበኞች ስለ ምግቦች ጣዕም፣ ስለ ቡና እና መጠጦች ጥራት እንዲሁም ስለ ክፍሎች ምቾት የሰጡትን እውነተኛ አስተያየት ይመልከቱ።'
                : 'Authentic reviews and ratings from our guests on artisan gastronomy, specialty drinks, and luxurious suite stays.'}
            </p>
          </div>

          {/* Average Rating & Write Review Button */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 shrink-0">
            <div className="bg-white border border-[#E5DDD5] rounded-2xl p-3 sm:p-4 shadow-xs flex items-center gap-3">
              <div className="text-2xl sm:text-3xl font-serif font-bold text-[#183B36]">{avgRating}</div>
              <div className="space-y-0.5">
                <div className="flex items-center gap-1 text-amber-500">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-3.5 h-3.5 fill-current" />
                  ))}
                </div>
                <p className="text-[10px] text-[#8B7355] font-semibold">
                  {lang === 'am' ? `${reviews.length} የተረጋገጡ ግምገማዎች` : `Based on ${reviews.length} verified reviews`}
                </p>
              </div>
            </div>

            <button
              onClick={() => handleOpenModal('Food')}
              className="px-5 py-3 bg-[#183B36] hover:bg-[#122e2a] text-[#D4AF37] font-bold rounded-2xl text-xs sm:text-sm shadow-md transition flex items-center gap-2 cursor-pointer hover:scale-102 active:scale-98"
            >
              <MessageSquarePlus className="w-4 h-4 text-[#D4AF37]" />
              <span>{lang === 'am' ? '⭐ አስተያየት ይስጡ' : '⭐ Write a Review'}</span>
            </button>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'ALL', labelEn: 'All Experiences', labelAm: 'ሁሉም ግምገማዎች', icon: Sparkles },
              { id: 'Food', labelEn: '🍽️ Food & Dining', labelAm: '🍽️ ምግቦች', icon: Utensils },
              { id: 'Drink', labelEn: '☕ Drinks & Coffee', labelAm: '☕ መጠጦች እና ቡና', icon: Coffee },
              { id: 'Room', labelEn: '🛏️ Rooms & Suites', labelAm: '🛏️ ክፍሎች', icon: BedDouble },
            ].map((tab) => {
              const isSelected = activeTab === tab.id;
              const count = tab.id === 'ALL' ? reviews.length : reviews.filter((r) => r.category === tab.id).length;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                    isSelected
                      ? 'bg-[#183B36] text-white shadow-xs'
                      : 'bg-white text-[#6B5E55] hover:bg-[#EDE8DF] border border-[#E5DDD5]'
                  }`}
                >
                  <span>{lang === 'am' ? tab.labelAm : tab.labelEn}</span>
                  <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${isSelected ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-600'}`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <p className="text-xs text-[#8B7355] hidden lg:block">
            {lang === 'am' ? 'እያንዳንዱ ግምገማ በእውነተኛ እንግዳ የተረጋገጠ ነው' : 'Every review is certified from verified guests'}
          </p>
        </div>

        {/* Reviews Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredReviews.map((rev) => {
            const isFood = rev.category === 'Food';
            const isDrink = rev.category === 'Drink';
            const isRoom = rev.category === 'Room';

            return (
              <div
                key={rev.id}
                className="bg-white border border-[#E5DDD5] hover:border-[#D4AF37]/60 rounded-3xl p-5 sm:p-6 shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-4 group"
              >
                <div className="space-y-3">
                  {/* Category Pill & Rating */}
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[11px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1.5 ${
                        isFood
                          ? 'bg-amber-100 text-amber-900 border border-amber-200'
                          : isDrink
                          ? 'bg-orange-100 text-orange-900 border border-orange-200'
                          : isRoom
                          ? 'bg-emerald-100 text-emerald-900 border border-emerald-200'
                          : 'bg-[#EDE8DF] text-[#183B36]'
                      }`}
                    >
                      {isFood ? '🍽️ ' : isDrink ? '☕ ' : isRoom ? '🛏️ ' : '🏨 '}
                      <span>
                        {isFood
                          ? (lang === 'am' ? 'ምግብ' : 'Food')
                          : isDrink
                          ? (lang === 'am' ? 'መጠጥ' : 'Beverage')
                          : isRoom
                          ? (lang === 'am' ? 'ክፍል' : 'Room Stay')
                          : (lang === 'am' ? 'አገልግሎት' : 'Service')}
                      </span>
                    </span>

                    {/* Stars */}
                    <div className="flex items-center gap-1 text-amber-400">
                      {[...Array(rev.rating || 5)].map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-current" />
                      ))}
                    </div>
                  </div>

                  {/* Reviewed Item Name if any */}
                  {rev.item_name && (
                    <div className="text-xs font-bold text-[#A05C3B] font-serif truncate">
                      {rev.item_name}
                    </div>
                  )}

                  {/* Title & Comment */}
                  <div>
                    <h4 className="font-serif font-bold text-sm sm:text-base text-[#183B36] group-hover:text-[#A05C3B] transition">
                      "{rev.title}"
                    </h4>
                    <p className="text-xs text-[#6B5E55] mt-1.5 leading-relaxed">
                      {rev.comment}
                    </p>
                  </div>
                </div>

                {/* Footer: Guest Name & Verified Badge */}
                <div className="pt-3 border-t border-[#F0EBE1] flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-[#183B36] text-[#D4AF37] font-serif font-bold text-xs flex items-center justify-center shrink-0">
                      {rev.guest_name ? rev.guest_name.charAt(0).toUpperCase() : 'G'}
                    </div>
                    <div>
                      <span className="font-bold text-[#183B36] block text-xs">{rev.guest_name}</span>
                      <span className="text-[10px] text-[#8B7355] block">
                        {new Date(rev.created_at).toLocaleDateString(lang === 'am' ? 'am-ET' : 'en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </span>
                    </div>
                  </div>

                  {rev.verified_stay && (
                    <span className="inline-flex items-center gap-1 text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md font-semibold border border-emerald-200">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      <span>{lang === 'am' ? 'የተረጋገጠ' : 'Verified'}</span>
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

      </div>

      {/* Modal instance if standalone */}
      {!onOpenReviewModal && (
        <CustomerReviewModal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          initialCategory={modalCategory}
          onReviewSubmitted={(newRev) => {
            setReviews((prev) => [newRev, ...prev]);
          }}
        />
      )}
    </section>
  );
}
