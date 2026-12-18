'use client';

import React from 'react';
import { CheckCircle2, MessageSquarePlus, Quote, Star } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

export interface DetailReviewItem {
  review_id?: number | string;
  id?: string;
  guest_name: string;
  category: string;
  item_name?: string;
  rating: number;
  title?: string;
  comment: string;
  created_at?: string;
  verified_stay?: boolean;
}

interface DetailReviewsPanelProps {
  reviews: DetailReviewItem[];
  avgRating: string;
  emptyTextEn: string;
  emptyTextAm: string;
  onWriteReview: () => void;
}

const getInitials = (name: string) => {
  const parts = (name || 'G').trim().split(/\s+/);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return parts[0].slice(0, 2).toUpperCase();
};

const formatReviewDate = (iso?: string, lang: 'en' | 'am' = 'en') => {
  if (!iso) return lang === 'am' ? 'በቅርቡ' : 'Recently';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return lang === 'am' ? 'በቅርቡ' : 'Recently';
  return d.toLocaleDateString(lang === 'am' ? 'am-ET' : 'en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export default function DetailReviewsPanel({
  reviews,
  avgRating,
  emptyTextEn,
  emptyTextAm,
  onWriteReview,
}: DetailReviewsPanelProps) {
  const { lang } = useLanguage();

  return (
    <div className="pt-5 border-t border-[#EDE8DF] space-y-5">
      {/* Header & Summary Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#FAF8F5] border border-[#EDE8DF] rounded-2xl p-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-[#183B36] text-[#D4AF37] flex flex-col items-center justify-center shrink-0 shadow-xs">
            <span className="text-lg font-serif font-bold leading-none">{avgRating}</span>
            <span className="text-[9px] uppercase tracking-wider text-white/80 mt-0.5">/ 5.0</span>
          </div>
          <div>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star key={s} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              ))}
              <span className="ml-1.5 text-xs font-bold text-[#183B36]">
                {reviews.length} {lang === 'am' ? 'ግምገማዎች' : reviews.length === 1 ? 'Review' : 'Reviews'}
              </span>
            </div>
            <p className="text-[11px] text-[#8B7355] mt-0.5 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
              <span>{lang === 'am' ? 'የተረጋገጡ የእንግዶች አስተያየቶች' : 'Verified Golden Hotel Guest Feedback'}</span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onWriteReview}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-[#183B36] text-white text-xs font-bold hover:bg-[#122B28] transition shadow-xs cursor-pointer shrink-0"
        >
          <MessageSquarePlus className="w-3.5 h-3.5 text-[#D4AF37]" />
          <span>{lang === 'am' ? 'አስተያየት ይስጡ' : 'Write a Review'}</span>
        </button>
      </div>

      {/* Reviews List or Empty State */}
      {reviews.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D9CFC3] bg-[#FAF8F5]/70 p-6 text-center space-y-2.5">
          <div className="w-10 h-10 rounded-full bg-white border border-[#EDE8DF] text-[#D4AF37] flex items-center justify-center mx-auto shadow-xs">
            <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
          </div>
          <p className="text-xs sm:text-sm font-medium text-[#6B5E55] max-w-md mx-auto">
            {lang === 'am' ? emptyTextAm : emptyTextEn}
          </p>
          <button
            type="button"
            onClick={onWriteReview}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#A05C3B] hover:text-[#183B36] transition cursor-pointer"
          >
            <span>{lang === 'am' ? 'የመጀመሪያውን አስተያየት ያጋሩ →' : 'Share the first review →'}</span>
          </button>
        </div>
      ) : (
        <div className="space-y-3.5">
          {reviews.slice(0, 6).map((rev, i) => (
            <article
              key={rev.review_id || rev.id || i}
              className="relative p-4 sm:p-5 rounded-2xl bg-white border border-[#E5DDD5] shadow-xs hover:shadow-md transition-shadow space-y-3"
            >
              <Quote className="w-7 h-7 text-[#D4AF37]/20 absolute top-4 right-4 pointer-events-none" />

              {/* Top row: Avatar, Name, Verified badge, Date */}
              <div className="flex items-start justify-between gap-3 pr-8">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#183B36] to-[#2B5851] text-[#D4AF37] font-serif font-bold text-xs flex items-center justify-center shrink-0 shadow-xs">
                    {getInitials(rev.guest_name)}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h3 className="text-xs sm:text-sm font-bold text-[#183B36] truncate">
                        {rev.guest_name}
                      </h3>
                      <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-semibold text-emerald-700">
                        <CheckCircle2 className="w-2.5 h-2.5" />
                        {lang === 'am' ? 'የተረጋገጠ' : 'Verified'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#8B7355]">
                      {formatReviewDate(rev.created_at, lang === 'am' ? 'am' : 'en')}
                    </p>
                  </div>
                </div>

                {/* Star Rating */}
                <div className="flex items-center gap-0.5 shrink-0 bg-[#FAF8F5] px-2.5 py-1 rounded-full border border-[#EDE8DF]">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`w-3 h-3 ${
                        star <= Math.round(rev.rating)
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-gray-300'
                      }`}
                    />
                  ))}
                  <span className="ml-1 text-[11px] font-bold text-[#183B36]">
                    {Number(rev.rating).toFixed(1)}
                  </span>
                </div>
              </div>

              {/* Optional Title + Comment */}
              <div className="space-y-1">
                {rev.title && (
                  <h4 className="text-xs sm:text-sm font-serif font-bold text-[#183B36]">
                    “{rev.title}”
                  </h4>
                )}
                <p className="text-xs sm:text-[13px] text-[#5C5048] leading-relaxed">
                  {rev.comment}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
