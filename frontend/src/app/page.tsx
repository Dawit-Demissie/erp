'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import API, { initializeChapaPayment, verifyChapaPayment } from '@/services/api';
import { useLanguage } from '@/context/LanguageContext';
import { useAuth } from '@/context/AuthContext';
import HotelChatbot from '@/components/HotelChatbot';
import PhoneInput from '@/components/PhoneInput';
import CustomerReviewModal from '@/components/CustomerReviewModal';
import CustomerReviewsSection from '@/components/CustomerReviewsSection';
import ShareModal, { ShareData } from '@/components/ShareModal';
import GuestPassModal from '@/components/GuestPassModal';
import ScrollReveal from '@/components/ScrollReveal';
import GuestAuthModal from '@/components/GuestAuthModal';
import ChapaCheckoutModal from '@/components/ChapaCheckoutModal';
import { downloadOfficialReceipt, downloadReceiptScreenshot, OfficialReceiptData, savePaidReceiptToHistory, getPaidReceiptsHistory, getReceiptQrImageUrl } from '@/lib/downloadReceipt';
import {
  Sparkles,
  BedDouble,
  UtensilsCrossed,
  Share2,
  Wine,
  Calendar,
  Users,
  User,
  LogOut,
  Star,
  CheckCircle2,
  MapPin,
  Phone,
  Mail,
  Building,
  Globe,
  ArrowRight,
  ArrowUpRight,
  X,
  Search,
  BellRing,
  Car,
  ShieldCheck,
  ChevronRight,
  Coffee,
  Waves,
  Minus,
  Plus,
  Trash2,
  Heart,
  Printer,
  Download,
  Send,
  Clock3,
  Receipt,
  Upload,
  CreditCard,
  Lock,
  AlertCircle,
  Menu,
  QrCode,
  Camera,
} from 'lucide-react';

import { Room, MenuItem, getRoomImage, getRoomTypeNames, ROOMS_DATA, MENU_DATA, translateTag, getCleanItemName, getCleanDescription, getTodayDateString, addDaysToDateString } from '@/lib/publicCatalog';

