'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import API from '@/services/api';
import { useLanguage } from '@/context/LanguageContext';
import { useAuth } from '@/context/AuthContext';
import PhoneInput from '@/components/PhoneInput';
import ShareModal, { ShareData } from '@/components/ShareModal';
import CustomerReviewModal from '@/components/CustomerReviewModal';
import GuestPassModal from '@/components/GuestPassModal';
import DetailReviewsPanel, { DetailReviewItem } from '@/components/DetailReviewsPanel';
import GuestAuthModal from '@/components/GuestAuthModal';
import IdVerificationUpload, { IdVerificationData } from '@/components/IdVerificationUpload';
import {
  Room,
  ROOMS_DATA,
  getRoomImage,
  getRoomTypeNames,
  getTodayDateString,
  addDaysToDateString,
} from '@/lib/publicCatalog';
import { downloadOfficialReceipt, downloadReceiptScreenshot, savePaidReceiptToHistory, getReceiptQrImageUrl, OfficialReceiptData } from '@/lib/downloadReceipt';
import {
  ArrowLeft,
  BedDouble,
  Calendar,
  Camera,
  CheckCircle2,
  Download,
  Globe,
  Heart,
  Loader2,
  MapPin,
  QrCode,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
  Wifi,
  Coffee,
  CreditCard,
} from 'lucide-react';

interface CustomerReview {
  review_id?: number;
  guest_name: string;
  category: string;
  item_name?: string;
  rating: number;
  comment: string;
  created_at?: string;
}

