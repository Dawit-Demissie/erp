'use client';

import React, { useRef } from 'react';
import { CheckCircle2, CreditCard, ShieldCheck, Trash2, UploadCloud } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

export interface IdVerificationData {
  idType: string;
  idNumber: string;
  frontImage: string;
  backImage: string;
}

interface IdVerificationUploadProps {
  value: IdVerificationData;
  onChange: (next: IdVerificationData) => void;
  error?: string;
}

const compressImageFile = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve(String(reader.result || ''));
      img.onload = () => {
        const maxW = 900;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result || ''));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });

export default function IdVerificationUpload({
  value,
  onChange,
  error,
}: IdVerificationUploadProps) {
  const { lang } = useLanguage();
  const frontInputRef = useRef<HTMLInputElement>(null);
  const backInputRef = useRef<HTMLInputElement>(null);

  const handleFilePick = async (side: 'frontImage' | 'backImage', file?: File | null) => {
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file);
      onChange({ ...value, [side]: dataUrl });
    } catch {}
  };

  return (
    <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#E5DDD5] space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#A05C3B] shrink-0" />
          <span className="text-xs font-serif font-bold text-[#183B36]">
            {lang === 'am' ? 'የመታወቂያ ማረጋገጫ (ፊት እና ጀርባ) *' : 'Guest ID Verification (Front & Back) *'}
          </span>
        </div>
        {value.frontImage && value.backImage && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-emerald-700">
            <CheckCircle2 className="w-3 h-3" />
            {lang === 'am' ? 'ተያይዟል' : 'Attached'}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label className="block text-[11px] font-bold text-[#6B5E55] mb-1">
            {lang === 'am' ? 'የመታወቂያ አይነት' : 'ID Type'}
          </label>
          <select
            value={value.idType}
            onChange={(e) => onChange({ ...value, idType: e.target.value })}
            className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5DDD5] text-xs font-semibold text-[#183B36] focus:outline-none focus:border-[#183B36]"
          >
            <option value="National ID">{lang === 'am' ? 'ብሔራዊ / ቀበሌ መታወቂያ' : 'National / Kebele ID'}</option>
            <option value="Passport">{lang === 'am' ? 'ፓስፖርት' : 'Passport'}</option>
            <option value="Driver License">{lang === 'am' ? 'መንጃ ፈቃድ' : "Driver's License"}</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-[#6B5E55] mb-1">
            {lang === 'am' ? 'የመታወቂያ ቁጥር' : 'ID / Passport Number'}
          </label>
          <div className="relative">
            <CreditCard className="w-3.5 h-3.5 text-[#8B7355] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={value.idNumber}
              onChange={(e) => onChange({ ...value, idNumber: e.target.value })}
              placeholder={lang === 'am' ? 'ለምሳሌ፡ ET-492011' : 'e.g. ET-492011'}
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-white border border-[#E5DDD5] text-xs font-semibold text-[#183B36] focus:outline-none focus:border-[#183B36]"
            />
          </div>
        </div>
      </div>

      {/* Front & Back Upload Boxes */}
      <div className="grid grid-cols-2 gap-2.5">
        {/* Front Side */}
        <div className="space-y-1">
          <span className="block text-[11px] font-bold text-[#6B5E55]">
            {lang === 'am' ? 'የመታወቂያ ፊት ገጽ *' : 'Front of ID *'}
          </span>
          <input
            ref={frontInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleFilePick('frontImage', e.target.files?.[0])}
          />
          {value.frontImage ? (
            <div className="relative h-24 rounded-xl overflow-hidden border border-emerald-300 bg-white group">
              <img src={value.frontImage} alt="ID Front" className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={() => onChange({ ...value, frontImage: '' })}
                className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/65 text-white flex items-center justify-center hover:bg-rose-600 transition cursor-pointer"
                title="Remove Front ID"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => frontInputRef.current?.click()}
              className="w-full h-24 rounded-xl border border-dashed border-[#CBBBA9] bg-white hover:border-[#A05C3B] hover:bg-[#FAF8F5] flex flex-col items-center justify-center gap-1 text-center p-2 transition cursor-pointer"
            >
              <UploadCloud className="w-5 h-5 text-[#A05C3B]" />
              <span className="text-[11px] font-bold text-[#183B36]">
                {lang === 'am' ? 'ፊት ጫን' : 'Upload Front'}
              </span>
            </button>
          )}
        </div>

        {/* Back Side */}
        <div className="space-y-1">
          <span className="block text-[11px] font-bold text-[#6B5E55]">
            {lang === 'am' ? 'የመታወቂያ ጀርባ ገጽ *' : 'Back of ID *'}
          </span>
          <input
            ref={backInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleFilePick('backImage', e.target.files?.[0])}
          />
          {value.backImage ? (
            <div className="relative h-24 rounded-xl overflow-hidden border border-emerald-300 bg-white group">
              <img src={value.backImage} alt="ID Back" className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={() => onChange({ ...value, backImage: '' })}
                className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/65 text-white flex items-center justify-center hover:bg-rose-600 transition cursor-pointer"
                title="Remove Back ID"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => backInputRef.current?.click()}
              className="w-full h-24 rounded-xl border border-dashed border-[#CBBBA9] bg-white hover:border-[#A05C3B] hover:bg-[#FAF8F5] flex flex-col items-center justify-center gap-1 text-center p-2 transition cursor-pointer"
            >
              <UploadCloud className="w-5 h-5 text-[#A05C3B]" />
              <span className="text-[11px] font-bold text-[#183B36]">
                {lang === 'am' ? 'ጀርባ ጫን' : 'Upload Back'}
              </span>
            </button>
          )}
        </div>
      </div>

      {error && (
        <p className="text-[11px] font-semibold text-rose-600">{error}</p>
      )}
    </div>
  );
}
