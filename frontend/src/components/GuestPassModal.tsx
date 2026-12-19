'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  QrCode,
  Calendar,
  User,
  Phone,
  BedDouble,
  CheckCircle2,
  Clock,
  Printer,
  Share2,
  Copy,
  Check,
  Search,
  Sparkles,
  ShieldCheck,
  Utensils,
  Wifi,
  Waves,
  BellRing,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import API from '@/services/api';

export interface BookingReservation {
  reservation_id?: number | string;
  reference_code: string;
  guest_name: string;
  guest_phone?: string;
  guest_email?: string;
  room_number?: string;
  room_type?: string;
  check_in_date: string;
  check_out_date: string;
  total_amount?: number;
  guests_count?: string | number;
  status?: string;
  created_at?: string;
  notes?: string;
}

interface GuestPassModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialReference?: string | null;
  reservationData?: BookingReservation | null;
}

export default function GuestPassModal({
  isOpen,
  onClose,
  initialReference,
  reservationData,
}: GuestPassModalProps) {
  const { lang } = useLanguage();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeReservation, setActiveReservation] = useState<BookingReservation | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [isShareCopied, setIsShareCopied] = useState(false);

  // Sync state when props change - Always start clean on open/close unless explicit data is passed
  useEffect(() => {
    if (isOpen) {
      if (reservationData) {
        setActiveReservation(reservationData);
        setSearchQuery(reservationData.reference_code || '');
        setSearchError(null);
      } else if (initialReference) {
        setSearchQuery(initialReference);
        performLookup(initialReference);
      } else {
        // Start completely clean - do NOT auto-load previous session data!
        setActiveReservation(null);
        setSearchQuery('');
        setSearchError(null);
      }
    } else {
      // Clear data immediately upon closing
      setActiveReservation(null);
      setSearchQuery('');
      setSearchError(null);
      setIsCopied(false);
      setIsShareCopied(false);
    }
  }, [isOpen, initialReference, reservationData]);

  const handleClose = () => {
    setActiveReservation(null);
    setSearchQuery('');
    setSearchError(null);
    setIsCopied(false);
    setIsShareCopied(false);
    onClose();
  };

  const handleClearSearch = () => {
    setActiveReservation(null);
    setSearchQuery('');
    setSearchError(null);
  };

  if (!isOpen) return null;

  const performLookup = async (query: string) => {
    const clean = query.trim().toUpperCase();
    if (!clean) {
      setSearchError(lang === 'am' ? 'እባክዎ የመለያ ቁጥር ወይም ስልክ ያስገቡ' : 'Please enter a reference code or phone number');
      return;
    }

    setIsSearching(true);
    setSearchError(null);

    try {
      let apiList: BookingReservation[] = [];
      try {
        const res = await API.get('/reservations', { noCache: true } as any);
        const rows = res.data?.data || res.data || [];
        if (Array.isArray(rows)) {
          apiList = rows.map((r: any) => {
            const notesText = String(r.notes || '');
            const refMatch = notesText.match(/Ref:\s*(GH-[A-Z0-9-]+|[A-Z0-9-]+)/i);
            return {
              ...r,
              reference_code: r.reference_code || (refMatch ? refMatch[1].toUpperCase() : `GH-${r.reservation_id}`),
              guest_phone: r.guest_phone || r.phone_number || '',
              guest_email: r.guest_email || r.email || '',
              room_number: String(r.room_number || '101'),
              check_in_date: String(r.check_in_date || '').slice(0, 10),
              check_out_date: String(r.check_out_date || '').slice(0, 10),
              total_amount: Number(r.total_amount) || 0,
            };
          });
        }
      } catch {
        // Fallback to localStorage below if API is unreachable
      }

      const stored = typeof window !== 'undefined' ? localStorage.getItem('golden_hotel_reservations') : null;
      const localList: BookingReservation[] = stored ? JSON.parse(stored) : [];
      const list: BookingReservation[] = apiList.length > 0 ? apiList : localList;

      const cleanPhone = clean.replace(/\s+/g, '');
      const found = list.find(
        (r: any) =>
          (r.reference_code && String(r.reference_code).toUpperCase().includes(clean)) ||
          (r.notes && String(r.notes).toUpperCase().includes(clean)) ||
          (`GH-${r.reservation_id}`.toUpperCase() === clean) ||
          (r.guest_phone && String(r.guest_phone).replace(/\s+/g, '').includes(cleanPhone))
      );

      if (found) {
        setActiveReservation(found);
        setSearchError(null);
      } else {
        setSearchError(
          lang === 'am'
            ? `«${clean}» የተባለ ቦታ ማስያዣ አልተገኘም። እባክዎ ቁጥሩን አረጋግጠው በድጋሚ ይሞክሩ።`
            : `No reservation found for "${clean}". Please verify your reference code and try again.`
        );
      }
    } catch {
      setSearchError(
        lang === 'am' ? 'ቦታ ማስያዣውን መፈለግ አልተቻለም።' : 'Failed to search for reservation.'
      );
    } finally {
      setIsSearching(false);
    }
  };

  const handleCopyCode = (text: string) => {
    if (typeof navigator !== 'undefined') {
      navigator.clipboard.writeText(text);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    }
  };

  const handlePrint = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  const handleShare = () => {
    if (!activeReservation) return;
    const shareText =
      lang === 'am'
        ? `ወርቃማው ሆቴል (Golden Hotel) - የእኔ ክፍል ማለፊያ እና ማረጋገጫ ቁጥር: ${activeReservation.reference_code}\nክፍል: ${activeReservation.room_number || '101'}\nመግቢያ ቀን: ${activeReservation.check_in_date}`
        : `Golden Hotel Luxury Pass - My Confirmation: ${activeReservation.reference_code}\nRoom: ${activeReservation.room_number || '101'}\nCheck-in: ${activeReservation.check_in_date}`;

    if (navigator.share) {
      navigator
        .share({
          title: 'Golden Hotel Guest Pass',
          text: shareText,
          url: typeof window !== 'undefined' ? window.location.href : '',
        })
        .catch(() => {});
    } else {
      navigator.clipboard.writeText(shareText);
      setIsShareCopied(true);
      setTimeout(() => setIsShareCopied(false), 2000);
    }
  };

  // Check if this stay has concluded or expired
  const isStayCompleted = () => {
    if (!activeReservation) return false;
    if (activeReservation.status === 'Checked-Out' || activeReservation.status === 'Cancelled') {
      return true;
    }
    if (activeReservation.check_out_date) {
      const cout = new Date(activeReservation.check_out_date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      return cout < today;
    }
    return false;
  };

  // Calculate nights and countdown
  const getStayMetrics = () => {
    if (!activeReservation?.check_in_date || !activeReservation?.check_out_date) {
      return { nights: 1, countdownText: '' };
    }
    const cin = new Date(activeReservation.check_in_date);
    const cout = new Date(activeReservation.check_out_date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const diffDays = Math.max(1, Math.round((cout.getTime() - cin.getTime()) / (1000 * 60 * 60 * 24)));
    const daysUntil = Math.round((cin.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    let countdownText = '';
    if (cout < today || activeReservation.status === 'Checked-Out') {
      countdownText = lang === 'am' ? 'የቆይታ ጊዜ ተጠናቋል' : 'Stay Concluded';
    } else if (daysUntil === 0) {
      countdownText = lang === 'am' ? 'ዛሬ መግቢያ' : 'Check-in Today!';
    } else if (daysUntil === 1) {
      countdownText = lang === 'am' ? 'ነገ መግቢያ' : 'Check-in Tomorrow';
    } else if (daysUntil > 1) {
      countdownText = lang === 'am' ? `ከ ${daysUntil} ቀናት በኋላ` : `In ${daysUntil} days`;
    } else {
      countdownText = lang === 'am' ? 'በቆይታ ላይ / In stay' : 'Active Stay';
    }

    return { nights: diffDays, countdownText };
  };

  const { nights, countdownText } = getStayMetrics();

  const qrPayload = activeReservation
    ? JSON.stringify({
        ref: activeReservation.reference_code,
        guest: activeReservation.guest_name,
        room: activeReservation.room_number || '101',
        in: activeReservation.check_in_date,
        out: activeReservation.check_out_date,
        hotel: 'Golden Hotel Addis Ababa',
      })
    : '';

  const qrUrl = activeReservation
    ? `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(
        qrPayload
      )}&color=18-59-54&bgcolor=255-255-255`
    : '';

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-5 bg-black/70 backdrop-blur-xs animate-in fade-in duration-200 overflow-y-auto">
      <div className="relative w-full max-w-lg bg-white rounded-3xl border border-[#E5DDD5] shadow-2xl overflow-hidden my-auto flex flex-col animate-in zoom-in-95 duration-200">
        
        {/* Top Header Bar */}
        <div className="bg-[#183B36] text-white px-5 sm:px-6 py-3.5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#D4AF37] text-[#183B36] flex items-center justify-center font-serif font-bold text-xs shadow-xs">
              GH
            </div>
            <div>
              <h3 className="font-serif font-bold text-sm tracking-wider text-[#D4AF37]">
                {lang === 'am' ? 'የእንግዳ ዲጂታል ማለፊያ እና QR ኮድ' : 'GOLDEN HOTEL LUXURY PASS'}
              </h3>
              <p className="text-[10px] text-white/75 -mt-0.5">
                {lang === 'am' ? 'የተረጋገጠ ቦታ ማስያዣ መከታተያ' : 'Official Reservation & Express Check-In'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search Bar Strip (Allows looking up any booking reference) */}
        <div className="bg-[#F7F4EE] px-4 sm:px-6 py-2.5 border-b border-[#EDE8DF]">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              performLookup(searchQuery);
            }}
            className="flex items-center gap-2"
          >
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-[#8B7355] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={lang === 'am' ? 'የመለያ ቁጥር ያስገቡ (ምሳሌ፦ GH-847291)' : 'Enter Booking Ref (e.g. GH-847291)'}
                className="w-full pl-8 pr-3 py-1.5 bg-white border border-[#EDE8DF] rounded-xl text-xs font-mono uppercase text-[#183B36] focus:outline-none focus:ring-1 focus:ring-[#183B36]"
              />
            </div>
            <button
              type="submit"
              disabled={isSearching}
              className="px-3.5 py-1.5 rounded-xl bg-[#183B36] hover:bg-[#122e2a] text-[#D4AF37] font-bold text-xs transition cursor-pointer shadow-xs disabled:opacity-50"
            >
              {isSearching ? '...' : lang === 'am' ? 'ፈልግ' : 'Track'}
            </button>
            {activeReservation && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="px-2.5 py-1.5 rounded-xl border border-[#EDE8DF] bg-white text-[#6B5E55] hover:text-[#183B36] hover:border-[#183B36] text-xs font-semibold transition cursor-pointer"
                title={lang === 'am' ? 'ሌላ ቦታ ማስያዣ ለመፈለግ ያጽዱ' : 'Clear search'}
              >
                {lang === 'am' ? 'አጽዳ' : 'Clear'}
              </button>
            )}
          </form>

          {searchError && (
            <p className="text-[11px] text-rose-600 mt-1.5 font-medium animate-in fade-in">
              {searchError}
            </p>
          )}
        </div>

        {/* Printable Pass Body */}
        {activeReservation ? (
          isStayCompleted() ? (
            <div className="p-6 sm:p-8 text-center space-y-4 max-h-[75vh] overflow-y-auto">
              <div className="w-16 h-16 rounded-full bg-slate-100 text-slate-500 border border-slate-300 flex items-center justify-center mx-auto shadow-2xs">
                <Clock className="w-8 h-8 text-slate-500" />
              </div>
              <div className="space-y-1.5">
                <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-slate-200 text-slate-700">
                  {lang === 'am' ? 'የቆይታ ጊዜ ተጠናቋል (Checked-Out / Expired)' : 'Stay Completed / Expired'}
                </span>
                <h4 className="font-serif font-bold text-lg text-[#183B36]">
                  {lang === 'am' ? 'ይህ ቦታ ማስያዣ ጊዜው አልቋል' : 'This Reservation Has Concluded'}
                </h4>
                <div className="p-3 bg-[#FAF8F5] border border-[#EDE8DF] rounded-xl text-xs space-y-1.5 max-w-sm mx-auto text-left">
                  <div className="flex justify-between text-[#8B7355]">
                    <span>{lang === 'am' ? 'የመለያ ቁጥር' : 'Reference'}:</span>
                    <span className="font-mono font-bold text-[#183B36]">{activeReservation.reference_code}</span>
                  </div>
                  <div className="flex justify-between text-[#8B7355]">
                    <span>{lang === 'am' ? 'እንግዳ' : 'Guest'}:</span>
                    <span className="font-bold text-[#183B36]">{activeReservation.guest_name}</span>
                  </div>
                  <div className="flex justify-between text-[#8B7355]">
                    <span>{lang === 'am' ? 'ክፍል' : 'Room'}:</span>
                    <span className="font-bold text-[#183B36]">ክፍል {activeReservation.room_number || '101'}</span>
                  </div>
                  <div className="flex justify-between text-[#8B7355]">
                    <span>{lang === 'am' ? 'የመውጫ ቀን' : 'Checked Out'}:</span>
                    <span className="font-bold text-[#183B36]">{activeReservation.check_out_date}</span>
                  </div>
                </div>
                <p className="text-xs text-[#6B5E55] max-w-sm mx-auto leading-relaxed pt-1">
                  {lang === 'am'
                    ? 'የክፍል ቆይታዎ የተጠናቀቀ በመሆኑ ይህ ማለፊያ እና QR ኮድ ከአገልግሎት ውጪ ሆነዋል። አዲስ ክፍል ለማስያዝ ከታች ያለውን አዝራር ይጫኑ።'
                    : 'The room stay has ended and this digital keycard/pass has been deactivated. To book a new stay, please use the button below.'}
                </p>
              </div>

              <div className="flex items-center justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="px-4 py-2 rounded-xl border border-[#EDE8DF] text-[#6B5E55] hover:bg-[#FAF8F5] text-xs font-semibold transition cursor-pointer"
                >
                  {lang === 'am' ? 'ሌላ ፈልግ' : 'Search Another'}
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-5 py-2 rounded-xl bg-[#183B36] text-[#D4AF37] hover:bg-[#122e2a] text-xs font-bold transition cursor-pointer shadow-xs"
                >
                  {lang === 'am' ? 'ዝጋ' : 'Close'}
                </button>
              </div>
            </div>
          ) : (
          <div id="golden-guest-pass" className="p-4 sm:p-6 space-y-4 max-h-[75vh] overflow-y-auto">
            
            {/* The Luxury Boarding Pass Card */}
            <div className="relative bg-gradient-to-br from-[#FAF8F5] via-white to-[#F7F4EE] border-2 border-[#D4AF37]/40 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4 overflow-hidden">
              
              {/* Card Gold Accent Line */}
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#183B36] via-[#D4AF37] to-[#183B36]" />

              {/* Pass Top Banner */}
              <div className="flex items-start justify-between gap-2 pt-1 border-b border-[#EDE8DF] pb-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[9px] uppercase tracking-widest font-mono text-[#A05C3B] font-bold">
                      {lang === 'am' ? 'ዲጂታል ቁልፍና ማለፊያ' : 'DIGITAL BOARDING PASS'}
                    </span>
                    <Sparkles className="w-3 h-3 text-[#D4AF37]" />
                  </div>
                  <h4 className="font-serif font-bold text-lg sm:text-xl text-[#183B36]">
                    {lang === 'am' ? 'ወርቃማው ሆቴል አዲስ አበባ' : 'Golden Hotel Addis Ababa'}
                  </h4>
                </div>

                <div className="text-right">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    <span>{lang === 'am' ? 'የተረጋገጠ ቦታ' : 'Confirmed'}</span>
                  </span>
                  {countdownText && (
                    <span className="block text-[10px] text-amber-700 font-semibold mt-0.5">
                      {countdownText}
                    </span>
                  )}
                </div>
              </div>

              {/* Reference Number + Copy Button */}
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#183B36] text-white">
                <div>
                  <p className="text-[9px] uppercase tracking-widest text-[#D4AF37] font-semibold">
                    {lang === 'am' ? 'የቦታ ማስያዣ መለያ ቁጥር' : 'Booking Reference'}
                  </p>
                  <p className="font-mono text-base sm:text-lg font-bold tracking-wider text-white">
                    {activeReservation.reference_code}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyCode(activeReservation.reference_code)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[#D4AF37] text-[11px] font-bold transition cursor-pointer"
                >
                  {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{isCopied ? (lang === 'am' ? 'ኮፒ ሆኗል' : 'Copied!') : (lang === 'am' ? 'ኮፒ' : 'Copy')}</span>
                </button>
              </div>

              {/* Reservation Details Grid */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                {/* Guest Name */}
                <div className="p-2.5 rounded-xl bg-white border border-[#EDE8DF]">
                  <p className="text-[10px] text-[#8B7355] font-semibold flex items-center gap-1">
                    <User className="w-3 h-3 text-[#A05C3B]" />
                    {lang === 'am' ? 'የእንግዳ ስም' : 'Guest Name'}
                  </p>
                  <p className="font-bold text-[#183B36] mt-0.5 truncate">
                    {activeReservation.guest_name}
                  </p>
                </div>

                {/* Room / Suite */}
                <div className="p-2.5 rounded-xl bg-white border border-[#EDE8DF]">
                  <p className="text-[10px] text-[#8B7355] font-semibold flex items-center gap-1">
                    <BedDouble className="w-3 h-3 text-[#A05C3B]" />
                    {lang === 'am' ? 'የክፍል ቁጥር' : 'Room / Suite'}
                  </p>
                  <p className="font-bold text-[#183B36] mt-0.5 truncate">
                    {lang === 'am' ? `ክፍል ${activeReservation.room_number || '101'}` : `Room ${activeReservation.room_number || '101'}`}
                  </p>
                </div>

                {/* Check-In */}
                <div className="p-2.5 rounded-xl bg-white border border-[#EDE8DF]">
                  <p className="text-[10px] text-[#8B7355] font-semibold flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-[#A05C3B]" />
                    {lang === 'am' ? 'የመግቢያ ቀን' : 'Check-In'}
                  </p>
                  <p className="font-bold text-[#183B36] mt-0.5 font-mono">
                    {activeReservation.check_in_date}
                  </p>
                  <p className="text-[9px] text-[#8B7355]">2:00 PM (ከሰዓት በኋላ)</p>
                </div>

                {/* Check-Out */}
                <div className="p-2.5 rounded-xl bg-white border border-[#EDE8DF]">
                  <p className="text-[10px] text-[#8B7355] font-semibold flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-[#A05C3B]" />
                    {lang === 'am' ? 'የመውጫ ቀን' : 'Check-Out'}
                  </p>
                  <p className="font-bold text-[#183B36] mt-0.5 font-mono">
                    {activeReservation.check_out_date}
                  </p>
                  <p className="text-[9px] text-[#8B7355]">11:00 AM (ረፋዱ ላይ)</p>
                </div>
              </div>

              {/* Stay Summary Bar */}
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#FAF8F5] border border-[#EDE8DF] text-xs">
                <div>
                  <span className="text-[#8B7355] text-[10px] block">{lang === 'am' ? 'የቆይታ ጊዜ' : 'Stay Duration'}</span>
                  <span className="font-bold text-[#183B36]">
                    {nights} {lang === 'am' ? (nights === 1 ? 'ሌሊት' : 'ሌሊቶች') : (nights === 1 ? 'Night' : 'Nights')}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[#8B7355] text-[10px] block">{lang === 'am' ? 'ጠቅላላ ክፍያ' : 'Total Amount'}</span>
                  <span className="font-serif font-bold text-base text-[#183B36]">
                    ETB {(activeReservation.total_amount || 0).toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Scannable Express QR Code Section */}
              <div className="flex flex-col sm:flex-row items-center gap-3 p-3 rounded-xl bg-white border border-[#EDE8DF]">
                <div className="p-2 bg-white rounded-xl border border-[#D4AF37]/50 shadow-2xs shrink-0">
                  <img
                    src={qrUrl}
                    alt="Express Check-In QR Code"
                    className="w-28 h-28 object-contain"
                  />
                </div>
                <div className="space-y-1 text-center sm:text-left">
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#A05C3B] uppercase tracking-wider">
                    <QrCode className="w-3.5 h-3.5" />
                    {lang === 'am' ? 'ፈጣን መግቢያ QR ኮድ' : 'Express Check-In QR'}
                  </span>
                  <h5 className="font-serif font-bold text-xs text-[#183B36]">
                    {lang === 'am' ? 'ሪሴፕሽን ሲደርሱ ይህንን ኮድ ያሳዩ' : 'Present this QR code at Front Desk'}
                  </h5>
                  <p className="text-[10px] text-[#6B5E55] leading-relaxed">
                    {lang === 'am'
                      ? 'ረጅም ወረፋ ሳይጠብቁ በሰከንዶች ውስጥ የክፍልዎን ቁልፍ በቀጥታ ይረከቡ።'
                      : 'Skip the reception paperwork and get your room keycard instantly upon arrival.'}
                  </p>
                </div>
              </div>

              {/* Included Guest Inclusions */}
              <div className="pt-1 border-t border-[#EDE8DF]">
                <p className="text-[10px] uppercase tracking-widest text-[#8B7355] font-bold mb-1.5">
                  {lang === 'am' ? 'የተካተቱ አገልግሎቶች' : 'Complimentary Inclusions'}
                </p>
                <div className="flex flex-wrap gap-1.5 text-[10px]">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FAF8F5] border border-[#E5DDD5] text-[#183B36]">
                    <Utensils className="w-3 h-3 text-[#A05C3B]" />
                    {lang === 'am' ? 'ነፃ ቁርስ' : 'Free Breakfast'}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FAF8F5] border border-[#E5DDD5] text-[#183B36]">
                    <Wifi className="w-3 h-3 text-[#A05C3B]" />
                    {lang === 'am' ? 'ፈጣን ዋይፋይ' : 'High-Speed Wi-Fi'}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FAF8F5] border border-[#E5DDD5] text-[#183B36]">
                    <Waves className="w-3 h-3 text-[#A05C3B]" />
                    {lang === 'am' ? 'መዋኛ ገንዳ' : 'Pool Access'}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FAF8F5] border border-[#E5DDD5] text-[#183B36]">
                    <BellRing className="w-3 h-3 text-[#A05C3B]" />
                    {lang === 'am' ? '24 ሰዓት የክፍል አገልግሎት' : '24/7 Room Service'}
                  </span>
                </div>
              </div>

            </div>

            {/* Action Buttons: Print, Share, Close */}
            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={handlePrint}
                className="flex-1 py-2 px-3 rounded-xl border border-[#183B36] text-[#183B36] hover:bg-[#183B36] hover:text-[#D4AF37] font-bold text-xs transition flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{lang === 'am' ? 'ማለፊያውን አትም' : 'Print Pass'}</span>
              </button>

              <button
                type="button"
                onClick={handleShare}
                className="flex-1 py-2 px-3 rounded-xl border border-[#183B36] text-[#183B36] hover:bg-[#183B36] hover:text-[#D4AF37] font-bold text-xs transition flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
              >
                {isShareCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
                <span>{isShareCopied ? (lang === 'am' ? 'ኮፒ ተደርጓል!' : 'Copied Link!') : (lang === 'am' ? 'አጋራ' : 'Share Pass')}</span>
              </button>

              <button
                type="button"
                onClick={handleClose}
                className="py-2 px-4 rounded-xl bg-[#183B36] text-[#D4AF37] hover:bg-[#122e2a] font-bold text-xs transition cursor-pointer shadow-xs"
              >
                {lang === 'am' ? 'ዝጋ' : 'Close'}
              </button>
            </div>

          </div>
          )
        ) : (
          <div className="p-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center mx-auto">
              <Search className="w-6 h-6" />
            </div>
            <h4 className="font-serif font-bold text-sm text-[#183B36]">
              {lang === 'am' ? 'የቦታ ማስያዣ ቁጥርዎን ያስገቡ' : 'Enter Your Booking Reference Code'}
            </h4>
            <p className="text-xs text-[#6B5E55] max-w-xs mx-auto">
              {lang === 'am'
                ? 'ክፍል ሲይዙ የተሰጠዎትን መለያ ቁጥር (ምሳሌ፦ GH-847291) ከላይ ባለው የፍለጋ ሳጥን ውስጥ በማስገባት ዲጂታል ማለፊያዎን መመልከት ይችላሉ።'
                : 'Enter the reference code provided upon booking (e.g. GH-847291) to view and download your luxury guest pass.'}
            </p>
          </div>
        )}

      </div>
    </div>
  );
}
