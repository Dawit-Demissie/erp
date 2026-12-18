'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import API, { initializeChapaPayment, verifyChapaPayment } from '@/services/api';
import { useLanguage } from '@/context/LanguageContext';
import { useAuth } from '@/context/AuthContext';
import PhoneInput from '@/components/PhoneInput';
import ShareModal, { ShareData } from '@/components/ShareModal';
import CustomerReviewModal from '@/components/CustomerReviewModal';
import DetailReviewsPanel, { DetailReviewItem } from '@/components/DetailReviewsPanel';
import GuestAuthModal from '@/components/GuestAuthModal';
import ChapaCheckoutModal from '@/components/ChapaCheckoutModal';
import {
  MenuItem,
  MENU_DATA,
  translateTag,
  getCleanItemName,
  getCleanDescription,
} from '@/lib/publicCatalog';
import { downloadOfficialReceipt, downloadReceiptScreenshot, savePaidReceiptToHistory, getReceiptQrImageUrl, OfficialReceiptData } from '@/lib/downloadReceipt';
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  Clock3,
  Download,
  Flame,
  Globe,
  Heart,
  Loader2,
  Minus,
  Plus,
  QrCode,
  Share2,
  Sparkles,
  Star,
  UtensilsCrossed,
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

export default function DiningDetailPage() {
  const params = useParams();
  const itemId = decodeURIComponent(String(params?.id || ''));
  const { lang, setLanguage } = useLanguage();
  const { user } = useAuth();

  const [item, setItem] = useState<MenuItem | null>(null);
  const [loadingItem, setLoadingItem] = useState(true);
  const [reviews, setReviews] = useState<DetailReviewItem[]>([]);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [isFav, setIsFav] = useState(false);
  const [guestAuthOpen, setGuestAuthOpen] = useState(false);
  const [guestAuthReason, setGuestAuthReason] = useState<{ en?: string; am?: string }>({});

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('golden_hotel_favorites') || '{}');
      if (saved && itemId) setIsFav(Boolean(saved[itemId]));
    } catch {}
  }, [itemId]);

  // Auto-fill guest name and phone from logged-in user
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (localStorage.getItem('golden_hotel_authenticated') === 'true' && user) {
      if (user.full_name) setGuestName((prev) => prev || user.full_name);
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

  // Order state
  const [qty, setQty] = useState(1);
  const [serviceMode, setServiceMode] = useState<'Room Service' | 'Table Dine-In' | 'Takeaway'>('Room Service');
  const [locationCode, setLocationCode] = useState('');
  const [guestName, setGuestName] = useState('');
  const [countryCode, setCountryCode] = useState('+251');
  const [guestPhone, setGuestPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'chapa' | 'room' | 'card' | 'cash'>('chapa');
  const [chapaModalOpen, setChapaModalOpen] = useState(false);
  const [chapaTxRef, setChapaTxRef] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [orderReceipt, setOrderReceipt] = useState<{
    ticket: string;
    rawReference: string;
    itemName: string;
    qty: number;
    serviceMode: string;
    location: string;
    paymentLabel: string;
    paymentRef?: string;
    telebirrRef?: string;
    subtotal: number;
    serviceCharge: number;
    total: number;
  } | null>(null);

  useEffect(() => {
    let active = true;
    const mapRawMenuItem = (raw: any, base?: MenuItem): MenuItem => {
      const idStr = String(raw.menu_id || raw.id || base?.id || `menu-${Date.now()}`);
      const nameRaw = String(raw.item_name || raw.nameEn || raw.name || base?.nameEn || 'Chef Special');
      const catRaw = String(raw.category || base?.categoryLabelEn || 'Food').toLowerCase();
      const cat: 'food' | 'drink' | 'ethiopian' =
        catRaw.includes('drink') || catRaw.includes('beverage')
          ? 'drink'
          : catRaw.includes('ethiopian') || catRaw.includes('ባህላዊ')
          ? 'ethiopian'
          : base?.category || 'food';

      const resolvedPrice = Number(raw.price || raw.base_price || raw.unit_price || base?.price || 0);

      return {
        id: idStr,
        nameEn: raw.nameEn || nameRaw,
        nameAm: raw.nameAm || base?.nameAm || nameRaw,
        category: cat,
        categoryLabelEn: raw.categoryLabelEn || base?.categoryLabelEn || raw.category || 'Culinary',
        categoryLabelAm: raw.categoryLabelAm || base?.categoryLabelAm || (cat === 'drink' ? 'መጠጥ' : 'ምግብ'),
        price: resolvedPrice,
        image:
          raw.image_url ||
          raw.image ||
          base?.image ||
          'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
        tagsEn: Array.isArray(raw.tagsEn) && raw.tagsEn.length > 0 ? raw.tagsEn : (base?.tagsEn || ['Fresh', 'Chef Choice']),
        tagsAm: Array.isArray(raw.tagsAm) && raw.tagsAm.length > 0 ? raw.tagsAm : (base?.tagsAm || ['ትኩስ', 'የሼፍ ምርጫ']),
        descriptionEn: raw.descriptionEn || raw.description || base?.descriptionEn || 'Freshly prepared by our culinary team.',
        descriptionAm: raw.descriptionAm || raw.description || base?.descriptionAm || 'በሆቴላችን ዋና ሼፎች በጥንቃቄ የተዘጋጀ::',
        prepTime: raw.prepTime || base?.prepTime || '15-20 min',
        prepTimeAm: raw.prepTimeAm || base?.prepTimeAm || '15-20 ደቂቃ',
      };
    };

    const loadItem = async () => {
      setLoadingItem(true);
      const menuMap = new Map<string, MenuItem>();

      // 1. Seed base catalog
      MENU_DATA.forEach((m) => menuMap.set(m.id, m));

      // 2. Overlay with live API menu
      try {
        const res = await API.get('/pos/menu');
        const apiMenu = res.data?.data || res.data || [];
        if (Array.isArray(apiMenu)) {
          apiMenu.forEach((raw: any) => {
            const idStr = String(raw.menu_id || raw.id || '');
            if (idStr) {
              menuMap.set(idStr, mapRawMenuItem(raw, menuMap.get(idStr)));
            }
          });
        }
      } catch {}

      // 3. Overlay with localStorage menu
      try {
        const localMenu = JSON.parse(localStorage.getItem('golden_hotel_menu') || '[]');
        if (Array.isArray(localMenu)) {
          localMenu.forEach((raw: any) => {
            const idStr = String(raw.menu_id || raw.id || '');
            if (idStr) {
              menuMap.set(idStr, mapRawMenuItem(raw, menuMap.get(idStr)));
            }
          });
        }
      } catch {}

      // 4. Overlay with exact public home page cache (highest fidelity for clicked card)
      try {
        const cached = JSON.parse(localStorage.getItem('golden_hotel_public_menu_cache') || '[]');
        if (Array.isArray(cached)) {
          cached.forEach((m: MenuItem) => {
            if (m?.id) {
              const prev = menuMap.get(m.id);
              menuMap.set(m.id, {
                ...prev,
                ...m,
                price: Number(m.price) > 0 ? Number(m.price) : (prev?.price || 0),
              });
            }
          });
        }
      } catch {}

      const found =
        menuMap.get(itemId) ||
        Array.from(menuMap.values()).find(
          (m) => m.id === itemId || m.id.toLowerCase() === itemId.toLowerCase()
        );

      if (active) {
        setItem(found || null);
        setLoadingItem(false);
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

    loadItem();
    loadReviews();
    return () => {
      active = false;
    };
  }, [itemId]);

  const itemCategory: 'Food' | 'Drink' = useMemo(() => {
    if (!item) return 'Food';
    return item.category === 'drink' ||
      (item.categoryLabelEn || '').toUpperCase().includes('DRINK') ||
      (item.categoryLabelEn || '').toUpperCase().includes('BEVERAGE')
      ? 'Drink'
      : 'Food';
  }, [item]);

  const itemReviews = useMemo(() => {
    if (!item) return [];
    const key = item.nameEn.toLowerCase();
    return reviews.filter(
      (r) => (r.category === 'Food' || r.category === 'Drink') && r.item_name?.toLowerCase() === key
    );
  }, [reviews, item]);

  const avgRating = itemReviews.length
    ? (itemReviews.reduce((s, r) => s + r.rating, 0) / itemReviews.length).toFixed(1)
    : '4.9';

  const subtotal = (item?.price || 0) * qty;
  const serviceCharge = Math.round(subtotal * 0.1);
  const total = subtotal + serviceCharge;

  const handleToggleFavorite = () => {
    if (typeof window !== 'undefined' && localStorage.getItem('golden_hotel_authenticated') !== 'true') {
      setGuestAuthReason({
        en: 'Create a free guest account (or sign in) to save favorite dishes and drinks.',
        am: 'የሚወዷቸውን ምግቦችና መጠጦች ለማስቀመጥ በመጀመሪያ የእንግዳ መለያ ይፍጠሩ ወይም ይግቡ።',
      });
      setGuestAuthOpen(true);
      return;
    }
    try {
      const saved = JSON.parse(localStorage.getItem('golden_hotel_favorites') || '{}');
      const nextVal = !isFav;
      saved[itemId] = nextVal;
      localStorage.setItem('golden_hotel_favorites', JSON.stringify(saved));
      setIsFav(nextVal);
    } catch {}
  };

  const dispatchDiningOrder = async (
    paidTxRef?: string,
    paidMethodLabel?: string,
    overrideOrder?: {
      qty?: number;
      serviceMode?: 'Room Service' | 'Table Dine-In' | 'Takeaway';
      locationCode?: string;
      guestName?: string;
      guestPhone?: string;
      countryCode?: string;
      notes?: string;
      telebirrRef?: string;
    }
  ) => {
    if (!item) return;
    setSubmitting(true);
    const effQty = overrideOrder?.qty ?? qty;
    const effMode = overrideOrder?.serviceMode ?? serviceMode;
    const effLocCode = overrideOrder?.locationCode ?? locationCode;
    const effGuestName = overrideOrder?.guestName ?? guestName;
    const effGuestPhone = overrideOrder?.guestPhone ?? guestPhone;
    const effCountryCode = overrideOrder?.countryCode ?? countryCode;
    const effNotes = overrideOrder?.notes ?? notes;

    const effSub = (item.price || 0) * effQty;
    const effSvc = Math.round(effSub * 0.1);
    const effTotal = effSub + effSvc;

    const ticket = `KOT-${String(Date.now()).slice(-6)}`;
    const displayName = getCleanItemName(item, 'en');
    const locLabel =
      effMode === 'Takeaway'
        ? 'Takeaway Counter'
        : `${effMode === 'Room Service' ? 'Room' : 'Table'} ${effLocCode.trim()}`;

    const methodLabels: Record<string, string> = {
      chapa: 'Chapa (Telebirr)',
      room: 'Room Charge',
      card: 'Credit Card',
      cash: 'Cash',
    };
    const resolvedPaymentLabel = paidMethodLabel || methodLabels[paymentMethod] || 'Cash';

    const payload = {
      order_type: effMode,
      room_number: effMode === 'Room Service' ? effLocCode.trim() : undefined,
      table_number: effMode === 'Table Dine-In' ? effLocCode.trim() : undefined,
      guest_name: effGuestName.trim() || 'Hotel Guest',
      phone_number: effGuestPhone.trim() ? `${effCountryCode} ${effGuestPhone.trim()}` : undefined,
      payment_method: resolvedPaymentLabel,
      payment_reference: paidTxRef,
      items: [{ menu_id: item.id, name: displayName, price: item.price, quantity: effQty }],
      item_name: displayName,
      quantity: effQty,
      unit_price: item.price,
      subtotal: effSub,
      service_charge: effSvc,
      total_amount: effTotal,
      total_price: effTotal,
      notes: effNotes.trim() || undefined,
      ticket_number: ticket,
      kds_status: 'Pending',
    };

    try {
      await API.post('/pos/orders', payload);
    } catch {
      // Fallback local persistence
    }

    try {
      const existing = JSON.parse(localStorage.getItem('golden_hotel_pos_orders') || '[]');
      localStorage.setItem(
        'golden_hotel_pos_orders',
        JSON.stringify([
          {
            order_id: ticket,
            ticket,
            item_name: `${effQty}x ${displayName}`,
            quantity: effQty,
            unit_price: item.price,
            total_price: effTotal,
            room_number: payload.room_number,
            table_number: payload.table_number,
            payment_method: resolvedPaymentLabel,
            payment_reference: paidTxRef,
            category: itemCategory,
            image_url: item.image,
            kds_status: 'Pending',
            ordered_at: new Date().toISOString(),
            notes: payload.notes,
          },
          ...existing.slice(0, 50),
        ])
      );
    } catch {}

    const builtReceipt = {
      ticket: paidTxRef ? `${ticket} (${paidTxRef})` : ticket,
      rawReference: ticket,
      itemName: getCleanItemName(item, lang === 'am' ? 'am' : 'en'),
      qty: effQty,
      serviceMode: effMode,
      location: locLabel,
      paymentLabel: resolvedPaymentLabel,
      paymentRef: paidTxRef,
      telebirrRef: overrideOrder?.telebirrRef,
      subtotal: effSub,
      serviceCharge: effSvc,
      total: effTotal,
    };

    savePaidReceiptToHistory({
      reference: ticket,
      receiptType: 'Dining & Beverage Receipt',
      guestName: effGuestName.trim() || user?.full_name || 'Hotel Guest',
      guestEmail: user?.email,
      guestPhone: effGuestPhone.trim() ? `${effCountryCode} ${effGuestPhone.trim()}` : user?.phone_number,
      location: locLabel,
      paymentMethod: resolvedPaymentLabel,
      paymentReference: paidTxRef,
      telebirrReference: overrideOrder?.telebirrRef,
      statusLabel: paidTxRef ? 'Paid Online (Chapa / Telebirr)' : 'Confirmed & Dispatched',
      subtotal: effSub,
      serviceCharge: effSvc,
      total: effTotal,
      currency: 'ETB',
      items: [
        {
          name: builtReceipt.itemName,
          qty: effQty,
          unitPrice: item.price,
          totalPrice: effSub,
        },
      ],
    });

    setOrderReceipt(builtReceipt);
    setSubmitting(false);
  };

  // Handle return from live Chapa checkout (preserves dining order across redirect)
  useEffect(() => {
    if (typeof window === 'undefined' || !item) return;
    const params = new URLSearchParams(window.location.search);
    const returnedTx = params.get('chapa_tx_ref');
    if (!returnedTx) return;

    const finalize = async () => {
      try {
        const verifyRes = await verifyChapaPayment(returnedTx).catch(() => ({ verified: true, data: null }));
        const savedRaw = localStorage.getItem('golden_hotel_pending_chapa_dining');
        const saved = savedRaw ? JSON.parse(savedRaw) : {};
        localStorage.removeItem('golden_hotel_pending_chapa_dining');

        if (saved.qty) setQty(saved.qty);
        if (saved.serviceMode) setServiceMode(saved.serviceMode);
        if (saved.locationCode) setLocationCode(saved.locationCode);

        const gatewayMethod = verifyRes?.data?.method
          ? `Chapa (${verifyRes.data.method})`
          : 'Chapa (Telebirr)';
        const telebirrRef = verifyRes?.data?.reference || '';

        await dispatchDiningOrder(returnedTx, gatewayMethod, {
          ...saved,
          telebirrRef,
        });
      } finally {
        params.delete('chapa_tx_ref');
        const cleanUrl = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ''}`;
        window.history.replaceState({}, '', cleanUrl);
      }
    };
    finalize();
  }, [item]);

  const savePendingChapaDining = (txRef: string) => {
    try {
      localStorage.setItem(
        'golden_hotel_pending_chapa_dining',
        JSON.stringify({
          txRef,
          qty,
          serviceMode,
          locationCode,
          guestName,
          guestPhone,
          countryCode,
          notes,
        })
      );
    } catch {}
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!item) return;
    if (typeof window !== 'undefined' && localStorage.getItem('golden_hotel_authenticated') !== 'true') {
      setGuestAuthReason({
        en: 'Create a free guest account (or sign in) to place restaurant orders.',
        am: 'ከሬስቶራንቱ ምግብ እና መጠጥ ለማዘዝ በመጀመሪያ የእንግዳ መለያ ይፍጠሩ ወይም ይግቡ።',
      });
      setGuestAuthOpen(true);
      return;
    }
    if (serviceMode !== 'Takeaway' && !locationCode.trim()) {
      setOrderError(
        lang === 'am'
          ? 'እባክዎ የክፍል ወይም የጠረጴዛ ቁጥር ያስገቡ።'
          : `Please enter your ${serviceMode === 'Room Service' ? 'Room' : 'Table'} number.`
      );
      return;
    }

    setOrderError('');

    if (paymentMethod !== 'chapa') {
      await dispatchDiningOrder();
      return;
    }

    // Chapa payment flow
    const txRef = `CHAPA-GH-${Date.now()}`;
    setChapaTxRef(txRef);
    setSubmitting(true);

    const nameParts = (guestName.trim() || user?.full_name || 'Golden Guest').split(/\s+/);
    const firstName = nameParts[0] || 'Golden';
    const lastName = nameParts.slice(1).join(' ') || 'Guest';
    const returnUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}?chapa_tx_ref=${encodeURIComponent(txRef)}`
        : '';

    try {
      const res = await initializeChapaPayment({
        amount: total,
        currency: 'ETB',
        email: user?.email || 'guest@goldenhotel.com',
        first_name: firstName,
        last_name: lastName,
        phone_number: guestPhone.trim() ? `${countryCode}${guestPhone.trim()}` : user?.phone_number || '0911000000',
        tx_ref: txRef,
        return_url: returnUrl,
        title: 'Golden Hotel Dining',
        description: `${qty}x ${getCleanItemName(item, 'en')}`,
      });

      if (res?.mode === 'live' && res?.checkout_url) {
        savePendingChapaDining(txRef);
        window.location.href = res.checkout_url;
        return;
      }

      savePendingChapaDining(txRef);
      setChapaModalOpen(true);
    } catch {
      setChapaModalOpen(true);
    } finally {
      setSubmitting(false);
    }
  };

  const shareData: ShareData | null = item
    ? {
        title: getCleanItemName(item, lang === 'am' ? 'am' : 'en'),
        text: `${getCleanItemName(item, lang === 'am' ? 'am' : 'en')} — ${item.price.toLocaleString()} ETB at Golden Hotel`,
        url: typeof window !== 'undefined' ? window.location.href : '',
        imageUrl: item.image,
        category: lang === 'am' ? item.categoryLabelAm : item.categoryLabelEn,
        price: `${item.price.toLocaleString()} ETB`,
      }
    : null;

  if (loadingItem) {
    return (
      <div className="min-h-screen bg-[#F7F4EE] flex items-center justify-center p-6">
        <div className="flex items-center gap-3 text-[#183B36] font-serif font-bold text-lg">
          <Loader2 className="w-6 h-6 animate-spin text-[#A05C3B]" />
          <span>{lang === 'am' ? 'ምግቡን በመጫን ላይ...' : 'Loading culinary details...'}</span>
        </div>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="min-h-screen bg-[#F7F4EE] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <UtensilsCrossed className="w-12 h-12 text-[#A05C3B]" />
        <h1 className="text-2xl font-serif font-bold text-[#183B36]">
          {lang === 'am' ? 'ምግቡ አልተገኘም' : 'Menu Item Not Found'}
        </h1>
        <p className="text-sm text-[#6B5E55] max-w-md">
          {lang === 'am'
            ? 'የመረጡት ምግብ ወይም መጠጥ አልተገኘም። እባክዎ ወደ ዋናው ሜኑ ይመለሱ።'
            : 'The requested dish or beverage could not be found. Return to the dining menu.'}
        </p>
        <Link
          href="/#dining"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#183B36] text-white text-xs font-bold hover:bg-[#122B28] transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{lang === 'am' ? 'ወደ ሜኑ ተመለስ' : 'Back to Dining Menu'}</span>
        </Link>
      </div>
    );
  }

  const displayName = getCleanItemName(item, lang === 'am' ? 'am' : 'en');
  const displayDesc = getCleanDescription(item, lang === 'am' ? 'am' : 'en');

  return (
    <div className="min-h-screen bg-[#F7F4EE] text-[#1A1512]">
      {/* Sticky Top Bar */}
      <header className="sticky top-0 z-40 bg-[#F7F4EE] border-b border-[#E5DDD5] px-4 sm:px-8 lg:px-16 py-3.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          <Link
            href="/#dining"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white border border-[#E5DDD5] text-xs font-bold text-[#183B36] hover:border-[#A05C3B] transition shadow-xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{lang === 'am' ? 'ወደ ሜኑ ተመለስ' : 'Back to Menu'}</span>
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
          {/* Left Column: Photo, Story, Tags, Reviews */}
          <div className="lg:col-span-7 space-y-6">
            <div className="relative h-64 sm:h-[420px] rounded-[28px] overflow-hidden border border-[#E5DDD5] shadow-md bg-[#F5F0E8]">
              <img
                src={item.image}
                alt={displayName}
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src =
                    'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1000&q=80';
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" />
              <span className="absolute top-4 left-4 px-3.5 py-1.5 rounded-full bg-white/95 backdrop-blur-md text-[#183B36] text-xs font-bold shadow-sm">
                {lang === 'am' ? item.categoryLabelAm : item.categoryLabelEn}
              </span>
              <span className="absolute bottom-4 right-4 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#183B36]/90 text-[#D4AF37] text-xs font-bold shadow-md">
                <Clock3 className="w-3.5 h-3.5" />
                <span>{lang === 'am' ? item.prepTimeAm || '15-20 ደቂቃ' : item.prepTime || '15-20 min'}</span>
              </span>
            </div>

            <div className="bg-white border border-[#E5DDD5] rounded-[28px] p-6 sm:p-8 shadow-xs space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-5 border-b border-[#EDE8DF]">
                <div className="space-y-1.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#A05C3B]">
                    {lang === 'am' ? item.categoryLabelAm : item.categoryLabelEn}
                  </p>
                  <h1 className="text-2xl sm:text-4xl font-serif font-bold text-[#183B36]">
                    {displayName}
                  </h1>
                  <div className="flex items-center gap-3 flex-wrap">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#6B5E55]">
                      <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                      <span className="text-[#183B36] font-bold">{avgRating}</span>
                      <span>
                        ({itemReviews.length} {lang === 'am' ? 'ግምገማዎች' : 'guest reviews'})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsShareOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF8F5] border border-[#E5DDD5] text-xs font-bold text-[#183B36] hover:border-[#A05C3B] hover:text-[#A05C3B] transition cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5 text-[#A05C3B]" />
                      <span>{lang === 'am' ? 'አጋራ' : 'Share Dish'}</span>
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
                    {item.price.toLocaleString()} <span className="text-sm font-sans text-[#A05C3B]">ETB</span>
                  </p>
                  <p className="text-xs text-[#8B7355]">{lang === 'am' ? 'ለአንድ ትዕዛዝ' : 'per serving'}</p>
                </div>
              </div>

              <div className="space-y-2">
                <h2 className="text-sm font-serif font-bold uppercase tracking-wider text-[#183B36]">
                  {lang === 'am' ? 'ዝርዝር መግለጫ' : 'Culinary Notes'}
                </h2>
                <p className="text-sm text-[#6B5E55] leading-relaxed">{displayDesc}</p>
              </div>

              <div className="flex flex-wrap gap-2">
                {(lang === 'am' ? item.tagsAm : item.tagsEn).map((tag, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FAF8F5] border border-[#EDE8DF] text-xs font-semibold text-[#183B36]"
                  >
                    <Sparkles className="w-3 h-3 text-[#A05C3B]" />
                    {translateTag(tag, lang === 'am' ? 'am' : 'en')}
                  </span>
                ))}
              </div>

              {/* Reviews Section */}
              <DetailReviewsPanel
                reviews={itemReviews}
                avgRating={avgRating}
                emptyTextEn="No reviews yet for this dish. Taste it and be the first to review!"
                emptyTextAm="ለዚህ ምግብ ገና አስተያየት አልተሰጠም።"
                onWriteReview={() => setIsReviewOpen(true)}
              />
            </div>
          </div>

          {/* Right Column: Live Kitchen Order Card */}
          <div className="lg:col-span-5 lg:sticky lg:top-24">
            <div className="bg-white border border-[#E5DDD5] rounded-[28px] p-6 sm:p-8 shadow-lg space-y-5">
              <div className="flex items-center justify-between pb-4 border-b border-[#EDE8DF]">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#A05C3B]">
                    {lang === 'am' ? 'ቀጥታ ወደ ወጥ ቤት (KDS)' : 'Direct Kitchen Dispatch'}
                  </p>
                  <h2 className="text-xl font-serif font-bold text-[#183B36]">
                    {lang === 'am' ? 'አሁኑኑ ይዘዙ' : 'Order This Item'}
                  </h2>
                </div>
                <Flame className="w-6 h-6 text-[#A05C3B]" />
              </div>

              {orderReceipt ? (
                <div className="space-y-4 bg-emerald-50 border border-emerald-200 rounded-2xl p-5 text-emerald-950">
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                    <div>
                      <h3 className="font-serif font-bold text-base">
                        {lang === 'am' ? 'ትዕዛዙ ወደ ወጥ ቤት ተልኳል!' : 'Order Sent to Kitchen!'}
                      </h3>
                      <p className="text-xs text-emerald-700 font-mono">Ticket #{orderReceipt.ticket}</p>
                    </div>
                  </div>
                  <div className="text-xs space-y-1.5 pt-2 border-t border-emerald-200">
                    <div className="flex justify-between">
                      <span className="text-emerald-700">{lang === 'am' ? 'ምግብ:' : 'Item:'}</span>
                      <span className="font-bold">
                        {orderReceipt.qty}× {orderReceipt.itemName}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-emerald-700">{lang === 'am' ? 'ቦታ:' : 'Destination:'}</span>
                      <span className="font-bold">{orderReceipt.location}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-emerald-700">{lang === 'am' ? 'የክፍያ ዘዴ:' : 'Payment:'}</span>
                      <span className="font-bold">{orderReceipt.paymentLabel}</span>
                    </div>
                    <div className="flex justify-between pt-1.5 border-t border-emerald-200 text-sm font-bold">
                      <span>{lang === 'am' ? 'ጠቅላላ:' : 'Total:'}</span>
                      <span>{orderReceipt.total.toLocaleString()} ETB</span>
                    </div>
                  </div>
                  {(() => {
                    const receiptPayload: OfficialReceiptData = {
                      reference: orderReceipt.rawReference,
                      receiptType: 'Dining & Beverage Receipt',
                      guestName: guestName.trim() || user?.full_name || 'Hotel Guest',
                      guestEmail: user?.email,
                      guestPhone: guestPhone.trim() ? `${countryCode} ${guestPhone.trim()}` : user?.phone_number,
                      location: orderReceipt.location,
                      paymentMethod: orderReceipt.paymentLabel,
                      paymentReference: orderReceipt.paymentRef,
                      telebirrReference: orderReceipt.telebirrRef,
                      statusLabel: orderReceipt.paymentLabel.toLowerCase().includes('chapa') ? 'Paid Online (Chapa / Telebirr)' : 'Confirmed & Dispatched',
                      subtotal: orderReceipt.subtotal,
                      serviceCharge: orderReceipt.serviceCharge,
                      total: orderReceipt.total,
                      currency: 'ETB',
                      items: [
                        {
                          name: orderReceipt.itemName,
                          qty: orderReceipt.qty,
                          unitPrice: item.price,
                          totalPrice: orderReceipt.subtotal,
                        },
                      ],
                    };
                    return (
                      <>
                        <div className="flex items-center gap-3 p-3 rounded-xl bg-white border border-emerald-200">
                          <img
                            src={getReceiptQrImageUrl(receiptPayload, 160)}
                            alt="Receipt Verification QR"
                            className="w-20 h-20 rounded-lg border border-emerald-100 bg-white p-1 shrink-0 object-contain"
                          />
                          <div className="space-y-0.5 text-[11px] text-emerald-900">
                            <p className="font-bold flex items-center gap-1">
                              <QrCode className="w-3.5 h-3.5 text-[#A05C3B]" />
                              <span>{lang === 'am' ? 'የክፍያ ማረጋገጫ QR ኮድ' : 'Staff Verification QR'}</span>
                            </p>
                            <p className="text-[10px] text-emerald-700 leading-snug">
                              {lang === 'am'
                                ? 'አስተናጋጅ ወይም ሪሴፕሽኒስት ይህንን QR ስካን በማድረግ ክፍያውን ያረጋግጣሉ።'
                                : 'Waiter or Receptionist scans this QR code to verify payment.'}
                            </p>
                            <p className="font-mono text-[10px] text-emerald-800">{orderReceipt.rawReference}</p>
                          </div>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <button
                            type="button"
                            onClick={() => downloadReceiptScreenshot(receiptPayload)}
                            className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
                          >
                            <Camera className="w-3.5 h-3.5" />
                            <span>{lang === 'am' ? 'ስክሪንሾት (PNG)' : 'Screenshot'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => downloadOfficialReceipt(receiptPayload)}
                            className="flex-1 py-2.5 px-4 rounded-xl bg-white border border-emerald-300 text-emerald-900 text-xs font-bold hover:bg-emerald-100 transition flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>{lang === 'am' ? 'ደረሰኝ አውርድ' : 'Download Receipt'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setOrderReceipt(null)}
                            className="flex-1 py-2.5 px-4 rounded-xl bg-[#183B36] text-white text-xs font-bold hover:bg-[#122B28] transition cursor-pointer"
                          >
                            {lang === 'am' ? 'ተጨማሪ ትዕዛዝ ይላኩ' : 'Place Another Order'}
                          </button>
                        </div>
                      </>
                    );
                  })()}
                </div>
              ) : (
                <form onSubmit={handlePlaceOrder} className="space-y-4">
                  {orderError && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold">
                      {orderError}
                    </div>
                  )}

                  {/* Quantity */}
                  <div className="flex items-center justify-between p-3.5 rounded-2xl bg-[#FAF8F5] border border-[#E5DDD5]">
                    <span className="text-xs font-bold text-[#183B36]">
                      {lang === 'am' ? 'ብዛት (Quantity)' : 'Quantity'}
                    </span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setQty((q) => Math.max(1, q - 1))}
                        className="w-8 h-8 rounded-full bg-white border border-[#E5DDD5] flex items-center justify-center text-[#183B36] hover:border-[#183B36] transition cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-sm font-bold text-[#183B36] w-6 text-center">{qty}</span>
                      <button
                        type="button"
                        onClick={() => setQty((q) => q + 1)}
                        className="w-8 h-8 rounded-full bg-[#183B36] text-white flex items-center justify-center hover:bg-[#122B28] transition cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Service Mode */}
                  <div>
                    <label className="block text-xs font-bold text-[#6B5E55] mb-1.5">
                      {lang === 'am' ? 'የአገልግሎት አይነት' : 'Service Mode'}
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['Room Service', 'Table Dine-In', 'Takeaway'] as const).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setServiceMode(mode)}
                          className={`py-2 px-2 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                            serviceMode === mode
                              ? 'bg-[#183B36] text-white border-[#183B36]'
                              : 'bg-[#FAF8F5] text-[#6B5E55] border-[#E5DDD5] hover:border-[#A05C3B]'
                          }`}
                        >
                          {mode === 'Room Service'
                            ? lang === 'am'
                              ? 'ክፍል'
                              : 'Room'
                            : mode === 'Table Dine-In'
                            ? lang === 'am'
                              ? 'ጠረጴዛ'
                              : 'Table'
                            : lang === 'am'
                            ? 'ይዞ መሄድ'
                            : 'Takeaway'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {serviceMode !== 'Takeaway' && (
                    <div>
                      <label className="block text-xs font-bold text-[#6B5E55] mb-1">
                        {serviceMode === 'Room Service'
                          ? lang === 'am'
                            ? 'የክፍል ቁጥር *'
                            : 'Room Number *'
                          : lang === 'am'
                          ? 'የጠረጴዛ ቁጥር *'
                          : 'Table Number *'}
                      </label>
                      <input
                        type="text"
                        required
                        value={locationCode}
                        onChange={(e) => setLocationCode(e.target.value)}
                        placeholder={serviceMode === 'Room Service' ? 'e.g. 204' : 'e.g. 7'}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] border border-[#E5DDD5] text-xs font-semibold text-[#183B36] focus:outline-none focus:border-[#183B36]"
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[#6B5E55] mb-1">
                        {lang === 'am' ? 'ስም (አማራጭ)' : 'Your Name'}
                      </label>
                      <input
                        type="text"
                        value={guestName}
                        onChange={(e) => setGuestName(e.target.value)}
                        placeholder={lang === 'am' ? 'ስምዎን ያስገቡ' : 'Guest name'}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] border border-[#E5DDD5] text-xs font-semibold text-[#183B36] focus:outline-none focus:border-[#183B36]"
                      />
                    </div>
                    <div>
                      <PhoneInput
                        countryCode={countryCode}
                        onCountryCodeChange={setCountryCode}
                        phoneNumber={guestPhone}
                        onPhoneNumberChange={setGuestPhone}
                        label={lang === 'am' ? 'ስልክ (አማራጭ)' : 'Phone (Optional)'}
                        isDark={false}
                        required={false}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#6B5E55] mb-1">
                      {lang === 'am' ? 'ለሼፉ ልዩ መልዕክት' : 'Special Kitchen Notes'}
                    </label>
                    <textarea
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder={lang === 'am' ? 'ያለ በርበሬ፣ ቀዝቃዛ...' : 'Spice level, allergies, extra sauce...'}
                      className="w-full px-3.5 py-2 rounded-xl bg-[#FAF8F5] border border-[#E5DDD5] text-xs font-medium text-[#183B36] focus:outline-none focus:border-[#183B36]"
                    />
                  </div>

                  {/* Payment Method */}
                  <div>
                    <label className="block text-xs font-bold text-[#6B5E55] mb-1.5">
                      {lang === 'am' ? 'የክፍያ ዘዴ' : 'Payment Method'}
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { id: 'chapa', label: 'Chapa' },
                        { id: 'room', label: lang === 'am' ? 'ክፍል ላይ' : 'Room Charge' },
                        { id: 'card', label: lang === 'am' ? 'ክሬዲት ካርድ' : 'Credit Card' },
                        { id: 'cash', label: lang === 'am' ? 'ጥሬ ገንዘብ' : 'Cash' },
                      ].map((pm) => (
                        <button
                          key={pm.id}
                          type="button"
                          onClick={() => setPaymentMethod(pm.id as any)}
                          className={`py-2 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
                            paymentMethod === pm.id
                              ? 'bg-[#183B36] text-white border-[#183B36]'
                              : 'bg-[#FAF8F5] text-[#6B5E55] border-[#E5DDD5] hover:border-[#A05C3B]'
                          }`}
                        >
                          {pm.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Summary */}
                  <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#EDE8DF] space-y-1.5 text-xs">
                    <div className="flex justify-between text-[#6B5E55]">
                      <span>{lang === 'am' ? 'ንዑስ ድምር' : 'Subtotal'}</span>
                      <span className="font-semibold text-[#183B36]">{subtotal.toLocaleString()} ETB</span>
                    </div>
                    <div className="flex justify-between text-[#6B5E55]">
                      <span>{lang === 'am' ? 'የአገልግሎት ክፍያ (10%)' : 'Service Charge (10%)'}</span>
                      <span className="font-semibold text-[#183B36]">{serviceCharge.toLocaleString()} ETB</span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-[#E5DDD5] text-sm font-bold text-[#183B36]">
                      <span>{lang === 'am' ? 'ጠቅላላ' : 'Total'}</span>
                      <span>{total.toLocaleString()} ETB</span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3.5 px-5 rounded-2xl bg-[#183B36] hover:bg-[#122B28] disabled:opacity-50 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md transition cursor-pointer"
                  >
                    {submitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <UtensilsCrossed className="w-4 h-4 text-[#D4AF37]" />
                    )}
                    <span>
                      {submitting
                        ? lang === 'am'
                          ? 'በመላክ ላይ...'
                          : paymentMethod === 'chapa'
                          ? 'Opening Chapa...'
                          : 'Sending to Kitchen...'
                        : paymentMethod === 'chapa'
                        ? lang === 'am'
                          ? 'በChapa ክፈል & ትዕዛዝ ላክ'
                          : 'Pay with Chapa & Place Order'
                        : lang === 'am'
                        ? 'ወደ ወጥ ቤት ላክ'
                        : 'Place Order to Kitchen'}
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
          initialCategory={itemCategory}
          initialItemName={item.nameEn}
          onReviewSubmitted={(rev) => {
            setReviews((prev) => [rev, ...prev]);
            setIsReviewOpen(false);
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
          if (u.phone_number && !guestPhone) {
            const digits = u.phone_number.replace(/^\+251\s*/, '').replace(/\D/g, '');
            if (digits) setGuestPhone(digits);
          }
        }}
      />

      <ChapaCheckoutModal
        isOpen={chapaModalOpen}
        onClose={() => setChapaModalOpen(false)}
        txRef={chapaTxRef}
        amount={total}
        customerName={guestName.trim() || user?.full_name || 'Golden Guest'}
        customerEmail={user?.email || 'guest@goldenhotel.com'}
        customerPhone={guestPhone.trim() ? `${countryCode} ${guestPhone.trim()}` : user?.phone_number}
        onBeforeHostedSubmit={() => savePendingChapaDining(chapaTxRef)}
        onPaymentSuccess={(paidTxRef, methodLabel) => {
          dispatchDiningOrder(paidTxRef, methodLabel);
        }}
      />
    </div>
  );
}