export default function RoomDetailPage() {
  const params = useParams();
  const roomId = decodeURIComponent(String(params?.id || ''));
  const { lang, setLanguage } = useLanguage();
  const { user } = useAuth();

  const [room, setRoom] = useState<Room | null>(null);
  const [loadingRoom, setLoadingRoom] = useState(true);
  const [reviews, setReviews] = useState<DetailReviewItem[]>([]);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [isFav, setIsFav] = useState(false);
  const [guestAuthOpen, setGuestAuthOpen] = useState(false);
  const [guestAuthReason, setGuestAuthReason] = useState<{ en?: string; am?: string }>({});

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('golden_hotel_favorites') || '{}');
      if (saved && roomId) setIsFav(Boolean(saved[roomId]));
    } catch {}
  }, [roomId]);

  // Auto-fill guest name, email, and phone from logged-in user
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (localStorage.getItem('golden_hotel_authenticated') === 'true' && user) {
      if (user.full_name) setGuestName((prev) => prev || user.full_name);
      if (user.email) setGuestEmail((prev) => prev || user.email);
      if (user.phone_number) {
        const raw = user.phone_number.trim();
        const codeMatch = raw.match(/^(\+\d{1,4})\s*(.*)$/);
        if (codeMatch) {
          setCountryCode(codeMatch[1]);
          const digits = codeMatch[2].replace(/\D/g, '');
          if (digits) setGuestPhone((prev) => prev || digits);
        } else {
          const digits = raw.replace(/\D/g, '');
          if (digits) setGuestPhone((prev) => prev || digits);
        }
      }
    }
  }, [user]);

  // Booking state
  const [checkInDate, setCheckInDate] = useState(getTodayDateString(0));
  const [checkOutDate, setCheckOutDate] = useState(getTodayDateString(2));
  const [guestsCount, setGuestsCount] = useState('2');
  const [guestName, setGuestName] = useState('');
  const [countryCode, setCountryCode] = useState('+251');
  const [guestPhone, setGuestPhone] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');
  const [idVerification, setIdVerification] = useState<IdVerificationData>({
    idType: 'National ID',
    idNumber: '',
    frontImage: '',
    backImage: '',
  });
  const [idError, setIdError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [bookingReceipt, setBookingReceipt] = useState<{
    code: string;
    guestName: string;
    roomName: string;
    checkIn: string;
    checkOut: string;
    nights: number;
    total: number;
  } | null>(null);
  const [isPassModalOpen, setIsPassModalOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const mapRawRoom = (raw: any): Room => {
      const rNum = String(raw.room_number || raw.id?.replace('room-', '') || '101');
      const rType = raw.room_type_name || raw.room_type || 'Standard';
      const names = getRoomTypeNames(rType);
      const statusStr = String(raw.status || 'Available');
      return {
        id: raw.id || `room-${rNum}`,
        nameEn: raw.nameEn || `${names.en} #${rNum}`,
        nameAm: raw.nameAm || `${names.am} #${rNum}`,
        categoryEn: raw.categoryEn || names.catEn,
        categoryAm: raw.categoryAm || names.catAm,
        price: Number(raw.base_price || raw.price || 1500),
        image: raw.image || getRoomImage(rType, raw.image_url),
        sizeEn: raw.sizeEn || `Floor ${raw.floor_number || 1}`,
        sizeAm: raw.sizeAm || `${raw.floor_number || 1}ኛ ፎቅ`,
        capacityEn: raw.capacityEn || `Up to ${raw.capacity || 2}`,
        capacityAm: raw.capacityAm || `እስከ ${raw.capacity || 2} እንግዶች`,
        amenitiesEn: raw.amenitiesEn || ['Breakfast included', 'High-speed Wi-Fi', '24/7 Room Service'],
        amenitiesAm: raw.amenitiesAm || ['ቁርስ ተካቷል', 'ፈጣን ዋይፋይ', 'የ24 ሰዓት አገልግሎት'],
        descriptionEn: raw.descriptionEn || raw.description || `${names.en} with luxury furnishings and modern hotel amenities.`,
        descriptionAm: raw.descriptionAm || `${names.am} ከዘመናዊ መገልገያዎች እና ከፍተኛ ምቾት ጋር::`,
        rating: Number(raw.rating || 4.9),
        badge: raw.badge || {
          en: statusStr,
          am: statusStr === 'Occupied' ? 'ተይዟል' : statusStr === 'Cleaning' ? 'በጽዳት ላይ' : 'ክፍት',
        },
      };
    };

    const loadRoom = async () => {
      setLoadingRoom(true);
      const roomMap = new Map<string, any>();

      // 1. Seed base catalog
      ROOMS_DATA.forEach((r) => {
        const num = r.id.replace('room-', '');
        roomMap.set(num, r);
      });

      // 2. Overlay with live API rooms from database
      try {
        const res = await API.get('/rooms');
        const apiRooms = res.data?.data || res.data || [];
        if (Array.isArray(apiRooms)) {
          apiRooms.forEach((r: any) => {
            if (r?.room_number) {
              roomMap.set(String(r.room_number), mapRawRoom(r));
            }
          });
        }
      } catch {}

      // 3. Overlay with localStorage rooms managed by Admin / Housekeeping / Receptionist (exact same priority as home page)
      try {
        const localRooms = JSON.parse(localStorage.getItem('golden_hotel_rooms') || '[]');
        if (Array.isArray(localRooms)) {
          localRooms.forEach((r: any) => {
            if (r?.room_number) {
              const numStr = String(r.room_number);
              const prev = roomMap.get(numStr);
              const mapped = mapRawRoom({
                ...(prev || {}),
                ...r,
                room_number: numStr,
                status: r.status || prev?.badge?.en || 'Available',
              });
              roomMap.set(numStr, mapped);
            }
          });
        }
      } catch {}

      // 4. Overlay with public home page cache if present
      try {
        const cached = JSON.parse(localStorage.getItem('golden_hotel_public_rooms_cache') || '[]');
        if (Array.isArray(cached)) {
          cached.forEach((r: Room) => {
            if (r?.id) {
              roomMap.set(r.id.replace('room-', ''), r);
            }
          });
        }
      } catch {}

      const targetNum = roomId.replace(/^room-/i, '');
      const found =
        roomMap.get(targetNum) ||
        Array.from(roomMap.values()).find(
          (r: Room) => r.id === roomId || r.id.toLowerCase() === roomId.toLowerCase()
        );

      if (active) {
        setRoom(found || null);
        setLoadingRoom(false);
      }
    };

    const loadReviews = async () => {
      try {
        const res = await API.get('/reviews');
        const list = res.data?.data || res.data || [];
        if (active && Array.isArray(list)) setReviews(list);
      } catch {
        try {
          const local = JSON.parse(localStorage.getItem('golden_hotel_reviews') || '[]');
          if (active && Array.isArray(local)) setReviews(local);
        } catch {}
      }
    };

    loadRoom();
    loadReviews();
    return () => {
      active = false;
    };
  }, [roomId]);

  const nights = useMemo(() => {
    const start = new Date(checkInDate);
    const end = new Date(checkOutDate);
    const diff = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    return diff > 0 ? diff : 1;
  }, [checkInDate, checkOutDate]);

  const totalPrice = (room?.price || 0) * nights;

  const roomReviews = useMemo(() => {
    if (!room) return [];
    const key = room.nameEn.toLowerCase();
    return reviews.filter(
      (r) => r.category === 'Room' && r.item_name?.toLowerCase() === key
    );
  }, [reviews, room]);

  const avgRating = roomReviews.length
    ? (roomReviews.reduce((s, r) => s + r.rating, 0) / roomReviews.length).toFixed(1)
    : (room?.rating || 4.9).toFixed(1);

  const isUnavailable = useMemo(() => {
    if (!room) return false;
    const status = (room.badge?.en || '').toLowerCase();
    return status === 'occupied' || status === 'cleaning';
  }, [room]);

  const handleToggleFavorite = () => {
    if (typeof window !== 'undefined' && localStorage.getItem('golden_hotel_authenticated') !== 'true') {
      setGuestAuthReason({
        en: 'Create a free guest account (or sign in) to save favorite rooms.',
        am: 'የሚወዷቸውን ክፍሎች ለማስቀመጥ በመጀመሪያ የእንግዳ መለያ ይፍጠሩ ወይም ይግቡ።',
      });
      setGuestAuthOpen(true);
      return;
    }
    try {
      const saved = JSON.parse(localStorage.getItem('golden_hotel_favorites') || '{}');
      const nextVal = !isFav;
      saved[roomId] = nextVal;
      localStorage.setItem('golden_hotel_favorites', JSON.stringify(saved));
      setIsFav(nextVal);
    } catch {}
  };

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!room) return;
    if (typeof window !== 'undefined' && localStorage.getItem('golden_hotel_authenticated') !== 'true') {
      setGuestAuthReason({
        en: 'Create a free guest account (or sign in) to confirm your room reservation.',
        am: 'የክፍል ምዝገባዎን ለማረጋገጥ በመጀመሪያ የእንግዳ መለያ ይፍጠሩ ወይም ይግቡ።',
      });
      setGuestAuthOpen(true);
      return;
    }
    if (!guestName.trim() || !guestPhone.trim()) {
      setBookingError(lang === 'am' ? 'እባክዎ ስም እና ስልክ ቁጥር ያስገቡ።' : 'Please enter your full name and phone number.');
      return;
    }

    if (!idVerification.frontImage || !idVerification.backImage) {
      const msg =
        lang === 'am'
          ? 'እባክዎ የመታወቂያዎን የፊት እና የኋላ ፎቶ ያያይዙ።'
          : 'Please upload both the front and back photos of your ID to verify your reservation.';
      setIdError(msg);
      setBookingError(msg);
      return;
    }
    setIdError('');

    setBookingError('');
    setSubmitting(true);
    const roomNum = room.id.replace('room-', '');
    const bookingCode = `GH-${Math.floor(100000 + Math.random() * 900000)}`;

    const payload = {
      guest_name: guestName.trim(),
      phone_number: `${countryCode} ${guestPhone.trim()}`.trim(),
      email: guestEmail.trim() || undefined,
      room_number: roomNum,
      room_type: room.categoryEn,
      check_in_date: checkInDate,
      check_out_date: checkOutDate,
      guests_count: Number(guestsCount) || 1,
      total_amount: totalPrice,
      special_requests: specialRequests.trim() || undefined,
      notes: `Ref: ${bookingCode}${specialRequests.trim() ? ` • ${specialRequests.trim()}` : ''}`,
      reference_code: bookingCode,
      id_type: idVerification.idType,
      guest_id_number: idVerification.idNumber.trim() || undefined,
      id_front_image: idVerification.frontImage,
      id_back_image: idVerification.backImage,
      booking_code: bookingCode,
      status: 'Confirmed',
    };

    try {
      await API.post('/reservations', payload);
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        (lang === 'am'
          ? 'ቦታ ማስያዙን ወደ ዳታቤዝ ማስቀመጥ አልተቻለም። እባክዎ ኢንተርኔት ወይም ሰርቨሩን ያረጋግጡ።'
          : 'Could not save reservation to the database. Please check server connection and try again.');
      setBookingError(msg);
      setSubmitting(false);
      return;
    }

    try {
      const existing = JSON.parse(localStorage.getItem('golden_hotel_bookings') || '[]');
      localStorage.setItem(
        'golden_hotel_bookings',
        JSON.stringify([{ ...payload, created_at: new Date().toISOString() }, ...existing])
      );
    } catch {}

    const builtReceipt = {
      code: bookingCode,
      guestName: guestName.trim(),
      roomName: lang === 'am' ? room.nameAm : room.nameEn,
      checkIn: checkInDate,
      checkOut: checkOutDate,
      nights,
      total: totalPrice,
    };

    savePaidReceiptToHistory({
      reference: bookingCode,
      receiptType: 'Room Reservation Receipt',
      guestName: builtReceipt.guestName,
      guestEmail: guestEmail.trim() || user?.email,
      guestPhone: `${countryCode} ${guestPhone}`.trim(),
      location: `${builtReceipt.roomName} (${checkInDate} → ${checkOutDate})`,
      paymentMethod: 'Hotel Reservation',
      statusLabel: 'Confirmed Reservation',
      subtotal: totalPrice,
      total: totalPrice,
      currency: 'ETB',
      items: [
        {
          name: `${builtReceipt.roomName} (${nights} nights)`,
          qty: nights,
          unitPrice: room.price,
          totalPrice,
        },
      ],
    });

    setBookingReceipt(builtReceipt);
    setSubmitting(false);
  };

  const shareData: ShareData | null = room
    ? {
        title: lang === 'am' ? room.nameAm : room.nameEn,
        text: `${lang === 'am' ? room.nameAm : room.nameEn} — ${room.price.toLocaleString()} ETB / night at Golden Hotel`,
        url: typeof window !== 'undefined' ? window.location.href : '',
        imageUrl: room.image,
        category: lang === 'am' ? room.categoryAm : room.categoryEn,
        price: `${room.price.toLocaleString()} ETB`,
      }
    : null;

  if (loadingRoom) {
    return (
      <div className="min-h-screen bg-[#EDE8DF] flex items-center justify-center p-6">
        <div className="flex items-center gap-3 text-[#183B36] font-serif font-bold text-lg">
          <Loader2 className="w-6 h-6 animate-spin text-[#A05C3B]" />
          <span>{lang === 'am' ? 'ክፍሉን በመጫን ላይ...' : 'Loading suite details...'}</span>
        </div>
      </div>
    );
  }

  if (!room) {
    return (
      <div className="min-h-screen bg-[#EDE8DF] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <BedDouble className="w-12 h-12 text-[#A05C3B]" />
        <h1 className="text-2xl font-serif font-bold text-[#183B36]">
          {lang === 'am' ? 'ክፍሉ አልተገኘም' : 'Room Not Found'}
        </h1>
        <p className="text-sm text-[#6B5E55] max-w-md">
          {lang === 'am'
            ? 'የመረጡት ክፍል አልተገኘም። እባክዎ ወደ ዋናው ገጽ ተመልሰው ሌላ ክፍል ይምረጡ።'
            : 'The requested room could not be found. Return to the main showcase to browse available rooms.'}
        </p>
        <Link
          href="/#rooms"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#183B36] text-white text-xs font-bold hover:bg-[#122B28] transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{lang === 'am' ? 'ወደ ክፍሎች ተመለስ' : 'Back to Rooms'}</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#EDE8DF] text-[#1A1512]">
      {/* Sticky Top Bar */}
      <header className="sticky top-0 z-40 bg-[#EDE8DF] border-b border-[#E5DDD5] px-4 sm:px-8 lg:px-16 py-3.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          <Link
            href="/#rooms"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white border border-[#E5DDD5] text-xs font-bold text-[#183B36] hover:border-[#A05C3B] transition shadow-xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{lang === 'am' ? 'ወደ ክፍሎች ተመለስ' : 'Back to Rooms'}</span>
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLanguage(lang === 'am' ? 'en' : 'am')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-white border border-[#E5DDD5] text-xs font-bold text-[#183B36] hover:border-[#D4AF37] transition cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>{lang === 'am' ? 'EN' : 'አማ'}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsShareOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-[#E5DDD5] text-xs font-bold text-[#183B36] hover:border-[#A05C3B] transition cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5 text-[#A05C3B]" />
              <span>{lang === 'am' ? 'አጋራ' : 'Share'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-16 py-8 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Gallery, Details, Amenities, Reviews */}
          <div className="lg:col-span-7 space-y-6">
            <div className="relative h-64 sm:h-[420px] rounded-[28px] overflow-hidden border border-[#E5DDD5] shadow-md bg-[#F5F0E8]">
              <img
                src={room.image}
                alt={lang === 'am' ? room.nameAm : room.nameEn}
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src =
                    'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=1000&q=80';
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" />
              <span className="absolute top-4 left-4 px-3.5 py-1.5 rounded-full bg-white/95 backdrop-blur-md text-[#183B36] text-xs font-bold shadow-sm">
                {lang === 'am' ? room.categoryAm : room.categoryEn}
              </span>
              {room.badge && (
                <span
                  className={`absolute top-4 right-4 px-3.5 py-1.5 rounded-full text-xs font-bold shadow-sm ${
                    isUnavailable
                      ? 'bg-rose-600 text-white'
                      : 'bg-[#183B36]/90 text-[#D4AF37]'
                  }`}
                >
                  {lang === 'am' ? room.badge.am : room.badge.en}
                </span>
              )}
            </div>

            <div className="bg-white border border-[#E5DDD5] rounded-[28px] p-6 sm:p-8 shadow-xs space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-5 border-b border-[#EDE8DF]">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#A05C3B] uppercase tracking-wider">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>{lang === 'am' ? room.sizeAm : room.sizeEn}</span>
                    <span>•</span>
                    <Users className="w-3.5 h-3.5" />
                    <span>{lang === 'am' ? room.capacityAm : room.capacityEn}</span>
                  </div>
                  <h1 className="text-2xl sm:text-4xl font-serif font-bold text-[#183B36]">
                    {lang === 'am' ? room.nameAm : room.nameEn}
                  </h1>
                  <div className="flex items-center gap-3 flex-wrap">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#6B5E55]">
                      <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                      <span className="text-[#183B36] font-bold">{avgRating}</span>
                      <span>
                        ({roomReviews.length} {lang === 'am' ? 'ግምገማዎች' : 'guest reviews'})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsShareOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF8F5] border border-[#E5DDD5] text-xs font-bold text-[#183B36] hover:border-[#A05C3B] hover:text-[#A05C3B] transition cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5 text-[#A05C3B]" />
                      <span>{lang === 'am' ? 'አጋራ' : 'Share Suite'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleToggleFavorite}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF8F5] border border-[#E5DDD5] text-xs font-bold text-[#183B36] hover:border-rose-300 transition cursor-pointer"
                    >
                      <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-rose-500 text-rose-500' : 'text-[#6B5E55]'}`} />
                      <span>{isFav ? (lang === 'am' ? 'ተወዳጅ' : 'Saved') : (lang === 'am' ? 'አስቀምጥ' : 'Favorite')}</span>
                    </button>
                  </div>
                </div>

                <div className="sm:text-right shrink-0">
                  <p className="text-3xl font-serif font-bold text-[#183B36]">
                    {room.price.toLocaleString()} <span className="text-sm font-sans text-[#A05C3B]">ETB</span>
                  </p>
                  <p className="text-xs text-[#8B7355]">
                    {lang === 'am' ? 'በአንድ ሌሊት' : 'per night (taxes included)'}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <h2 className="text-sm font-serif font-bold uppercase tracking-wider text-[#183B36]">
                  {lang === 'am' ? 'የክፍሉ መግለጫ' : 'Suite Overview'}
                </h2>
                <p className="text-sm text-[#6B5E55] leading-relaxed">
                  {lang === 'am' ? room.descriptionAm : room.descriptionEn}
                </p>
              </div>

              <div className="space-y-3">
                <h2 className="text-sm font-serif font-bold uppercase tracking-wider text-[#183B36]">
                  {lang === 'am' ? 'የተካተቱ አገልግሎቶች' : 'Included Amenities'}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(lang === 'am' ? room.amenitiesAm : room.amenitiesEn).map((amenity, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-2.5 p-3 rounded-2xl bg-[#FAF8F5] border border-[#EDE8DF] text-xs font-semibold text-[#183B36]"
                    >
                      {idx === 0 ? (
                        <Coffee className="w-4 h-4 text-[#A05C3B] shrink-0" />
                      ) : idx === 1 ? (
                        <Wifi className="w-4 h-4 text-[#A05C3B] shrink-0" />
                      ) : (
                        <Sparkles className="w-4 h-4 text-[#A05C3B] shrink-0" />
                      )}
                      <span>{amenity}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Reviews Section */}
              <DetailReviewsPanel
                reviews={roomReviews}
                avgRating={avgRating}
                emptyTextEn="No reviews yet for this suite. Be the first to share your stay experience!"
                emptyTextAm="ለዚህ ክፍል ገና አስተያየት አልተሰጠም። የመጀመሪያው ይሁኑ!"
                onWriteReview={() => setIsReviewOpen(true)}
              />
            </div>
          </div>

          {/* Right Column: Live Reservation Checkout Card */}
          <div className="lg:col-span-5 lg:sticky lg:top-24">
            <div className="bg-white border border-[#E5DDD5] rounded-[28px] p-6 sm:p-8 shadow-lg space-y-5">
              <div className="flex items-center justify-between pb-4 border-b border-[#EDE8DF]">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#A05C3B]">
                    {lang === 'am' ? 'ቀጥታ የክፍል ምዝገባ' : 'Instant Reservation'}
                  </p>
                  <h2 className="text-xl font-serif font-bold text-[#183B36]">
                    {lang === 'am' ? 'ቆይታዎን ያስይዙ' : 'Book This Suite'}
                  </h2>
                </div>
                <ShieldCheck className="w-6 h-6 text-[#183B36]" />
              </div>

              {bookingReceipt ? (
                <div className="space-y-4 bg-emerald-50 border border-emerald-200 rounded-2xl p-5 text-emerald-950">
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                    <div>
                      <h3 className="font-serif font-bold text-base">
                        {lang === 'am' ? 'ምዝገባው ተረጋግጧል!' : 'Reservation Confirmed!'}
                      </h3>
                      <p className="text-xs text-emerald-700 font-mono">Ref: {bookingReceipt.code}</p>
                    </div>
                  </div>
                  <div className="text-xs space-y-1.5 pt-2 border-t border-emerald-200">
                    <div className="flex justify-between">
                      <span className="text-emerald-700">{lang === 'am' ? 'እንግዳ:' : 'Guest:'}</span>
                      <span className="font-bold">{bookingReceipt.guestName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-emerald-700">{lang === 'am' ? 'ክፍል:' : 'Suite:'}</span>
                      <span className="font-bold">{bookingReceipt.roomName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-emerald-700">{lang === 'am' ? 'ቀናት:' : 'Stay:'}</span>
                      <span className="font-bold">
                        {bookingReceipt.checkIn} → {bookingReceipt.checkOut} ({bookingReceipt.nights}n)
                      </span>
                    </div>
                    <div className="flex justify-between pt-1.5 border-t border-emerald-200 text-sm font-bold">
                      <span>{lang === 'am' ? 'ጠቅላላ:' : 'Total:'}</span>
                      <span>{bookingReceipt.total.toLocaleString()} ETB</span>
                    </div>
                  </div>
                  {(() => {
                    const receiptPayload: OfficialReceiptData = {
                      reference: bookingReceipt.code,
                      receiptType: 'Room Reservation Receipt',
                      guestName: bookingReceipt.guestName,
                      guestEmail: guestEmail.trim() || user?.email,
                      guestPhone: `${countryCode} ${guestPhone}`.trim(),
                      location: `${bookingReceipt.roomName} (${bookingReceipt.checkIn} → ${bookingReceipt.checkOut})`,
                      paymentMethod: 'Hotel Reservation',
                      statusLabel: 'Confirmed Reservation',
                      subtotal: bookingReceipt.total,
                      total: bookingReceipt.total,
                      currency: 'ETB',
                      items: [
                        {
                          name: `${bookingReceipt.roomName} (${bookingReceipt.nights} nights)`,
                          qty: bookingReceipt.nights,
                          unitPrice: room.price,
                          totalPrice: bookingReceipt.total,
                        },
                      ],
                    };
                    return (
                      <>
                        <div className="flex items-center gap-3 p-3 rounded-xl bg-white border border-emerald-200">
                          <img
                            src={getReceiptQrImageUrl(receiptPayload, 160)}
                            alt="Reservation Receipt Verification QR"
                            className="w-20 h-20 rounded-lg border border-emerald-100 bg-white p-1 shrink-0 object-contain"
                          />
                          <div className="space-y-0.5 text-[11px] text-emerald-900">
                            <p className="font-bold flex items-center gap-1">
                              <QrCode className="w-3.5 h-3.5 text-[#A05C3B]" />
                              <span>{lang === 'am' ? 'የማረጋገጫ QR ኮድ' : 'Reception Verification QR'}</span>
                            </p>
                            <p className="text-[10px] text-emerald-700 leading-snug">
                              {lang === 'am'
                                ? 'ሪሴፕሽኒስቱ ይህንን QR ስካን ሲያደርግ የክፍል ምዝገባውን ያረጋግጣል።'
                                : 'Receptionist scans this QR code to verify booking & payment.'}
                            </p>
                            <p className="font-mono text-[10px] text-emerald-800">{bookingReceipt.code}</p>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                          <button
                            type="button"
                            onClick={() => downloadReceiptScreenshot(receiptPayload)}
                            className="py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
                          >
                            <Camera className="w-3.5 h-3.5" />
                            <span>{lang === 'am' ? 'ስክሪንሾት (PNG)' : 'Screenshot Receipt'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => downloadOfficialReceipt(receiptPayload)}
                            className="py-2.5 px-4 rounded-xl bg-white border border-emerald-300 text-xs font-bold text-emerald-900 hover:bg-emerald-100 transition flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>{lang === 'am' ? 'ደረሰኝ አውርድ' : 'Download Receipt'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setIsPassModalOpen(true)}
                            className="py-2.5 px-4 rounded-xl bg-[#183B36] text-white text-xs font-bold hover:bg-[#122B28] transition cursor-pointer"
                          >
                            {lang === 'am' ? 'የእንግዳ ፓስ ይመልከቱ' : 'View Digital Guest Pass'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setBookingReceipt(null)}
                            className="py-2.5 px-4 rounded-xl bg-white border border-emerald-300 text-xs font-bold text-emerald-800 hover:bg-emerald-100 transition cursor-pointer"
                          >
                            {lang === 'am' ? 'አዲስ ምዝገባ' : 'Book Another'}
                          </button>
                        </div>
                      </>
                    );
                  })()}
                </div>
              ) : (
                <form onSubmit={handleConfirmBooking} className="space-y-4">
                  {bookingError && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold">
                      {bookingError}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 rounded-2xl bg-[#FAF8F5] border border-[#E5DDD5]">
                      <label className="flex items-center gap-1 text-[11px] font-bold text-[#8B7355] uppercase mb-1">
                        <Calendar className="w-3.5 h-3.5 text-[#A05C3B]" />
                        {lang === 'am' ? 'መግቢያ' : 'Check-In'}
                      </label>
                      <input
                        type="date"
                        value={checkInDate}
                        min={getTodayDateString(0)}
                        onChange={(e) => {
                          setCheckInDate(e.target.value);
                          if (e.target.value >= checkOutDate) {
                            setCheckOutDate(addDaysToDateString(e.target.value, 1));
                          }
                        }}
                        className="w-full bg-transparent text-xs font-semibold text-[#183B36] focus:outline-none"
                      />
                    </div>

                    <div className="p-3 rounded-2xl bg-[#FAF8F5] border border-[#E5DDD5]">
                      <label className="flex items-center gap-1 text-[11px] font-bold text-[#8B7355] uppercase mb-1">
                        <Calendar className="w-3.5 h-3.5 text-[#A05C3B]" />
                        {lang === 'am' ? 'መውጫ' : 'Check-Out'}
                      </label>
                      <input
                        type="date"
                        value={checkOutDate}
                        min={addDaysToDateString(checkInDate, 1)}
                        onChange={(e) => setCheckOutDate(e.target.value)}
                        className="w-full bg-transparent text-xs font-semibold text-[#183B36] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[#6B5E55] mb-1">
                        {lang === 'am' ? 'ሙሉ ስም *' : 'Full Name *'}
                      </label>
                      <input
                        type="text"
                        required
                        value={guestName}
                        onChange={(e) => setGuestName(e.target.value)}
                        placeholder={lang === 'am' ? 'ሙሉ ስምዎን ያስገቡ' : 'Abebe Kebede'}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] border border-[#E5DDD5] text-xs font-semibold text-[#183B36] focus:outline-none focus:border-[#183B36]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#6B5E55] mb-1">
                        {lang === 'am' ? 'የእንግዶች ብዛት' : 'Guests'}
                      </label>
                      <select
                        value={guestsCount}
                        onChange={(e) => setGuestsCount(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] border border-[#E5DDD5] text-xs font-semibold text-[#183B36] focus:outline-none focus:border-[#183B36]"
                      >
                        <option value="1">1 {lang === 'am' ? 'እንግዳ' : 'Guest'}</option>
                        <option value="2">2 {lang === 'am' ? 'እንግዶች' : 'Guests'}</option>
                        <option value="3">3 {lang === 'am' ? 'እንግዶች' : 'Guests'}</option>
                        <option value="4">4 {lang === 'am' ? 'እንግዶች' : 'Guests'}</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <PhoneInput
                      countryCode={countryCode}
                      onCountryCodeChange={setCountryCode}
                      phoneNumber={guestPhone}
                      onPhoneNumberChange={setGuestPhone}
                      label={lang === 'am' ? 'ስልክ ቁጥር' : 'Phone Number'}
                      isDark={false}
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#6B5E55] mb-1">
                      {lang === 'am' ? 'ኢሜይል (አማራጭ)' : 'Email (Optional)'}
                    </label>
                    <input
                      type="email"
                      value={guestEmail}
                      onChange={(e) => setGuestEmail(e.target.value)}
                      placeholder="guest@example.com"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] border border-[#E5DDD5] text-xs font-semibold text-[#183B36] focus:outline-none focus:border-[#183B36]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#6B5E55] mb-1">
                      {lang === 'am' ? 'ልዩ ጥያቄ' : 'Special Requests'}
                    </label>
                    <textarea
                      rows={2}
                      value={specialRequests}
                      onChange={(e) => setSpecialRequests(e.target.value)}
                      placeholder={lang === 'am' ? 'የኤርፖርት ትራንስፖርት፣ ቀደም ብሎ መግባት...' : 'Early check-in, airport pickup, extra pillows...'}
                      className="w-full px-3.5 py-2 rounded-xl bg-[#FAF8F5] border border-[#E5DDD5] text-xs font-medium text-[#183B36] focus:outline-none focus:border-[#183B36]"
                    />
                  </div>

                  {/* Guest ID Verification (Front & Back) */}
                  <IdVerificationUpload
                    value={idVerification}
                    onChange={(next) => {
                      setIdVerification(next);
                      if (next.frontImage && next.backImage) setIdError('');
                    }}
                    error={idError}
                  />

                  {/* Price Summary */}
                  <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#EDE8DF] space-y-2 text-xs">
                    <div className="flex justify-between text-[#6B5E55]">
                      <span>
                        {room.price.toLocaleString()} ETB × {nights} {lang === 'am' ? 'ሌሊት' : nights === 1 ? 'night' : 'nights'}
                      </span>
                      <span className="font-semibold text-[#183B36]">{totalPrice.toLocaleString()} ETB</span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-[#E5DDD5] text-sm font-bold text-[#183B36]">
                      <span>{lang === 'am' ? 'ጠቅላላ ክፍያ' : 'Total Amount'}</span>
                      <span>{totalPrice.toLocaleString()} ETB</span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || isUnavailable}
                    className="w-full py-3.5 px-5 rounded-2xl bg-[#183B36] hover:bg-[#122B28] disabled:opacity-50 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md transition cursor-pointer"
                  >
                    {submitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <CreditCard className="w-4 h-4 text-[#D4AF37]" />
                    )}
                    <span>
                      {isUnavailable
                        ? lang === 'am'
                          ? 'ይህ ክፍል አሁን ተይዟል'
                          : 'Currently Unavailable'
                        : submitting
                        ? lang === 'am'
                          ? 'በመመዝገብ ላይ...'
                          : 'Confirming Reservation...'
                        : lang === 'am'
                        ? 'ምዝገባውን አረጋግጥ'
                        : 'Confirm Reservation'}
                    </span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </main>

      {isShareOpen && shareData && (
        <ShareModal isOpen={isShareOpen} data={shareData} onClose={() => setIsShareOpen(false)} />
      )}

      {isReviewOpen && (
        <CustomerReviewModal
          isOpen={isReviewOpen}
          onClose={() => setIsReviewOpen(false)}
          initialCategory="Room"
          initialItemName={room.nameEn}
          initialRoomNumber={room.id.replace('room-', '')}
          onReviewSubmitted={(rev) => {
            setReviews((prev) => [rev, ...prev]);
            setIsReviewOpen(false);
          }}
        />
      )}

      {isPassModalOpen && bookingReceipt && (
        <GuestPassModal
          isOpen={isPassModalOpen}
          onClose={() => setIsPassModalOpen(false)}
          initialReference={bookingReceipt.code}
          reservationData={{
            reference_code: bookingReceipt.code,
            guest_name: bookingReceipt.guestName,
            guest_phone: `${countryCode} ${guestPhone}`.trim(),
            room_number: room.id.replace('room-', ''),
            room_type: room.categoryEn,
            check_in_date: bookingReceipt.checkIn,
            check_out_date: bookingReceipt.checkOut,
            total_amount: bookingReceipt.total,
            guests_count: guestsCount,
            status: 'Confirmed',
          }}
        />
      )}

      <GuestAuthModal
        isOpen={guestAuthOpen}
        onClose={() => setGuestAuthOpen(false)}
        reasonEn={guestAuthReason.en}
        reasonAm={guestAuthReason.am}
        onAuthenticated={(u) => {
          if (u.full_name && !guestName) setGuestName(u.full_name);
          if (u.email && !guestEmail) setGuestEmail(u.email);
          if (u.phone_number && !guestPhone) {
            const digits = u.phone_number.replace(/^\+251\s*/, '').replace(/\D/g, '');
            if (digits) setGuestPhone(digits);
          }
        }}
      />
    </div>
  );
}