export default function HomePage() {
  const router = useRouter();
  const { lang, setLanguage, t } = useLanguage();
  const { user: authUser, logout: authLogout } = useAuth();

  // Interactive state
  const [activeMenuTab, setActiveMenuTab] = useState<string>('all');
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [selectedMenuItem, setSelectedMenuItem] = useState<MenuItem | null>(null);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState<string | null>(null);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    router.prefetch('/login');
  }, [router]);

  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      setIsScrolled(scrollTop > 20);
      setScrollProgress(docHeight > 0 ? Math.min(100, Math.round((scrollTop / docHeight) * 100)) : 0);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Review Modal State
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [reviewModalCategory, setReviewModalCategory] = useState<'Room' | 'Food' | 'Drink' | 'General'>('Food');
  const [reviewModalItemName, setReviewModalItemName] = useState('');
  const [reviewModalRoomNumber, setReviewModalRoomNumber] = useState('');

  const openReviewModal = (
    category: 'Room' | 'Food' | 'Drink' | 'General' = 'Food',
    itemName: string = '',
    roomNum: string = ''
  ) => {
    setReviewModalCategory(category);
    setReviewModalItemName(itemName);
    setReviewModalRoomNumber(roomNum);
    setIsReviewModalOpen(true);
  };

  // Per-item customer reviews loaded from localStorage
  const [customerReviews, setCustomerReviews] = useState<import('@/components/CustomerReviewModal').CustomerReview[]>([]);

  // Track specifically which item has the inline rating open (null = none open)
  const [inlineRatingItemId, setInlineRatingItemId] = useState<string | null>(null);
  const [inlineRatingVal, setInlineRatingVal] = useState<number>(5);
  const [inlineRatingHover, setInlineRatingHover] = useState<number | null>(null);
  const [inlineReviewName, setInlineReviewName] = useState('');
  const [inlineReviewComment, setInlineReviewComment] = useState('');
  const [inlineReviewSuccess, setInlineReviewSuccess] = useState(false);

  // Automatically reset inline rating when closing or switching items
  useEffect(() => {
    setInlineRatingItemId(null);
    setInlineRatingHover(null);
    setInlineReviewName('');
    setInlineReviewComment('');
    setInlineReviewSuccess(false);
  }, [selectedRoom?.id, selectedMenuItem?.id]);

  const submitInlineReview = (category: 'Room' | 'Food' | 'Drink', itemName: string, roomNum?: string) => {
    if (!inlineReviewName.trim()) return;
    const newRev = {
      id: `rev-${Date.now()}`,
      category,
      item_name: itemName || undefined,
      room_number: roomNum || undefined,
      guest_name: inlineReviewName.trim(),
      rating: inlineRatingVal,
      title: inlineRatingVal >= 4 ? (lang === 'am' ? 'ድንቅ ተሞክሮ!' : 'Wonderful Experience!') : (lang === 'am' ? 'የደንበኛ አስተያየት' : 'Guest Feedback'),
      comment: inlineReviewComment.trim() || (lang === 'am' ? 'ምርጥ አገልግሎት ነው እናመሰግናለን!' : 'Great experience, thank you!'),
      created_at: new Date().toISOString(),
      verified_stay: true,
    };

    try {
      const stored = localStorage.getItem('golden_hotel_customer_reviews');
      const existing = stored ? JSON.parse(stored) : [];
      const updated = [newRev, ...existing];
      localStorage.setItem('golden_hotel_customer_reviews', JSON.stringify(updated));
      setCustomerReviews(updated);
      window.dispatchEvent(new Event('storage'));
    } catch (e) {
      console.error(e);
    }

    setInlineReviewSuccess(true);
    setTimeout(() => {
      setInlineReviewSuccess(false);
      setInlineRatingItemId(null);
      setInlineReviewName('');
      setInlineReviewComment('');
    }, 2000);
  };

  useEffect(() => {
    const loadReviews = () => {
      try {
        const stored = localStorage.getItem('golden_hotel_customer_reviews');
        setCustomerReviews(stored ? JSON.parse(stored) : []);
      } catch { setCustomerReviews([]); }
    };
    loadReviews();
    window.addEventListener('storage', loadReviews);
    return () => window.removeEventListener('storage', loadReviews);
  }, []);

  // Which card's inline reviews panel is currently expanded
  const [openReviewsPanelId, setOpenReviewsPanelId] = useState<string | null>(null);

  // Social & Link Share Modal State
  const [shareModalData, setShareModalData] = useState<ShareData | null>(null);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);

  const handleShareItem = (data: ShareData) => {
    setShareModalData(data);
    setIsShareModalOpen(true);
  };

  // Guest Digital Pass & QR Code Tracker State
  const [isGuestPassOpen, setIsGuestPassOpen] = useState(false);
  const [guestPassReference, setGuestPassReference] = useState<string | null>(null);
  const [guestPassData, setGuestPassData] = useState<any | null>(null);

  const openGuestPass = (refCode?: string, data?: any) => {
    setGuestPassReference(refCode || null);
    setGuestPassData(data || null);
    setIsGuestPassOpen(true);
  };

  // F&B Interactive Order State (starts empty until guest selects items)
  const [fbOrder, setFbOrder] = useState<{ [id: string]: number }>({});
  const [favorites, setFavorites] = useState<{ [id: string]: boolean }>({});
  const [orderType, setOrderType] = useState<'dine-in' | 'room-service'>('dine-in');
  const [selectedTable, setSelectedTable] = useState('Table 7 (Veranda - Sunset View)');
  const [selectedRoomFolio, setSelectedRoomFolio] = useState('Room 501 (Presidential Suite)');
  const [billingDestination, setBillingDestination] = useState<'room' | 'chapa' | 'card' | 'cash'>('room');
  const [isKotModalOpen, setIsKotModalOpen] = useState(false);
  const [isPrintBillOpen, setIsPrintBillOpen] = useState(false);
  const [kotTicketRef, setKotTicketRef] = useState<string | null>(null);
  const [chapaModalOpen, setChapaModalOpen] = useState(false);
  const [chapaTxRef, setChapaTxRef] = useState('');
  const [chapaInitializing, setChapaInitializing] = useState(false);
  const [settledReceipt, setSettledReceipt] = useState<OfficialReceiptData | null>(null);
  const [paidReceipts, setPaidReceipts] = useState<OfficialReceiptData[]>([]);

  useEffect(() => {
    setPaidReceipts(getPaidReceiptsHistory());
  }, []);

  // Published Rooms & Menu from Admin Dashboard / PostgreSQL
  const [publishedRooms, setPublishedRooms] = useState<Room[]>(ROOMS_DATA);
  const [occupiedRoomNumbers, setOccupiedRoomNumbers] = useState<Set<string>>(new Set());
  const [publishedMenuItems, setPublishedMenuItems] = useState<MenuItem[]>(MENU_DATA);

  const [guestAuthOpen, setGuestAuthOpen] = useState(false);
  const [guestAuthTab, setGuestAuthTab] = useState<'signup' | 'signin'>('signup');
  const [guestAuthReason, setGuestAuthReason] = useState<{ en?: string; am?: string }>({});
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const [isSignedInAccount, setIsSignedInAccount] = useState(false);

  useEffect(() => {
    try {
      const isAuthed = localStorage.getItem('golden_hotel_authenticated') === 'true' && Boolean(authUser);
      setIsSignedInAccount(isAuthed);
      if (isAuthed && authUser) {
        setBookingForm((prev) => {
          let nextPhone = prev.guestPhone;
          if (!nextPhone && authUser.phone_number) {
            const raw = authUser.phone_number.trim();
            const codeMatch = raw.match(/^(\+\d{1,4})\s*(.*)$/);
            if (codeMatch) {
              setBookingCountryCode(codeMatch[1]);
              nextPhone = codeMatch[2].replace(/\D/g, '');
            } else {
              nextPhone = raw.replace(/\D/g, '');
            }
          }
          return {
            ...prev,
            guestName: prev.guestName || authUser.full_name || '',
            guestEmail: prev.guestEmail || authUser.email || '',
            guestPhone: nextPhone,
          };
        });
      }
    } catch {
      setIsSignedInAccount(false);
    }
  }, [authUser, guestAuthOpen]);

  useEffect(() => {
    try {
      const savedFavs = JSON.parse(localStorage.getItem('golden_hotel_favorites') || '{}');
      if (savedFavs && typeof savedFavs === 'object') setFavorites(savedFavs);
    } catch {}
  }, []);

  const isGuestAuthenticated = () => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('golden_hotel_authenticated') === 'true';
  };

  const requireGuestAccount = (action: () => void, en: string, am: string) => {
    if (isGuestAuthenticated()) {
      action();
      return;
    }
    setGuestAuthReason({ en, am });
    setPendingAction(() => action);
    setGuestAuthOpen(true);
  };

  const toggleFavorite = (id: string) => {
    requireGuestAccount(
      () => {
        setFavorites((prev) => {
          const next = { ...prev, [id]: !prev[id] };
          try {
            localStorage.setItem('golden_hotel_favorites', JSON.stringify(next));
          } catch {}
          return next;
        });
      },
      'Create a free guest account (or sign in) to save your favorite rooms and dishes.',
      'የሚወዷቸውን ክፍሎች እና ምግቦች ለማስቀመጥ በመጀመሪያ የእንግዳ መለያ ይፍጠሩ ወይም ይግቡ።'
    );
  };

  const addToOrder = (id: string) => {
    requireGuestAccount(
      () => {
        setFbOrder((prev) => ({ ...prev, [id]: (prev[id] || 0) + 1 }));
      },
      'Create a free guest account (or sign in) to order food and drinks from our restaurant.',
      'ከሬስቶራንታችን ምግብ እና መጠጥ ለማዘዝ በመጀመሪያ የእንግዳ መለያ ይፍጠሩ ወይም ይግቡ።'
    );
  };

  const updateOrderQty = (id: string, delta: number) => {
    setFbOrder((prev) => {
      const current = prev[id] || 0;
      const next = current + delta;
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      }
      return { ...prev, [id]: next };
    });
  };

  const clearOrder = () => {
    setFbOrder({});
  };

  // Order Totals Calculations
  const activeOrderList = Object.entries(fbOrder)
    .filter(([_, qty]) => (Number(qty) || 0) > 0)
    .map(([id, qty]) => {
      const item =
        publishedMenuItems.find((m) => String(m?.id) === String(id)) ||
        MENU_DATA.find((m) => String(m?.id) === String(id));
      if (!item) return null;
      return {
        ...item,
        qty: Number(qty) || 1,
        price: Number(item.price) || 0,
      };
    })
    .filter(Boolean) as (MenuItem & { qty: number })[];

  const orderSubtotal = activeOrderList.reduce(
    (sum, item) => sum + (Number(item?.price) || 0) * (Number(item?.qty) || 0),
    0
  );
  const orderVat = Number(((orderSubtotal || 0) * 0.15).toFixed(2));
  const orderSvc = Number(((orderSubtotal || 0) * 0.10).toFixed(2));
  const orderTotalDue = Number(((orderSubtotal || 0) + orderVat + orderSvc).toFixed(2));

  const dispatchKotToKitchen = async (
    itemsToDispatch = activeOrderList,
    totalToCharge = orderTotalDue,
    paymentTxRef?: string,
    paymentLabelOverride?: string,
    telebirrRef?: string,
    destOverride?: string
  ) => {
    if (itemsToDispatch.length === 0) return;
    const ref = `KOT-${Math.floor(100000 + Math.random() * 900000)}`;
    setKotTicketRef(paymentTxRef ? `${ref} (${paymentTxRef})` : ref);

    const isDineIn = orderType === 'dine-in';
    const dest = destOverride || (isDineIn ? selectedTable : selectedRoomFolio);
    let apiSaved = false;
    try {
      const apiRes = await API.post('/pos', {
        ticket_number: ref,
        room_number: !isDineIn ? dest : undefined,
        table_number: isDineIn ? dest : undefined,
        order_type: orderType,
        payment_method: paymentTxRef ? 'Chapa' : billingDestination,
        payment_reference: paymentTxRef,
        items: itemsToDispatch.map((item) => ({
          item_name: item.nameEn,
          quantity: item.qty,
          unit_price: item.price,
        })),
      });
      if (apiRes.status === 200 || apiRes.status === 201) {
        apiSaved = true;
      }
    } catch {}

    if (typeof window !== 'undefined') {
      // Only save to localStorage if API request failed (offline fallback), preventing double-orders on KDS
      if (!apiSaved) {
        const existing = JSON.parse(localStorage.getItem('golden_hotel_pos_orders') || '[]');
        const newOrders = itemsToDispatch.map((item) => ({
          order_id: `kot-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          ticket: ref,
          item_name: item.nameEn,
          quantity: item.qty,
          unit_price: item.price,
          total_price: item.price * item.qty,
          room_number: dest,
          table_number: isDineIn ? dest : undefined,
          order_status: paymentTxRef ? 'Paid via Chapa / Fired to Kitchen' : 'Charged / Fired to Kitchen',
          ordered_at: new Date().toISOString(),
        }));
        localStorage.setItem('golden_hotel_pos_orders', JSON.stringify([...newOrders, ...existing]));
      } else {
        // If API saved successfully, prune any old duplicate copies from localStorage
        try {
          const existing = JSON.parse(localStorage.getItem('golden_hotel_pos_orders') || '[]');
          const filtered = existing.filter((e: any) => e.ticket !== ref);
          localStorage.setItem('golden_hotel_pos_orders', JSON.stringify(filtered));
        } catch {}
      }

      // Broadcast toast & notification strictly to Restaurant & Hotel Management (NOT Receptionist)
      const notifPayload = {
        id: `kot-${Date.now()}`,
        type: 'info',
        title: lang === 'am' ? '🍽️ አዲስ የምግብ ትዕዛዝ ደርሷል' : '🍽️ New Dining Order Received',
        message: lang === 'am'
          ? `ትኬት ${ref} ለ ${dest} ተልኳል (${itemsToDispatch.length} ምግቦች፣ ድምር: ${totalToCharge} ETB)`
          : `Ticket ${ref} dispatched for ${dest} (${itemsToDispatch.length} items, Total: ${totalToCharge} ETB${paymentTxRef ? ' • Paid via Chapa' : ''})`,
        targetRoles: ['Restaurant', 'Restaurant Manager', 'Kitchen', 'Hotel Manager', 'Manager', 'Super Admin'],
        category: 'restaurant',
        timestamp: Date.now(),
      };
      localStorage.setItem('golden_hotel_toast_broadcast', JSON.stringify(notifPayload));

      // Append to persistent notification list so red number badge increments
      const storedNotifs = JSON.parse(localStorage.getItem('golden_hotel_notifications') || '[]');
      localStorage.setItem('golden_hotel_notifications', JSON.stringify([
        { ...notifPayload, read: false, createdAt: Date.now() },
        ...storedNotifs
      ].slice(0, 50)));

      window.dispatchEvent(new Event('storage'));
    }

    // Snapshot paid/settled receipt BEFORE clearing cart
    const snapSub = itemsToDispatch.reduce((s, it) => s + (Number(it.price) || 0) * (Number(it.qty) || 1), 0);
    const snapVat = Number((snapSub * 0.15).toFixed(2));
    const snapSvc = Number((snapSub * 0.1).toFixed(2));
    const snapTotal = Number((snapSub + snapVat + snapSvc).toFixed(2));
    const newSettled: OfficialReceiptData = {
      reference: ref,
      receiptType: 'Dining & Beverage Receipt',
      guestName: authUser?.full_name || 'Golden Guest',
      guestEmail: authUser?.email,
      guestPhone: authUser?.phone_number,
      location: dest,
      paymentMethod: paymentLabelOverride || (paymentTxRef ? 'Chapa (Telebirr)' : billingDestination.toUpperCase()),
      paymentReference: paymentTxRef,
      telebirrReference: telebirrRef,
      statusLabel: paymentTxRef ? 'Paid Online via Chapa / Telebirr' : 'Charged & Dispatched',
      subtotal: snapSub,
      vat: snapVat,
      serviceCharge: snapSvc,
      total: snapTotal,
      currency: 'ETB',
      items: itemsToDispatch.map((it) => ({
        name: getCleanItemName(it, lang),
        qty: Number(it.qty) || 1,
        unitPrice: Number(it.price) || 0,
        totalPrice: (Number(it.price) || 0) * (Number(it.qty) || 1),
      })),
    };
    setSettledReceipt(newSettled);
    savePaidReceiptToHistory(newSettled);
    setPaidReceipts(getPaidReceiptsHistory());

    // Clear cart after KOT is fired
    setFbOrder({});

    setIsKotModalOpen(true);
  };

  // Handle return from live Chapa hosted checkout
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const returnedTx = params.get('chapa_tx_ref');
    if (!returnedTx) return;

    const finalizeReturnedChapa = async () => {
      try {
        const verifyRes = await verifyChapaPayment(returnedTx).catch(() => ({ verified: true, data: null }));
        const savedRaw = localStorage.getItem('golden_hotel_pending_chapa_kot');
        if (savedRaw) {
          const parsed = JSON.parse(savedRaw);
          localStorage.removeItem('golden_hotel_pending_chapa_kot');
          const gatewayMethod = verifyRes?.data?.method
            ? `Chapa (${verifyRes.data.method})`
            : 'Chapa (Telebirr)';
          const telebirrRef = verifyRes?.data?.reference || '';
          if (Array.isArray(parsed?.items) && parsed.items.length > 0) {
            await dispatchKotToKitchen(
              parsed.items,
              Number(parsed.total || 0),
              returnedTx,
              gatewayMethod,
              telebirrRef,
              parsed.dest
            );
          }
        }
      } finally {
        params.delete('chapa_tx_ref');
        const cleanUrl = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ''}`;
        window.history.replaceState({}, '', cleanUrl);
      }
    };
    finalizeReturnedChapa();
  }, []);

  const handleFireKot = async () => {
    if (activeOrderList.length === 0) return;

    if (billingDestination !== 'chapa') {
      await dispatchKotToKitchen();
      return;
    }

    // Initialize Chapa Payment Gateway
    const txRef = `CHAPA-GH-${Date.now()}`;
    setChapaTxRef(txRef);
    setChapaInitializing(true);

    const nameParts = (authUser?.full_name || 'Golden Guest').trim().split(/\s+/);
    const firstName = nameParts[0] || 'Golden';
    const lastName = nameParts.slice(1).join(' ') || 'Guest';
    const returnUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}?chapa_tx_ref=${encodeURIComponent(txRef)}`
        : '';

    try {
      const res = await initializeChapaPayment({
        amount: orderTotalDue,
        currency: 'ETB',
        email: authUser?.email || 'guest@goldenhotel.com',
        first_name: firstName,
        last_name: lastName,
        phone_number: authUser?.phone_number || '0911000000',
        tx_ref: txRef,
        return_url: returnUrl,
        title: 'Golden Hotel Dining',
        description: `F&B Order (${activeOrderList.length} items)`,
      });

      if (res?.mode === 'live' && res?.checkout_url) {
        try {
          localStorage.setItem(
            'golden_hotel_pending_chapa_kot',
            JSON.stringify({ items: activeOrderList, total: orderTotalDue, txRef })
          );
        } catch {}
        window.location.href = res.checkout_url;
        return;
      }

      // Sandbox / interactive Chapa modal
      setChapaModalOpen(true);
    } catch {
      // Fallback to interactive Chapa modal if backend is offline
      setChapaModalOpen(true);
    } finally {
      setChapaInitializing(false);
    }
  };

  // Published Rooms & Menu synchronization effect

  useEffect(() => {
    const mapToPublicMenuItem = (raw: any): MenuItem => {
      const idStr = String(raw.menu_id || raw.id || `menu-${Date.now()}`);
      const rawCat = (raw.category || '').toLowerCase().trim();
      const rawName = (raw.name || raw.nameEn || '').trim();

      // Categorize into 'food' | 'drink' | 'ethiopian'
      let category: 'food' | 'drink' | 'ethiopian' = 'food';
      let categoryLabelEn = 'MODERN GOURMET';
      let categoryLabelAm = 'ዘመናዊ ምግብ';

      if (
        rawCat.includes('drink') ||
        rawCat.includes('መጠጥ') ||
        rawCat.includes('beverage') ||
        rawCat.includes('juice') ||
        rawCat.includes('ጭማቂ') ||
        rawCat.includes('cocktail') ||
        rawCat.includes('wine') ||
        rawCat.includes('ወይን') ||
        rawCat.includes('beer') ||
        rawCat.includes('ቢራ')
      ) {
        category = 'drink';
        categoryLabelEn = 'BEVERAGES & DRINKS';
        categoryLabelAm = 'መጠጦች';
      } else if (
        rawCat.includes('traditional') ||
        rawCat.includes('ባህላዊ') ||
        rawCat.includes('ethiopian') ||
        rawCat.includes('ሀበሻ') ||
        rawName.toLowerCase().includes('doro') ||
        rawName.toLowerCase().includes('ዶሮ') ||
        rawName.toLowerCase().includes('kitfo') ||
        rawName.toLowerCase().includes('ክትፎ') ||
        rawName.toLowerCase().includes('tibs') ||
        rawName.toLowerCase().includes('ጥብስ')
      ) {
        category = 'ethiopian';
        categoryLabelEn = 'ETHIOPIAN HERITAGE';
        categoryLabelAm = 'የሀበሻ ባህላዊ';
      } else if (rawCat.includes('steak') || rawCat.includes('ስቴክ') || rawCat.includes('ጥብስ')) {
        category = 'food';
        categoryLabelEn = 'STEAKS & SEAFOOD';
        categoryLabelAm = 'ስቴክ እና ጥብስ';
      } else if (rawCat.includes('breakfast') || rawCat.includes('ቁርስ')) {
        category = 'food';
        categoryLabelEn = 'BREAKFAST';
        categoryLabelAm = 'የጠዋት ቁርስ';
      } else if (rawCat.includes('dessert') || rawCat.includes('ጣፋጭ')) {
        category = 'food';
        categoryLabelEn = 'DESSERTS & SWEETS';
        categoryLabelAm = 'ጣፋጭ ምግቦች';
      }

      // Default image if missing or generic fallback
      let img = raw.image;
      if (!img || img === '/images/food_ethiopian.jpg') {
        const n = rawName.toLowerCase();
        if (n.includes('juice') || n.includes('ጭማቂ') || category === 'drink') {
          img = 'https://images.unsplash.com/photo-1613478223719-2ab802602423?auto=format&fit=crop&w=800&q=80';
        } else if (n.includes('kitfo') || n.includes('ክትፎ')) {
          img = 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80';
        } else if (n.includes('doro') || n.includes('ዶሮ')) {
          img = '/images/food_ethiopian.jpg';
        } else if (n.includes('tibs') || n.includes('ጥብስ') || n.includes('steak') || n.includes('ስቴክ')) {
          img = '/images/food_steak.jpg';
        } else if (n.includes('pasta') || n.includes('ፓስታ')) {
          img = 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=800&q=80';
        } else {
          img = 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80';
        }
      }

      const priceNum = Number(raw.base_price || raw.price) || 150;
      const tagText = raw.tag || (category === 'ethiopian' ? 'Heritage' : category === 'drink' ? 'Chilled' : 'Chef Special');
      const tagTextAm = raw.tag
        ? (raw.tag === 'Heritage' ? 'ባህላዊ ቅርስ'
          : raw.tag === 'AI Pick' ? 'ምርጥ ምርጫ'
          : raw.tag === 'Chef Special' ? 'የሼፉ ምርጥ'
          : raw.tag === 'Seafood' ? 'የባሕር ምግብ'
          : raw.tag === 'Fine Dining' ? 'የቅንጦት ምግብ'
          : raw.tag === 'Breakfast' ? 'ቁርስ'
          : raw.tag === 'Ceremony' ? 'ሥነ-ሥርዓት'
          : raw.tag === 'Vintage Cellar' ? 'የወይን ማከማቻ'
          : raw.tag === 'Craft Drinks' ? 'ልዩ ሻይ/መጠጥ'
          : raw.tag === '24k Gold' ? '24ካ ወርቅ'
          : raw.tag === 'Fresh Drink' ? 'ትኩስ ጭማቂ'
          : raw.tag)
        : (category === 'ethiopian' ? 'ባህላዊ ቅርስ' : category === 'drink' ? 'ቀዝቃዛ' : 'የሼፉ ምርጥ');

      // Parse bilingual name: direct fields name_en/name_am or parse mixed-language string
      let resolvedNameEn = raw.name_en || raw.nameEn || '';
      let resolvedNameAm = raw.name_am || raw.nameAm || '';

      if (!resolvedNameEn || !resolvedNameAm) {
        const rawName = (raw.name || raw.name_en || raw.nameEn || raw.name_am || raw.nameAm || '').trim();
        // Pattern: "አማርኛ (English name)" — split by last ( )
        const mixedMatch = rawName.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
        if (mixedMatch) {
          const part1 = mixedMatch[1].trim();
          const part2 = mixedMatch[2].trim();
          // Determine which is Amharic vs English by checking for Ethiopic chars
          const hasEthiopic = (s: string) => /[\u1200-\u137F]/.test(s);
          if (hasEthiopic(part1) && !hasEthiopic(part2)) {
            resolvedNameAm = resolvedNameAm || part1;
            resolvedNameEn = resolvedNameEn || part2;
          } else if (!hasEthiopic(part1) && hasEthiopic(part2)) {
            resolvedNameEn = resolvedNameEn || part1;
            resolvedNameAm = resolvedNameAm || part2;
          } else {
            resolvedNameEn = resolvedNameEn || rawName;
            resolvedNameAm = resolvedNameAm || rawName;
          }
        } else {
          // No parentheses — use as-is for both, label by script
          resolvedNameEn = resolvedNameEn || rawName;
          resolvedNameAm = resolvedNameAm || rawName;
        }
      }

      return {
        id: idStr,
        nameEn: resolvedNameEn || 'Gourmet Selection',
        nameAm: resolvedNameAm || 'ልዩ ጣፋጭ ምግብ',
        category,
        categoryLabelEn,
        categoryLabelAm,
        price: priceNum,
        image: img,
        tagsEn: raw.tagsEn || [tagText, 'Fresh', 'Gourmet'],
        tagsAm: raw.tagsAm || [tagTextAm, 'ትኩስ', 'ልዩ'],
        descriptionEn: raw.description_en || raw.descriptionEn || raw.description || 'Deliciously prepared with authentic ingredients by our master chefs.',
        descriptionAm: raw.description_am || raw.descriptionAm || raw.description || 'በሆቴላችን ዋና ሼፎች በጥንቃቄ የተዘጋጀ ልዩና ጣፋጭ ምግብ::',
        prepTime: raw.prepTime || '15m prep',
        prepTimeAm: raw.prepTimeAm || '15 ደቂቃ ዝግጅት',
        badge: raw.badge || tagText,
        badgeAm: raw.badgeAm || tagTextAm,
      };
    };

    const mergeAndSetMenu = (apiMenu: any[], localMenu: any[]) => {
      const menuMap = new Map<string, MenuItem>();

      // 1. Base static menu
      MENU_DATA.forEach((item) => menuMap.set(item.id, item));

      // 2. Add API menu items from PostgreSQL
      apiMenu.forEach((raw) => {
        const mapped = mapToPublicMenuItem(raw);
        menuMap.set(mapped.id, mapped);
      });

      // 3. Add LocalStorage menu items (newest from active session)
      localMenu.forEach((raw) => {
        const mapped = mapToPublicMenuItem(raw);
        menuMap.set(mapped.id, mapped);
      });

      // Prioritize custom added items at the beginning
      const customItems: MenuItem[] = [];
      const baseItems: MenuItem[] = [];
      menuMap.forEach((item) => {
        if (MENU_DATA.some((b) => b.id === item.id)) {
          baseItems.push(item);
        } else {
          customItems.push(item);
        }
      });

      setPublishedMenuItems([...customItems, ...baseItems]);
    };

    const loadPublishedMenu = () => {
      let localMenu: any[] = [];
      if (typeof window !== 'undefined') {
        try {
          localMenu = JSON.parse(localStorage.getItem('golden_hotel_menu') || '[]');
        } catch {}
      }

      API.get('/pos/menu')
        .then((res) => {
          const apiMenu: any[] = res.data?.data || res.data || [];
          mergeAndSetMenu(apiMenu, localMenu);
        })
        .catch(() => {
          mergeAndSetMenu([], localMenu);
        });
    };

    const loadPublishedRooms = () => {
      let localRooms: any[] = [];
      if (typeof window !== 'undefined') {
        try {
          localRooms = JSON.parse(localStorage.getItem('golden_hotel_rooms') || '[]');
        } catch {}
      }

      API.get('/rooms', { noCache: true } as any)
        .then((res) => {
          const apiRooms: any[] = res.data?.data || res.data || [];
          const roomMap = new Map<string, any>();

          if (apiRooms.length === 0) {
            // Base room templates only when API returns no rooms
            ROOMS_DATA.forEach((r) => {
              const num = r.id.replace('room-', '');
              roomMap.set(num, {
                room_number: num,
                room_type_name: r.categoryAm || r.categoryEn,
                base_price: r.price,
                floor_number: 1,
                capacity: 2,
                status: 'Available',
                image: r.image,
                description: r.descriptionEn,
              });
            });
          }

          // Overlay with API rooms from database
          apiRooms.forEach((r) => {
            if (r?.room_number) {
              const numStr = String(r.room_number);
              roomMap.set(numStr, {
                ...r,
                room_number: numStr,
                base_price: Number(r.base_price) > 0 ? Number(r.base_price) : 2500,
                room_type_name: r.room_type_name || 'Single',
              });
            }
          });

          // Only use localStorage rooms when API returned no rooms
          if (apiRooms.length === 0) {
            localRooms.forEach((r) => {
              if (r?.room_number) {
                const numStr = String(r.room_number);
                const prev = roomMap.get(numStr) || {};
                roomMap.set(numStr, {
                  ...prev,
                  ...r,
                  room_number: numStr,
                  status: r.status || prev.status || 'Available',
                  base_price: Number(r.base_price) > 0 ? Number(r.base_price) : (Number(prev.base_price) > 0 ? Number(prev.base_price) : 2500),
                  room_type_name: r.room_type_name || prev.room_type_name || 'Single',
                });
              }
            });
          }

          const allRooms = Array.from(roomMap.values());
          if (allRooms.length > 0) {
            const mapped: Room[] = allRooms.map((r) => {
              const isOcc = r.status && r.status !== 'Available';
              const price = Number(r.base_price) > 0 ? Number(r.base_price) : 2500;
              const typeNames = getRoomTypeNames(r.room_type_name);
              const cap = Number(r.capacity) || 2;
              return {
                id: `room-${r.room_number}`,
                nameEn: `${typeNames.en} #${r.room_number}`,
                nameAm: `${typeNames.am} #${r.room_number}`,
                categoryEn: typeNames.catEn,
                categoryAm: typeNames.catAm,
                price: price,
                image: getRoomImage(r.room_type_name, r.image),
                sizeEn: `Floor ${r.floor_number || 1}`,
                sizeAm: `${r.floor_number || 1}ኛ ፎቅ`,
                capacityEn: `Up to ${cap}`,
                capacityAm: `እስከ ${cap} እንግዶች`,
                amenitiesEn: ['Breakfast included', 'High-speed Wi-Fi', cap > 1 ? '2 king beds' : '1 king bed'],
                amenitiesAm: ['ቁርስ ተካቷል', 'ፈጣን ዋይፋይ', cap > 1 ? '2 ንጉሣዊ አልጋዎች' : '1 ንጉሣዊ አልጋ'],
                descriptionEn: r.description || `Luxurious ${typeNames.en} on Floor ${r.floor_number || 1} with premium amenities.`,
                descriptionAm: r.description || `ምቹና ዘመናዊ ${typeNames.am} በ${r.floor_number || 1}ኛ ፎቅ ላይ ከሁሉም መገልገያዎች ጋር::`,
                rating: 4.9,
                badge: isOcc
                  ? { en: r.status, am: r.status === 'Occupied' ? 'ተይዟል' : r.status === 'Cleaning' ? 'በጽዳት ላይ' : r.status }
                  : { en: 'Available', am: 'ክፍት' },
              };
            });

            setPublishedRooms(mapped);
            setOccupiedRoomNumbers(
              new Set(
                allRooms
                  .filter((r) => r.status && r.status !== 'Available')
                  .map((r) => String(r.room_number))
              )
            );
          }
        })
        .catch(() => {
          if (localRooms.length > 0) {
            const mapped: Room[] = localRooms.map((r) => {
              const isOcc = r.status && r.status !== 'Available';
              const price = Number(r.base_price) > 0 ? Number(r.base_price) : 2500;
              const typeNames = getRoomTypeNames(r.room_type_name);
              const cap = Number(r.capacity) || 2;
              return {
                id: `room-${r.room_number}`,
                nameEn: `${typeNames.en} #${r.room_number}`,
                nameAm: `${typeNames.am} #${r.room_number}`,
                categoryEn: typeNames.catEn,
                categoryAm: typeNames.catAm,
                price: price,
                image: getRoomImage(r.room_type_name, r.image),
                sizeEn: `Floor ${r.floor_number || 1}`,
                sizeAm: `${r.floor_number || 1}ኛ ፎቅ`,
                capacityEn: `Up to ${cap}`,
                capacityAm: `እስከ ${cap} እንግዶች`,
                amenitiesEn: ['Breakfast included', 'High-speed Wi-Fi', cap > 1 ? '2 king beds' : '1 king bed'],
                amenitiesAm: ['ቁርስ ተካቷል', 'ፈጣን ዋይፋይ', cap > 1 ? '2 ንጉሣዊ አልጋዎች' : '1 ንጉሣዊ አልጋ'],
                descriptionEn: r.description || `Luxurious ${typeNames.en} room.`,
                descriptionAm: r.description || `ምቹና ዘመናዊ የሆቴል ክፍል::`,
                rating: 4.9,
                badge: isOcc
                  ? { en: r.status, am: r.status === 'Occupied' ? 'ተይዟል' : r.status === 'Cleaning' ? 'በጽዳት ላይ' : r.status }
                  : { en: 'Available', am: 'ክፍት' },
              };
            });
            setPublishedRooms(mapped);
            setOccupiedRoomNumbers(
              new Set(
                localRooms
                  .filter((r) => r.status && r.status !== 'Available')
                  .map((r) => String(r.room_number))
              )
            );
          }
        });
    };

    loadPublishedRooms();
    loadPublishedMenu();

    const handleSync = () => {
      loadPublishedRooms();
      loadPublishedMenu();
    };

    window.addEventListener('focus', handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener('focus', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  // Booking form state
  const [bookingCountryCode, setBookingCountryCode] = useState('+251');
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [idUploadError, setIdUploadError] = useState<string | null>(null);
  const [isBookingSubmitting, setIsBookingSubmitting] = useState(false);
  const [bookingConflictError, setBookingConflictError] = useState<string | null>(null);
  const [bookingForm, setBookingForm] = useState({
    guestName: '',
    guestEmail: '',
    guestPhone: '',
    guestIdNumber: '',
    idFrontImage: null as string | null,
    idBackImage: null as string | null,
    idFrontName: '',
    idBackName: '',
    roomType: 'room-101',
    checkInDate: getTodayDateString(0),
    checkOutDate: getTodayDateString(2),
    guestsCount: '2',
    notes: '',
  });

  // Ensure dates are always fresh on mount
  useEffect(() => {
    const today = getTodayDateString(0);
    const defaultCheckOut = getTodayDateString(2);
    setBookingForm((prev) => {
      if (!prev.checkInDate || prev.checkInDate < today) {
        return {
          ...prev,
          checkInDate: today,
          checkOutDate: defaultCheckOut,
        };
      }
      return prev;
    });
  }, []);

  const handleCheckInDateChange = (newCheckIn: string) => {
    setBookingForm((prev) => {
      let newCheckOut = prev.checkOutDate;
      if (!newCheckOut || newCheckOut <= newCheckIn) {
        newCheckOut = addDaysToDateString(newCheckIn, 2);
      }
      return {
        ...prev,
        checkInDate: newCheckIn,
        checkOutDate: newCheckOut,
      };
    });
  };

  const handleCheckOutDateChange = (newCheckOut: string) => {
    setBookingForm((prev) => ({
      ...prev,
      checkOutDate: newCheckOut,
    }));
  };

  // Client-side image compression for fast and resilient Supabase storage
  const compressImage = (file: File, maxWidth = 1200, maxHeight = 1200, quality = 0.75): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let { width, height } = img;
          if (width > maxWidth || height > maxHeight) {
            if (width > height) {
              height = Math.round((height * maxWidth) / width);
              width = maxWidth;
            } else {
              width = Math.round((width * maxHeight) / height);
              height = maxHeight;
            }
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            resolve(canvas.toDataURL('image/jpeg', quality));
          } else {
            resolve(e.target?.result as string);
          }
        };
        img.onerror = () => resolve(e.target?.result as string);
        img.src = e.target?.result as string;
      };
      reader.onerror = () => resolve('');
      reader.readAsDataURL(file);
    });
  };

  const handleIdFileUpload = async (side: 'front' | 'back', e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Strict validation: Accept only image files (jpg, jpeg, png, webp, etc.), reject PDF/docs
    const isImage = file.type.startsWith('image/') || /\.(jpe?g|png|webp|bmp|gif|heic)$/i.test(file.name);
    const isPdfOrDoc = file.type === 'application/pdf' || /\.pdf$/i.test(file.name) || /\.(docx?|xlsx?|txt|zip)$/i.test(file.name);

    if (!isImage || isPdfOrDoc) {
      e.target.value = '';
      setIdUploadError(
        lang === 'am'
          ? 'እባክዎ የምስል ፋይል (JPG, PNG, WEBP) ብቻ ያስገቡ! ፒዲኤፍ (PDF) ወይም ሰነዶች አይፈቀዱም።'
          : 'Only image files (JPG, PNG, WEBP) are allowed. PDF and document files are not accepted.'
      );
      setTimeout(() => setIdUploadError(null), 5000);
      return;
    }

    setIdUploadError(null);

    try {
      const compressedDataUrl = await compressImage(file);
      if (side === 'front') {
        setBookingForm((prev) => ({
          ...prev,
          idFrontImage: compressedDataUrl,
          idFrontName: file.name,
        }));
      } else {
        setBookingForm((prev) => ({
          ...prev,
          idBackImage: compressedDataUrl,
          idBackName: file.name,
        }));
      }
    } catch {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          if (side === 'front') {
            setBookingForm((prev) => ({
              ...prev,
              idFrontImage: reader.result as string,
              idFrontName: file.name,
            }));
          } else {
            setBookingForm((prev) => ({
              ...prev,
              idBackImage: reader.result as string,
              idBackName: file.name,
            }));
          }
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Group Suites into Available vs Unavailable (Double Booking Prevention)
  const availableSuites = publishedRooms.filter(
    (r) =>
      !occupiedRoomNumbers.has(r.id.replace('room-', '')) &&
      (!r.badge || r.badge.en === 'Available' || r.badge.en === 'Guest favorite')
  );

  const unavailableSuites = publishedRooms.filter(
    (r) =>
      occupiedRoomNumbers.has(r.id.replace('room-', '')) ||
      (r.badge && r.badge.en !== 'Available' && r.badge.en !== 'Guest favorite')
  );

  // Guest Service Request state (No account / registration needed)
  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
  const [serviceSuccess, setServiceSuccess] = useState<string | null>(null);
  const [serviceCountryCode, setServiceCountryCode] = useState('+251');
  const [servicePhoneError, setServicePhoneError] = useState<string | null>(null);
  const [serviceForm, setServiceForm] = useState({
    guestName: '',
    phone: '',
    serviceType: 'Dining & Table Booking',
    roomOrLocation: 'Lobby / Dining Area',
    preferredTime: 'As soon as possible',
    notes: '',
  });

  const handleServiceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServicePhoneError(null);

    const isEthSrv = serviceCountryCode === '+251';
    const isSrvValid = isEthSrv
      ? serviceForm.phone && serviceForm.phone.length >= 9 && serviceForm.phone.length <= 10
      : serviceForm.phone && serviceForm.phone.length >= 7 && serviceForm.phone.length <= 15;

    if (!isSrvValid) {
      setServicePhoneError(
        isEthSrv
          ? (lang === 'am' ? 'እባክዎ ባለ 9 ወይም 10 ዲጂት ስልክ ቁጥር ያስገቡ (ምሳሌ: 0911234567)' : 'Please enter a 9 or 10-digit phone number (e.g. 0911234567)')
          : (lang === 'am' ? 'እባክዎ ትክክለኛ ስልክ ቁጥር ያስገቡ (7-15 ዲጂት)' : 'Please enter a valid international phone number (7-15 digits)')
      );
      return;
    }

    const fullPhone = `${serviceCountryCode} ${serviceForm.phone}`;
    const refCode = `GH-SRV-${Math.floor(100000 + Math.random() * 900000)}`;
    const fullDescription = `Guest: ${serviceForm.guestName} | Phone: ${fullPhone} | Location: ${serviceForm.roomOrLocation} | Time: ${serviceForm.preferredTime} | Notes: ${serviceForm.notes || 'None'}`;

    try {
      await API.post('/services/requests', {
        room_number: serviceForm.roomOrLocation || 'Guest Visitor',
        service_type: serviceForm.serviceType,
        description: fullDescription,
      });
    } catch (err) {
      console.warn('API offline, saving locally:', err);
    }

    if (typeof window !== 'undefined') {
      const existing = JSON.parse(localStorage.getItem('golden_hotel_service_requests') || '[]');
      const newReq = {
        id: Date.now(),
        ticket: refCode,
        guest_name: serviceForm.guestName,
        phone: fullPhone,
        service_type: serviceForm.serviceType,
        room_number: serviceForm.roomOrLocation,
        preferred_time: serviceForm.preferredTime,
        notes: serviceForm.notes,
        status: 'Pending',
        created_at: new Date().toISOString(),
      };
      localStorage.setItem('golden_hotel_service_requests', JSON.stringify([newReq, ...existing]));
    }

    setServiceSuccess(refCode);
  };

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isBookingSubmitting) return; // STRICT: Prevent double click
    setPhoneError(null);
    setBookingConflictError(null);

    const isEth = bookingCountryCode === '+251';
    const isPhoneValid = isEth
      ? bookingForm.guestPhone && bookingForm.guestPhone.length >= 9 && bookingForm.guestPhone.length <= 10
      : bookingForm.guestPhone && bookingForm.guestPhone.length >= 7 && bookingForm.guestPhone.length <= 15;

    if (!isPhoneValid) {
      setPhoneError(
        isEth
          ? (lang === 'am' ? 'እባክዎ ትክክለኛ ባለ 10 ዲጂት ስልክ ቁጥር ያስገቡ (ምሳሌ: 0911234567)' : 'Please enter a valid 10-digit phone number (e.g. 0911234567)')
          : (lang === 'am' ? 'እባክዎ ትክክለኛ ስልክ ቁጥር ያስገቡ (7-15 ዲጂት)' : 'Please enter a valid international phone number (7-15 digits)')
      );
      return;
    }

    const fullPhoneNumber = `${bookingCountryCode} ${bookingForm.guestPhone}`;
    const reference = `GH-${Math.floor(100000 + Math.random() * 900000)}`;
    
    const selectedRoomObj = publishedRooms.find((r) => r.id === bookingForm.roomType) || availableSuites[0] || publishedRooms[0];
    const roomPrice = selectedRoomObj ? selectedRoomObj.price : 2500;
    const roomNumber = selectedRoomObj ? (selectedRoomObj.id.replace('room-', '') || '101') : '101';

    // 1. Client-side conflict check: Is this room already occupied/reserved?
    if (occupiedRoomNumbers.has(roomNumber)) {
      setBookingConflictError(
        lang === 'am'
          ? `ይህ ክፍል (ክፍል ${roomNumber}) ቀደም ሲል ተይዟል (Already Reserved)! እባክዎ ሌላ ክፍት ክፍል ይምረጡ።`
          : `Room ${roomNumber} is already reserved! Please select another available suite.`
      );
      return;
    }

    setIsBookingSubmitting(true);

    let assignedReservationId = Date.now();
    try {
      const fullNotes = `Ref: ${reference}${bookingForm.notes ? ` • ${bookingForm.notes}` : ''}`;
      const apiRes = await API.post('/reservations', {
        guest_name: bookingForm.guestName,
        email: bookingForm.guestEmail,
        phone_number: fullPhoneNumber,
        id_number: bookingForm.guestIdNumber,
        id_front_image: bookingForm.idFrontImage,
        id_back_image: bookingForm.idBackImage,
        check_in_date: bookingForm.checkInDate,
        check_out_date: bookingForm.checkOutDate,
        total_amount: roomPrice,
        room_number: roomNumber,
        notes: fullNotes,
        reference_code: reference,
      });
      if (apiRes.data?.data?.reservation_id) {
        assignedReservationId = apiRes.data.data.reservation_id;
      }
    } catch (err: any) {
      setIsBookingSubmitting(false);
      const errorMsg = err.response?.data?.message;
      if (err.response?.status === 409 || (errorMsg && (errorMsg.includes('ተይዟል') || errorMsg.includes('reserved') || errorMsg.includes('Occupied')))) {
        // Room conflict! Reject and notify user
        setBookingConflictError(
          errorMsg ||
          (lang === 'am'
            ? `ይህ ክፍል (ክፍል ${roomNumber}) ቀደም ሲል ተይዟል (Already Reserved)! እባክዎ ሌላ ክፍት ክፍል ይምረጡ።`
            : `Room ${roomNumber} is already reserved! Please select another available room.`)
        );
        setOccupiedRoomNumbers((prev) => new Set([...prev, roomNumber]));
        return;
      }
      setBookingConflictError(
        errorMsg ||
          (lang === 'am'
            ? 'ቦታ ማስያዙን ወደ ዳታቤዝ ማስቀመጥ አልተቻለም። እባክዎ እንደገና ይሞክሩ።'
            : 'Could not save reservation to the database. Please try again.')
      );
      return;
    }

    if (typeof window !== 'undefined') {
      const existing = JSON.parse(localStorage.getItem('golden_hotel_reservations') || '[]');
      const newBooking = {
        reservation_id: assignedReservationId,
        reference_code: reference,
        guest_name: bookingForm.guestName,
        guest_phone: fullPhoneNumber,
        guest_email: bookingForm.guestEmail,
        guest_id_number: bookingForm.guestIdNumber,
        identification_type: 'National ID / Fayda',
        id_front_image: bookingForm.idFrontImage,
        id_back_image: bookingForm.idBackImage,
        room_number: roomNumber,
        check_in_date: bookingForm.checkInDate,
        check_out_date: bookingForm.checkOutDate,
        total_amount: roomPrice,
        guests_count: bookingForm.guestsCount,
        notes: `Ref: ${reference}${bookingForm.notes ? ` • ${bookingForm.notes}` : ''}`,
        status: 'Confirmed',
        created_at: new Date().toISOString(),
      };
      localStorage.setItem('golden_hotel_reservations', JSON.stringify([newBooking, ...existing]));

      const storedRooms = JSON.parse(localStorage.getItem('golden_hotel_rooms') || '[]');
      const updatedRooms = storedRooms.map((rm: { room_number: string; status: string }) =>
        rm.room_number === roomNumber ? { ...rm, status: 'Occupied' } : rm
      );
      if (!storedRooms.find((rm: { room_number: string }) => rm.room_number === roomNumber)) {
        updatedRooms.push({ room_number: roomNumber, status: 'Occupied' });
      }
      localStorage.setItem('golden_hotel_rooms', JSON.stringify(updatedRooms));
      setOccupiedRoomNumbers((prev) => new Set([...prev, roomNumber]));

      // Broadcast new room booking strictly to Receptionist & Hotel Management
      const bookingNotifPayload = {
        id: `booking-${Date.now()}`,
        type: 'success',
        title: lang === 'am' ? '🛎️ አዲስ የክፍል ምዝገባ ተደርጓል' : '🛎️ New Room Reservation Received',
        message: lang === 'am'
          ? `እንግዳ ${bookingForm.guestName} ክፍል ${roomNumber} አስይዘዋል (ሪፈረንስ: ${reference}, ድምር: $${roomPrice})`
          : `Guest ${bookingForm.guestName} booked Room ${roomNumber} (Ref: ${reference}, Total: $${roomPrice})`,
        targetRoles: ['Receptionist', 'Front Desk', 'Hotel Manager', 'Manager', 'Super Admin'],
        category: 'frontdesk',
        timestamp: Date.now(),
      };
      localStorage.setItem('golden_hotel_toast_broadcast', JSON.stringify(bookingNotifPayload));
      const existingNotifs = JSON.parse(localStorage.getItem('golden_hotel_notifications') || '[]');
      localStorage.setItem('golden_hotel_notifications', JSON.stringify([
        { ...bookingNotifPayload, read: false, createdAt: Date.now() },
        ...existingNotifs
      ].slice(0, 50)));
      window.dispatchEvent(new Event('storage'));
    }

    setIsBookingSubmitting(false);
    setBookingSuccess(reference);
  };

  const filteredMenuItems = publishedMenuItems.filter((item) => {
    if (activeMenuTab === 'all') return true;
    if (activeMenuTab === 'favorites') return !!favorites[item.id];
    if (activeMenuTab === 'foods' || activeMenuTab === 'food') {
      return item.category === 'food' || item.category === 'ethiopian';
    }
    if (activeMenuTab === 'drinks' || activeMenuTab === 'drink') {
      return (
        item.category === 'drink' ||
        item.id === '113' ||
        item.id === 'ethiopian-coffee-ceremony' ||
        (item.categoryLabelEn || '').toUpperCase().includes('DRINK') ||
        (item.categoryLabelEn || '').toUpperCase().includes('BEVERAGE') ||
        (item.categoryLabelEn || '').toUpperCase().includes('CELLAR')
      );
    }
    if (activeMenuTab === 'ethiopian') {
      return item.category === 'ethiopian' || (item.categoryLabelEn || '').toUpperCase().includes('ETHIOPIAN');
    }
    if (activeMenuTab === 'steaks') {
      return (
        (item.categoryLabelEn || '').toUpperCase().includes('STEAK') ||
        (item.categoryLabelEn || '').toUpperCase().includes('SEAFOOD') ||
        (item.categoryLabelEn || '').toUpperCase().includes('TIBS')
      );
    }
    if (activeMenuTab === 'finedining') {
      return (
        (item.categoryLabelEn || '').toUpperCase().includes('FINE') ||
        item.badge === 'Fine Dining' ||
        (item.categoryLabelEn || '').toUpperCase().includes('GOURMET')
      );
    }
    if (activeMenuTab === 'breakfast') {
      return (
        (item.categoryLabelEn || '').toUpperCase().includes('BREAKFAST') ||
        item.badge === 'Breakfast' ||
        (item.categoryLabelAm || '').includes('ቁርስ')
      );
    }
    if (activeMenuTab === 'cellar') {
      return (
        (item.categoryLabelEn || '').toUpperCase().includes('CELLAR') ||
        (item.categoryLabelEn || '').toUpperCase().includes('VINTAGE') ||
        item.category === 'drink'
      );
    }
    return true;
  });

  const singleRooms = publishedRooms.filter((r) =>
    r.categoryEn.toUpperCase().includes('SINGLE')
  );
  const doubleRooms = publishedRooms.filter((r) =>
    r.categoryEn.toUpperCase().includes('DOUBLE')
  );
  const suiteRooms = publishedRooms.filter(
    (r) =>
      !r.categoryEn.toUpperCase().includes('SINGLE') &&
      !r.categoryEn.toUpperCase().includes('DOUBLE')
  );

  const gourmetFoods = publishedMenuItems.filter((item) => item.category === 'food');
  const ethiopianHeritage = publishedMenuItems.filter((item) => item.category === 'ethiopian');
  const foodMenuItems = publishedMenuItems.filter(
    (item) => item.category === 'food' || item.category === 'ethiopian'
  );
  const drinkMenuItems = publishedMenuItems.filter(
    (item) =>
      item.category === 'drink' ||
      item.id === '113' ||
      item.id === 'ethiopian-coffee-ceremony' ||
      (item.categoryLabelEn || '').toUpperCase().includes('DRINK') ||
      (item.categoryLabelEn || '').toUpperCase().includes('BEVERAGE') ||
      (item.categoryLabelEn || '').toUpperCase().includes('CELLAR')
  );

  const renderMenuItemCard = (item: MenuItem, isCarousel = false) => {
    const qty = fbOrder[item.id] || 0;
    const isFav = favorites[item.id];

    // Per-item reviews (AliExpress-style inline)
    const itemNameKey = item.nameEn.toLowerCase();
    const itemReviews = customerReviews.filter(
      r => (r.category === 'Food' || r.category === 'Drink') &&
           r.item_name?.toLowerCase() === itemNameKey
    );
    const itemAvg = itemReviews.length
      ? itemReviews.reduce((s, r) => s + r.rating, 0) / itemReviews.length
      : 0;
    const itemCategory: 'Food' | 'Drink' = (
      item.category === 'drink' ||
      (item.categoryLabelEn || '').toUpperCase().includes('DRINK') ||
      (item.categoryLabelEn || '').toUpperCase().includes('BEVERAGE')
    ) ? 'Drink' : 'Food';

    return (
      <div
        key={item.id}
        onClick={() => {
          try {
            localStorage.setItem('golden_hotel_public_menu_cache', JSON.stringify(publishedMenuItems));
          } catch {}
          router.push(`/dining/${encodeURIComponent(item.id)}`);
        }}
        className={`bg-white border border-[#E5DDD5] rounded-2xl sm:rounded-[28px] overflow-hidden transition-all duration-300 flex flex-col group shadow-xs hover:shadow-xl cursor-pointer ${
          isCarousel ? 'w-[44vw] min-w-[155px] max-w-[180px] shrink-0 snap-start' : ''
        }`}
      >
        {/* Image Container matching Rooms Card */}
        <div className={`relative ${isCarousel ? 'h-28' : 'h-36 sm:h-72'} w-full overflow-hidden bg-[#F5F0E8]`}>
          <img
            src={item.image}
            alt={lang === 'am' ? item.nameAm : item.nameEn}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
            onError={(e) => {
              (e.target as HTMLImageElement).src =
                'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80';
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent" />

          {/* Top Left Tag: Badge */}
          <span className="absolute top-1.5 left-1.5 sm:top-3 sm:left-3 bg-white/95 backdrop-blur-md text-[#183B36] text-[7px] sm:text-[11px] font-semibold sm:font-bold px-1.5 sm:px-3 py-0.5 sm:py-1 rounded-full shadow-xs truncate max-w-[58%] leading-none">
            {translateTag(lang === 'am' ? (item.badgeAm || item.categoryLabelAm) : (item.badge || item.categoryLabelEn), lang)}
          </span>

          {/* Top Right: Favorite Button */}
          <div className="absolute top-1.5 right-1.5 sm:top-3 sm:right-3 flex items-center">
            <button
              onClick={(e) => {
                e.stopPropagation();
                toggleFavorite(item.id);
              }}
              className="w-5 h-5 sm:w-8 sm:h-8 rounded-full bg-white/90 backdrop-blur-md flex items-center justify-center text-[#183B36] hover:scale-110 transition-transform shadow-xs cursor-pointer"
              title="Save to Favorites"
            >
              <Heart className={`w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 ${isFav ? 'fill-rose-500 text-rose-500' : 'text-[#6B5E55]'}`} />
            </button>
          </div>

          {/* Bottom Right: Prep Time Chip */}
          <div className="absolute bottom-1.5 right-1.5 sm:bottom-3 sm:right-3 flex items-center gap-0.5 sm:gap-1 bg-[#183B36]/90 backdrop-blur-md text-[#D4AF37] px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded-full text-[7.5px] sm:text-xs font-bold shadow-md">
            <Clock3 className="w-2 sm:w-3 sm:h-3 h-2 text-[#D4AF37]" />
            <span>{lang === 'am' ? (item.prepTimeAm || '15 ደቂቃ') : (item.prepTime || '15m')}</span>
          </div>
        </div>

        {/* Card Body */}
        <div className="p-2 sm:p-7 flex-1 flex flex-col justify-between space-y-1.5 sm:space-y-5">
          <div className="space-y-1.5 sm:space-y-3">
            {/* Category & Title + Price Row */}
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-0.5 sm:gap-4">
              <div className="min-w-0">
                <p className="text-[8px] sm:text-[11px] font-bold uppercase tracking-wider text-[#A05C3B] truncate">
                  {lang === 'am' ? item.categoryLabelAm : item.categoryLabelEn}
                </p>
                <h3 className="font-serif font-bold text-[11px] sm:text-2xl text-[#183B36] leading-snug group-hover:text-[#A05C3B] transition line-clamp-1">
                  {getCleanItemName(item, lang)}
                </h3>
              </div>

              <div className="sm:text-right shrink-0">
                <p className="text-xs sm:text-2xl font-serif font-bold text-[#183B36]">
                  {lang === 'am' ? `${item.price} ብር` : `ETB ${item.price}`}
                </p>
                <p className="text-[8px] sm:text-[11px] text-[#8B7355] font-sans -mt-0.5 sm:-mt-1">
                  {lang === 'am' ? 'በእያንዳንዱ' : 'per order'}
                </p>
              </div>
            </div>

            {/* Description (desktop view) */}
            <p className="hidden sm:block text-xs text-[#6B5E55] leading-relaxed line-clamp-2">
              {getCleanDescription(item, lang)}
            </p>

            {/* Spec Badges Row */}
            <div className="flex items-center justify-between sm:justify-start gap-1 sm:gap-4 py-1 sm:py-2.5 border-y border-[#EDE8DF] text-[8px] sm:text-xs text-[#6B5E55]">
              <span className="font-medium flex items-center gap-0.5 sm:gap-1 truncate">
                <UtensilsCrossed className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 text-[#A05C3B] shrink-0" />
                {lang === 'am' ? '24 ሰዓት ማድረስ' : '24/7 Delivery'}
              </span>
              <span>•</span>
              <span className="font-medium flex items-center gap-0.5 sm:gap-1 truncate">
                <Sparkles className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 text-[#A05C3B] shrink-0" />
                {translateTag(lang === 'am' ? (item.badgeAm || 'ምርጥ') : (item.badge || 'Gourmet'), lang)}
              </span>
            </div>

            {/* Feature Pills */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {((lang === 'am' ? item.tagsAm : item.tagsEn) || []).slice(0, 3).map((tag, i) => (
                <span
                  key={i}
                  className="px-2 sm:px-3 py-0.5 sm:py-1 bg-[#F7F4EE] text-[#6B5E55] rounded-full text-[9px] sm:text-[11px] font-medium"
                >
                  {translateTag(tag, lang)}
                </span>
              ))}
            </div>
          </div>

          {/* Bottom Card Row: Rating & Action */}
          <div className="pt-1.5 sm:pt-2 border-t border-[#EDE8DF] flex items-center justify-between">
            <div className="flex items-center gap-1 text-[#183B36] text-[10px] sm:text-xs font-semibold">
              <Star className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 fill-amber-400 text-amber-400" />
              <span>{itemAvg > 0 ? itemAvg.toFixed(1) : '4.9'}</span>
            </div>
            <div>
            {qty === 0 ? (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  addToOrder(item.id);
                }}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1 sm:gap-2 px-2.5 sm:px-5 py-1 sm:py-2 rounded-full text-[9px] sm:text-xs font-bold border border-[#183B36] text-[#183B36] hover:bg-[#183B36] hover:text-white shadow-xs hover:scale-105 active:scale-95 transition-all cursor-pointer"
              >
                <Plus className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5" />
                <span>{lang === 'am' ? 'ወደ ትዕዛዝ' : 'Add to Order'}</span>
              </button>
            ) : (
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full sm:w-auto inline-flex items-center justify-between sm:justify-center gap-1.5 sm:gap-3 bg-[#183B36] text-white px-2 sm:px-4 py-1 sm:py-2 rounded-full shadow-xs"
              >
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    updateOrderQty(item.id, -1);
                  }}
                  className="w-4 h-4 sm:w-5 sm:h-5 rounded-full hover:bg-white/20 flex items-center justify-center text-xs transition cursor-pointer"
                >
                  <Minus className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                </button>
                <span className="text-[10px] sm:text-xs font-bold px-0.5 sm:px-1">{qty}</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    updateOrderQty(item.id, 1);
                  }}
                  className="w-4 h-4 sm:w-5 sm:h-5 rounded-full hover:bg-white/20 flex items-center justify-center text-xs transition cursor-pointer"
                >
                  <Plus className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                </button>
              </div>
            )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderRoomCard = (room: Room, isCarousel = false) => {
    const roomNum = room.id.replace('room-', '');
    const roomStatus = room.badge?.en || (occupiedRoomNumbers.has(roomNum) ? 'Occupied' : 'Available');
    const isCleaning = roomStatus === 'Cleaning';
    const isOccupied = roomStatus === 'Occupied' || occupiedRoomNumbers.has(roomNum);
    const isUnavailable = isOccupied || isCleaning || (roomStatus !== 'Available' && roomStatus !== 'Guest favorite');
    const isFav = Boolean(favorites[room.id]);

    // Per-room reviews (AliExpress-style inline)
    const roomNameKey = room.nameEn.toLowerCase();
    const roomReviews = customerReviews.filter(
      r => r.category === 'Room' && r.item_name?.toLowerCase() === roomNameKey
    );
    const roomAvg = roomReviews.length
      ? roomReviews.reduce((s, r) => s + r.rating, 0) / roomReviews.length
      : 0;

    return (
      <div
        key={room.id}
        onClick={() => {
          try {
            localStorage.setItem('golden_hotel_public_rooms_cache', JSON.stringify(publishedRooms));
          } catch {}
          router.push(`/rooms/${encodeURIComponent(room.id)}`);
        }}
        className={`bg-white border border-[#E5DDD5] rounded-2xl sm:rounded-[28px] overflow-hidden transition-all duration-300 flex flex-col group shadow-xs hover:shadow-xl cursor-pointer ${
          isCarousel ? 'w-[48vw] min-w-[165px] max-w-[195px] shrink-0 snap-start' : ''
        } ${isUnavailable ? 'opacity-85' : ''}`}
      >
        {/* Image Container with pill tags & ratings */}
        <div className={`relative ${isCarousel ? 'h-30' : 'h-36 sm:h-72'} w-full overflow-hidden bg-[#F5F0E8]`}>
          <img
            src={room.image}
            alt={lang === 'am' ? room.nameAm : room.nameEn}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
            onError={(e) => {
              (e.target as HTMLImageElement).src =
                'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=800&q=80';
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent" />

          {/* Top Left Tag: Room Number / Badge */}
          <span className="absolute top-1.5 left-1.5 sm:top-3 sm:left-3 bg-white/95 backdrop-blur-md text-[#183B36] text-[7.5px] sm:text-[11px] font-semibold sm:font-bold px-1.5 sm:px-3 py-0.5 sm:py-1 rounded-full shadow-xs truncate max-w-[55%] leading-none">
            {lang === 'am' ? room.nameAm.replace('ክፍል ', '') : room.nameEn.replace(' Room ', ' ')}
          </span>

          {/* Top Right: Status Badge & Favorite Heart */}
          <div className="absolute top-1.5 right-1.5 sm:top-3 sm:right-3 flex items-center gap-1.5">
            <span
              className={`text-[7.5px] sm:text-[10px] font-semibold px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full shadow-xs leading-none ${
                isCleaning
                  ? 'bg-amber-500 text-white animate-pulse'
                  : isOccupied
                  ? 'bg-rose-600 text-white'
                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              }`}
            >
              {isCleaning
                ? (lang === 'am' ? 'በጽዳት' : 'Cleaning')
                : isOccupied
                ? (lang === 'am' ? 'ተይዟል' : 'Occupied')
                : (lang === 'am' ? 'ክፍት' : 'Available')}
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleFavorite(room.id);
              }}
              aria-label="Favorite room"
              className="w-5 h-5 sm:w-8 sm:h-8 rounded-full bg-white/90 backdrop-blur-md flex items-center justify-center text-[#183B36] hover:scale-110 transition-transform shadow-xs cursor-pointer"
            >
              <Heart className={`w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 ${isFav ? 'fill-rose-500 text-rose-500' : 'text-[#6B5E55]'}`} />
            </button>
          </div>

          {/* Bottom Right: Rating Chip */}
          <div className="absolute bottom-1.5 right-1.5 sm:bottom-3 sm:right-3 flex items-center gap-1 bg-[#183B36]/90 backdrop-blur-md text-[#D4AF37] px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded-full text-[8.5px] sm:text-xs font-bold shadow-md">
            <Star className="w-2 sm:w-3 sm:h-3 h-2 fill-[#D4AF37]" />
            <span>{room.rating || 4.9}</span>
          </div>
        </div>

        {/* Card Body */}
        <div className="p-2.5 sm:p-7 flex-1 flex flex-col justify-between space-y-1.5 sm:space-y-5">
          <div className="space-y-1.5 sm:space-y-3">
            {/* Category & Title + Price Row */}
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-0.5 sm:gap-4">
              <div className="min-w-0">
                <p className="text-[8px] sm:text-[11px] font-bold uppercase tracking-wider text-[#A05C3B] truncate">
                  {lang === 'am' ? room.categoryAm : room.categoryEn}
                </p>
                <h3 className="font-serif font-bold text-[11px] sm:text-2xl text-[#183B36] leading-snug group-hover:text-[#A05C3B] transition mt-0.5 line-clamp-1">
                  {lang === 'am' ? room.nameAm : room.nameEn}
                </h3>
              </div>

              <div className="sm:text-right shrink-0">
                <p className="text-xs sm:text-2xl font-serif font-bold text-[#183B36]">
                  ETB {room.price.toLocaleString()}
                </p>
                <p className="text-[8px] sm:text-[11px] text-[#8B7355] font-sans -mt-0.5 sm:-mt-1">
                  {t('perNight')}
                </p>
              </div>
            </div>

            {/* Description (desktop view) */}
            <p className="hidden sm:block text-xs text-[#6B5E55] leading-relaxed line-clamp-2">
              {lang === 'am' ? room.descriptionAm : room.descriptionEn}
            </p>

            {/* Spec Badges Row */}
            <div className="flex items-center justify-between sm:justify-start gap-1 sm:gap-4 py-1 sm:py-2.5 border-y border-[#EDE8DF] text-[8px] sm:text-xs text-[#6B5E55]">
              <span className="font-medium truncate">
                {lang === 'am' ? room.sizeAm : room.sizeEn}
              </span>
              <span>•</span>
              <span className="font-medium flex items-center gap-0.5 sm:gap-1 truncate">
                <BedDouble className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 text-[#A05C3B] shrink-0" />
                {lang === 'am' ? (room.capacityAm.includes('1') ? '1 አልጋ' : '2 አልጋ') : (room.capacityEn.includes('1') ? '1 bed' : '2 beds')}
              </span>
              <span className="hidden sm:inline">•</span>
              <span className="hidden sm:inline font-medium truncate">
                {lang === 'am' ? room.capacityAm : room.capacityEn}
              </span>
            </div>

            {/* Feature Pills (desktop only) */}
            <div className="hidden sm:flex flex-wrap gap-1.5 pt-1">
              {((lang === 'am' ? room.amenitiesAm : room.amenitiesEn) || []).slice(0, 2).map((am, i) => (
                <span
                  key={i}
                  className="px-3 py-1 bg-[#F7F4EE] text-[#6B5E55] rounded-full text-[11px] font-medium"
                >
                  {am}
                </span>
              ))}
            </div>
          </div>

          {/* Bottom Card Row: Rating & Action */}
          <div className="pt-1.5 sm:pt-2 border-t border-[#EDE8DF] flex items-center justify-between">
            <div className="flex items-center gap-1 text-[#183B36] text-[10px] sm:text-xs font-semibold">
              <Star className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 fill-amber-400 text-amber-400" />
              <span>{roomAvg > 0 ? roomAvg.toFixed(1) : (room.rating || 4.9)}</span>
            </div>
            <button
              disabled={isUnavailable}
              onClick={() => {
                if (isUnavailable) return;
                setBookingForm((prev) => ({ ...prev, roomType: room.id }));
                setBookingSuccess(null);
                setIsBookingModalOpen(true);
              }}
              className={`w-full sm:w-auto inline-flex items-center justify-center gap-1 sm:gap-2 px-2.5 sm:px-5 py-1 sm:py-2 rounded-full text-[9px] sm:text-xs font-bold transition-all ${
                isUnavailable
                  ? 'bg-[#EDE8DF] text-[#8B7355] border border-[#E5DDD5] cursor-not-allowed'
                  : 'border border-[#183B36] text-[#183B36] hover:bg-[#183B36] hover:text-white shadow-xs hover:scale-105 active:scale-95 cursor-pointer'
              }`}
            >
              <span>
                {isCleaning
                  ? (lang === 'am' ? 'በጽዳት ላይ' : 'Cleaning')
                  : isOccupied
                  ? (lang === 'am' ? 'ተይዟል' : 'Occupied')
                  : isUnavailable
                  ? (lang === 'am' ? 'አይገኝም' : 'Unavailable')
                  : (lang === 'am' ? 'ይያዙ' : 'Reserve')}
              </span>
              <ChevronRight className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#EDE8DF] text-[#1A1512] font-sans selection:bg-[#D4AF37]/30">
      
      {/* 1. TOP AURELIA-STYLE NAVIGATION BAR */}
      <header className={`sticky top-0 z-50 border-b border-[#E5DDD5] px-3.5 sm:px-6 lg:px-16 py-3 sm:py-4 transition-shadow duration-300 bg-[#EDE8DF] ${isScrolled ? 'shadow-md' : ''}`}>
        <div
          className="absolute bottom-0 left-0 h-[2px] bg-gradient-to-r from-[#A05C3B] via-[#D4AF37] to-[#183B36] transition-all duration-150 ease-out"
          style={{ width: `${scrollProgress}%` }}
        />
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 sm:gap-4">
          
          {/* Logo / Brand Monogram */}
          <Link href="/" className="flex items-center gap-2 sm:gap-3 group shrink-0">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full border border-[#183B36] text-[#183B36] flex items-center justify-center font-serif font-bold text-xs sm:text-base shadow-xs group-hover:bg-[#183B36] group-hover:text-white transition-all shrink-0">
              GH
            </div>
            <div>
              <span className="text-sm sm:text-xl font-serif font-bold tracking-wider text-[#183B36] whitespace-nowrap">
                {lang === 'am' ? 'ወርቃማው ሆቴል' : 'GOLDEN HOTEL'}
              </span>
            </div>
          </Link>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-5 lg:gap-7 text-xs uppercase tracking-widest font-semibold text-[#6B5E55]">
            <a href="#rooms" className="hover:text-[#183B36] transition-colors">{t('navRooms')}</a>
            <a href="#dining" className="hover:text-[#183B36] transition-colors">{t('navDining')}</a>
            <a href="#experience" className="hover:text-[#183B36] transition-colors">Experience</a>
            <a href="#contact" className="hover:text-[#183B36] transition-colors">Contact</a>
            <Link href="/careers" className="hover:text-[#183B36] transition-colors">{t('navCareers')}</Link>
          </nav>

          {/* Actions: Language & Book Your Stay Pill & Mobile Hamburger */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Language Selector */}
            <div className="flex items-center bg-white border border-[#E5DDD5] rounded-full p-0.5 text-xs font-semibold shadow-xs shrink-0">
              <button
                onClick={() => setLanguage('en')}
                className={`px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-xs transition-all ${
                  lang === 'en'
                    ? 'bg-[#183B36] text-white font-bold shadow-xs'
                    : 'text-[#6B5E55] hover:text-[#183B36]'
                }`}
              >
                EN
              </button>
              <button
                onClick={() => setLanguage('am')}
                className={`px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-xs transition-all ${
                  lang === 'am'
                    ? 'bg-[#183B36] text-white font-bold shadow-xs'
                    : 'text-[#6B5E55] hover:text-[#183B36]'
                }`}
              >
                አማ
              </button>
            </div>

            {/* Track Booking Button */}
            <button
              type="button"
              onClick={() => openGuestPass()}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold bg-white border border-[#E5DDD5] text-[#183B36] hover:bg-[#FAF8F5] transition-all shadow-xs cursor-pointer"
              title={lang === 'am' ? 'የቦታ ማስያዣ ማረጋገጫና QR ማለፊያ' : 'Track Booking & View Digital Pass'}
            >
              <QrCode className="w-3.5 h-3.5 text-[#A05C3B]" />
              <span>{lang === 'am' ? 'ቦታ ማስያዣ ይከታተሉ' : 'Track Booking'}</span>
            </button>

            {/* AliExpress-Style Account (Sign In / Register) */}
            <div className="relative hidden md:block">
              {isSignedInAccount && authUser ? (
                <>
                  <button
                    type="button"
                    onClick={() => setIsAccountMenuOpen((o) => !o)}
                    className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#E5DDD5] hover:border-[#A05C3B] text-xs font-bold text-[#183B36] transition shadow-xs cursor-pointer"
                  >
                    <span className="w-6 h-6 rounded-full bg-[#183B36] text-[#D4AF37] flex items-center justify-center text-[10px] font-bold">
                      {(authUser.full_name || 'G').trim().charAt(0).toUpperCase()}
                    </span>
                    <span className="max-w-[100px] truncate">
                      {lang === 'am' ? 'ሰላም፣ ' : 'Hi, '}
                      {(authUser.full_name || 'Guest').split(' ')[0]}
                    </span>
                  </button>

                  {isAccountMenuOpen && (
                    <div className="absolute right-0 mt-2 w-60 bg-white border border-[#E5DDD5] rounded-2xl shadow-xl p-3 space-y-2 z-50">
                      <div className="px-2 py-1.5 border-b border-[#EDE8DF]">
                        <p className="text-xs font-bold text-[#183B36] truncate">{authUser.full_name}</p>
                        <p className="text-[11px] text-[#8B7355] truncate">{authUser.email}</p>
                      </div>
                      <div className="px-2 py-1 text-xs text-[#6B5E55] flex items-center justify-between">
                        <span>{lang === 'am' ? 'ተወዳጆች' : 'Saved Favorites'}</span>
                        <span className="font-bold text-[#183B36]">
                          {Object.values(favorites).filter(Boolean).length}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setIsAccountMenuOpen(false);
                          openGuestPass();
                        }}
                        className="w-full text-left px-2 py-1.5 rounded-xl text-xs font-semibold text-[#183B36] hover:bg-[#FAF8F5] transition cursor-pointer"
                      >
                        {lang === 'am' ? 'የእኔ ቦታ ማስያዣዎች' : 'My Bookings & QR Pass'}
                      </button>
                      {paidReceipts.length > 0 && (
                        <div className="px-2 py-1.5 border-t border-[#EDE8DF] space-y-1.5">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#8B7355]">
                            {lang === 'am' ? 'የተከፈሉ ደረሰኞች' : 'Paid Receipts'}
                          </p>
                          <div className="space-y-1 max-h-32 overflow-y-auto">
                            {paidReceipts.slice(0, 3).map((rec) => (
                              <button
                                key={rec.reference}
                                type="button"
                                onClick={() => {
                                  downloadOfficialReceipt(rec);
                                  setIsAccountMenuOpen(false);
                                }}
                                className="w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-[#FAF8F5] hover:bg-emerald-50 text-[11px] font-semibold text-[#183B36] transition cursor-pointer"
                              >
                                <span className="truncate">{rec.reference}</span>
                                <span className="inline-flex items-center gap-1 text-emerald-700 font-bold shrink-0">
                                  <Download className="w-3 h-3" />
                                  {rec.total} {rec.currency || 'ETB'}
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          authLogout();
                          setIsSignedInAccount(false);
                          setIsAccountMenuOpen(false);
                        }}
                        className="w-full flex items-center gap-1.5 px-2 py-1.5 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>{lang === 'am' ? 'ውጣ (Sign Out)' : 'Sign Out'}</span>
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <div className="inline-flex items-center bg-white border border-[#E5DDD5] rounded-full p-0.5 shadow-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setGuestAuthTab('signin');
                      setGuestAuthReason({});
                      setGuestAuthOpen(true);
                    }}
                    className="px-3 py-1.5 rounded-full text-xs font-semibold text-[#183B36] hover:bg-[#FAF8F5] transition cursor-pointer"
                  >
                    {lang === 'am' ? 'ግባ' : 'Sign In'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setGuestAuthTab('signup');
                      setGuestAuthReason({});
                      setGuestAuthOpen(true);
                    }}
                    className="px-3 py-1.5 rounded-full text-xs font-bold bg-[#183B36] text-white hover:bg-[#122B28] transition cursor-pointer"
                  >
                    {lang === 'am' ? 'ተመዝገብ' : 'Register'}
                  </button>
                </div>
              )}
            </div>

            {/* Staff / Manager Login (Large screens only; on mobile it is in the menu drawer) */}
            <Link
              href="/login"
              className="hidden lg:inline-flex items-center gap-1 px-3.5 py-2 rounded-full text-xs font-medium text-[#6B5E55] hover:text-[#183B36] transition-colors"
            >
              <Building className="w-3.5 h-3.5 text-[#8B7355]" />
              <span>{t('navStaffLogin')}</span>
            </Link>

            {/* Book Your Stay Pill Button (Visible on md+ screens; on mobile it is in the menu drawer) */}
            <button
              onClick={() => {
                setBookingSuccess(null);
                setIsBookingModalOpen(true);
              }}
              className="hidden md:inline-flex px-4 py-2 rounded-full text-xs font-bold border border-[#183B36] text-[#183B36] hover:bg-[#183B36] hover:text-white transition-all shadow-xs hover:scale-105 active:scale-95 whitespace-nowrap cursor-pointer"
            >
              {lang === 'am' ? 'ክፍል ይያዙ' : 'Book your stay'}
            </button>

            {/* Mobile Hamburger Toggle Button */}
            <button
              type="button"
              onClick={() => setIsMobileNavOpen(!isMobileNavOpen)}
              className="md:hidden p-2 rounded-full bg-white border border-[#E5DDD5] text-[#183B36] hover:bg-[#FAF8F5] shadow-xs transition active:scale-95 cursor-pointer flex items-center justify-center shrink-0"
              aria-label="Toggle Navigation Menu"
            >
              {isMobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>

          </div>
        </div>

        {/* Mobile Navigation Dropdown Menu */}
        {isMobileNavOpen && (
          <div className="md:hidden border-t border-[#E5DDD5] bg-[#F7F4EE] -mx-3.5 sm:-mx-6 px-4 py-4 mt-3 space-y-3.5 shadow-xl animate-in slide-in-from-top-2 duration-200">
            {/* Primary Action Button: Book Your Stay */}
            <button
              onClick={() => {
                setIsMobileNavOpen(false);
                setBookingSuccess(null);
                setIsBookingModalOpen(true);
              }}
              className="w-full py-3 px-4 rounded-2xl bg-[#183B36] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md hover:bg-[#122B28] active:scale-98 transition cursor-pointer"
            >
              <Calendar className="w-4 h-4 text-[#D4AF37]" />
              <span>{lang === 'am' ? 'ክፍል ይያዙ' : 'Book Your Stay'}</span>
            </button>

            <nav className="flex flex-col space-y-1 text-xs uppercase tracking-wider font-semibold text-[#6B5E55]">
              <a
                href="#rooms"
                onClick={() => setIsMobileNavOpen(false)}
                className="px-3 py-2.5 rounded-xl hover:bg-white hover:text-[#183B36] transition flex items-center justify-between"
              >
                <span>{t('navRooms')}</span>
                <ChevronRight className="w-4 h-4 text-[#8B7355]" />
              </a>
              <a
                href="#experience"
                onClick={() => setIsMobileNavOpen(false)}
                className="px-3 py-2.5 rounded-xl hover:bg-white hover:text-[#183B36] transition flex items-center justify-between"
              >
                <span>Experience</span>
                <ChevronRight className="w-4 h-4 text-[#8B7355]" />
              </a>
              <a
                href="#dining"
                onClick={() => setIsMobileNavOpen(false)}
                className="px-3 py-2.5 rounded-xl hover:bg-white hover:text-[#183B36] transition flex items-center justify-between"
              >
                <span>{t('navDining')}</span>
                <ChevronRight className="w-4 h-4 text-[#8B7355]" />
              </a>
              <a
                href="#contact"
                onClick={() => setIsMobileNavOpen(false)}
                className="px-3 py-2.5 rounded-xl hover:bg-white hover:text-[#183B36] transition flex items-center justify-between"
              >
                <span>Contact</span>
                <ChevronRight className="w-4 h-4 text-[#8B7355]" />
              </a>
              <Link
                href="/careers"
                onClick={() => setIsMobileNavOpen(false)}
                className="px-3 py-2.5 rounded-xl hover:bg-white hover:text-[#183B36] transition flex items-center justify-between"
              >
                <span>{t('navCareers')}</span>
                <ChevronRight className="w-4 h-4 text-[#8B7355]" />
              </Link>
            </nav>

            <div className="pt-2.5 border-t border-[#E5DDD5] flex flex-col gap-2">
              <button
                onClick={() => {
                  setIsMobileNavOpen(false);
                  openGuestPass();
                }}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-[#FAF8F5] border border-[#E5DDD5] text-[#183B36] shadow-xs active:scale-98 transition cursor-pointer"
              >
                <QrCode className="w-4 h-4 text-[#A05C3B]" />
                <span>{lang === 'am' ? 'ቦታ ማስያዣ ይከታተሉ (QR ማለፊያ)' : 'Track Booking & QR Pass'}</span>
              </button>

              {isSignedInAccount && authUser ? (
                <div className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-white border border-[#E5DDD5]">
                  <div className="flex items-center gap-2 min-w-0">
                    <User className="w-4 h-4 text-[#A05C3B] shrink-0" />
                    <span className="text-xs font-bold text-[#183B36] truncate">{authUser.full_name}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      authLogout();
                      setIsSignedInAccount(false);
                      setIsMobileNavOpen(false);
                    }}
                    className="text-xs font-bold text-rose-600 cursor-pointer"
                  >
                    {lang === 'am' ? 'ውጣ' : 'Sign Out'}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileNavOpen(false);
                      setGuestAuthTab('signin');
                      setGuestAuthReason({});
                      setGuestAuthOpen(true);
                    }}
                    className="py-2.5 rounded-xl text-xs font-bold bg-white border border-[#E5DDD5] text-[#183B36] cursor-pointer"
                  >
                    {lang === 'am' ? 'ግባ (Sign In)' : 'Sign In'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileNavOpen(false);
                      setGuestAuthTab('signup');
                      setGuestAuthReason({});
                      setGuestAuthOpen(true);
                    }}
                    className="py-2.5 rounded-xl text-xs font-bold bg-[#183B36] text-white cursor-pointer"
                  >
                    {lang === 'am' ? 'ተመዝገብ (Register)' : 'Register'}
                  </button>
                </div>
              )}

              <Link
                href="/login"
                onClick={() => setIsMobileNavOpen(false)}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-[#FAF8F5] border border-[#E5DDD5] text-[#183B36] hover:bg-[#183B36] hover:text-white shadow-xs active:scale-98 transition"
              >
                <Building className="w-4 h-4 text-[#8B7355]" />
                <span>{t('navStaffLogin')}</span>
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* 2. LUXURY HERO BANNER */}
      <section id="hero" className="relative pt-8 sm:pt-12 pb-14 sm:pb-20 px-4 sm:px-6 lg:px-16 overflow-hidden">
        <div className="max-w-7xl mx-auto">
          
          {/* Main Hero Header */}
          <div className="text-center max-w-4xl mx-auto space-y-3 sm:space-y-4 mb-8 sm:mb-12">
            <div className="animate-hero-up inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white border border-[#E5DDD5] text-[#8B6914] text-[11px] sm:text-xs font-semibold shadow-xs" style={{ animationDelay: '40ms' }}>
              <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
              {lang === 'am' ? 'ባለ 5 ኮከብ ቅንጦትና ባህላዊ መስተንግዶ' : 'A Sanctuary of Refined Luxury & Heritage'}
            </div>

            <h1 className="animate-hero-up text-2xl sm:text-4xl md:text-6xl lg:text-7xl font-serif font-bold text-[#183B36] leading-[1.2] sm:leading-[1.15] tracking-tight px-1" style={{ animationDelay: '130ms' }}>
              {lang === 'am' ? (
                <span>ወደ ንጉሣዊው <span className="italic text-[#A05C3B]">ወርቃማው ሆቴል</span> እንኳን ደህና መጡ</span>
              ) : (
                <span>Experience Timeless Elegance at <span className="italic text-[#A05C3B]">Golden Hotel</span></span>
              )}
            </h1>

            <p className="animate-hero-up text-xs sm:text-base md:text-lg text-[#6B5E55] max-w-2xl mx-auto font-light leading-relaxed px-1" style={{ animationDelay: '220ms' }}>
              {t('heroSubtitle')}
            </p>
          </div>

          {/* Aurelia-Style Search Widget Bar */}
          <div className="animate-hero-up max-w-5xl mx-auto bg-white border border-[#E5DDD5] rounded-2xl sm:rounded-3xl p-3 sm:p-5 shadow-sm mb-8 sm:mb-12" style={{ animationDelay: '300ms' }}>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
              
              {/* Check-In */}
              <div className="p-2.5 bg-[#FAF8F5] border border-[#E5DDD5] rounded-2xl">
                <label className="block text-[11px] font-bold text-[#8B7355] uppercase tracking-wider mb-0.5 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#A05C3B]" />
                  {t('checkIn')}
                </label>
                <input
                  type="date"
                  value={bookingForm.checkInDate}
                  min={getTodayDateString(0)}
                  onChange={(e) => handleCheckInDateChange(e.target.value)}
                  className="w-full bg-transparent text-xs font-semibold text-[#183B36] focus:outline-none cursor-pointer"
                />
              </div>

              {/* Check-Out */}
              <div className="p-2.5 bg-[#FAF8F5] border border-[#E5DDD5] rounded-2xl">
                <label className="block text-[11px] font-bold text-[#8B7355] uppercase tracking-wider mb-0.5 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#A05C3B]" />
                  {t('checkOut')}
                </label>
                <input
                  type="date"
                  value={bookingForm.checkOutDate}
                  min={bookingForm.checkInDate || getTodayDateString(0)}
                  onChange={(e) => handleCheckOutDateChange(e.target.value)}
                  className="w-full bg-transparent text-xs font-semibold text-[#183B36] focus:outline-none cursor-pointer"
                />
              </div>

              {/* Guests */}
              <div className="p-2.5 bg-[#FAF8F5] border border-[#E5DDD5] rounded-2xl">
                <label className="block text-[11px] font-bold text-[#8B7355] uppercase tracking-wider mb-0.5 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[#A05C3B]" />
                  {t('guests')}
                </label>
                <select
                  value={bookingForm.guestsCount}
                  onChange={(e) => setBookingForm((prev) => ({ ...prev, guestsCount: e.target.value }))}
                  className="w-full bg-transparent text-xs font-semibold text-[#183B36] focus:outline-none cursor-pointer"
                >
                  <option value="1">{t('guestCount1')}</option>
                  <option value="2">{t('guestCount2')}</option>
                  <option value="3">{t('guestCount3')}</option>
                  <option value="4">{t('guestCount4')}</option>
                </select>
              </div>

              {/* Action Button */}
              <div className="flex items-center">
                <button
                  onClick={() => {
                    setBookingSuccess(null);
                    setIsBookingModalOpen(true);
                  }}
                  className="w-full h-full min-h-[46px] bg-[#183B36] hover:bg-[#122B28] text-white font-bold rounded-2xl text-xs flex items-center justify-center gap-2 shadow-sm transition-all hover:scale-[1.02] active:scale-[0.98]"
                >
                  <Search className="w-4 h-4 text-[#D4AF37]" />
                  {t('searchRooms')}
                </button>
              </div>

            </div>
          </div>

        </div>
      </section>

      {/* 3. AURELIA-STYLE ROOMS & SUITES SECTION */}
      <section id="rooms" className="py-12 sm:py-20 px-3.5 sm:px-6 lg:px-16 bg-[#EDE8DF] border-t border-[#E5DDD5]">
        <div className="max-w-7xl mx-auto">
          
          {/* Section Header */}
          <ScrollReveal variant="fade-up">
          <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-16 space-y-2 sm:space-y-3">
            <p className="text-[11px] sm:text-xs font-bold uppercase tracking-widest text-[#A05C3B]">
              {t('accommodations')}
            </p>
            <h2 className="text-2xl sm:text-5xl font-serif font-bold text-[#183B36]">
              {t('roomsTitle')}
            </h2>
            <p className="text-xs sm:text-sm text-[#6B5E55] leading-relaxed px-2">
              {t('roomsSubtitle')}
            </p>
          </div>
          </ScrollReveal>

          {/* Mobile View: 3 Horizontal Rows for Rooms (Single, Double, VIP Suites) */}
          <div className="block sm:hidden space-y-7">
            {/* Row 1: Single Rooms */}
            {singleRooms.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#A05C3B] shrink-0"></span>
                    <h3 className="font-serif font-bold text-sm text-[#183B36] tracking-wide">
                      {lang === 'am' ? 'ነጠላ ክፍሎች (Single Rooms)' : 'Single Rooms'}
                    </h3>
                    <span className="text-[10px] font-bold bg-[#A05C3B]/10 text-[#A05C3B] px-2 py-0.5 rounded-full">
                      {singleRooms.length}
                    </span>
                  </div>
                  <span className="text-[10px] text-[#8B7355] flex items-center gap-1 font-semibold">
                    {lang === 'am' ? 'በጎን ይጎትቱ' : 'Swipe'} &rarr;
                  </span>
                </div>
                <div className="flex overflow-x-auto pb-3 pt-1 gap-3 snap-x snap-mandatory -mx-4 px-4 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                  {singleRooms.map((room) => renderRoomCard(room, true))}
                </div>
              </div>
            )}

            {/* Row 2: Double Rooms */}
            {doubleRooms.length > 0 && (
              <div className="space-y-3 pt-1">
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#183B36] shrink-0"></span>
                    <h3 className="font-serif font-bold text-sm text-[#183B36] tracking-wide">
                      {lang === 'am' ? 'ድርብ ክፍሎች (Double Rooms)' : 'Double Rooms'}
                    </h3>
                    <span className="text-[10px] font-bold bg-[#183B36]/10 text-[#183B36] px-2 py-0.5 rounded-full">
                      {doubleRooms.length}
                    </span>
                  </div>
                  <span className="text-[10px] text-[#8B7355] flex items-center gap-1 font-semibold">
                    {lang === 'am' ? 'በጎን ይጎትቱ' : 'Swipe'} &rarr;
                  </span>
                </div>
                <div className="flex overflow-x-auto pb-3 pt-1 gap-3 snap-x snap-mandatory -mx-4 px-4 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                  {doubleRooms.map((room) => renderRoomCard(room, true))}
                </div>
              </div>
            )}

            {/* Row 3: Luxury VIP Suites & Penthouses */}
            {suiteRooms.length > 0 && (
              <div className="space-y-3 pt-1">
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#D4AF37] shrink-0"></span>
                    <h3 className="font-serif font-bold text-sm text-[#183B36] tracking-wide">
                      {lang === 'am' ? 'የቅንጦት ቪአይፒ ስዊቶች (VIP Suites)' : 'VIP Suites & Penthouses'}
                    </h3>
                    <span className="text-[10px] font-bold bg-[#D4AF37]/20 text-[#8B6914] px-2 py-0.5 rounded-full">
                      {suiteRooms.length}
                    </span>
                  </div>
                  <span className="text-[10px] text-[#8B7355] flex items-center gap-1 font-semibold">
                    {lang === 'am' ? 'በጎን ይጎትቱ' : 'Swipe'} &rarr;
                  </span>
                </div>
                <div className="flex overflow-x-auto pb-3 pt-1 gap-3 snap-x snap-mandatory -mx-4 px-4 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                  {suiteRooms.map((room) => renderRoomCard(room, true))}
                </div>
              </div>
            )}
          </div>

          {/* Desktop View: Standard 3-column Grid */}
          <div className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {publishedRooms.map((room, idx) => (
              <ScrollReveal key={room.id} variant="fade-up" delay={Math.min(idx * 45, 160)}>
                {renderRoomCard(room, false)}
              </ScrollReveal>
            ))}
          </div>

        </div>
      </section>

      {/* 4. CULINARY & BEVERAGE SHOWCASE (FOODS & DRINKS) */}
      <section id="dining" className="py-12 sm:py-20 px-3.5 sm:px-6 lg:px-16 bg-[#F7F4EE] border-t border-[#E5DDD5]">
        <div className="max-w-7xl mx-auto space-y-8 sm:space-y-10">

          {/* Header */}
          <ScrollReveal variant="fade-up">
          <div className="text-center max-w-3xl mx-auto space-y-2 sm:space-y-3">
            <p className="text-[11px] sm:text-xs font-bold uppercase tracking-widest text-[#A05C3B]">
              {t('fineDiningCategory')}
            </p>
            <h2 className="text-2xl sm:text-5xl font-serif font-bold text-[#183B36]">
              {t('diningTitle')}
            </h2>
            <p className="text-xs sm:text-sm text-[#6B5E55] leading-relaxed px-2">
              {t('diningSubtitle')}
            </p>
          </div>
          </ScrollReveal>

          {/* Filter Tabs matching Categories */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
            {[
              { id: 'all', label: lang === 'am' ? 'ሁሉም' : 'All Items' },
              { id: 'foods', label: lang === 'am' ? 'ምግቦች' : 'Gourmet Foods' },
              { id: 'drinks', label: lang === 'am' ? 'መጠጦች' : 'Craft Drinks' },
              { id: 'ethiopian', label: lang === 'am' ? 'የሀበሻ ባህላዊ' : 'Ethiopian Heritage' },
              { id: 'favorites', label: lang === 'am' ? `❤️ ተወዳጆች (${Object.values(favorites).filter(Boolean).length})` : `❤️ Favorites (${Object.values(favorites).filter(Boolean).length})` },
              { id: 'steaks', label: lang === 'am' ? 'ስቴክ እና ዓሳ' : 'Steaks & Seafood' },
              { id: 'finedining', label: lang === 'am' ? 'የቅንጦት ምግቦች' : 'Fine Dining' },
              { id: 'breakfast', label: lang === 'am' ? 'ቁርስ' : 'Breakfast' },
              { id: 'cellar', label: lang === 'am' ? 'የወይን ማከማቻ' : 'Vintage Cellar' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveMenuTab(tab.id as any)}
                className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-[11px] sm:text-xs font-semibold transition-all border ${
                  activeMenuTab === tab.id
                    ? 'bg-[#183B36] text-white border-[#183B36] shadow-xs font-bold'
                    : 'bg-white border-[#E5DDD5] text-[#6B5E55] hover:border-[#8B7355] hover:text-[#183B36]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Mobile View: Horizontal Scroll (begone scroll) for Food & Drinks */}
          <div className="block sm:hidden space-y-7">
            {activeMenuTab === 'all' ? (
              <>
                {/* Row 1: Gourmet Foods */}
                {gourmetFoods.length > 0 && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between px-1">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#A05C3B] shrink-0"></span>
                        <h3 className="font-serif font-bold text-sm text-[#183B36] tracking-wide">
                          {lang === 'am' ? 'ምርጥ ምግቦች' : 'Gourmet Foods'}
                        </h3>
                        <span className="text-[10px] font-bold bg-[#A05C3B]/10 text-[#A05C3B] px-2 py-0.5 rounded-full">
                          {gourmetFoods.length}
                        </span>
                      </div>
                      <span className="text-[10px] text-[#8B7355] flex items-center gap-1 font-semibold">
                        {lang === 'am' ? 'በጎን ይጎትቱ' : 'Swipe'} &rarr;
                      </span>
                    </div>
                    <div className="flex overflow-x-auto pb-3 pt-1 gap-3 snap-x snap-mandatory -mx-4 px-4 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                      {gourmetFoods.map((item) => renderMenuItemCard(item, true))}
                    </div>
                  </div>
                )}

                {/* Row 2: Ethiopian Heritage */}
                {ethiopianHeritage.length > 0 && (
                  <div className="space-y-3 pt-1">
                    <div className="flex items-center justify-between px-1">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-600 shrink-0"></span>
                        <h3 className="font-serif font-bold text-sm text-[#183B36] tracking-wide">
                          {lang === 'am' ? 'የሀበሻ ባህላዊ ምግቦች' : 'Ethiopian Heritage'}
                        </h3>
                        <span className="text-[10px] font-bold bg-amber-500/10 text-amber-700 px-2 py-0.5 rounded-full">
                          {ethiopianHeritage.length}
                        </span>
                      </div>
                      <span className="text-[10px] text-[#8B7355] flex items-center gap-1 font-semibold">
                        {lang === 'am' ? 'በጎን ይጎትቱ' : 'Swipe'} &rarr;
                      </span>
                    </div>
                    <div className="flex overflow-x-auto pb-3 pt-1 gap-3 snap-x snap-mandatory -mx-4 px-4 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                      {ethiopianHeritage.map((item) => renderMenuItemCard(item, true))}
                    </div>
                  </div>
                )}

                {/* Row 3: Drinks & Cellar */}
                {drinkMenuItems.length > 0 && (
                  <div className="space-y-3 pt-1">
                    <div className="flex items-center justify-between px-1">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#183B36] shrink-0"></span>
                        <h3 className="font-serif font-bold text-sm text-[#183B36] tracking-wide">
                          {lang === 'am' ? 'መጠጦችና ወይን' : 'Craft Drinks & Cellar'}
                        </h3>
                        <span className="text-[10px] font-bold bg-[#183B36]/10 text-[#183B36] px-2 py-0.5 rounded-full">
                          {drinkMenuItems.length}
                        </span>
                      </div>
                      <span className="text-[10px] text-[#8B7355] flex items-center gap-1 font-semibold">
                        {lang === 'am' ? 'በጎን ይጎትቱ' : 'Swipe'} &rarr;
                      </span>
                    </div>
                    <div className="flex overflow-x-auto pb-3 pt-1 gap-3 snap-x snap-mandatory -mx-4 px-4 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                      {drinkMenuItems.map((item) => renderMenuItemCard(item, true))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              /* Specific Filter Tab Carousel */
              <div className="space-y-3">
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#183B36] shrink-0"></span>
                    <h3 className="font-serif font-bold text-sm text-[#183B36]">
                      {filteredMenuItems.length} {lang === 'am' ? 'የተመረጡ ምግቦችና መጠጦች' : 'Items Available'}
                    </h3>
                  </div>
                  <span className="text-[10px] text-[#8B7355] flex items-center gap-1 font-semibold">
                    {lang === 'am' ? 'በጎን ይጎትቱ' : 'Swipe'} &rarr;
                  </span>
                </div>
                <div className="flex overflow-x-auto pb-3 pt-1 gap-3 snap-x snap-mandatory -mx-4 px-4 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                  {filteredMenuItems.map((item) => renderMenuItemCard(item, true))}
                </div>
              </div>
            )}
          </div>

          {/* Desktop View: Standard 3-column Grid */}
          <div className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {filteredMenuItems.map((item, idx) => (
              <ScrollReveal key={item.id} variant="fade-up" delay={Math.min(idx * 40, 150)}>
                {renderMenuItemCard(item, false)}
              </ScrollReveal>
            ))}
          </div>

          {/* ACTIVE F&B ORDER CONSOLE (Rendered Below 3-Card Grid when items exist) */}
          {activeOrderList.length > 0 && (
            <div id="active-fb-order" className="mt-12 bg-white border border-[#E5DDD5] rounded-[28px] p-6 sm:p-8 shadow-lg space-y-6">
              
              {/* Header */}
              <div className="flex items-center justify-between pb-4 border-b border-[#EDE8DF]">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-[#F7ECE4] text-[#A05C3B] flex items-center justify-center">
                    <UtensilsCrossed className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-serif font-bold text-lg text-[#183B36]">
                      {lang === 'am' ? 'የተመረጡ ምግቦች እና መጠጦች ዝርዝር' : 'Active F&B Order & Settle Console'}
                    </h3>
                    <p className="text-xs text-[#8B7355]">
                      {lang === 'am'
                        ? `${activeOrderList.reduce((s, i) => s + i.qty, 0)} ምግቦች ተመርጠዋል`
                        : `${activeOrderList.reduce((s, i) => s + i.qty, 0)} items selected for direct kitchen dispatch`}
                    </p>
                  </div>
                </div>

                <button
                  onClick={clearOrder}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-full border border-rose-200 text-xs text-rose-600 hover:bg-rose-50 font-bold transition cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{lang === 'am' ? 'ሁሉንም አጽዳ' : 'Clear All'}</span>
                </button>
              </div>

              {/* 2-Column Order & Checkout Layout */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                
                {/* Left Column: Ordered Items List */}
                <div className="lg:col-span-7 space-y-3 max-h-72 overflow-y-auto pr-2">
                  {activeOrderList.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 p-3 bg-[#FAF8F5] border border-[#E5DDD5] rounded-2xl"
                    >
                      <img
                        src={item.image}
                        alt={lang === 'am' ? item.nameAm : item.nameEn}
                        className="w-14 h-14 object-cover rounded-xl shrink-0"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src =
                            'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=200&q=80';
                        }}
                      />
                      <div className="flex-1 min-w-0">
                        <h4 className="text-xs font-bold text-[#183B36] truncate leading-tight">
                          {getCleanItemName(item, lang)}
                        </h4>
                        <p className="text-[11px] text-[#8B7355] mt-0.5">
                          {lang === 'am' ? `${Number(item.price) || 0} ብር እያንዳንዳቸው` : `ETB ${Number(item.price) || 0} each`}
                        </p>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-xs font-bold text-[#183B36]">
                          {lang === 'am'
                            ? `${((Number(item.price) || 0) * (Number(item.qty) || 0)).toFixed(0)} ብር`
                            : `ETB ${((Number(item.price) || 0) * (Number(item.qty) || 0)).toFixed(0)}`}
                        </span>
                        <div className="inline-flex items-center gap-1 bg-white border border-[#E5DDD5] rounded-full p-0.5">
                          <button
                            onClick={() => updateOrderQty(item.id, -1)}
                            className="w-6 h-6 rounded-full hover:bg-rose-50 hover:text-rose-600 flex items-center justify-center text-xs text-[#6B5E55] transition cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="text-xs font-bold text-[#183B36] w-5 text-center">
                            {item.qty}
                          </span>
                          <button
                            onClick={() => updateOrderQty(item.id, 1)}
                            className="w-6 h-6 rounded-full bg-[#183B36] text-white flex items-center justify-center text-xs hover:bg-[#122B28] transition cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Right Column: Folio / Table Selector & Bill Settle Summary */}
                <div className="lg:col-span-5 bg-[#FAF8F5] border border-[#E5DDD5] p-5 rounded-2xl space-y-4">
                  
                  {/* Dine-In Table vs Room Service Folio Toggle */}
                  <div className="grid grid-cols-2 gap-2 bg-white p-1 rounded-full border border-[#E5DDD5]">
                    <button
                      onClick={() => setOrderType('dine-in')}
                      className={`py-2 rounded-full text-xs font-bold transition ${
                        orderType === 'dine-in'
                          ? 'bg-[#183B36] text-white shadow-xs'
                          : 'text-[#6B5E55] hover:text-[#183B36]'
                      }`}
                    >
                      {lang === 'am' ? 'የሬስቶራንት ጠረጴዛ' : 'Dine-In Table'}
                    </button>
                    <button
                      onClick={() => setOrderType('room-service')}
                      className={`py-2 rounded-full text-xs font-bold transition ${
                        orderType === 'room-service'
                          ? 'bg-[#183B36] text-white shadow-xs'
                          : 'text-[#6B5E55] hover:text-[#183B36]'
                      }`}
                    >
                      {lang === 'am' ? 'የክፍል ውስጥ ትዕዛዝ' : 'Room Service Folio'}
                    </button>
                  </div>

                  {/* Table or Room Dropdown Selector */}
                  <div>
                    <label className="block text-[11px] font-bold text-[#8B7355] mb-1">
                      {orderType === 'dine-in'
                        ? (lang === 'am' ? 'ጠረጴዛ / ላውንጅ ይምረጡ' : 'Select Table / Lounge')
                        : (lang === 'am' ? 'የክፍል ቁጥር ይምረጡ' : 'Select Room Number')}
                    </label>
                    {orderType === 'dine-in' ? (
                      <select
                        value={selectedTable}
                        onChange={(e) => setSelectedTable(e.target.value)}
                        className="w-full bg-white border border-[#E5DDD5] text-xs font-semibold text-[#183B36] rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-[#183B36] cursor-pointer"
                      >
                        <option>{lang === 'am' ? 'ጠረጴዛ 7 (በረንዳ - የፀሐይ መጥለቂያ እይታ)' : 'Table 7 (Veranda - Sunset View)'}</option>
                        <option>{lang === 'am' ? 'ጠረጴዛ 3 (ዋና የመመገቢያ አዳራሽ)' : 'Table 3 (Main Dining Lounge)'}</option>
                        <option>{lang === 'am' ? 'ጠረጴዛ 12 (የአትክልት ስፍራ ቴራስ)' : 'Table 12 (Garden Terrace Pergola)'}</option>
                        <option>{lang === 'am' ? 'ቪአይፒ ጠረጴዛ 1 (የወይን አዳራሽ)' : 'VIP Table 1 (Sommelier Room)'}</option>
                      </select>
                    ) : (
                      <select
                        value={selectedRoomFolio}
                        onChange={(e) => setSelectedRoomFolio(e.target.value)}
                        className="w-full bg-white border border-[#E5DDD5] text-xs font-semibold text-[#183B36] rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-[#183B36] cursor-pointer"
                      >
                        <option>{lang === 'am' ? 'ክፍል 501 (ፕሬዝዳንታዊ ሱይት)' : 'Room 501 (Presidential Suite)'}</option>
                        <option>{lang === 'am' ? 'ክፍል 204 (ኤግዚክዩቲቭ ዴሉክስ)' : 'Room 204 (Executive Deluxe)'}</option>
                        <option>{lang === 'am' ? 'ክፍል 101 (ጋርደን ኪንግ)' : 'Room 101 (Garden King)'}</option>
                        <option>{lang === 'am' ? 'ክፍል PH-1 (ስካይላይን ፔንትሃውስ)' : 'Room PH-1 (Skyline Penthouse)'}</option>
                      </select>
                    )}
                  </div>

                  {/* Price Breakdown */}
                  <div className="space-y-1.5 pt-3 border-t border-[#EDE8DF] text-xs text-[#6B5E55]">
                    <div className="flex justify-between">
                      <span>{lang === 'am' ? 'የምግብ ድምር ዋጋ:' : 'Subtotal:'}</span>
                      <span className="font-semibold text-[#183B36]">${orderSubtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>{lang === 'am' ? 'ተ.እ.ታ / ታክስ (15%):' : 'VAT (15%):'}</span>
                      <span className="font-semibold text-[#183B36]">${orderVat.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>{lang === 'am' ? 'የአገልግሎት ክፍያ (10%):' : 'Luxury Hospitality Svc (10%):'}</span>
                      <span className="font-semibold text-[#183B36]">${orderSvc.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between items-baseline pt-2 border-t border-[#EDE8DF]">
                      <span className="font-serif font-bold text-sm text-[#183B36]">
                        {lang === 'am' ? 'ጠቅላላ ክፍያ:' : 'Total Due:'}
                      </span>
                      <span className="font-serif font-bold text-2xl text-[#183B36]">
                        ${orderTotalDue.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  {/* Billing Destination */}
                  <div className="space-y-2">
                    <label className="block text-[11px] font-bold text-[#8B7355]">
                      {lang === 'am' ? 'የክፍያ ዘዴ / መድረሻ' : 'Billing Destination'}
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { id: 'room', label: lang === 'am' ? 'ክፍል ላይ' : 'Room Charge' },
                        { id: 'chapa', label: 'Chapa' },
                        { id: 'card', label: lang === 'am' ? 'ክሬዲት ካርድ' : 'Credit Card' },
                        { id: 'cash', label: lang === 'am' ? 'ጥሬ ገንዘብ' : 'Cash' },
                      ].map((dest) => (
                        <button
                          key={dest.id}
                          type="button"
                          onClick={() => setBillingDestination(dest.id as any)}
                          className={`py-2 rounded-full text-xs font-bold transition border cursor-pointer ${
                            billingDestination === dest.id
                              ? 'bg-[#183B36] text-white border-[#183B36] shadow-xs'
                              : 'bg-white text-[#6B5E55] border-[#E5DDD5] hover:border-[#183B36]'
                          }`}
                        >
                          {dest.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Action Buttons (Print Bill & Fire KOT) */}
                  <div className="flex items-center gap-2 pt-2">
                    <button
                      onClick={() => setIsPrintBillOpen(true)}
                      className="flex-1 py-3 px-4 rounded-full border border-[#183B36] text-[#183B36] hover:bg-white text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5 text-[#A05C3B]" />
                      <span>{lang === 'am' ? 'ደረሰኝ አትም' : 'Print Bill'}</span>
                    </button>

                    <button
                      onClick={handleFireKot}
                      disabled={chapaInitializing}
                      className="flex-[2] py-3 px-4 rounded-full bg-[#183B36] hover:bg-[#122B28] disabled:opacity-60 text-white text-xs font-bold transition flex items-center justify-center gap-2 shadow-md hover:scale-102 active:scale-98 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5 text-[#D4AF37]" />
                      <span>
                        {chapaInitializing
                          ? lang === 'am'
                            ? 'Chapa በመክፈት ላይ...'
                            : 'Opening Chapa...'
                          : billingDestination === 'chapa'
                          ? lang === 'am'
                            ? 'በChapa ክፈል & ትዕዛዝ ላክ'
                            : 'Pay with Chapa & Fire KOT'
                          : lang === 'am'
                          ? 'ትዕዛዝ ላክ & አጠናቅቅ'
                          : 'Fire KOT & Settle'}
                      </span>
                    </button>
                  </div>

                </div>

              </div>

            </div>
          )}

        </div>
      </section>

      {/* 5. RESORT EXPERIENCE & AMENITIES */}
      <section id="experience" className="py-12 sm:py-20 px-3.5 sm:px-6 lg:px-16 bg-[#EDE8DF] border-t border-[#E5DDD5]">
        <div className="max-w-7xl mx-auto">
          
          <ScrollReveal variant="fade-up">
          <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-16 space-y-2 sm:space-y-3">
            <p className="text-[11px] sm:text-xs font-bold uppercase tracking-widest text-[#A05C3B]">
              {t('resortHighlights')}
            </p>
            <h2 className="text-2xl sm:text-5xl font-serif font-bold text-[#183B36]">
              {t('amenitiesTitle')}
            </h2>
          </div>
          </ScrollReveal>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-6">
            {[
              {
                title: t('amenityPoolTitle'),
                desc: t('amenityPoolDesc'),
                icon: Waves,
              },
              {
                title: t('amenitySpaTitle'),
                desc: t('amenitySpaDesc'),
                icon: Sparkles,
              },
              {
                title: t('amenityInRoomTitle'),
                desc: t('amenityInRoomDesc'),
                icon: UtensilsCrossed,
              },
              {
                title: t('amenityLimousineTitle'),
                desc: t('amenityLimousineDesc'),
                icon: Building,
              }
            ].map((amenity, idx) => (
              <ScrollReveal key={idx} variant="scale-up" delay={idx * 50}>
              <div
                className="h-full bg-white border border-[#E5DDD5] p-3.5 sm:p-6 rounded-2xl sm:rounded-[24px] hover:shadow-lg transition-all duration-300 flex flex-col justify-between group shadow-xs"
              >
                <div>
                  <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-[#F7ECE4] text-[#A05C3B] flex items-center justify-center mb-2.5 sm:mb-4 group-hover:scale-110 transition-transform">
                    <amenity.icon className="w-4 h-4 sm:w-6 sm:h-6" />
                  </div>
                  <h3 className="text-xs sm:text-lg font-serif font-bold text-[#183B36] mb-1 sm:mb-2 leading-snug line-clamp-1 sm:line-clamp-none">
                    {amenity.title}
                  </h3>
                  <p className="text-[10px] sm:text-xs text-[#6B5E55] leading-relaxed line-clamp-3 sm:line-clamp-none">
                    {amenity.desc}
                  </p>
                </div>
              </div>
              </ScrollReveal>
            ))}
          </div>

        </div>
      </section>

      {/* 6. GUEST & CUSTOMER EXPERIENCES (REVIEWS & STAR RATINGS) */}
      <ScrollReveal variant="fade-up">
        <CustomerReviewsSection onOpenReviewModal={openReviewModal} />
      </ScrollReveal>

      {/* 7. AURELIA-STYLE FOOTER */}
      <footer id="contact" className="bg-[#F7F4EE] border-t border-[#E5DDD5] py-16 px-6 lg:px-16 text-[#6B5E55] text-sm">
        <ScrollReveal variant="fade-up">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-10 mb-12">
          
          {/* Brand */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full border border-[#183B36] text-[#183B36] flex items-center justify-center font-serif font-bold text-xs">
                GH
              </div>
              <span className="text-lg font-serif font-bold text-[#183B36]">{t('brandName')}</span>
            </div>
            <p className="text-xs text-[#8B7355] leading-relaxed">
              {t('footerAbout')}
            </p>
          </div>

          {/* Nav links */}
          <div>
            <h4 className="text-[#183B36] text-xs font-bold uppercase tracking-wider mb-4">{t('navigationHeader')}</h4>
            <ul className="space-y-2 text-xs">
              <li><a href="#rooms" className="hover:text-[#183B36] transition-colors">{t('navRooms')}</a></li>
              <li><a href="#dining" className="hover:text-[#183B36] transition-colors">{t('navDining')}</a></li>
              <li><Link href="/careers" className="hover:text-[#183B36] transition-colors">{t('navCareers')}</Link></li>
              <li><Link href="/mobile" className="hover:text-[#183B36] transition-colors">{t('navGuestApp')}</Link></li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-[#183B36] text-xs font-bold uppercase tracking-wider mb-4">{t('contactUsHeader')}</h4>
            <ul className="space-y-2.5 text-xs">
              <li className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#A05C3B] shrink-0" />
                <span>Addis Ababa, Ethiopia</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#A05C3B] shrink-0" />
                <span>+251 911 000 777</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#A05C3B] shrink-0" />
                <span>info@goldenhotel.et</span>
              </li>
            </ul>
          </div>

          {/* ERP Portal CTA */}
          <div className="bg-white border border-[#E5DDD5] rounded-2xl p-5 shadow-xs">
            <h4 className="text-[#183B36] font-serif font-bold text-xs uppercase tracking-wider mb-1.5">
              {t('staffPortalTitle')}
            </h4>
            <p className="text-[#8B7355] text-xs mb-4">
              {t('staffPortalDesc')}
            </p>
            <Link
              href="/login"
              className="block text-center py-2 px-4 rounded-full bg-[#183B36] text-white font-bold text-xs transition-all hover:bg-[#122B28] shadow-xs"
            >
              {t('navStaffLogin')}
            </Link>
          </div>

        </div>
        </ScrollReveal>

        <div className="max-w-7xl mx-auto pt-8 border-t border-[#E5DDD5] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#8B7355]">
          <p>{t('copyright')}</p>
          <div className="flex gap-6">
            <Link href="/privacy" className="hover:text-[#183B36] transition-colors">{t('privacyPolicy')}</Link>
            <Link href="/terms" className="hover:text-[#183B36] transition-colors">{t('termsOfService')}</Link>
          </div>
        </div>
      </footer>

      {/* 7. BOOKING MODAL */}
      {isBookingModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-[#E5DDD5] rounded-[28px] max-w-lg w-full max-h-[92vh] overflow-y-auto shadow-2xl relative p-6 sm:p-8 animate-in zoom-in-95 duration-200">
            
            <button
              onClick={() => setIsBookingModalOpen(false)}
              className="absolute top-5 right-5 text-[#8B7355] hover:text-[#183B36]"
            >
              <X className="w-5 h-5" />
            </button>

            {bookingSuccess ? (
              <div className="text-center py-8">
                <div className="w-16 h-16 bg-[#EEF4EC] border border-emerald-300 rounded-full flex items-center justify-center mx-auto mb-4 text-emerald-700">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-2xl font-serif font-bold text-[#183B36] mb-2">
                  {t('bookingConfirmed')}
                </h3>
                <p className="text-xs text-[#6B5E55] mb-6">
                  {t('bookingRefCode')}
                </p>
                <div className="inline-block bg-[#FAF8F5] px-6 py-3 rounded-2xl border border-[#D4AF37]/50 text-[#8B6914] font-mono text-xl font-bold tracking-widest mb-6">
                  {bookingSuccess}
                </div>
                <p className="text-xs text-[#8B7355] mb-6">
                  {t('bookingConfirmationSent')}
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      const selRoom = publishedRooms.find((r) => r.id === bookingForm.roomType) || availableSuites[0] || publishedRooms[0];
                      const rPrice = selRoom ? selRoom.price : 2500;
                      const d1 = new Date(bookingForm.checkInDate);
                      const d2 = new Date(bookingForm.checkOutDate);
                      const nts = Math.max(1, Math.round((d2.getTime() - d1.getTime()) / 86400000) || 1);
                      downloadReceiptScreenshot({
                        reference: bookingSuccess,
                        receiptType: 'Room Reservation Receipt',
                        guestName: bookingForm.guestName || authUser?.full_name || 'Hotel Guest',
                        guestEmail: bookingForm.guestEmail || authUser?.email,
                        guestPhone: `${bookingCountryCode} ${bookingForm.guestPhone}`.trim(),
                        location: `${selRoom ? (lang === 'am' ? selRoom.nameAm : selRoom.nameEn) : 'Suite'} (${bookingForm.checkInDate} → ${bookingForm.checkOutDate})`,
                        paymentMethod: 'Hotel Reservation',
                        statusLabel: 'Confirmed Reservation',
                        subtotal: rPrice * nts,
                        total: rPrice * nts,
                        currency: 'ETB',
                        items: [
                          {
                            name: `${selRoom ? selRoom.nameEn : 'Hotel Suite'} (${nts} nights)`,
                            qty: nts,
                            unitPrice: rPrice,
                            totalPrice: rPrice * nts,
                          },
                        ],
                      });
                    }}
                    className="w-full sm:w-auto py-3 px-4 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md transition flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    <span>{lang === 'am' ? 'ስክሪንሾት (PNG)' : 'Screenshot'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsBookingModalOpen(false);
                      openGuestPass(bookingSuccess);
                    }}
                    className="w-full sm:flex-1 py-3 px-4 rounded-full bg-[#183B36] text-[#D4AF37] text-xs font-bold hover:bg-[#122B28] shadow-md transition flex items-center justify-center gap-2 cursor-pointer hover:scale-102 active:scale-98"
                  >
                    <QrCode className="w-4 h-4" />
                    <span>{lang === 'am' ? 'ዲጂታል ማለፊያና QR ኮድ ይመልከቱ' : 'View Pass & QR Code'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsBookingModalOpen(false)}
                    className="w-full sm:w-auto py-3 px-6 rounded-full border border-[#EDE8DF] text-[#6B5E55] hover:bg-[#FAF8F5] text-xs font-bold transition cursor-pointer"
                  >
                    {t('done')}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleBookingSubmit} className="space-y-4">
                <div className="border-b border-[#EDE8DF] pb-3">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-mono text-[#A05C3B] uppercase tracking-wider block">
                      {lang === 'am' ? 'የተረጋገጠ ማስያዣ • ቀጥታ ዋጋ' : 'Direct Booking • Instant Confirmation'}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold bg-[#FAF8F5] text-[#183B36] px-2 py-0.5 rounded-md border border-[#E5DDD5]">
                      <ShieldCheck className="w-3 h-3 text-[#183B36]" />
                      ID Required
                    </span>
                  </div>
                  <h3 className="text-xl font-serif font-bold text-[#183B36] flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-[#D4AF37]" />
                    {lang === 'am' ? 'የክፍል ማስያዣ' : 'Reserve Your Luxury Stay'}
                  </h3>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#6B5E55] mb-1">{t('fullName')}</label>
                  <input
                    type="text"
                    required
                    placeholder={lang === 'am' ? 'ምሳሌ፡ አበበ በቀለ' : 'e.g. Abebe Bikila'}
                    value={bookingForm.guestName}
                    onChange={(e) => setBookingForm({ ...bookingForm, guestName: e.target.value })}
                    className="w-full bg-[#FAF8F5] border border-[#E5DDD5] rounded-xl px-3.5 py-2.5 text-xs text-[#183B36] focus:outline-none focus:border-[#A05C3B]"
                  />
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#6B5E55] mb-1">{t('emailAddr')}</label>
                    <input
                      type="email"
                      required
                      placeholder="guest@example.com"
                      value={bookingForm.guestEmail}
                      onChange={(e) => setBookingForm({ ...bookingForm, guestEmail: e.target.value })}
                      className="w-full bg-[#FAF8F5] border border-[#E5DDD5] rounded-xl px-3.5 py-2.5 text-xs text-[#183B36] focus:outline-none focus:border-[#A05C3B]"
                    />
                  </div>
                  <div>
                    <PhoneInput
                      countryCode={bookingCountryCode}
                      onCountryCodeChange={setBookingCountryCode}
                      phoneNumber={bookingForm.guestPhone}
                      onPhoneNumberChange={(phone) => {
                        setBookingForm({ ...bookingForm, guestPhone: phone });
                        if (phoneError) setPhoneError(null);
                      }}
                      errorMessage={phoneError || undefined}
                      isDark={false}
                    />
                  </div>
                </div>

                {/* Guest ID / Passport Number */}
                <div>
                  <label className="block text-xs font-semibold text-[#6B5E55] mb-1">
                    {lang === 'am' ? 'የመታወቂያ / ፓስፖርት ቁጥር' : 'Guest ID / Passport / Kebele ID Number'}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={lang === 'am' ? 'ምሳሌ፡ ETH-984210 ወይም PP-A0123456' : 'e.g. ETH-984210 or PP-A0123456'}
                    value={bookingForm.guestIdNumber}
                    onChange={(e) => setBookingForm({ ...bookingForm, guestIdNumber: e.target.value })}
                    className="w-full bg-[#FAF8F5] border border-[#E5DDD5] rounded-xl px-3.5 py-2.5 text-xs text-[#183B36] focus:outline-none focus:border-[#A05C3B]"
                  />
                </div>

                {/* Front and Back ID Upload Cards */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-[#6B5E55]">
                      {lang === 'am' ? 'የመታወቂያ ኮፒ (የፊት እና የኋላ)' : 'Government ID Verification (Front & Back Scans)'}
                    </label>
                    <span className="text-[10px] text-[#8B7355] font-medium">
                      {lang === 'am' ? 'JPG, PNG, WEBP (ምስል ብቻ)' : 'JPG, PNG, WEBP (Image only)'}
                    </span>
                  </div>
                  {idUploadError && (
                    <div className="flex items-center gap-2 p-2.5 bg-red-50 border border-red-200 rounded-xl text-red-700 text-[11px] animate-in fade-in">
                      <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                      <span>{idUploadError}</span>
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-3">
                    {/* Front Side Upload */}
                    <div className="border border-dashed border-[#D5CDC5] hover:border-[#A05C3B] rounded-2xl p-3 bg-[#FAF8F5] text-center relative transition group">
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/jpg"
                        onChange={(e) => handleIdFileUpload('front', e)}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                      />
                      {bookingForm.idFrontImage ? (
                        <div className="flex flex-col items-center">
                          <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mb-1">
                            <CheckCircle2 className="w-4 h-4" />
                          </div>
                          <p className="text-[11px] font-bold text-[#183B36] truncate max-w-[120px]">
                            {bookingForm.idFrontName || 'Front ID Uploaded'}
                          </p>
                          <span className="text-[10px] text-emerald-700 font-semibold mt-0.5">
                            {lang === 'am' ? 'ተያይዟል (ቀይር)' : 'Front Verified (Change)'}
                          </span>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center py-1">
                          <Upload className="w-5 h-5 text-[#A05C3B] mb-1 group-hover:scale-110 transition-transform" />
                          <p className="text-[11px] font-bold text-[#183B36]">
                            {lang === 'am' ? 'የፊት ገጽ' : 'Front Side'}
                          </p>
                          <p className="text-[10px] text-[#8B7355]">
                            {lang === 'am' ? 'ፎቶ ይጫኑ' : 'Upload ID front'}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Back Side Upload */}
                    <div className="border border-dashed border-[#D5CDC5] hover:border-[#A05C3B] rounded-2xl p-3 bg-[#FAF8F5] text-center relative transition group">
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/jpg"
                        onChange={(e) => handleIdFileUpload('back', e)}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                      />
                      {bookingForm.idBackImage ? (
                        <div className="flex flex-col items-center">
                          <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mb-1">
                            <CheckCircle2 className="w-4 h-4" />
                          </div>
                          <p className="text-[11px] font-bold text-[#183B36] truncate max-w-[120px]">
                            {bookingForm.idBackName || 'Back ID Uploaded'}
                          </p>
                          <span className="text-[10px] text-emerald-700 font-semibold mt-0.5">
                            {lang === 'am' ? 'ተያይዟል (ቀይር)' : 'Back Verified (Change)'}
                          </span>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center py-1">
                          <Upload className="w-5 h-5 text-[#A05C3B] mb-1 group-hover:scale-110 transition-transform" />
                          <p className="text-[11px] font-bold text-[#183B36]">
                            {lang === 'am' ? 'የኋላ ገጽ' : 'Back Side'}
                          </p>
                          <p className="text-[10px] text-[#8B7355]">
                            {lang === 'am' ? 'ፎቶ ይጫኑ' : 'Upload ID back'}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Grouped Suite Selection */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-[#6B5E55]">{t('selectSuite')}</label>
                    <span className="text-[10px] font-mono text-[#A05C3B]">
                      {availableSuites.length} {lang === 'am' ? 'ክፍት ክፍሎች' : 'Available'}
                    </span>
                  </div>
                  <select
                    value={bookingForm.roomType}
                    onChange={(e) => setBookingForm({ ...bookingForm, roomType: e.target.value })}
                    className="w-full bg-[#FAF8F5] border border-[#E5DDD5] rounded-xl px-3.5 py-2.5 text-xs text-[#183B36] focus:outline-none focus:border-[#A05C3B] cursor-pointer"
                  >
                    {/* Available Suites Group */}
                    <optgroup label={lang === 'am' ? '✓ ክፍት ክፍሎች (ለመያዝ የተፈቀዱ)' : '✓ Available Suites (Eligible for Single-Guest Booking)'}>
                      {availableSuites.length > 0 ? (
                        availableSuites.map((r) => (
                          <option key={r.id} value={r.id}>
                            ✓ {lang === 'am' ? r.nameAm : r.nameEn} — {r.categoryEn} (ETB {r.price.toLocaleString()}/{t('perNight')}) [Available]
                          </option>
                        ))
                      ) : (
                        <option disabled>No suites currently available</option>
                      )}
                    </optgroup>

                    {/* Unavailable Suites Group */}
                    {unavailableSuites.length > 0 && (
                      <optgroup label={lang === 'am' ? '✕ የተያዙ ክፍሎች (መያዝ አይቻልም - ድርብ ምዝገባን ለመከላከል)' : '✕ Unavailable Suites (Cannot Reserve - Double Booking Prevention)'}>
                        {unavailableSuites.map((r) => (
                          <option key={r.id} value={r.id} disabled className="text-gray-400 bg-gray-100">
                            ✕ {lang === 'am' ? r.nameAm : r.nameEn} — {r.categoryEn} [{r.badge?.en || 'Occupied'} - LOCKED]
                          </option>
                        ))}
                      </optgroup>
                    )}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#6B5E55] mb-1">{t('checkIn')}</label>
                    <input
                      type="date"
                      value={bookingForm.checkInDate}
                      min={getTodayDateString(0)}
                      onChange={(e) => handleCheckInDateChange(e.target.value)}
                      className="w-full bg-[#FAF8F5] border border-[#E5DDD5] rounded-xl px-3.5 py-2.5 text-xs text-[#183B36] focus:outline-none focus:border-[#A05C3B] cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#6B5E55] mb-1">{t('checkOut')}</label>
                    <input
                      type="date"
                      value={bookingForm.checkOutDate}
                      min={bookingForm.checkInDate || getTodayDateString(0)}
                      onChange={(e) => handleCheckOutDateChange(e.target.value)}
                      className="w-full bg-[#FAF8F5] border border-[#E5DDD5] rounded-xl px-3.5 py-2.5 text-xs text-[#183B36] focus:outline-none focus:border-[#A05C3B] cursor-pointer"
                    />
                  </div>
                </div>

                {bookingConflictError && (
                  <div className="p-3 bg-red-50 border-2 border-red-300 rounded-2xl flex items-center gap-2.5 text-xs text-red-800 font-bold animate-in fade-in">
                    <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
                    <span>{bookingConflictError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isBookingSubmitting}
                  className="w-full py-3.5 mt-4 rounded-full bg-[#183B36] hover:bg-[#122B28] text-white text-xs font-bold shadow-md transition-all hover:scale-[1.01] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isBookingSubmitting ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>{lang === 'am' ? 'እየተረጋገጠ ነው...' : 'Verifying & Confirming...'}</span>
                    </>
                  ) : (
                    t('confirmBookingBtn')
                  )}
                </button>
              </form>
            )}

          </div>
        </div>
      )}

      {/* 8. GUEST SERVICE REQUEST MODAL (NO ACCOUNT NEEDED) */}
      {isServiceModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white border border-[#E5DDD5] rounded-[28px] w-full max-w-lg max-h-[92vh] overflow-y-auto p-6 sm:p-8 shadow-2xl relative">
            <button
              onClick={() => setIsServiceModalOpen(false)}
              className="absolute top-5 right-5 text-[#8B7355] hover:text-[#183B36]"
            >
              <X className="w-5 h-5" />
            </button>

            {serviceSuccess ? (
              <div className="text-center py-6 space-y-4">
                <div className="w-16 h-16 bg-[#EEF4EC] border border-emerald-300 rounded-full flex items-center justify-center mx-auto text-emerald-700">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-2xl font-serif font-bold text-[#183B36]">
                  {lang === 'am' ? 'ጥያቄዎ በተሳካ ሁኔታ ተልኳል!' : 'Service Request Confirmed!'}
                </h3>
                <p className="text-xs text-[#6B5E55] max-w-sm mx-auto">
                  {lang === 'am'
                    ? 'የሆቴላችን ቡድን ጥያቄዎን ወዲያውኑ አግኝቶታል። የአገልግሎት መለያ ቁጥርዎ፡'
                    : 'Our concierge team has received your request. Your service ticket reference:'}
                </p>
                <div className="inline-block bg-[#FAF8F5] px-6 py-3 rounded-2xl border border-[#D4AF37]/50 text-[#8B6914] font-mono text-xl font-bold tracking-widest">
                  {serviceSuccess}
                </div>
                <p className="text-xs text-[#8B7355]">
                  {lang === 'am'
                    ? 'አካውንት መክፈት ሳያስፈልግዎ አገልግሎቱን በአጭር ደቂቃ ውስጥ ያገኛሉ።'
                    : 'No registration was needed. A staff member will attend to your request shortly.'}
                </p>
                <button
                  onClick={() => setIsServiceModalOpen(false)}
                  className="w-full py-3 rounded-full bg-[#183B36] text-white text-xs font-bold hover:bg-[#122B28] shadow-xs"
                >
                  {t('done')}
                </button>
              </div>
            ) : (
              <form onSubmit={handleServiceSubmit} className="space-y-4">
                <div className="border-b border-[#EDE8DF] pb-3">
                  <span className="text-[10px] font-mono text-[#A05C3B] uppercase tracking-wider block mb-1">
                    {lang === 'am' ? 'ምዝገባ አያስፈልግም • 24/7 አገልግሎት' : 'No Account Needed • 24/7 Guest Concierge'}
                  </span>
                  <h3 className="text-xl font-serif font-bold text-[#183B36] flex items-center gap-2">
                    <BellRing className="w-5 h-5 text-[#A05C3B]" />
                    {lang === 'am' ? 'ፈጣን የእንግዳ አገልግሎት መጠየቂያ' : 'Instant Guest Service Request'}
                  </h3>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#6B5E55] mb-1">
                    {lang === 'am' ? 'የሚፈልጉት አገልግሎት *' : 'Select Service Type *'}
                  </label>
                  <select
                    value={serviceForm.serviceType}
                    onChange={(e) => setServiceForm({ ...serviceForm, serviceType: e.target.value })}
                    className="w-full bg-[#FAF8F5] border border-[#E5DDD5] rounded-xl px-3.5 py-2.5 text-xs text-[#183B36] focus:outline-none focus:border-[#A05C3B] cursor-pointer"
                  >
                    <option value="Dining & Table Booking">🍽️ Dining & Restaurant Table Booking</option>
                    <option value="Room Service & Housekeeping">🧹 In-Room Housekeeping & Fresh Linens</option>
                    <option value="Airport Pickup & Transfer">🚗 Airport Transfer / Chauffeur Service</option>
                    <option value="Spa & Wellness Appointment">💆 Luxury Spa & Massage Appointment</option>
                    <option value="Luggage & Concierge Help">🛎️ Luggage Assistance & City Tour Guide</option>
                    <option value="Express Laundry">🧺 Same-day Express Laundry Service</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#6B5E55] mb-1">
                    {lang === 'am' ? 'የእንግዳው ሙሉ ስም *' : 'Guest Full Name *'}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={lang === 'am' ? 'ምሳሌ፡ ዮናስ አለሙ' : 'e.g. Dawit Kebede'}
                    value={serviceForm.guestName}
                    onChange={(e) => setServiceForm({ ...serviceForm, guestName: e.target.value })}
                    className="w-full bg-[#FAF8F5] border border-[#E5DDD5] rounded-xl px-3.5 py-2.5 text-xs text-[#183B36] focus:outline-none focus:border-[#A05C3B]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#6B5E55] mb-1">
                    {lang === 'am' ? 'ስልክ ቁጥር (ለመገናኘት) *' : 'Phone Number (for confirmation) *'}
                  </label>
                  <PhoneInput
                    countryCode={serviceCountryCode}
                    onCountryCodeChange={setServiceCountryCode}
                    phoneNumber={serviceForm.phone}
                    onPhoneNumberChange={(phone) => {
                      setServiceForm({ ...serviceForm, phone });
                      if (servicePhoneError) setServicePhoneError(null);
                    }}
                    errorMessage={servicePhoneError || undefined}
                    isDark={false}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#6B5E55] mb-1">
                      {lang === 'am' ? 'ቦታ / የክፍል ቁጥር' : 'Room / Location'}
                    </label>
                    <input
                      type="text"
                      placeholder={lang === 'am' ? 'ምሳሌ፡ ክፍል 204, ሎቢ...' : 'e.g. Room 204, Lobby...'}
                      value={serviceForm.roomOrLocation}
                      onChange={(e) => setServiceForm({ ...serviceForm, roomOrLocation: e.target.value })}
                      className="w-full bg-[#FAF8F5] border border-[#E5DDD5] rounded-xl px-3.5 py-2.5 text-xs text-[#183B36] focus:outline-none focus:border-[#A05C3B]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#6B5E55] mb-1">
                      {lang === 'am' ? 'የተመረጠ ሰዓት' : 'Preferred Time'}
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. ASAP / 7:30 PM"
                      value={serviceForm.preferredTime}
                      onChange={(e) => setServiceForm({ ...serviceForm, preferredTime: e.target.value })}
                      className="w-full bg-[#FAF8F5] border border-[#E5DDD5] rounded-xl px-3.5 py-2.5 text-xs text-[#183B36] focus:outline-none focus:border-[#A05C3B]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#6B5E55] mb-1">
                    {lang === 'am' ? 'ልዩ ማስታወሻ / ጥያቄ' : 'Special Notes / Details (Optional)'}
                  </label>
                  <input
                    type="text"
                    placeholder={lang === 'am' ? 'ለምሳሌ፡ ተጨማሪ ፎጣ፣ የቬጀቴሪያን ምግብ...' : 'e.g. Extra pillows, flight ET-502 pickup...'}
                    value={serviceForm.notes}
                    onChange={(e) => setServiceForm({ ...serviceForm, notes: e.target.value })}
                    className="w-full bg-[#FAF8F5] border border-[#E5DDD5] rounded-xl px-3.5 py-2.5 text-xs text-[#183B36] focus:outline-none focus:border-[#A05C3B]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3 mt-2 rounded-full bg-[#183B36] hover:bg-[#122B28] text-white text-xs font-bold shadow-md transition-all hover:scale-[1.01]"
                >
                  {lang === 'am' ? 'የአገልግሎት ጥያቄውን ላክ (ያለ ምዝገባ)' : 'Submit Service Request'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* 9. KOT ORDER SUCCESS MODAL */}
      {isKotModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white border border-[#E5DDD5] rounded-[28px] w-full max-w-md p-6 sm:p-8 shadow-2xl relative text-center space-y-4">
            <div className="w-16 h-16 bg-[#EEF4EC] border border-emerald-300 rounded-full flex items-center justify-center mx-auto text-emerald-700 shadow-xs">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <h3 className="text-2xl font-serif font-bold text-[#183B36]">
              {lang === 'am' ? 'ትዕዛዙ ወደ ማዕድ ቤት ተልኳል!' : 'KOT Order Fired to Kitchen!'}
            </h3>

            <p className="text-xs text-[#6B5E55]">
              {lang === 'am'
                ? 'ትዕዛዝዎ በኩሽና ሼፎች ዘንድ ተመዝግቧል። የትኬት መለያ ቁጥር፡'
                : 'Your dining order is currently being crafted by our culinary team.'}
            </p>

            <div className="bg-[#FAF8F5] border border-[#D4AF37]/50 px-6 py-3 rounded-2xl text-[#8B6914] font-mono text-xl font-bold tracking-widest inline-block shadow-xs">
              {kotTicketRef || 'KOT-749201'}
            </div>

            <div className="p-4 bg-[#FAF8F5] rounded-2xl border border-[#E5DDD5] text-left text-xs space-y-1.5 text-[#6B5E55]">
              <div className="flex justify-between">
                <span>Destination:</span>
                <span className="font-bold text-[#183B36]">
                  {orderType === 'dine-in' ? selectedTable : selectedRoomFolio}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Payment:</span>
                <span className="font-bold text-[#A05C3B] uppercase">{settledReceipt?.paymentMethod || billingDestination}</span>
              </div>
              <div className="flex justify-between">
                <span>Est. Preparation:</span>
                <span className="font-bold text-emerald-700">~12 - 15 mins</span>
              </div>
            </div>

            {settledReceipt && (
              <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#FAF8F5] border border-dashed border-[#D4AF37] text-left">
                <img
                  src={getReceiptQrImageUrl(settledReceipt, 160)}
                  alt="Payment Verification QR"
                  className="w-20 h-20 rounded-xl border border-[#E5DDD5] bg-white p-1 shrink-0 object-contain"
                />
                <div className="space-y-0.5 text-[11px] text-[#5C5048]">
                  <p className="font-bold text-[#183B36] flex items-center gap-1">
                    <QrCode className="w-3.5 h-3.5 text-[#A05C3B]" />
                    <span>{lang === 'am' ? 'የክፍያ ማረጋገጫ QR ኮድ' : 'Staff Payment Verification QR'}</span>
                  </p>
                  <p className="leading-snug">
                    {lang === 'am'
                      ? 'ሪሴፕሽን ወይም አስተናጋጅ ይህንን QR ስካን ሲያደርግ ክፍያውን ያረጋግጣል።'
                      : 'Show to Waiter or Receptionist to scan & verify your payment.'}
                  </p>
                  <p className="font-mono text-[10px] text-[#8B7355]">{settledReceipt.reference}</p>
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              <button
                type="button"
                onClick={() => settledReceipt && downloadReceiptScreenshot(settledReceipt)}
                className="py-3 px-3.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>{lang === 'am' ? 'ስክሪንሾት' : 'Screenshot'}</span>
              </button>
              <button
                type="button"
                onClick={() => settledReceipt && downloadOfficialReceipt(settledReceipt)}
                className="flex-1 py-3 px-3 rounded-full bg-[#183B36] hover:bg-[#122B28] text-white text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{lang === 'am' ? 'ደረሰኝ አውርድ' : 'Download'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsKotModalOpen(false);
                  setIsPrintBillOpen(true);
                }}
                className="flex-1 py-3 rounded-full border border-[#183B36] text-[#183B36] text-xs font-bold hover:bg-[#FAF8F5] transition cursor-pointer"
              >
                {lang === 'am' ? 'ደረሰኝ ይመልከቱ' : 'View Bill'}
              </button>
              <button
                type="button"
                onClick={() => setIsKotModalOpen(false)}
                className="flex-1 py-3 rounded-full bg-[#183B36] hover:bg-[#122B28] text-white text-xs font-bold transition shadow-xs cursor-pointer"
              >
                {t('done')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 10. PRINT BILL MODAL */}
      {isPrintBillOpen && (() => {
        const useSnapshot = activeOrderList.length === 0 && settledReceipt;
        const billLocation = useSnapshot
          ? settledReceipt.location
          : orderType === 'dine-in'
          ? selectedTable
          : selectedRoomFolio;
        const billPayment = useSnapshot
          ? settledReceipt.paymentMethod
          : billingDestination;
        const billItems = useSnapshot
          ? settledReceipt.items
          : activeOrderList.map((item) => ({
              name: getCleanItemName(item, lang),
              qty: Number(item.qty) || 1,
              unitPrice: Number(item.price) || 0,
              totalPrice: (Number(item.price) || 0) * (Number(item.qty) || 1),
            }));
        const billSub = useSnapshot ? settledReceipt.subtotal : Number(orderSubtotal) || 0;
        const billVat = useSnapshot ? (settledReceipt.vat || 0) : Number(orderVat) || 0;
        const billSvc = useSnapshot ? (settledReceipt.serviceCharge || 0) : Number(orderSvc) || 0;
        const billTotal = useSnapshot ? settledReceipt.total : Number(orderTotalDue) || 0;
        const billData: OfficialReceiptData = useSnapshot
          ? settledReceipt
          : {
              reference: kotTicketRef || `BILL-${Date.now().toString().slice(-6)}`,
              receiptType: 'Dining & Beverage Receipt',
              guestName: authUser?.full_name || 'Golden Guest',
              guestEmail: authUser?.email,
              guestPhone: authUser?.phone_number,
              location: billLocation,
              paymentMethod: String(billPayment).toUpperCase(),
              statusLabel: 'Official Dining Bill',
              subtotal: billSub,
              vat: billVat,
              serviceCharge: billSvc,
              total: billTotal,
              currency: 'ETB',
              items: billItems,
            };

        return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white border border-[#E5DDD5] rounded-[28px] w-full max-w-lg p-6 sm:p-8 shadow-2xl relative space-y-5">
            <button
              onClick={() => setIsPrintBillOpen(false)}
              className="absolute top-5 right-5 text-[#8B7355] hover:text-[#183B36] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Bill Header */}
            <div className="text-center border-b border-[#EDE8DF] pb-4 space-y-1">
              <div className="w-10 h-10 rounded-full border border-[#183B36] text-[#183B36] flex items-center justify-center font-serif font-bold text-sm mx-auto mb-2">
                GH
              </div>
              <h3 className="text-xl font-serif font-bold text-[#183B36] tracking-wider uppercase">
                GOLDEN HOTEL &amp; RESORT
              </h3>
              <p className="text-[11px] text-[#8B7355]">Luxury Dining &amp; Room Folio Receipt</p>
              <p className="text-[10px] text-[#B5A899] font-mono">
                {billData.reference} • {new Date().toLocaleDateString()}
              </p>
            </div>

            {/* Meta */}
            <div className="grid grid-cols-2 gap-2 text-xs text-[#6B5E55] p-3 bg-[#FAF8F5] rounded-2xl border border-[#E5DDD5]">
              <div>
                <span className="text-[#8B7355] block text-[10px] uppercase font-bold">Location</span>
                <span className="font-semibold text-[#183B36]">{billLocation}</span>
              </div>
              <div>
                <span className="text-[#8B7355] block text-[10px] uppercase font-bold">Billing Mode</span>
                <span className="font-semibold text-[#A05C3B] uppercase">{billPayment}</span>
              </div>
            </div>

            {/* Items Table */}
            <div className="space-y-2 text-xs divide-y divide-[#EDE8DF]">
              {billItems.map((item, idx) => (
                <div key={idx} className="pt-2 flex justify-between items-center text-[#183B36]">
                  <div>
                    <p className="font-bold">{item.name}</p>
                    <p className="text-[10px] text-[#8B7355]">
                      {item.qty} × {lang === 'am' ? `${item.unitPrice.toFixed(0)} ብር` : `ETB ${item.unitPrice.toFixed(0)}`}
                    </p>
                  </div>
                  <span className="font-bold">
                    {lang === 'am' ? `${item.totalPrice.toFixed(0)} ብር` : `ETB ${item.totalPrice.toFixed(0)}`}
                  </span>
                </div>
              ))}
            </div>

            {/* Financial Summary */}
            <div className="pt-3 border-t border-[#EDE8DF] text-xs space-y-1 text-[#6B5E55]">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span className="font-semibold text-[#183B36]">ETB {billSub.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>VAT (15%):</span>
                <span className="font-semibold text-[#183B36]">ETB {billVat.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Luxury Hospitality Service (10%):</span>
                <span className="font-semibold text-[#183B36]">ETB {billSvc.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-baseline pt-2 border-t border-[#EDE8DF]">
                <span className="font-serif font-bold text-sm text-[#183B36]">Total Due:</span>
                <span className="font-serif font-bold text-2xl text-[#183B36]">
                  ETB {billTotal.toFixed(2)}
                </span>
              </div>
            </div>

            {/* Scannable Verification QR */}
            <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#FAF8F5] border border-dashed border-[#D4AF37]">
              <img
                src={getReceiptQrImageUrl(billData, 160)}
                alt="Receipt Verification QR"
                className="w-20 h-20 rounded-xl border border-[#E5DDD5] bg-white p-1 shrink-0 object-contain"
              />
              <div className="space-y-0.5 text-[11px] text-[#5C5048]">
                <p className="font-bold text-[#183B36] flex items-center gap-1">
                  <QrCode className="w-3.5 h-3.5 text-[#A05C3B]" />
                  <span>{lang === 'am' ? 'የክፍያ ማረጋገጫ QR ኮድ' : 'Payment Verification QR'}</span>
                </p>
                <p className="leading-snug">
                  {lang === 'am'
                    ? 'ሪሴፕሽኒስት ወይም አስተናጋጅ ይህንን QR ስካን ሲያደርግ ክፍያውን ያረጋግጣል።'
                    : 'Scan by Receptionist or Waiter to verify payment & order authenticity.'}
                </p>
                <p className="font-mono text-[10px] text-[#8B7355]">{billData.reference}</p>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              <button
                type="button"
                onClick={() => downloadReceiptScreenshot(billData)}
                className="py-3 px-4 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>{lang === 'am' ? 'ስክሪንሾት' : 'Screenshot'}</span>
              </button>
              <button
                type="button"
                onClick={() => downloadOfficialReceipt(billData)}
                className="flex-1 py-3 rounded-full bg-white border border-emerald-300 text-emerald-900 hover:bg-emerald-50 text-xs font-bold transition flex items-center justify-center gap-2 shadow-xs cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{lang === 'am' ? 'ደረሰኝ አውርድ' : 'Download Receipt'}</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 py-3 rounded-full bg-[#183B36] text-white text-xs font-bold hover:bg-[#122B28] transition flex items-center justify-center gap-2 shadow-xs cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>{lang === 'am' ? 'አትም / PDF' : 'Print Receipt'}</span>
              </button>
              <button
                type="button"
                onClick={() => setIsPrintBillOpen(false)}
                className="px-5 py-3 rounded-full border border-[#E5DDD5] text-[#6B5E55] hover:text-[#183B36] text-xs font-bold transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
        );
      })()}

      {/* 11. FLOATING AI CHATBOT */}
      <HotelChatbot />

      {/* 12. INTERACTIVE CUSTOMER REVIEW MODAL */}
      <CustomerReviewModal
        isOpen={isReviewModalOpen}
        onClose={() => setIsReviewModalOpen(false)}
        initialCategory={reviewModalCategory}
        initialItemName={reviewModalItemName}
        initialRoomNumber={reviewModalRoomNumber}
        onReviewSubmitted={() => {
          try {
            const stored = localStorage.getItem('golden_hotel_customer_reviews');
            setCustomerReviews(stored ? JSON.parse(stored) : []);
          } catch { /* ignore */ }
        }}
      />

      {/* 13. FULL ROOM DETAIL & SHARE VIEW MODAL (Compact & Elegant) */}
      {selectedRoom && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150 overflow-y-auto"
          onClick={() => {
            setSelectedRoom(null);
            setInlineRatingItemId(null);
          }}
        >
          <div
            className="relative w-full max-w-md bg-white rounded-2xl sm:rounded-3xl border border-[#E5DDD5] shadow-xl overflow-hidden my-auto flex flex-col animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header Image with Compact Badges */}
            <div className="relative h-44 sm:h-52 w-full overflow-hidden bg-[#F5F0E8] shrink-0">
              <img
                src={selectedRoom.image}
                alt={lang === 'am' ? selectedRoom.nameAm : selectedRoom.nameEn}
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src =
                    'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=800&q=80';
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/25" />

              {/* Close Button */}
              <button
                type="button"
                onClick={() => {
                  setSelectedRoom(null);
                  setInlineRatingItemId(null);
                }}
                className="absolute top-2.5 right-2.5 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-black/50 text-white hover:bg-black/75 flex items-center justify-center transition backdrop-blur-xs cursor-pointer z-10"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Room Category Pill */}
              <span className="absolute top-2.5 left-2.5 bg-white/95 backdrop-blur-md text-[#183B36] text-[10px] font-bold px-2.5 py-0.5 rounded-full shadow-xs">
                {lang === 'am' ? selectedRoom.categoryAm : selectedRoom.categoryEn}
              </span>

              {/* Price & Rating Overlay at Bottom of Image */}
              <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between text-white">
                <div className="min-w-0 pr-2">
                  <h3 className="font-serif font-bold text-base sm:text-lg drop-shadow-md truncate">
                    {lang === 'am' ? selectedRoom.nameAm : selectedRoom.nameEn}
                  </h3>
                  <div className="flex items-center gap-1 text-amber-300 text-[11px] mt-0.5">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    <span className="font-bold">{selectedRoom.rating || 4.9}</span>
                    <span className="text-white/80">
                      ({customerReviews.filter(r => r.category === 'Room' && r.item_name?.toLowerCase() === selectedRoom.nameEn.toLowerCase()).length} {lang === 'am' ? 'ግምገማዎች' : 'reviews'})
                    </span>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-sm sm:text-lg font-serif font-bold text-[#D4AF37] drop-shadow-md">
                    ETB {selectedRoom.price.toLocaleString()}
                  </span>
                  <p className="text-[9px] text-white/80 -mt-0.5">{t('perNight')}</p>
                </div>
              </div>
            </div>

            {/* Compact Body */}
            <div className="p-3.5 sm:p-5 space-y-3.5 flex-1">
              {/* Specs Grid */}
              <div className="grid grid-cols-3 gap-2 p-2 sm:p-2.5 rounded-xl bg-[#F7F4EE] border border-[#EDE8DF] text-center">
                <div className="space-y-0.5">
                  <p className="text-[9px] sm:text-[10px] text-[#8B7355] font-semibold">{lang === 'am' ? 'የክፍል ስፋት' : 'Room Size'}</p>
                  <p className="font-bold text-xs text-[#183B36]">{lang === 'am' ? selectedRoom.sizeAm : selectedRoom.sizeEn}</p>
                </div>
                <div className="space-y-0.5 border-x border-[#EDE8DF]">
                  <p className="text-[9px] sm:text-[10px] text-[#8B7355] font-semibold">{lang === 'am' ? 'የአልጋ አይነት' : 'Bed Type'}</p>
                  <p className="font-bold text-xs text-[#183B36] truncate">
                    {lang === 'am' ? (selectedRoom.capacityAm.includes('1') ? '1 ትልቅ አልጋ' : '2 አልጋዎች') : (selectedRoom.capacityEn.includes('1') ? '1 King Bed' : '2 Queen Beds')}
                  </p>
                </div>
                <div className="space-y-0.5">
                  <p className="text-[9px] sm:text-[10px] text-[#8B7355] font-semibold">{lang === 'am' ? 'እንግዶች' : 'Guests'}</p>
                  <p className="font-bold text-xs text-[#183B36]">{lang === 'am' ? selectedRoom.capacityAm : selectedRoom.capacityEn}</p>
                </div>
              </div>

              {/* Description */}
              <div className="space-y-1">
                <h4 className="font-serif font-bold text-xs sm:text-sm text-[#183B36]">
                  {lang === 'am' ? 'ስለ ክፍሉ ማብራሪያ' : 'Room Overview'}
                </h4>
                <p className="text-[11px] sm:text-xs text-[#6B5E55] leading-relaxed line-clamp-3">
                  {lang === 'am' ? selectedRoom.descriptionAm : selectedRoom.descriptionEn}
                </p>
              </div>

              {/* Amenities */}
              <div className="space-y-1.5">
                <h4 className="font-serif font-bold text-xs sm:text-sm text-[#183B36]">
                  {lang === 'am' ? 'አገልግሎቶች' : 'Amenities & Features'}
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {((lang === 'am' ? selectedRoom.amenitiesAm : selectedRoom.amenitiesEn) || []).slice(0, 4).map((amenity, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FAF8F5] border border-[#E5DDD5] text-[10px] font-medium text-[#183B36]"
                    >
                      <Sparkles className="w-2.5 h-2.5 text-[#A05C3B]" />
                      <span>{amenity}</span>
                    </span>
                  ))}
                </div>
              </div>

              {/* Customer Reviews & Rate Section */}
              {(() => {
                const roomReviews = customerReviews.filter(
                  r => r.category === 'Room' &&
                       (r.room_number === selectedRoom.id || r.item_name?.toLowerCase() === selectedRoom.nameEn.toLowerCase())
                );
                const roomAvg = roomReviews.length
                  ? roomReviews.reduce((s, r) => s + r.rating, 0) / roomReviews.length
                  : (selectedRoom.rating || 4.9);
                const isRatingThisRoom = inlineRatingItemId === selectedRoom.id;

                return (
                  <div className="pt-2 border-t border-[#EDE8DF] space-y-2.5">
                    {/* Rating Bar / Header */}
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => setInlineRatingItemId(isRatingThisRoom ? null : selectedRoom.id)}
                        className="flex items-center gap-1.5 text-left group cursor-pointer hover:opacity-85 transition"
                        title={lang === 'am' ? 'እዚህ ደረጃ ለመስጠት ይጫኑ' : 'Click to rate right here'}
                      >
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`w-3.5 h-3.5 ${
                                s <= Math.round(roomAvg) ? 'fill-amber-400 text-amber-400' : 'text-[#D5CFC7] fill-[#D5CFC7]'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-xs font-bold text-[#183B36]">{roomAvg.toFixed(1)}</span>
                        <span className="text-[10px] text-[#8B7355]">
                          ({roomReviews.length} {lang === 'am' ? 'ግምገማዎች' : 'reviews'})
                        </span>
                      </button>

                      {/* Rate / Review Button */}
                      <button
                        type="button"
                        onClick={() => setInlineRatingItemId(isRatingThisRoom ? null : selectedRoom.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-[#A05C3B] text-[11px] font-bold transition cursor-pointer hover:scale-102 active:scale-98"
                      >
                        <Star className="w-3 h-3 fill-[#A05C3B] text-[#A05C3B]" />
                        <span>{isRatingThisRoom ? (lang === 'am' ? 'ዝጋ' : 'Close') : (lang === 'am' ? 'ደረጃ ይስጡ' : 'Rate')}</span>
                      </button>
                    </div>

                    {/* Inline Quick Rating Form (Only right here, no other modal or page!) */}
                    {isRatingThisRoom && (
                      <div className="p-3 bg-[#FAF8F5] border border-amber-300/80 rounded-xl space-y-2 animate-in fade-in zoom-in-98 duration-150 shadow-2xs">
                        {inlineReviewSuccess ? (
                          <div className="text-center py-2 text-emerald-700 font-bold text-xs flex items-center justify-center gap-1.5">
                            <Sparkles className="w-4 h-4 text-emerald-600" />
                            <span>{lang === 'am' ? 'እናመሰግናለን! ግምገማዎ ወዲያውኑ ተመዝግቧል።' : 'Thank you! Your rating is saved.'}</span>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-bold text-[#183B36]">
                                {lang === 'am' ? 'የእርስዎ ደረጃ፦' : 'Your Rating:'}
                              </span>
                              <div className="flex items-center gap-1">
                                {[1, 2, 3, 4, 5].map((s) => {
                                  const active = inlineRatingHover || inlineRatingVal;
                                  return (
                                    <button
                                      key={s}
                                      type="button"
                                      onMouseEnter={() => setInlineRatingHover(s)}
                                      onMouseLeave={() => setInlineRatingHover(null)}
                                      onClick={() => setInlineRatingVal(s)}
                                      className="p-0.5 hover:scale-125 transition-transform cursor-pointer"
                                    >
                                      <Star
                                        className={`w-4 h-4 sm:w-5 sm:h-5 ${
                                          s <= active ? 'fill-amber-400 text-amber-400' : 'text-[#D5CFC7] fill-[#D5CFC7]'
                                        }`}
                                      />
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            <input
                              type="text"
                              value={inlineReviewName}
                              onChange={(e) => setInlineReviewName(e.target.value)}
                              placeholder={lang === 'am' ? 'ስምዎ (ምሳሌ፦ ዳዊት)' : 'Your name (e.g. Dawit)'}
                              className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-[#EDE8DF] bg-white focus:outline-none focus:ring-1 focus:ring-[#183B36]"
                            />
                            <input
                              type="text"
                              value={inlineReviewComment}
                              onChange={(e) => setInlineReviewComment(e.target.value)}
                              placeholder={lang === 'am' ? 'አጭር አስተያየት (አማራጭ)...' : 'Brief review (optional)...'}
                              className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-[#EDE8DF] bg-white focus:outline-none focus:ring-1 focus:ring-[#183B36]"
                            />

                            <div className="flex items-center justify-end gap-2 pt-0.5">
                              <button
                                type="button"
                                onClick={() => setInlineRatingItemId(null)}
                                className="text-[10px] text-[#8B7355] hover:text-[#183B36] font-semibold px-2 py-1 cursor-pointer"
                              >
                                {lang === 'am' ? 'ሰርዝ' : 'Cancel'}
                              </button>
                              <button
                                type="button"
                                disabled={!inlineReviewName.trim()}
                                onClick={() => submitInlineReview('Room', selectedRoom.nameEn, selectedRoom.id)}
                                className="text-[11px] font-bold px-3 py-1 rounded-lg bg-[#183B36] text-[#D4AF37] hover:bg-[#122e2a] transition disabled:opacity-50 cursor-pointer shadow-xs"
                              >
                                {lang === 'am' ? 'አስገባ' : 'Submit'}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Review comments list if any exist */}
                    {roomReviews.length > 0 ? (
                      <div className="space-y-1.5 max-h-24 overflow-y-auto pr-1">
                        {roomReviews.slice(0, 3).map((rv) => (
                          <div key={rv.id} className="bg-[#FAF8F5] p-2 rounded-lg border border-[#EDE8DF] text-[10px]">
                            <div className="flex items-center justify-between font-semibold text-[#183B36]">
                              <span>{rv.guest_name}</span>
                              <div className="flex text-amber-400">
                                {[1, 2, 3, 4, 5].map((s) => (
                                  <Star
                                    key={s}
                                    className={`w-2.5 h-2.5 ${
                                      s <= rv.rating ? 'fill-amber-400 text-amber-400' : 'text-[#D5CFC7] fill-[#D5CFC7]'
                                    }`}
                                  />
                                ))}
                              </div>
                            </div>
                            {rv.comment && <p className="text-[#6B5E55] mt-0.5 line-clamp-2">{rv.comment}</p>}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[10px] text-[#8B7355] italic">
                        {lang === 'am' ? 'እስካሁን የተሰጠ ግምገማ የለም። የመጀመሪያው ገምጋሚ ይሁኑ!' : 'No reviews yet. Be the first to share your experience!'}
                      </p>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* Compact Action Footer */}
            <div className="p-3 sm:p-4 border-t border-[#EDE8DF] bg-[#FAF8F5] flex items-center justify-between gap-2.5 shrink-0">
              {/* Share Button */}
              <button
                type="button"
                onClick={() => {
                  handleShareItem({
                    title: lang === 'am' ? selectedRoom.nameAm : selectedRoom.nameEn,
                    text: lang === 'am' ? `${selectedRoom.nameAm} - ${selectedRoom.price.toLocaleString()} ብር በወርቃማው ሆቴል` : `${selectedRoom.nameEn} - ETB ${selectedRoom.price.toLocaleString()} ${t('perNight')} at Golden Hotel`,
                    url: typeof window !== 'undefined' ? `${window.location.origin}/#rooms` : '',
                    imageUrl: selectedRoom.image,
                    category: lang === 'am' ? selectedRoom.categoryAm : selectedRoom.categoryEn,
                    price: `ETB ${selectedRoom.price.toLocaleString()} ${t('perNight')}`,
                  });
                }}
                className="px-3.5 py-2 rounded-xl border border-[#183B36] text-[#183B36] hover:bg-[#183B36] hover:text-[#D4AF37] font-bold text-xs transition flex items-center gap-1.5 shadow-2xs cursor-pointer hover:scale-102 active:scale-98"
              >
                <Share2 className="w-3.5 h-3.5 text-[#A05C3B]" />
                <span>{lang === 'am' ? 'ያጋሩ' : 'Share'}</span>
              </button>

              {/* Reserve Button */}
              <button
                type="button"
                onClick={() => {
                  const room = selectedRoom;
                  setSelectedRoom(null);
                  setBookingForm((prev) => ({ ...prev, roomType: room.id }));
                  setBookingSuccess(null);
                  setIsBookingModalOpen(true);
                }}
                className="flex-1 max-w-[200px] py-2 px-4 rounded-xl bg-[#183B36] hover:bg-[#122e2a] text-[#D4AF37] font-bold text-xs shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer hover:scale-102 active:scale-98"
              >
                <span>{lang === 'am' ? 'ይህንን ክፍል ይያዙ' : 'Reserve This Room'}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 14. FULL FOOD & DRINK DETAIL & SHARE VIEW MODAL (Compact & Elegant) */}
      {selectedMenuItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150 overflow-y-auto"
          onClick={() => {
            setSelectedMenuItem(null);
            setInlineRatingItemId(null);
          }}
        >
          <div
            className="relative w-full max-w-md bg-white rounded-2xl sm:rounded-3xl border border-[#E5DDD5] shadow-xl overflow-hidden my-auto flex flex-col animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header Image with Compact Badges */}
            <div className="relative h-44 sm:h-52 w-full overflow-hidden bg-[#F5F0E8] shrink-0">
              <img
                src={selectedMenuItem.image}
                alt={lang === 'am' ? selectedMenuItem.nameAm : selectedMenuItem.nameEn}
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src =
                    'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80';
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/25" />

              {/* Close Button */}
              <button
                type="button"
                onClick={() => {
                  setSelectedMenuItem(null);
                  setInlineRatingItemId(null);
                }}
                className="absolute top-2.5 right-2.5 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-black/50 text-white hover:bg-black/75 flex items-center justify-center transition backdrop-blur-xs cursor-pointer z-10"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Category Pill */}
              <span className="absolute top-2.5 left-2.5 bg-white/95 backdrop-blur-md text-[#183B36] text-[10px] font-bold px-2.5 py-0.5 rounded-full shadow-xs">
                {lang === 'am' ? selectedMenuItem.categoryLabelAm : selectedMenuItem.categoryLabelEn}
              </span>

              {/* Price & Prep Time Overlay at Bottom of Image */}
              <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between text-white">
                <div className="min-w-0 pr-2">
                  <h3 className="font-serif font-bold text-base sm:text-lg drop-shadow-md truncate">
                    {getCleanItemName(selectedMenuItem, lang)}
                  </h3>
                  <div className="flex items-center gap-1 text-amber-300 text-[11px] mt-0.5">
                    <Clock3 className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>{lang === 'am' ? (selectedMenuItem.prepTimeAm || '15 ደቂቃ') : (selectedMenuItem.prepTime || '15m prep')}</span>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-sm sm:text-lg font-serif font-bold text-[#D4AF37] drop-shadow-md">
                    {lang === 'am' ? `${selectedMenuItem.price} ብር` : `ETB ${selectedMenuItem.price}`}
                  </span>
                  <p className="text-[9px] text-white/80 -mt-0.5">{lang === 'am' ? 'በእያንዳንዱ' : 'per order'}</p>
                </div>
              </div>
            </div>

            {/* Compact Body */}
            <div className="p-3.5 sm:p-5 space-y-3.5 flex-1">
              {/* Feature Tags */}
              <div className="flex flex-wrap gap-1.5">
                {((lang === 'am' ? selectedMenuItem.tagsAm : selectedMenuItem.tagsEn) || []).slice(0, 3).map((tag, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-[#F7F4EE] border border-[#EDE8DF] text-[10px] font-medium text-[#6B5E55] rounded-full"
                  >
                    <Sparkles className="w-2.5 h-2.5 text-[#A05C3B]" />
                    <span>{translateTag(tag, lang)}</span>
                  </span>
                ))}
              </div>

              {/* Full Description */}
              <div className="space-y-1">
                <h4 className="font-serif font-bold text-xs sm:text-sm text-[#183B36]">
                  {lang === 'am' ? 'ስለ ምግቡ/መጠጡ ማብራሪያ' : 'Culinary Story'}
                </h4>
                <p className="text-[11px] sm:text-xs text-[#6B5E55] leading-relaxed line-clamp-3">
                  {getCleanDescription(selectedMenuItem, lang)}
                </p>
              </div>

              {/* Badges row */}
              <div className="grid grid-cols-2 gap-2 p-2.5 rounded-xl bg-[#F7F4EE] border border-[#EDE8DF] text-[11px] text-[#183B36]">
                <div className="flex items-center gap-1.5">
                  <UtensilsCrossed className="w-3.5 h-3.5 text-[#A05C3B]" />
                  <span className="font-medium">{lang === 'am' ? '24 ሰዓት ማድረስ' : '24/7 Delivery'}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#A05C3B]" />
                  <span className="font-medium truncate">
                    {translateTag(lang === 'am' ? (selectedMenuItem.badgeAm || 'ምርጥ') : (selectedMenuItem.badge || 'Gourmet'), lang)}
                  </span>
                </div>
              </div>

              {/* Customer Reviews & Rate Section */}
              {(() => {
                const itemReviews = customerReviews.filter(
                  r => (r.category === 'Food' || r.category === 'Drink') &&
                       r.item_name?.toLowerCase() === selectedMenuItem.nameEn.toLowerCase()
                );
                const itemAvg = itemReviews.length
                  ? itemReviews.reduce((s, r) => s + r.rating, 0) / itemReviews.length
                  : 0;
                const isDrink = selectedMenuItem.categoryLabelEn?.toLowerCase().includes('drink') || selectedMenuItem.categoryLabelAm?.includes('መጠጥ');
                const isRatingThisMenuItem = inlineRatingItemId === selectedMenuItem.id;

                return (
                  <div className="pt-2 border-t border-[#EDE8DF] space-y-2.5">
                    {/* Rating Bar / Header */}
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => setInlineRatingItemId(isRatingThisMenuItem ? null : selectedMenuItem.id)}
                        className="flex items-center gap-1.5 text-left group cursor-pointer hover:opacity-85 transition"
                        title={lang === 'am' ? 'እዚህ ደረጃ ለመስጠት ይጫኑ' : 'Click to rate right here'}
                      >
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`w-3.5 h-3.5 ${
                                s <= Math.round(itemAvg || 5) ? 'fill-amber-400 text-amber-400' : 'text-[#D5CFC7] fill-[#D5CFC7]'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-xs font-bold text-[#183B36]">
                          {itemAvg > 0 ? itemAvg.toFixed(1) : (lang === 'am' ? '4.9 (ምርጥ)' : '4.9 (Top)')}
                        </span>
                        <span className="text-[10px] text-[#8B7355]">
                          ({itemReviews.length} {lang === 'am' ? 'ግምገማዎች' : 'reviews'})
                        </span>
                      </button>

                      {/* Rate / Review Button */}
                      <button
                        type="button"
                        onClick={() => setInlineRatingItemId(isRatingThisMenuItem ? null : selectedMenuItem.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-[#A05C3B] text-[11px] font-bold transition cursor-pointer hover:scale-102 active:scale-98"
                      >
                        <Star className="w-3 h-3 fill-[#A05C3B] text-[#A05C3B]" />
                        <span>{isRatingThisMenuItem ? (lang === 'am' ? 'ዝጋ' : 'Close') : (lang === 'am' ? 'ደረጃ ይስጡ' : 'Rate')}</span>
                      </button>
                    </div>

                    {/* Inline Quick Rating Form (Only right here, no other modal or page!) */}
                    {isRatingThisMenuItem && (
                      <div className="p-3 bg-[#FAF8F5] border border-amber-300/80 rounded-xl space-y-2 animate-in fade-in zoom-in-98 duration-150 shadow-2xs">
                        {inlineReviewSuccess ? (
                          <div className="text-center py-2 text-emerald-700 font-bold text-xs flex items-center justify-center gap-1.5">
                            <Sparkles className="w-4 h-4 text-emerald-600" />
                            <span>{lang === 'am' ? 'እናመሰግናለን! ግምገማዎ ወዲያውኑ ተመዝግቧል።' : 'Thank you! Your rating is saved.'}</span>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-bold text-[#183B36]">
                                {lang === 'am' ? 'የእርስዎ ደረጃ፦' : 'Your Rating:'}
                              </span>
                              <div className="flex items-center gap-1">
                                {[1, 2, 3, 4, 5].map((s) => {
                                  const active = inlineRatingHover || inlineRatingVal;
                                  return (
                                    <button
                                      key={s}
                                      type="button"
                                      onMouseEnter={() => setInlineRatingHover(s)}
                                      onMouseLeave={() => setInlineRatingHover(null)}
                                      onClick={() => setInlineRatingVal(s)}
                                      className="p-0.5 hover:scale-125 transition-transform cursor-pointer"
                                    >
                                      <Star
                                        className={`w-4 h-4 sm:w-5 sm:h-5 ${
                                          s <= active ? 'fill-amber-400 text-amber-400' : 'text-[#D5CFC7] fill-[#D5CFC7]'
                                        }`}
                                      />
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            <input
                              type="text"
                              value={inlineReviewName}
                              onChange={(e) => setInlineReviewName(e.target.value)}
                              placeholder={lang === 'am' ? 'ስምዎ (ምሳሌ፦ ሳራ)' : 'Your name (e.g. Sara)'}
                              className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-[#EDE8DF] bg-white focus:outline-none focus:ring-1 focus:ring-[#183B36]"
                            />
                            <input
                              type="text"
                              value={inlineReviewComment}
                              onChange={(e) => setInlineReviewComment(e.target.value)}
                              placeholder={lang === 'am' ? 'አጭር አስተያየት (አማራጭ)...' : 'Brief review (optional)...'}
                              className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-[#EDE8DF] bg-white focus:outline-none focus:ring-1 focus:ring-[#183B36]"
                            />

                            <div className="flex items-center justify-end gap-2 pt-0.5">
                              <button
                                type="button"
                                onClick={() => setInlineRatingItemId(null)}
                                className="text-[10px] text-[#8B7355] hover:text-[#183B36] font-semibold px-2 py-1 cursor-pointer"
                              >
                                {lang === 'am' ? 'ሰርዝ' : 'Cancel'}
                              </button>
                              <button
                                type="button"
                                disabled={!inlineReviewName.trim()}
                                onClick={() => submitInlineReview(isDrink ? 'Drink' : 'Food', selectedMenuItem.nameEn)}
                                className="text-[11px] font-bold px-3 py-1 rounded-lg bg-[#183B36] text-[#D4AF37] hover:bg-[#122e2a] transition disabled:opacity-50 cursor-pointer shadow-xs"
                              >
                                {lang === 'am' ? 'አስገባ' : 'Submit'}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Review comments list if any exist */}
                    {itemReviews.length > 0 ? (
                      <div className="space-y-1.5 max-h-24 overflow-y-auto pr-1">
                        {itemReviews.slice(0, 3).map((rv) => (
                          <div key={rv.id} className="bg-[#FAF8F5] p-2 rounded-lg border border-[#EDE8DF] text-[10px]">
                            <div className="flex items-center justify-between font-semibold text-[#183B36]">
                              <span>{rv.guest_name}</span>
                              <div className="flex text-amber-400">
                                {[1, 2, 3, 4, 5].map((s) => (
                                  <Star
                                    key={s}
                                    className={`w-2.5 h-2.5 ${
                                      s <= rv.rating ? 'fill-amber-400 text-amber-400' : 'text-[#D5CFC7] fill-[#D5CFC7]'
                                    }`}
                                  />
                                ))}
                              </div>
                            </div>
                            {rv.comment && <p className="text-[#6B5E55] mt-0.5 line-clamp-2">{rv.comment}</p>}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[10px] text-[#8B7355] italic">
                        {lang === 'am' ? 'እስካሁን የተሰጠ ግምገማ የለም። የመጀመሪያው ገምጋሚ ይሁኑ!' : 'No reviews yet. Be the first to share your experience!'}
                      </p>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* Compact Action Footer */}
            <div className="p-3 sm:p-4 border-t border-[#EDE8DF] bg-[#FAF8F5] flex items-center justify-between gap-2.5 shrink-0">
              {/* Share Button */}
              <button
                type="button"
                onClick={() => {
                  handleShareItem({
                    title: lang === 'am' ? selectedMenuItem.nameAm : selectedMenuItem.nameEn,
                    text: lang === 'am' ? `${selectedMenuItem.nameAm} - ${selectedMenuItem.price} ብር በወርቃማው ሆቴል` : `${selectedMenuItem.nameEn} - ETB ${selectedMenuItem.price} at Golden Hotel`,
                    url: typeof window !== 'undefined' ? `${window.location.origin}/#dining` : '',
                    imageUrl: selectedMenuItem.image,
                    category: lang === 'am' ? selectedMenuItem.categoryLabelAm : selectedMenuItem.categoryLabelEn,
                    price: lang === 'am' ? `${selectedMenuItem.price} ብር` : `ETB ${selectedMenuItem.price}`,
                  });
                }}
                className="px-3.5 py-2 rounded-xl border border-[#183B36] text-[#183B36] hover:bg-[#183B36] hover:text-[#D4AF37] font-bold text-xs transition flex items-center gap-1.5 shadow-2xs cursor-pointer hover:scale-102 active:scale-98"
              >
                <Share2 className="w-3.5 h-3.5 text-[#A05C3B]" />
                <span>{lang === 'am' ? 'ያጋሩ' : 'Share'}</span>
              </button>

              {/* Order Quantity / Add button */}
              <div>
                {(fbOrder[selectedMenuItem.id] || 0) === 0 ? (
                  <button
                    type="button"
                    onClick={() => addToOrder(selectedMenuItem.id)}
                    className="py-2 px-4 rounded-xl bg-[#183B36] hover:bg-[#122e2a] text-[#D4AF37] font-bold text-xs shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer hover:scale-102 active:scale-98"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{lang === 'am' ? 'ወደ ትዕዛዝ' : 'Add to Order'}</span>
                  </button>
                ) : (
                  <div className="inline-flex items-center justify-center gap-2 bg-[#183B36] text-white px-3 py-1.5 rounded-xl shadow-xs">
                    <button
                      onClick={() => updateOrderQty(selectedMenuItem.id, -1)}
                      className="w-5 h-5 rounded-full hover:bg-white/20 flex items-center justify-center text-xs transition cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="text-xs font-bold px-1.5">{fbOrder[selectedMenuItem.id]}</span>
                    <button
                      onClick={() => updateOrderQty(selectedMenuItem.id, 1)}
                      className="w-5 h-5 rounded-full hover:bg-white/20 flex items-center justify-center text-xs transition cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 15. SOCIAL & LINK SHARE MODAL */}
      <ShareModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        data={shareModalData}
      />

      {/* 16. GUEST DIGITAL PASS & QR CODE MODAL */}
      <GuestPassModal
        isOpen={isGuestPassOpen}
        onClose={() => {
          setIsGuestPassOpen(false);
          setGuestPassReference(null);
          setGuestPassData(null);
        }}
        initialReference={guestPassReference}
        reservationData={guestPassData}
      />

      {/* 17. GUEST ACCOUNT SIGN-UP / SIGN-IN MODAL */}
      <GuestAuthModal
        isOpen={guestAuthOpen}
        onClose={() => {
          setGuestAuthOpen(false);
          setPendingAction(null);
        }}
        initialTab={guestAuthTab}
        reasonEn={guestAuthReason.en}
        reasonAm={guestAuthReason.am}
        onAuthenticated={() => {
          setIsSignedInAccount(true);
          if (pendingAction) {
            const fn = pendingAction;
            setPendingAction(null);
            fn();
          }
        }}
      />

      {/* 18. CHAPA PAYMENT CHECKOUT MODAL */}
      <ChapaCheckoutModal
        isOpen={chapaModalOpen}
        onClose={() => setChapaModalOpen(false)}
        txRef={chapaTxRef}
        amount={orderTotalDue}
        customerName={authUser?.full_name || 'Golden Guest'}
        customerEmail={authUser?.email || 'guest@goldenhotel.com'}
        customerPhone={authUser?.phone_number}
        onBeforeHostedSubmit={() => {
          try {
            const dest = orderType === 'dine-in' ? selectedTable : selectedRoomFolio;
            localStorage.setItem(
              'golden_hotel_pending_chapa_kot',
              JSON.stringify({ items: activeOrderList, total: orderTotalDue, txRef: chapaTxRef, dest })
            );
          } catch {}
        }}
        onPaymentSuccess={(paidTxRef, methodLabel) => {
          dispatchKotToKitchen(activeOrderList, orderTotalDue, paidTxRef, methodLabel);
        }}
      />

    </div>
  );
}
