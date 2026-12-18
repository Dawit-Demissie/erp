'use client';

import React, { useState } from 'react';
import {
  X,
  Share2,
  Copy,
  Check,
  Send,
  MessageCircle,
  ExternalLink,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

export interface ShareData {
  title: string;
  text?: string;
  url?: string;
  imageUrl?: string;
  category?: string;
  price?: string;
}

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: ShareData | null;
}

export default function ShareModal({ isOpen, onClose, data }: ShareModalProps) {
  const { lang } = useLanguage();
  const [copied, setCopied] = useState(false);

  if (!isOpen || !data) return null;

  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3001';
  const shareUrl = data.url || (typeof window !== 'undefined' ? window.location.href : currentOrigin);
  const shareTitle = data.title || (lang === 'am' ? 'ወርቃማው ሆቴል' : 'Golden Hotel');
  const shareText = data.text || `${shareTitle}${data.price ? ` - ${data.price}` : ''} | Golden Hotel Addis Ababa`;

  const handleCopy = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
      } else {
        const input = document.createElement('textarea');
        input.value = `${shareText}\n${shareUrl}`;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: shareUrl,
        });
        onClose();
      } catch {
        // User cancelled or unsupported
      }
    }
  };

  // Social sharing links
  const telegramUrl = `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`;
  const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText + '\n' + shareUrl)}`;
  const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`;
  const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`;

  const canNativeShare = typeof navigator !== 'undefined' && !!navigator.share;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-md bg-white rounded-3xl border border-[#E5DDD5] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-[#EDE8DF] bg-[#FAF8F5]">
          <div className="flex items-center gap-2 text-[#183B36]">
            <div className="w-8 h-8 rounded-full bg-[#183B36]/10 flex items-center justify-center text-[#183B36]">
              <Share2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-serif font-bold text-base sm:text-lg leading-tight">
                {lang === 'am' ? 'ያጋሩ' : 'Share'}
              </h3>
              <p className="text-[10px] sm:text-xs text-[#8B7355]">
                {lang === 'am' ? 'ለወዳጅ ዘመድዎ ያካፍሉ' : 'Share with friends & family'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white border border-[#E5DDD5] text-[#6B5E55] hover:text-[#183B36] flex items-center justify-center hover:bg-gray-50 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-6 space-y-5">
          {/* Item Preview Card */}
          <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-[#F7F4EE] border border-[#EDE8DF]">
            {data.imageUrl && (
              <img
                src={data.imageUrl}
                alt={data.title}
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl object-cover shrink-0 border border-[#E5DDD5]"
                onError={(e) => {
                  (e.target as HTMLImageElement).src =
                    'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80';
                }}
              />
            )}
            <div className="min-w-0 flex-1 space-y-1">
              {data.category && (
                <span className="inline-block text-[9px] font-bold uppercase tracking-wider text-[#A05C3B] bg-white px-2 py-0.5 rounded-full border border-[#EDE8DF]">
                  {data.category}
                </span>
              )}
              <h4 className="font-serif font-bold text-sm sm:text-base text-[#183B36] truncate">
                {data.title}
              </h4>
              {data.price && (
                <p className="text-xs sm:text-sm font-bold text-[#A05C3B]">
                  {data.price}
                </p>
              )}
            </div>
          </div>

          {/* Social Share Buttons */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#6B5E55]">
              {lang === 'am' ? 'በማህበራዊ ሚዲያ ያጋሩ፦' : 'Share via social platforms:'}
            </p>
            <div className="grid grid-cols-4 gap-2.5">
              {/* Telegram */}
              <a
                href={telegramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl bg-[#229ED9]/10 hover:bg-[#229ED9]/20 text-[#229ED9] border border-[#229ED9]/20 transition group"
              >
                <div className="w-9 h-9 rounded-full bg-[#229ED9] text-white flex items-center justify-center shadow-xs group-hover:scale-110 transition">
                  <Send className="w-4 h-4 ml-0.5" />
                </div>
                <span className="text-[10px] font-bold">Telegram</span>
              </a>

              {/* WhatsApp */}
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl bg-[#25D366]/10 hover:bg-[#25D366]/20 text-[#25D366] border border-[#25D366]/20 transition group"
              >
                <div className="w-9 h-9 rounded-full bg-[#25D366] text-white flex items-center justify-center shadow-xs group-hover:scale-110 transition">
                  <MessageCircle className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold">WhatsApp</span>
              </a>

              {/* Facebook */}
              <a
                href={facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl bg-[#1877F2]/10 hover:bg-[#1877F2]/20 text-[#1877F2] border border-[#1877F2]/20 transition group"
              >
                <div className="w-9 h-9 rounded-full bg-[#1877F2] text-white flex items-center justify-center shadow-xs group-hover:scale-110 transition">
                  <ExternalLink className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold">Facebook</span>
              </a>

              {/* X / Twitter */}
              <a
                href={twitterUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl bg-black/5 hover:bg-black/10 text-black border border-black/10 transition group"
              >
                <div className="w-9 h-9 rounded-full bg-black text-white flex items-center justify-center shadow-xs group-hover:scale-110 transition">
                  <span className="font-bold text-xs">𝕏</span>
                </div>
                <span className="text-[10px] font-bold">Twitter/X</span>
              </a>
            </div>
          </div>

          {/* Native Share on supported devices */}
          {canNativeShare && (
            <button
              type="button"
              onClick={handleNativeShare}
              className="w-full py-2.5 px-4 rounded-xl bg-[#183B36] hover:bg-[#122e2a] text-[#D4AF37] text-xs font-bold transition flex items-center justify-center gap-2 shadow-xs cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{lang === 'am' ? 'በስልክዎ አፖች ያጋሩ (More Apps)' : 'Share via Device Apps'}</span>
            </button>
          )}

          {/* Copy Link Section */}
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#6B5E55]">
              {lang === 'am' ? 'ሊንኩን ኮፒ ያድርጉ፦' : 'Or copy direct link:'}
            </p>
            <div className="flex items-center gap-2 p-1.5 bg-[#FAF8F5] border border-[#E5DDD5] rounded-2xl">
              <input
                type="text"
                readOnly
                value={shareUrl}
                className="bg-transparent text-xs text-[#183B36] px-3 py-1.5 flex-1 outline-hidden font-mono truncate"
              />
              <button
                type="button"
                onClick={handleCopy}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shrink-0 shadow-xs cursor-pointer ${
                  copied
                    ? 'bg-emerald-600 text-white'
                    : 'bg-[#183B36] hover:bg-[#122e2a] text-[#D4AF37]'
                }`}
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>{lang === 'am' ? 'ተቀድቷል!' : 'Copied!'}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>{lang === 'am' ? 'ኮፒ' : 'Copy'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
