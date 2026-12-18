'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import {
  CalendarCheck,
  DoorOpen,
  UserCheck,
  Plus,
  Clock,
  LogOut,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  Phone,
  BedDouble,
  Search,
  CheckCircle2,
  DollarSign,
  TrendingUp,
  CreditCard,
  Receipt,
  Bell,
  CheckSquare,
  Square,
  History,
  LayoutGrid,
  ClipboardList,
  AlertCircle,
  FileText,
  User,
  Smartphone,
  ChevronRight,
  Filter,
  X,
  Coffee,
  Printer,
  BadgeCheck,
  UtensilsCrossed,
  Utensils,
  ShoppingBag,
  Minus,
  Eye,
  Maximize2,
  Copy,
  QrCode,
  Check,
  Image as ImageIcon,
  Download,
  Users,
  Trash2,
  Pencil,
  MessageSquareWarning,
  Send,
  ChevronDown,
  RefreshCw,
  Loader2,
} from 'lucide-react';
import RoleDashboardShell from '@/components/RoleDashboardShell';
import { useLanguage } from '@/context/LanguageContext';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import API, { API_ORIGIN } from '@/services/api';
import ReceiptVerifierPanel from '@/components/ReceiptVerifierPanel';
import {
  downloadOfficialReceipt,
  getReceiptQrImageUrl,
  OfficialReceiptData,
  savePaidReceiptToHistory,
} from '@/lib/downloadReceipt';

interface Reservation {
  reservation_id: number;
  reference_code?: string;
  guest_name: string;
  guest_phone: string;
  guest_email: string;
  guest_id_number?: string;
  identification_type?: string;
  id_front_image?: string | null;
  id_back_image?: string | null;
  room_number: string;
  check_in_date: string;
  check_out_date: string;
  status: 'Confirmed' | 'Checked-In' | 'Checked-Out' | 'Cancelled' | 'Pending';
  total_amount: number | string;
  notes?: string;
  guests_count?: number;
  created_at?: string;
}

interface Room {
  room_id: number;
  room_number: string;
  type_name?: string;
  price_per_night?: number;
  status: 'Available' | 'Occupied' | 'Cleaning' | 'Maintenance';
  floor?: number;
}

interface GuestRequest {
  id: number;
  room: string;
  guestName: string;
  type: string;
  time: string;
  status: 'Pending' | 'In-Progress' | 'Completed';
  priority: 'Normal' | 'High' | 'Urgent';
}

interface PersonalTask {
  id: number;
  text: string;
  textAm: string;
  done: boolean;
  time: string;
}

interface ActivityLog {
  id: number;
  action: string;
  actionAm: string;
  detail: string;
  timestamp: string;
  type: 'checkin' | 'checkout' | 'payment' | 'booking' | 'request';
}

interface ToastMessage {
  id: number;
  type: 'success' | 'error' | 'info';
  title: string;
  message: string;
}

interface PosItem {
  id: number;
  name: string;
  nameAm: string;
  category: 'traditional' | 'drinks' | 'steaks' | 'breakfast';
  price: number;
  image: string;
  description: string;
}

interface PosCartItem {
  item: PosItem;
  quantity: number;
}

interface RoomOrder {
  id: number;
  orderNumber: string;
  roomNumber: string;
  guestName: string;
  items: { name: string; qty: number; price: number }[];
  total: number;
  paymentType: 'Room Charge' | 'Paid Cash' | 'Paid Telebirr';
  time: string;
  status: 'Kitchen' | 'Delivering' | 'Delivered';
}

const normalizePosCategory = (cat: string): 'traditional' | 'drinks' | 'steaks' | 'breakfast' => {
  const c = (cat || '').toLowerCase();
  if (
    c.includes('መጠጥ') ||
    c.includes('drink') ||
    c.includes('beverage') ||
    c.includes('cocktail') ||
    c.includes('wine') ||
    c.includes('coffee') ||
    c.includes('bar') ||
    c.includes('juice') ||
    c.includes('cellar')
  ) {
    return 'drinks';
  }
  if (c.includes('ቁርስ') || c.includes('breakfast')) {
    return 'breakfast';
  }
  if (
    c.includes('ባህላዊ') ||
    c.includes('ethiopian') ||
    c.includes('heritage') ||
    c.includes('doro') ||
    c.includes('kitfo')
  ) {
    return 'traditional';
  }
  return 'steaks';
};

const POS_MENU_ITEMS: PosItem[] = [
  // ── Steaks & Seafood ──
  {
    id: 101,
    name: 'A5 Miyazaki Wagyu Ribeye & Truffle',
    nameAm: 'ዋግዩ ስቴክ በትሩፍል ሶስ',
    category: 'steaks',
    price: 185,
    image: '/images/food_steak.jpg',
    description: 'Prime dry-aged Wagyu beef medallion served with black truffle reduction, microgreens, and roasted heirloom roots.',
  },
  {
    id: 102,
    name: 'Atlantic Salmon Fillet & Asparagus',
    nameAm: 'የአትላንቲክ ሳልሞን ዓሳ ፊሌ',
    category: 'steaks',
    price: 68,
    image: 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?auto=format&fit=crop&w=1200&q=80',
    description: 'Crispy skin Atlantic salmon pan-seared with herb garlic butter, baby asparagus, and lemon emulsion.',
  },
  {
    id: 103,
    name: 'Special Tibs & Awaze',
    nameAm: 'ስፔሻል ጥብስ ከአዋዜ ጋር',
    category: 'steaks',
    price: 480,
    image: '/images/food_steak.jpg',
    description: 'Tender prime beef cubes sautéed with onions, rosemary, and jalapeño peppers, served sizzling hot.',
  },

  // ── Fine Dining & Modern Gourmet ──
  {
    id: 104,
    name: 'Royal Sovereign Caviar & Brioche',
    nameAm: 'ሮያል ካቪያር እና ብሪዮሽ',
    category: 'breakfast',
    price: 52,
    image: 'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&w=1200&q=80',
    description: 'Poached organic eggs, house-cured King salmon, saffron hollandaise, golden Ossetra caviar, brioche.',
  },
  {
    id: 105,
    name: 'Italian Pasta al Pomodoro',
    nameAm: 'ጣሊያናዊ ፓስታ',
    category: 'steaks',
    price: 350,
    image: 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=600&q=80',
    description: 'Classic al dente Italian pasta prepared with rich vine-ripened pomodoro sauce, aged parmesan cheese, and basil.',
  },

  // ── Breakfast ──
  {
    id: 106,
    name: 'Avocado Tartine & Poached Eggs',
    nameAm: 'አቮካዶ ታርቲን ከእንቁላል ጋር',
    category: 'breakfast',
    price: 28,
    image: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=1200&q=80',
    description: 'Artisan sourdough, smashed Hass avocado, free-range poached eggs, microgreens, and white truffle oil.',
  },
  {
    id: 117,
    name: 'Full English / Continental Breakfast',
    nameAm: 'የቁርስ ኮምቦ (እንቁላል፣ ቋንጣ እና ቶስት)',
    category: 'breakfast',
    price: 320,
    image: 'https://images.unsplash.com/photo-1533089860892-a7c6f0a88666?auto=format&fit=crop&w=600&q=80',
    description: 'Two eggs cooked to order, chicken sausage, baked beans, grilled tomato, and buttered toast.',
  },

  // ── Ethiopian Heritage ──
  {
    id: 107,
    name: 'Royal Ethiopian Doro Wat Platter',
    nameAm: 'ንጉሣዊ የሆቴሉ ዶሮ ወጥ',
    category: 'traditional',
    price: 500,
    image: '/images/food_ethiopian.jpg',
    description: 'Slow-cooked organic chicken stew seasoned with family Berbere, spiced clarified butter, boiled eggs, and fresh Injera.',
  },
  {
    id: 108,
    name: 'Special Kitfo Platter',
    nameAm: 'ልዩ የክትፎ ፍላጎት ከአይብ እና ጎመን ጋር',
    category: 'traditional',
    price: 450,
    image: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80',
    description: 'Finely minced prime lean beef seasoned with spiced clarified butter, mitmita, and served with cottage cheese and kocho.',
  },
  {
    id: 109,
    name: 'Special Shekla Tibs & Awaze',
    nameAm: 'ልዩ የሸክላ ጥብስ ከአዋዜ ጋር',
    category: 'traditional',
    price: 340,
    image: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=1200&q=80',
    description: 'Tender prime beef cubes sautéed with onions, rosemary, and jalapeño peppers, served in a fiery clay dish.',
  },

  // ── Burgers & Grills ──
  {
    id: 116,
    name: 'Golden Hotel Gourmet Wagyu Burger',
    nameAm: 'ልዩ ጎልደን በርገር ከቺፕስ ጋር',
    category: 'steaks',
    price: 380,
    image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80',
    description: 'Grilled 200g prime beef patty, melted cheddar cheese, caramelized onions, crispy fries.',
  },

  // ── Beverages, Vintage Wine & Cocktails ──
  {
    id: 110,
    name: 'Dom Pérignon Vintage 2013 Brut',
    nameAm: 'ዶም ፔሪኞን የፈረንሳይ ሻምፓኝ',
    category: 'drinks',
    price: 360,
    image: '/images/drink_cocktail.jpg',
    description: 'Épernay, Champagne, France. Crisp minerality, brioche nuances, exquisite effervescence.',
  },
  {
    id: 111,
    name: 'Château Margaux Premier Grand Cru 2015',
    nameAm: 'ሻቶ ማርጎ ቀይ ወይን',
    category: 'drinks',
    price: 890,
    image: 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=1200&q=80',
    description: 'Bordeaux, France. Intense blackberry, violet, tobacco leaf, velvety silky tannins.',
  },
  {
    id: 112,
    name: 'Golden Sunset Smoked Bourbon Old Fashioned',
    nameAm: 'ጎልደን ሳንሴት ልዩ ኮክቴል',
    category: 'drinks',
    price: 45,
    image: 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?auto=format&fit=crop&w=1200&q=80',
    description: 'Artisanal aged bourbon infused with spiced bitters, flamed orange peel, and hickory smoke.',
  },
  {
    id: 113,
    name: 'Royal Ethiopian Coffee Ceremony (Jebena)',
    nameAm: 'ንጉሣዊ የቡና ፍላት ሥነ-ሥርዓት',
    category: 'drinks',
    price: 18,
    image: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=1200&q=80',
    description: 'Authentic live roasted Yirgacheffe Arabica coffee brewed in traditional clay Jebena with frankincense aromatherapy.',
  },
  {
    id: 114,
    name: 'Fresh Tropical Juice & Smoothie (Spris)',
    nameAm: 'ትኩስ የፍራፍሬ ጭማቂ (ስፕሪስ)',
    category: 'drinks',
    price: 150,
    image: 'https://images.unsplash.com/photo-1613478223719-2ab802602423?auto=format&fit=crop&w=600&q=80',
    description: 'Freshly blended Hass avocado, organic mango, and sun-ripened papaya with a zest of lime.',
  },
  {
    id: 115,
    name: 'Golden Cocktail - 24k Gold',
    nameAm: 'ወርቃማው ኤሊክሲር ኮክቴል',
    category: 'drinks',
    price: 280,
    image: '/images/drink_cocktail.jpg',
    description: 'Handcrafted signature cocktail infused with 24-karat edible gold leaves and exotic tropical fruits.',
  },
  {
    id: 118,
    name: 'St. George Premium Draft Beer',
    nameAm: 'ጊዮርጊስ ድራፍት ቢራ',
    category: 'drinks',
    price: 90,
    image: 'https://images.unsplash.com/photo-1608270118536-1e6a0d4bc0b7?auto=format&fit=crop&w=600&q=80',
    description: 'Chilled local amber lager on tap (500ml).',
  },
];

export default function ReceptionistDashboard() {
  const { lang } = useLanguage();
  const { user } = useAuth();
  const { broadcastToast } = useToast();

  const [activeTab, setActiveTab] = useState<'overview' | 'reservations' | 'rooms' | 'requests' | 'payments' | 'my-activity' | 'pos' | 'complaints'>('overview');
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Modern Toast Popup State (auto-dismisses after a few seconds)
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<NodeJS.Timeout | null>(null);

  const showToast = (type: 'success' | 'error' | 'info', title: string, message: string) => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), type, title, message });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 4000); // vanishes after 4 seconds
  };

  // Selected reservation for Check-in / Check-out modal
  const [selectedRes, setSelectedRes] = useState<Reservation | null>(null);
  const [modalMode, setModalMode] = useState<'checkin' | 'checkout' | 'payment' | 'new-booking' | 'edit-guest' | 'delete-confirm' | null>(null);
  const [keycardNumber, setKeycardNumber] = useState<string>('KC-');
  const [kycVerified, setKycVerified] = useState<boolean>(true);

  // Payment modal state
  const [paymentAmount, setPaymentAmount] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'Telebirr' | 'CBE Birr' | 'Card'>('Telebirr');
  const [paymentRef, setPaymentRef] = useState<string>('');
  const [paymentSuccessReceipt, setPaymentSuccessReceipt] = useState<any | null>(null);

  // Walk-in Quick Booking state
  const [walkinGuestName, setWalkinGuestName] = useState<string>('');
  const [walkinPhone, setWalkinPhone] = useState<string>('');
  const [walkinEmail, setWalkinEmail] = useState<string>('');
  const [walkinRoomId, setWalkinRoomId] = useState<string>('');
  const [walkinNights, setWalkinNights] = useState<number>(1);
  const [walkinCheckIn, setWalkinCheckIn] = useState<string>('');
  const [walkinIdNumber, setWalkinIdNumber] = useState<string>('');
  const [walkinIdType, setWalkinIdType] = useState<string>('National ID / Fayda');
  const [walkinBookingType, setWalkinBookingType] = useState<'Checked-In' | 'Confirmed'>('Checked-In');
  const [walkinNotes, setWalkinNotes] = useState<string>('');
  const [showNameDropdown, setShowNameDropdown] = useState<boolean>(false);
  const [isWalkinSubmitting, setIsWalkinSubmitting] = useState<boolean>(false);

  // Room Matrix filter & search state
  const [roomFilterStatus, setRoomFilterStatus] = useState<string>('all');
  const [roomFilterFloor, setRoomFilterFloor] = useState<string>('all');
  const [roomSearchQuery, setRoomSearchQuery] = useState<string>('');
  const [statusMenuRoom, setStatusMenuRoom] = useState<string | null>(null);

  // Edit Guest Info state
  const [editGuestName, setEditGuestName] = useState<string>('');
  const [editGuestPhone, setEditGuestPhone] = useState<string>('');
  const [editGuestEmail, setEditGuestEmail] = useState<string>('');
  const [editGuestIdNumber, setEditGuestIdNumber] = useState<string>('');
  const [editIdType, setEditIdType] = useState<string>('National ID / Fayda');
  const [editCheckIn, setEditCheckIn] = useState<string>('');
  const [editCheckOut, setEditCheckOut] = useState<string>('');
  const [editRoomNumber, setEditRoomNumber] = useState<string>('');
  const [editTotalAmount, setEditTotalAmount] = useState<string>('');
  const [editNotes, setEditNotes] = useState<string>('');
  const [editStatus, setEditStatus] = useState<string>('');
  const [editSaving, setEditSaving] = useState<boolean>(false);

  // Full Guest Dossier & KYC Modal state
  const [dossierGuest, setDossierGuest] = useState<Reservation | null>(null);
  const [lightboxImage, setLightboxImage] = useState<{ url: string; title: string } | null>(null);
  const [copiedId, setCopiedId] = useState<boolean>(false);

  // ── Complaint Management State ──────────────────────────────────────────────
  interface Complaint {
    complaint_id: number | string;
    guest_name: string;
    room_number?: string;
    category: string;
    description: string;
    priority: 'Low' | 'Medium' | 'High' | 'Urgent';
    status: 'Open' | 'In Progress' | 'Resolved' | 'Closed';
    assigned_to?: string;
    resolution_notes?: string;
    created_at: string;
  }
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [complaintsLoading, setComplaintsLoading] = useState(false);
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [resolveNotes, setResolveNotes] = useState('');
  const [resolveAssign, setResolveAssign] = useState('');
  const [resolveStatus, setResolveStatus] = useState('In Progress');
  const [resolveSaving, setResolveSaving] = useState(false);

  const COMPLAINT_CATEGORIES_FILTER = ['All', 'Room Cleanliness', 'Noise / Disturbance', 'Room Facilities', 'Food & Restaurant', 'Staff Behavior', 'Wi-Fi / Internet', 'Billing / Payment', 'Safety & Security', 'Other'];
  const [complaintCategoryFilter, setComplaintCategoryFilter] = useState('All');
  const [complaintStatusFilter, setComplaintStatusFilter] = useState('All');

  const DEMO_COMPLAINTS: Complaint[] = [
    { complaint_id: 10001, guest_name: 'Abebe Bikila', room_number: '201', category: 'Room Cleanliness', description: 'The bathroom was not cleaned properly. Found hair in the bathtub and no fresh towels were provided after checkout.', priority: 'High', status: 'Open', created_at: new Date(Date.now() - 3600000).toISOString() },
    { complaint_id: 10002, guest_name: 'Sara Mengistu', room_number: '305', category: 'Noise / Disturbance', description: 'Loud music from the room next door (306) has been going on since 11 PM. Cannot sleep.', priority: 'Urgent', status: 'In Progress', assigned_to: 'Yonas (Reception)', created_at: new Date(Date.now() - 7200000).toISOString() },
    { complaint_id: 10003, guest_name: 'Dr. Henok Tadesse', room_number: '108', category: 'Wi-Fi / Internet', description: 'Wi-Fi signal in room 108 is very weak. Keeps disconnecting every 10–15 minutes making video calls impossible.', priority: 'Medium', status: 'Open', created_at: new Date(Date.now() - 10800000).toISOString() },
    { complaint_id: 10004, guest_name: 'Bethlehem Solomon', room_number: '412', category: 'Food & Restaurant', description: 'Ordered room service 2 hours ago and the food still has not arrived. The phone line to the restaurant is not responding.', priority: 'High', status: 'Resolved', assigned_to: 'Mekdes (Restaurant)', resolution_notes: 'Food delivered and complimentary dessert provided. Guest satisfied.', created_at: new Date(Date.now() - 86400000).toISOString() },
    { complaint_id: 10005, guest_name: 'Ambassador John Miller', room_number: '501', category: 'Room Facilities', description: 'The air conditioning unit is making a loud rattling noise and cannot be turned off. Room temperature is uncomfortable.', priority: 'Urgent', status: 'In Progress', assigned_to: 'Maintenance Team', created_at: new Date(Date.now() - 1800000).toISOString() },
  ];

  const fetchComplaints = async () => {
    setComplaintsLoading(true);
    try {
      const res = await API.get('/complaints').catch(() => null);
      const apiData: Complaint[] = res?.data?.data || [];
      
      let localComplaints: Complaint[] = [];
      if (typeof window !== 'undefined') {
        try {
          localComplaints = JSON.parse(localStorage.getItem('golden_hotel_complaints') || '[]');
        } catch {
          localComplaints = [];
        }
      }

      // 1. Determine base complaints: use API data if available, fallback to DEMO_COMPLAINTS only if API is empty
      const baseComplaints = (apiData && apiData.length > 0) ? apiData : DEMO_COMPLAINTS;

      const map = new Map<string, Complaint>();
      const seenSignatures = new Set<string>();

      const getSig = (c: Partial<Complaint>) =>
        `${(c.guest_name || '').trim().toLowerCase()}_${(c.room_number || '').trim().toLowerCase()}_${(c.category || '').trim().toLowerCase()}`;

      // 2. Add base complaints first (official DB data or demo fallback)
      baseComplaints.forEach((c) => {
        if (!c || !c.guest_name) return;
        const idKey = String(c.complaint_id);
        const sig = getSig(c);
        if (!map.has(idKey) && !seenSignatures.has(sig)) {
          map.set(idKey, c);
          seenSignatures.add(sig);
        }
      });

      // 3. Merge local complaints (new guest submissions or local edits)
      // If a local complaint has matching signature or ID, overlay updated status/notes, never creating duplicate cards!
      const cleanedLocal: Complaint[] = [];
      localComplaints.forEach((c) => {
        if (!c || !c.guest_name) return;
        const idKey = String(c.complaint_id);
        const sig = getSig(c);

        if (map.has(idKey)) {
          const existing = map.get(idKey)!;
          map.set(idKey, { ...existing, ...c });
          cleanedLocal.push({ ...existing, ...c });
        } else if (seenSignatures.has(sig)) {
          // Same complaint already exists in base data; update in place rather than duplicate
          for (const [key, existing] of Array.from(map.entries())) {
            if (getSig(existing) === sig) {
              map.set(key, { ...existing, ...c, complaint_id: existing.complaint_id });
              cleanedLocal.push({ ...existing, ...c, complaint_id: existing.complaint_id });
              break;
            }
          }
        } else {
          // Truly new local complaint submitted by guest
          map.set(idKey, c);
          seenSignatures.add(sig);
          cleanedLocal.push(c);
        }
      });

      // Persist deduplicated clean list to localStorage
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('golden_hotel_complaints', JSON.stringify(cleanedLocal));
        } catch {
          // ignore
        }
      }

      // Sort by newest submission time first (latest created_at at the very top)
      const merged = Array.from(map.values()).sort((a, b) => {
        const timeA = new Date(a.created_at || 0).getTime();
        const timeB = new Date(b.created_at || 0).getTime();
        return timeB - timeA;
      });

      setComplaints(merged);
    } finally {
      setComplaintsLoading(false);
    }
  };

  const handleResolveComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedComplaint) return;
    setResolveSaving(true);
    try {
      await API.patch(`/complaints/${selectedComplaint.complaint_id}`, {
        status: resolveStatus,
        assigned_to: resolveAssign,
        resolution_notes: resolveNotes,
      }).catch(() => {});

      const updated = complaints.map(c =>
        String(c.complaint_id) === String(selectedComplaint.complaint_id)
          ? { ...c, status: resolveStatus as Complaint['status'], assigned_to: resolveAssign, resolution_notes: resolveNotes }
          : c
      );
      setComplaints(updated);

      // Also persist status update in localStorage
      if (typeof window !== 'undefined') {
        const local = JSON.parse(localStorage.getItem('golden_hotel_complaints') || '[]');
        const updatedLocal = local.map((c: any) =>
          String(c.complaint_id) === String(selectedComplaint.complaint_id)
            ? { ...c, status: resolveStatus, assigned_to: resolveAssign, resolution_notes: resolveNotes }
            : c
        );
        localStorage.setItem('golden_hotel_complaints', JSON.stringify(updatedLocal));
      }

      setSelectedComplaint(null);
      setResolveNotes(''); setResolveAssign(''); setResolveStatus('In Progress');
      showToast('success',
        lang === 'am' ? 'ቅሬታ ተስተካክሏል!' : 'Complaint Updated!',
        lang === 'am' ? 'ሁኔታው ተዘምኗል።' : `Complaint #${selectedComplaint.complaint_id} status set to "${resolveStatus}".`
      );
    } finally {
      setResolveSaving(false);
    }
  };

  const [complaintSortFilter, setComplaintSortFilter] = useState<'newest' | 'oldest' | 'priority'>('newest');

  const formatRelativeTime = (timestamp?: string) => {
    if (!timestamp) return 'Just now';
    try {
      const now = Date.now();
      const past = new Date(timestamp).getTime();
      const diffSec = Math.floor((now - past) / 1000);
      if (diffSec < 60) return lang === 'am' ? 'አሁን የቀረበ' : 'Just now';
      const diffMin = Math.floor(diffSec / 60);
      if (diffMin < 60) return `${diffMin} ${lang === 'am' ? 'ደቂቃ በፊት' : 'min ago'}`;
      const diffHours = Math.floor(diffMin / 60);
      if (diffHours < 24) return `${diffHours} ${lang === 'am' ? 'ሰዓት በፊት' : 'hr ago'}`;
      const diffDays = Math.floor(diffHours / 24);
      return `${diffDays} ${lang === 'am' ? 'ቀን በፊት' : 'd ago'}`;
    } catch {
      return timestamp;
    }
  };

  const filteredComplaints = complaints
    .filter(c => {
      const matchCat = complaintCategoryFilter === 'All' || c.category === complaintCategoryFilter;
      const matchSt  = complaintStatusFilter  === 'All' || c.status  === complaintStatusFilter;
      return matchCat && matchSt;
    })
    .sort((a, b) => {
      if (complaintSortFilter === 'oldest') {
        return new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime();
      }
      if (complaintSortFilter === 'priority') {
        const pOrder: Record<string, number> = { Urgent: 4, High: 3, Medium: 2, Low: 1 };
        const pDiff = (pOrder[b.priority] || 0) - (pOrder[a.priority] || 0);
        if (pDiff !== 0) return pDiff;
      }
      // Default: newest first (most recently filed complaint right on top)
      return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
    });

  const copyToClipboard = (text: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
      showToast(
        'info',
        lang === 'am' ? 'መታወቂያ ተገልብጧል' : 'ID Copied',
        lang === 'am' ? `መታወቂያ ቁጥር "${text}" ተገልብጧል` : `ID number ${text} copied to clipboard.`
      );
    }
  };

  const renderPhoneWithFlag = (phone: string | undefined | null) => {
    if (!phone) return <span className="text-gray-400">—</span>;
    if (phone.startsWith('+251') || phone.startsWith('09') || phone.startsWith('07')) {
      return (
        <span className="inline-flex items-center gap-1 font-mono">
          <span className="text-sm leading-none">🇪🇹</span>
          <span>{phone}</span>
        </span>
      );
    }
    if (phone.startsWith('+1')) {
      return (
        <span className="inline-flex items-center gap-1 font-mono">
          <span className="text-sm leading-none">🇺🇸</span>
          <span>{phone}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 font-mono">
        <span className="text-sm leading-none">🌐</span>
        <span>{phone}</span>
      </span>
    );
  };

  // Restaurant POS & In-Room Dining state
  const [posCategory, setPosCategory] = useState<string>('all');
  const [posCatalog, setPosCatalog] = useState<PosItem[]>(POS_MENU_ITEMS);
  const [posCart, setPosCart] = useState<PosCartItem[]>([]);
  const [posSelectedRoom, setPosSelectedRoom] = useState<string>('');
  const [posPaymentType, setPosPaymentType] = useState<'Room Charge' | 'Paid Cash' | 'Paid Telebirr'>('Room Charge');
  const [posOrderNote, setPosOrderNote] = useState<string>('');
  const [roomOrders, setRoomOrders] = useState<RoomOrder[]>([
    {
      id: 1,
      orderNumber: 'RO-8421',
      roomNumber: '204',
      guestName: 'Abebe Bikila',
      items: [
        { name: 'Special Kitfo with Ayeb & Gomen', qty: 1, price: 450 },
        { name: 'Fresh Tropical Mixed Juice Spris', qty: 2, price: 150 },
      ],
      total: 750,
      paymentType: 'Room Charge',
      time: '12 mins ago',
      status: 'Kitchen',
    },
    {
      id: 2,
      orderNumber: 'RO-8420',
      roomNumber: '305',
      guestName: 'Sara Mengistu',
      items: [
        { name: 'Full English / Continental Breakfast', qty: 2, price: 320 },
        { name: 'Traditional Ethiopian Coffee Ceremony (Jebena)', qty: 2, price: 120 },
      ],
      total: 880,
      paymentType: 'Room Charge',
      time: '35 mins ago',
      status: 'Delivering',
    },
    {
      id: 3,
      orderNumber: 'RO-8418',
      roomNumber: '108',
      guestName: 'Dr. Henok T.',
      items: [
        { name: 'Sizzling Beef Derek Tibs with Peppers', qty: 1, price: 420 },
        { name: 'St. George Premium Draft Beer', qty: 2, price: 90 },
      ],
      total: 600,
      paymentType: 'Paid Telebirr',
      time: '1 hr ago',
      status: 'Delivered',
    },
  ]);

  // Guest requests board state
  const [guestRequests, setGuestRequests] = useState<GuestRequest[]>([
    { id: 1, room: '204', guestName: 'Abebe Bikila', type: 'Wake-up Call (06:30 AM)', time: '10 mins ago', status: 'Pending', priority: 'Normal' },
    { id: 2, room: '305', guestName: 'Sara Mengistu', type: 'Extra Bath Towels & Slippers', time: '25 mins ago', status: 'In-Progress', priority: 'Normal' },
    { id: 3, room: '108', guestName: 'Dr. Henok T.', type: 'Airport Express Shuttle (14:00)', time: '40 mins ago', status: 'Completed', priority: 'High' },
    { id: 4, room: '412', guestName: 'Ambassador John', type: 'Late Check-out Request (14:00)', time: '1 hr ago', status: 'Pending', priority: 'Urgent' },
  ]);

  // Personal To-Do Tasks
  const [personalTasks, setPersonalTasks] = useState<PersonalTask[]>([
    { id: 1, text: 'Confirm arrival time for VIP Ambassador in Suite 412', textAm: 'ለክፍል 412 ክቡር እንግዳ መምጫ ሰዓት ማረጋገጥ', done: false, time: '11:00 AM' },
    { id: 2, text: 'Verify Fayda National ID for Room 204 walk-in guest', textAm: 'ለክፍል 204 ፋይዳ መታወቂያ ማረጋገጥ', done: true, time: '09:30 AM' },
    { id: 3, text: 'Reconcile front desk float cash (ETB 15,000) for morning shift', textAm: 'የጠዋት ፈረቃ መነሻ ጥሬ ገንዘብ (15,000 ብር) መቁጠር', done: true, time: '07:15 AM' },
    { id: 4, text: 'Prepare keycard packets for 4 afternoon group arrivals', textAm: 'ከሰአት ለሚገቡ 4 የቡድን እንግዶች ቁልፎች ማዘጋጀት', done: false, time: '13:00 PM' },
  ]);

  const [newTaskText, setNewTaskText] = useState<string>('');

  // Personal Activity History
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([
    {
      id: 1,
      action: 'Guest Checked In',
      actionAm: 'እንግዳ አስገብተዋል',
      detail: 'Checked in Abebe Bikila into Room 204 • Keycard #KC-204 issued',
      timestamp: '09:45 AM',
      type: 'checkin',
    },
    {
      id: 2,
      action: 'Payment Processed',
      actionAm: 'ክፍያ ተቀብለዋል',
      detail: 'Processed ETB 4,500 via Telebirr (Ref: TB982341) for Room 305',
      timestamp: '08:50 AM',
      type: 'payment',
    },
    {
      id: 3,
      action: 'Shift Clock-In & Cash Float',
      actionAm: 'የፈረቃ መግቢያ',
      detail: 'Logged into Terminal #2 • Drawer float verified ETB 15,000',
      timestamp: '07:00 AM',
      type: 'checkin',
    },
  ]);

  const [handoverNote, setHandoverNote] = useState<string>(
    'Room 412 has requested late check-out at 2:00 PM approved by Manager. 2 keycards assigned to Room 305.'
  );

  // Default sample reservations with Ethiopian Digital ID Card (Fayda) images
  const DEFAULT_SAMPLE_RESERVATIONS: Reservation[] = [
    {
      reservation_id: 101,
      guest_name: 'Abebe Bikila',
      guest_phone: '+251 911 234 567',
      guest_email: 'abebe.b@gmail.com',
      guest_id_number: 'ET-FAYDA-98214',
      identification_type: 'National ID / Fayda',
      id_front_image: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=800&q=80',
      id_back_image: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=800&q=80',
      room_number: '204',
      reference_code: 'GH-167842',
      check_in_date: '2026-10-05',
      check_out_date: '2026-10-08',
      status: 'Checked-In',
      total_amount: 14850,
      notes: 'Prefers quiet upper floor, airport pickup requested.',
      guests_count: 2,
    },
    {
      reservation_id: 102,
      guest_name: 'Sara Mengistu',
      guest_phone: '+251 922 456 789',
      guest_email: 'sara.m@yahoo.com',
      guest_id_number: 'ET-PP-55421',
      identification_type: 'Passport',
      id_front_image: 'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=800&q=80',
      id_back_image: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=800&q=80',
      room_number: '305',
      check_in_date: '2026-10-05',
      check_out_date: '2026-10-07',
      status: 'Checked-In',
      total_amount: 9200,
      notes: 'Company booking (Ethiopian Airlines).',
      guests_count: 1,
    },
    {
      reservation_id: 103,
      guest_name: 'Dr. Henok Tadesse',
      guest_phone: '+251 933 678 901',
      guest_email: 'henok.t@health.gov.et',
      guest_id_number: 'ET-FAYDA-41908',
      identification_type: 'National ID / Fayda',
      id_front_image: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=800&q=80',
      id_back_image: null,
      room_number: '108',
      check_in_date: '2026-10-04',
      check_out_date: '2026-10-05',
      status: 'Checked-In',
      total_amount: 5500,
      notes: 'Express checkout requested for 11:30 AM.',
      guests_count: 1,
    },
    {
      reservation_id: 104,
      guest_name: 'Bethlehem Solomon',
      guest_phone: '+251 944 890 123',
      guest_email: 'bethlehem.s@outlook.com',
      guest_id_number: 'ET-FAYDA-77123',
      identification_type: 'National ID / Fayda',
      id_front_image: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=800&q=80',
      id_back_image: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=800&q=80',
      room_number: '201',
      check_in_date: '2026-10-05',
      check_out_date: '2026-10-09',
      status: 'Confirmed',
      total_amount: 18000,
      notes: 'Arrival scheduled at 02:30 PM. Twin beds requested.',
      guests_count: 2,
    },
    {
      reservation_id: 105,
      guest_name: 'Ambassador John Miller',
      guest_phone: '+1 202 555 0199',
      guest_email: 'j.miller@embassy.gov',
      guest_id_number: 'US-DIP-882194',
      identification_type: 'Diplomatic Passport',
      id_front_image: 'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=800&q=80',
      id_back_image: null,
      room_number: '412',
      check_in_date: '2026-10-05',
      check_out_date: '2026-10-12',
      status: 'Confirmed',
      total_amount: 45500,
      notes: 'VIP Presidential Suite booking. Security clearance attached.',
      guests_count: 2,
    },
  ];

  // Fetch initial reservations & rooms
  const fetchData = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      let resApiOk = false;
      let roomsApiOk = false;
      const [resData, roomsData] = await Promise.all([
        API.get('/reservations', { noCache: true } as any)
          .then((r) => {
            resApiOk = true;
            return r;
          })
          .catch(() => ({ data: { data: [] } })),
        API.get('/rooms', { noCache: true } as any)
          .then((r) => {
            roomsApiOk = true;
            return r;
          })
          .catch(() => ({ data: { data: [] } })),
      ]);

      const resList: Reservation[] = resData.data.data || [];
      const rmList: Room[] = roomsData.data.data || [];
      const localData: Reservation[] =
        typeof window !== 'undefined'
          ? JSON.parse(localStorage.getItem('golden_hotel_reservations') || '[]')
          : [];

      const idMap = new Map<string, Reservation>();
      const deletedIds = new Set<string>(
        typeof window !== 'undefined'
          ? JSON.parse(localStorage.getItem('golden_hotel_deleted_reservations') || '[]').map(String)
          : []
      );

      // 1. Add API data — resolve relative KYC image paths to full backend URL
      const API_BASE = API_ORIGIN;
      const resolveImg = (img: string | null | undefined): string | null => {
        if (!img) return null;
        if (img.startsWith('/api/')) return API_BASE + img;
        return img;
      };

      resList.forEach((r: any) => {
        const rKey = String(r.reservation_id);
        idMap.set(rKey, {
          ...r,
          identification_type: r.identification_type || 'National ID / Fayda',
          id_front_image: resolveImg(r.id_front_image),
          id_back_image: resolveImg(r.id_back_image),
        });
      });

      // 2. Only fall back to LocalStorage if the backend API is unreachable
      if (!resApiOk) {
        localData.forEach((r) => {
          const key = String(r.reservation_id);
          if (!deletedIds.has(key)) {
            const existing = idMap.get(key);
            idMap.set(key, {
              ...existing,
              ...r,
              id_front_image: r.id_front_image || existing?.id_front_image,
              id_back_image: r.id_back_image || existing?.id_back_image,
              guest_id_number: r.guest_id_number || existing?.guest_id_number,
              status: r.status || existing?.status || 'Confirmed',
            });
          }
        });
      }

      const mergedRes = Array.from(idMap.values()).sort(
        (a, b) => Number(b.reservation_id) - Number(a.reservation_id)
      );

      setReservations(mergedRes);

      let localRooms: Room[] = [];
      if (typeof window !== 'undefined') {
        try {
          localRooms = JSON.parse(localStorage.getItem('golden_hotel_rooms') || '[]');
        } catch {
          localRooms = [];
        }
      }

      const defaultFallbackRooms: Room[] = [
        { room_id: 1, room_number: '101', type_name: 'Standard Single', price_per_night: 2200, status: 'Available', floor: 1 },
        { room_id: 2, room_number: '102', type_name: 'Standard Single', price_per_night: 2200, status: 'Available', floor: 1 },
        { room_id: 3, room_number: '108', type_name: 'Deluxe King', price_per_night: 3500, status: 'Occupied', floor: 1 },
        { room_id: 4, room_number: '201', type_name: 'Deluxe Double', price_per_night: 4500, status: 'Available', floor: 2 },
        { room_id: 5, room_number: '204', type_name: 'Deluxe Suite', price_per_night: 4950, status: 'Occupied', floor: 2 },
        { room_id: 6, room_number: '205', type_name: 'Deluxe Suite', price_per_night: 4950, status: 'Available', floor: 2 },
        { room_id: 7, room_number: '301', type_name: 'Executive King', price_per_night: 5500, status: 'Available', floor: 3 },
        { room_id: 8, room_number: '304', type_name: 'Deluxe King Suite', price_per_night: 4950, status: 'Occupied', floor: 3 },
        { room_id: 9, room_number: '305', type_name: 'Executive King', price_per_night: 5500, status: 'Occupied', floor: 3 },
        { room_id: 10, room_number: '412', type_name: 'Presidential Suite', price_per_night: 6500, status: 'Available', floor: 4 },
      ];

      // Overlay API rooms, then overlay LocalStorage rooms, with complete property normalization
      const roomMap = new Map<string, Room>();

      // 1. Seed fallback rooms only if both API and LocalStorage returned no rooms
      if (rmList.length === 0 && localRooms.length === 0) {
        defaultFallbackRooms.forEach((r) => {
          roomMap.set(String(r.room_number), { ...r });
        });
      }

      // 2. Overlay API rooms if present
      rmList.forEach((r: any) => {
        const num = String(r.room_number);
        const existing = roomMap.get(num);
        roomMap.set(num, {
          room_id: Number(r.room_id) || existing?.room_id || Date.now(),
          room_number: num,
          type_name: r.type_name || r.room_type_name || existing?.type_name || 'Standard Room',
          price_per_night: Number(r.price_per_night || r.base_price) || existing?.price_per_night || 2200,
          status: (r.status as Room['status']) || existing?.status || 'Available',
          floor: Number(r.floor || r.floor_number) || existing?.floor || Number(num[0]) || 1,
        });
      });

      // 3. Overlay LocalStorage rooms only when API did not return rooms
      if (!roomsApiOk || rmList.length === 0) {
        localRooms.forEach((r: any) => {
          if (r.room_number) {
            const num = String(r.room_number);
            const prev = roomMap.get(num) || ({} as Room);
            roomMap.set(num, {
              ...prev,
              ...r,
              room_number: num,
              type_name: r.type_name || r.room_type_name || prev.type_name || 'Standard Room',
              price_per_night: Number(r.price_per_night || r.base_price || prev.price_per_night) || 2200,
              status: (r.status as Room['status']) || prev.status || 'Available',
              floor: Number(r.floor || r.floor_number || prev.floor) || Number(num[0]) || 1,
            });
          }
        });
      }

      // 4. Reconcile room status with active checked-in reservations
      const checkedInRooms = new Set(
        mergedRes.filter((r) => r.status === 'Checked-In').map((r) => String(r.room_number))
      );

      // Check active housekeeping cleaning queue
      let cleaningRooms = new Set<string>();
      if (typeof window !== 'undefined') {
        try {
          const tasks = JSON.parse(localStorage.getItem('golden_hotel_housekeeping_tasks') || '[]');
          tasks
            .filter((t: any) => t.status === 'Cleaning' || t.status === 'In-Progress')
            .forEach((t: any) => cleaningRooms.add(String(t.room_number)));
        } catch {}
      }

      roomMap.forEach((rm, num) => {
        if (checkedInRooms.has(num)) {
          rm.status = 'Occupied';
        } else if (cleaningRooms.has(num)) {
          rm.status = 'Cleaning';
        } else if (rm.status === 'Occupied' && !checkedInRooms.has(num)) {
          rm.status = 'Available';
        }
      });

      setRooms(Array.from(roomMap.values()));

      // Load custom menu items from local storage and merge with POS_MENU_ITEMS
      let localMenu: any[] = [];
      if (typeof window !== 'undefined') {
        try {
          localMenu = JSON.parse(localStorage.getItem('golden_hotel_menu') || '[]');
        } catch {}
      }
      if (localMenu.length > 0) {
        const mappedCustom: PosItem[] = localMenu.map((m: any, idx: number) => ({
          id: Number(m.menu_id) || 1000 + idx,
          name: m.name || m.name_en || m.nameEn || 'Special Item',
          nameAm: m.nameAm || m.name_am || m.name || 'ልዩ ምግብ',
          category: normalizePosCategory(m.category),
          price: Number(m.base_price || m.price) || 150,
          image: m.image || 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80',
          description: m.description || 'Delicious freshly prepared dish.',
        }));
        const customIds = new Set(mappedCustom.map((x) => x.id));
        const filteredBase = POS_MENU_ITEMS.filter((b) => !customIds.has(b.id));
        setPosCatalog([...mappedCustom, ...filteredBase]);
      } else {
        setPosCatalog(POS_MENU_ITEMS);
      }

      // Load guest service requests submitted via Guest Portal/Dashboard
      if (typeof window !== 'undefined') {
        try {
          const localReqs = JSON.parse(localStorage.getItem('golden_hotel_guest_requests') || '[]');
          if (localReqs.length > 0) {
            setGuestRequests((prev) => {
              const existing = new Set(prev.map((r) => String(r.id)));
              const newItems = localReqs.filter((r: any) => !existing.has(String(r.id)));
              return newItems.length > 0 ? [...newItems, ...prev] : prev;
            });
          }
        } catch {}
      }
    } catch {
      // Ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    fetchComplaints();

    // Auto-sync listener for storage changes across tabs (e.g. Housekeeping completes cleaning, guest files complaint)
    const handleStorageSync = (e: StorageEvent) => {
      if (
        !e.key ||
        e.key === 'golden_hotel_rooms' ||
        e.key === 'golden_hotel_housekeeping_tasks' ||
        e.key === 'golden_hotel_reservations' ||
        e.key === 'golden_hotel_menu' ||
        e.key === 'golden_hotel_guest_requests'
      ) {
        fetchData();
      }
      if (!e.key || e.key === 'golden_hotel_complaints') {
        fetchComplaints();
      }
    };

    const handleFocusSync = () => {
      fetchData(true);
      fetchComplaints();
    };

    const syncInterval = setInterval(() => {
      fetchData(true);
      fetchComplaints();
    }, 15000);

    window.addEventListener('storage', handleStorageSync);
    window.addEventListener('focus', handleFocusSync);
    return () => {
      clearInterval(syncInterval);
      window.removeEventListener('storage', handleStorageSync);
      window.removeEventListener('focus', handleFocusSync);
    };
  }, []);

  // Mark room as clean directly from Receptionist dashboard
  const handleMarkRoomClean = async (roomNumber: string) => {
    try {
      // 1. Update in-memory rooms
      const updatedRooms = rooms.map((r) =>
        String(r.room_number) === String(roomNumber) ? { ...r, status: 'Available' as const } : r
      );
      setRooms(updatedRooms);

      // 2. Update localStorage rooms and housekeeping tasks
      if (typeof window !== 'undefined') {
        const storedRooms: Room[] = JSON.parse(localStorage.getItem('golden_hotel_rooms') || '[]');
        const updatedStoredRooms = storedRooms.map((r) =>
          String(r.room_number) === String(roomNumber) ? { ...r, status: 'Available' as const } : r
        );
        if (!updatedStoredRooms.some((r) => String(r.room_number) === String(roomNumber))) {
          updatedStoredRooms.push({ room_id: Date.now(), room_number: roomNumber, status: 'Available' } as Room);
        }
        localStorage.setItem('golden_hotel_rooms', JSON.stringify(updatedStoredRooms));

        const storedTasks = JSON.parse(localStorage.getItem('golden_hotel_housekeeping_tasks') || '[]');
        const updatedTasks = storedTasks.map((t: any) =>
          String(t.room_number) === String(roomNumber) ? { ...t, status: 'Completed' } : t
        );
        localStorage.setItem('golden_hotel_housekeeping_tasks', JSON.stringify(updatedTasks));

        window.dispatchEvent(new Event('storage'));
      }

      // 3. Update PostgreSQL database
      await API.patch(`/rooms/${roomNumber}/status`, { status: 'Available' }).catch(() => {});

      showToast(
        'success',
        lang === 'am' ? 'ጽዳት ተረጋግጧል!' : 'Room Cleaned & Available!',
        lang === 'am'
          ? `ክፍል ${roomNumber} ጽዳቱ ተረጋግጦ ወደ "Available" (ክፍት) ተቀይሯል።`
          : `Room ${roomNumber} verified clean and marked Available for new bookings!`
      );
    } catch {
      showToast(
        'error',
        lang === 'am' ? 'ስህተት ተከስቷል' : 'Error',
        lang === 'am' ? 'የክፍሉን ሁኔታ መቀየር አልተቻለም።' : 'Failed to update room status.'
      );
    }
  };

  // Filtered Reservations
  const filteredReservations = useMemo(() => {
    return reservations.filter((r) => {
      const matchQuery =
        (r.guest_name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (r.room_number || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (r.guest_phone || '').includes(searchQuery) ||
        (r.reference_code || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (r.notes || '').toLowerCase().includes(searchQuery.toLowerCase());
      const matchStatus = statusFilter === 'all' || r.status === statusFilter;
      return matchQuery && matchStatus;
    });
  }, [reservations, searchQuery, statusFilter]);

  // ──────────────────────────────────────────────────────────
  //  RETURNING GUEST RECOGNITION ENGINE
  //  Computes how many times each guest has stayed based on
  //  their name (case-insensitive). Used for loyalty badges
  //  and real-time detection in the Walk-In modal.
  // ──────────────────────────────────────────────────────────
  const guestStayStats = useMemo(() => {
    const statsMap = new Map<string, { count: number; lastRoom: string; lastStay: string; guest: Reservation }>();
    reservations.forEach((r) => {
      const key = (r.guest_name || '').toLowerCase().trim();
      if (!key) return;
      const existing = statsMap.get(key);
      if (!existing) {
        statsMap.set(key, { count: 1, lastRoom: r.room_number, lastStay: r.check_in_date, guest: { ...r } });
      } else {
        existing.count += 1;
        // Keep the most complete guest info available (phone, fayda, email)
        if (r.guest_id_number && !existing.guest.guest_id_number) existing.guest.guest_id_number = r.guest_id_number;
        if (r.guest_phone && !existing.guest.guest_phone) existing.guest.guest_phone = r.guest_phone;
        if (r.guest_email && !existing.guest.guest_email) existing.guest.guest_email = r.guest_email;
        if (r.identification_type && !existing.guest.identification_type) existing.guest.identification_type = r.identification_type;
        // keep the latest stay
        if (new Date(r.check_in_date) >= new Date(existing.lastStay)) {
          existing.lastRoom = r.room_number;
          existing.lastStay = r.check_in_date;
        }
      }
    });
    return statsMap;
  }, [reservations]);

  // Unique list of all past guests sorted by stay count (for quick pick chips)
  const returningGuestsList = useMemo(() => {
    return Array.from(guestStayStats.values()).sort((a, b) => b.count - a.count);
  }, [guestStayStats]);

  // Live lookup with partial / fuzzy matching so typing "dagim" matches "dagim belete"
  const matchedReturningGuest = useMemo(() => {
    const nameTrimmed = walkinGuestName.trim().toLowerCase();
    const phoneClean = walkinPhone.replace(/\D/g, '');
    if (nameTrimmed.length < 2 && phoneClean.length < 3) return null;

    for (const [key, stats] of guestStayStats.entries()) {
      const pClean = (stats.guest.guest_phone || '').replace(/\D/g, '');
      const matchPhone = phoneClean.length >= 3 && (pClean.includes(phoneClean) || phoneClean.includes(pClean));
      const matchName = nameTrimmed.length >= 2 && (key.includes(nameTrimmed) || nameTrimmed.includes(key));
      if (matchPhone || matchName) {
        return stats;
      }
    }
    return null;
  }, [walkinGuestName, walkinPhone, guestStayStats]);

  // Autocomplete suggestions while typing in the guest name input
  const nameSuggestions = useMemo(() => {
    const query = walkinGuestName.trim().toLowerCase();
    if (query.length < 1) return [];
    return returningGuestsList.filter((s) =>
      s.guest.guest_name.toLowerCase().includes(query) ||
      (s.guest.guest_phone || '').includes(query)
    ).slice(0, 5);
  }, [walkinGuestName, returningGuestsList]);

  // One-click apply past guest details with welcome toast
  const applyReturningGuest = (guest: Reservation, stayCount: number) => {
    setWalkinGuestName(guest.guest_name);
    if (guest.guest_phone) setWalkinPhone(guest.guest_phone);
    if (guest.guest_email) setWalkinEmail(guest.guest_email);
    if (guest.guest_id_number) setWalkinIdNumber(guest.guest_id_number);
    if (guest.identification_type) setWalkinIdType(guest.identification_type);
    setShowNameDropdown(false);
    showToast(
      'success',
      lang === 'am' ? '🎉 እንኳን በደህና መጡ በድጋሚ!' : '🎉 Welcome Back!',
      lang === 'am'
        ? `${guest.guest_name} ለ${stayCount + 1}ኛ ጊዜ ወደ ሆቴላችን እንኳን በደህና መጡ! የቀደመ መታወቂያ እና ስልክ በራስ-ሰር ተሞልቷል።`
        : `Welcome back ${guest.guest_name}! (Stay #${stayCount + 1}). KYC & contact details auto-filled.`
    );
  };

  // Helper: get loyalty tier label for a reservation
  const getLoyaltyInfo = (res: Reservation): { emoji: string; label: string; color: string } | null => {
    const key = (res.guest_name || '').toLowerCase().trim();
    const stats = guestStayStats.get(key);
    if (!stats) return null;
    if (stats.count >= 4) return { emoji: '👑', label: lang === 'am' ? `VIP (${stats.count}ኛ ቆይታ)` : `VIP (${stats.count} stays)`, color: 'text-yellow-700 bg-yellow-50 border-yellow-200' };
    if (stats.count >= 2) return { emoji: '🔄', label: lang === 'am' ? `ተመላሽ (${stats.count}ኛ ቆይታ)` : `Returning (${stats.count} stays)`, color: 'text-emerald-700 bg-emerald-50 border-emerald-200' };
    return { emoji: '🌟', label: lang === 'am' ? 'አዲስ እንግዳ' : 'New Guest', color: 'text-blue-700 bg-blue-50 border-blue-200' };
  };



  // Filtered Rooms for Visual Room Matrix
  const displayedRooms = useMemo(() => {
    return rooms.filter((rm) => {
      const matchSearch =
        (rm.room_number || '').toLowerCase().includes(roomSearchQuery.toLowerCase()) ||
        (rm.type_name || '').toLowerCase().includes(roomSearchQuery.toLowerCase());
      const matchStatus = roomFilterStatus === 'all' || rm.status === roomFilterStatus;
      const matchFloor =
        roomFilterFloor === 'all' ||
        String(rm.floor || (rm.room_number ? rm.room_number[0] : 1)) === roomFilterFloor;
      return matchSearch && matchStatus && matchFloor;
    });
  }, [rooms, roomSearchQuery, roomFilterStatus, roomFilterFloor]);

  // Reception Stats calculations
  const stats = useMemo(() => {
    const todayArrivals = reservations.filter((r) => r.status === 'Confirmed').length;
    const inHouse = reservations.filter((r) => r.status === 'Checked-In').length;
    const departuresToday = reservations.filter((r) => r.status === 'Checked-In' && r.check_out_date?.startsWith('2026-10-05')).length;
    const availableRooms = rooms.filter((r) => r.status === 'Available').length;
    const occupiedRooms = rooms.filter((r) => r.status === 'Occupied').length;
    const totalRooms = rooms.length || 10;
    const occupancyRate = totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0;
    const activeReservationsCount = reservations.filter((r) => r.status === 'Confirmed' || r.status === 'Pending').length;
    const totalPayments = reservations.reduce((sum, r) => sum + (Number(r.total_amount) || 0), 0) || 28540;

    return {
      todayArrivals,
      inHouse,
      departuresToday: departuresToday || (inHouse > 0 ? 1 : 0),
      availableRooms,
      occupiedRooms,
      totalRooms,
      occupancyRate,
      activeReservationsCount,
      staffOnDuty: '4 / 5',
      totalPayments,
    };
  }, [reservations, rooms]);

  // Check-In Handler
  const handlePerformCheckIn = async () => {
    if (!selectedRes) return;
    try {
      await API.patch(`/reservations/${selectedRes.reservation_id}`, { status: 'Checked-In' }).catch(() => {});
      
      // Update local state
      setReservations((prev) =>
        prev.map((r) =>
          r.reservation_id === selectedRes.reservation_id ? { ...r, status: 'Checked-In' } : r
        )
      );

      // Update in-memory room to Occupied
      setRooms((prev) =>
        prev.map((r) =>
          String(r.room_number) === String(selectedRes.room_number) ? { ...r, status: 'Occupied' as const } : r
        )
      );

      // Persist to localStorage so refreshing the browser retains the Checked-In status & room occupation
      if (typeof window !== 'undefined') {
        try {
          const stored: Reservation[] = JSON.parse(localStorage.getItem('golden_hotel_reservations') || '[]');
          const idx = stored.findIndex((item) =>
            Number(item.reservation_id) === Number(selectedRes.reservation_id) ||
            (item.reference_code && selectedRes.reference_code && item.reference_code === selectedRes.reference_code) ||
            String(item.room_number) === String(selectedRes.room_number)
          );
          if (idx !== -1) {
            stored[idx] = { ...stored[idx], status: 'Checked-In' };
          } else {
            stored.push({ ...selectedRes, status: 'Checked-In' });
          }
          localStorage.setItem('golden_hotel_reservations', JSON.stringify(stored));

          // Set room to Occupied in localStorage
          const storedRooms: Room[] = JSON.parse(localStorage.getItem('golden_hotel_rooms') || '[]');
          const updatedRooms = storedRooms.map((rm: any) =>
            String(rm.room_number) === String(selectedRes.room_number) ? { ...rm, status: 'Occupied' } : rm
          );
          if (!updatedRooms.some((rm: any) => String(rm.room_number) === String(selectedRes.room_number))) {
            updatedRooms.push({ room_id: Date.now(), room_number: selectedRes.room_number, status: 'Occupied' } as Room);
          }
          localStorage.setItem('golden_hotel_rooms', JSON.stringify(updatedRooms));

          window.dispatchEvent(new Event('storage'));
        } catch {}
      }

      API.patch(`/rooms/${selectedRes.room_number}/status`, { status: 'Occupied' }).catch(() => {});

      // Add to personal activity log
      const newLog: ActivityLog = {
        id: Date.now(),
        action: 'Guest Checked In',
        actionAm: 'እንግዳ አስገብተዋል',
        detail: `Checked in ${selectedRes.guest_name} to Room ${selectedRes.room_number} • Keycard ${keycardNumber} issued (KYC verified)`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        type: 'checkin',
      };
      setActivityLogs((prev) => [newLog, ...prev]);

      const guestName = selectedRes.guest_name;
      const roomNum = selectedRes.room_number;
      setModalMode(null);
      setSelectedRes(null);

      // Auto-dismissing sleek toast message
      showToast(
        'success',
        lang === 'am' ? 'መግቢያው ተረጋግጧል!' : 'Check-In Confirmed!',
        lang === 'am'
          ? `${guestName} ወደ ክፍል ${roomNum} በተሳካ ሁኔታ ገብተዋል። የቁልፍ ካርድ ${keycardNumber} ተሰጥቷል።`
          : `Success! ${guestName} is now Checked-In to Room ${roomNum}. Keycard ${keycardNumber} assigned.`
      );

      // Broadcast check-in notification for bell dropdown & all staff dashboards
      broadcastToast(
        'success',
        lang === 'am' ? `እንግዳ ገብቷል (ክፍል ${roomNum})` : `Guest Checked-In (Room ${roomNum})`,
        lang === 'am'
          ? `እንግዳ ${guestName} ወደ ክፍል ${roomNum} ገብቷል።`
          : `Guest ${guestName} has checked into Room ${roomNum}.`,
        ['Receptionist', 'Front Desk', 'Housekeeping', 'Hotel Manager', 'Manager', 'Super Admin'],
        5000,
        'frontdesk'
      );
    } catch {
      showToast(
        'error',
        lang === 'am' ? 'የመግቢያ ስህተት' : 'Check-In Failed',
        lang === 'am' ? 'እንግዳውን ማስገባት አልተሳካም። እባክዎ እንደገና ይሞክሩ።' : 'Failed to perform check-in. Please try again.'
      );
    }
  };

  // Check-Out Handler
  const handlePerformCheckOut = async () => {
    if (!selectedRes) return;
    try {
      await API.post(`/reservations/${selectedRes.reservation_id}/checkout`, {}).catch(() => {});
      
      setReservations((prev) =>
        prev.map((r) =>
          r.reservation_id === selectedRes.reservation_id ? { ...r, status: 'Checked-Out' } : r
        )
      );

      // Persist to localStorage so refreshing the browser retains the Checked-Out status
      if (typeof window !== 'undefined') {
        try {
          const stored: Reservation[] = JSON.parse(localStorage.getItem('golden_hotel_reservations') || '[]');
          const idx = stored.findIndex((item) => Number(item.reservation_id) === Number(selectedRes.reservation_id));
          if (idx !== -1) {
            stored[idx] = { ...stored[idx], status: 'Checked-Out' };
          } else {
            stored.push({ ...selectedRes, status: 'Checked-Out' });
          }
          localStorage.setItem('golden_hotel_reservations', JSON.stringify(stored));

          // Update room status in localStorage to 'Cleaning' so Housekeeping is alerted
          const storedRooms = JSON.parse(localStorage.getItem('golden_hotel_rooms') || '[]');
          const updatedRooms = storedRooms.map((rm: any) =>
            rm.room_number === selectedRes.room_number ? { ...rm, status: 'Cleaning' } : rm
          );
          localStorage.setItem('golden_hotel_rooms', JSON.stringify(updatedRooms));

          // Also dispatch an urgent cleaning notification to Housekeeping queue
          const housekeepingTasks = JSON.parse(localStorage.getItem('golden_hotel_housekeeping_tasks') || '[]');
          const newCleaningTask = {
            id: `clean-${Date.now()}`,
            room_number: selectedRes.room_number,
            type: 'Turnover Cleaning (Checkout)',
            typeAm: 'የመውጫ ጽዳት እና ዝግጅት',
            guest_name: selectedRes.guest_name,
            checkout_time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            created_at: new Date().toISOString(),
            status: 'Cleaning',
            priority: 'Urgent',
            notes: `Guest ${selectedRes.guest_name} checked out. Room ${selectedRes.room_number} needs full linen change, sanitization & inspection.`,
          };
          localStorage.setItem('golden_hotel_housekeeping_tasks', JSON.stringify([newCleaningTask, ...housekeepingTasks]));

          // Also create an urgent housekeeping notification for the bell dropdown & cross-tab broadcast
          try {
            const notifTitle = lang === 'am'
              ? `አስቸኳይ የክፍል ጽዳት (ክፍል ${selectedRes.room_number})`
              : `Urgent Turnover Alert (Room ${selectedRes.room_number})`;
            const notifMsg = lang === 'am'
              ? `እንግዳ ${selectedRes.guest_name} ከክፍል ${selectedRes.room_number} ወጥተዋል። ክፍሉ ለአዲስ እንግዳ እንዲዘጋጅ አስቸኳይ ጽዳትና ፍተሻ ያስፈልገዋል።`
              : `Guest ${selectedRes.guest_name} checked out from Room ${selectedRes.room_number}. Urgent turnover cleaning and inspection required.`;

            broadcastToast(
              'warning',
              notifTitle,
              notifMsg,
              ['Housekeeping', 'Housekeeper', 'Receptionist', 'Front Desk', 'Hotel Manager', 'Manager', 'Super Admin'],
              6000,
              'housekeeping'
            );
          } catch {}

          // Update in-memory rooms state if present
          setRooms((prev) =>
            prev.map((rm) => (rm.room_number === selectedRes.room_number ? { ...rm, status: 'Cleaning' } : rm))
          );

          if (typeof window !== 'undefined') {
            window.dispatchEvent(new Event('storage'));
          }

          try {
            await API.patch(`/rooms/${selectedRes.room_number}/status`, { status: 'Cleaning' });
          } catch {}
        } catch {}
      }

      const newLog: ActivityLog = {
        id: Date.now(),
        action: 'Guest Checked Out',
        actionAm: 'እንግዳ አስወጥተዋል',
        detail: `Completed check-out for ${selectedRes.guest_name} from Room ${selectedRes.room_number} • Keycard returned • Room queued for housekeeping`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        type: 'checkout',
      };
      setActivityLogs((prev) => [newLog, ...prev]);

      const guestName = selectedRes.guest_name;
      const roomNum = selectedRes.room_number;
      setModalMode(null);
      setSelectedRes(null);

      showToast(
        'success',
        lang === 'am' ? 'መውጫው ተጠናቋል — ወደ ጽዳት ተልኳል!' : 'Check-Out Done — Cleaning Alert Sent!',
        lang === 'am'
          ? `የ${guestName} መውጫ ተጠናቋል (ክፍል ${roomNum})። ክፍሉ ወዲያውኑ እንዲጸዳ ለሀውስ ኪፒንግ (Housekeeping) መልእክት ተልኳል!`
          : `Success! Check-out complete for ${guestName}. Room ${roomNum} marked "Cleaning" and urgent dispatch message sent to Housekeeping!`
      );
    } catch {
      showToast(
        'error',
        lang === 'am' ? 'የመውጫ ስህተት' : 'Check-Out Failed',
        lang === 'am' ? 'እንግዳውን ማስወጣት አልተሳካም።' : 'Failed to perform check-out.'
      );
    }
  };

  // Process Front Desk Payment
  const handleProcessPayment = () => {
    if (!paymentAmount || isNaN(Number(paymentAmount)) || Number(paymentAmount) <= 0) {
      showToast(
        'error',
        lang === 'am' ? 'ትክክለኛ ያልሆነ መጠን' : 'Invalid Amount',
        lang === 'am' ? 'እባክዎ ትክክለኛ የክፍያ መጠን ያስገቡ።' : 'Please enter a valid payment amount.'
      );
      return;
    }

    const receipt = {
      receiptNumber: `REC-${Date.now().toString().slice(-6)}`,
      guestName: selectedRes ? selectedRes.guest_name : 'Walk-In Guest',
      roomNumber: selectedRes ? selectedRes.room_number : 'Front Desk',
      amount: Number(paymentAmount),
      method: paymentMethod,
      ref: paymentRef || `REF-${Math.floor(100000 + Math.random() * 900000)}`,
      timestamp: new Date().toLocaleString(),
      cashier: user?.full_name || 'Front Desk Receptionist',
    };

    setPaymentSuccessReceipt(receipt);

    savePaidReceiptToHistory({
      reference: receipt.receiptNumber,
      receiptType: 'Room Reservation Receipt',
      guestName: receipt.guestName,
      location: `Room ${receipt.roomNumber}`,
      paymentMethod: receipt.method,
      paymentReference: receipt.ref,
      statusLabel: 'Paid at Front Desk',
      subtotal: receipt.amount,
      total: receipt.amount,
      currency: 'ETB',
      items: [
        {
          name: `Room ${receipt.roomNumber} Folio Payment`,
          qty: 1,
          unitPrice: receipt.amount,
          totalPrice: receipt.amount,
        },
      ],
    });

    const newLog: ActivityLog = {
      id: Date.now(),
      action: 'Payment Processed',
      actionAm: 'ክፍያ ተቀብለዋል',
      detail: `Collected ETB ${Number(paymentAmount).toLocaleString()} via ${paymentMethod} (Ref: ${receipt.ref}) from ${receipt.guestName}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      type: 'payment',
    };
    setActivityLogs((prev) => [newLog, ...prev]);

    showToast(
      'success',
      lang === 'am' ? 'ክፍያ ተመዝግቧል!' : 'Payment Recorded!',
      lang === 'am'
        ? `${Number(paymentAmount).toLocaleString()} ብር በ${paymentMethod} ተመዝግቧል (ደረሰኝ #${receipt.receiptNumber})`
        : `Successfully collected ETB ${Number(paymentAmount).toLocaleString()} via ${paymentMethod} from ${receipt.guestName}.`
    );
  };

  // Open New Booking Modal helper
  const openNewBookingModal = (preselectedRoomId?: string | number) => {
    const available = rooms.filter((r) => r.status === 'Available');
    if (preselectedRoomId) {
      setWalkinRoomId(String(preselectedRoomId));
    } else if (available.length > 0) {
      setWalkinRoomId(String(available[0].room_id));
    } else if (rooms.length > 0) {
      setWalkinRoomId(String(rooms[0].room_id));
    } else {
      setWalkinRoomId('1');
    }
    setWalkinCheckIn(new Date().toISOString().slice(0, 10));
    setWalkinNights(1);
    setWalkinBookingType('Checked-In');
    setWalkinGuestName('');
    setWalkinPhone('');
    setWalkinEmail('');
    setWalkinIdNumber('');
    setWalkinIdType('National ID / Fayda');
    setWalkinNotes('');
    setShowNameDropdown(false);
    setModalMode('new-booking');
  };

  // Change room status directly from Receptionist dashboard
  const handleUpdateRoomStatus = async (roomNumber: string, newStatus: Room['status']) => {
    try {
      setRooms((prev) =>
        prev.map((r) => (String(r.room_number) === String(roomNumber) ? { ...r, status: newStatus } : r))
      );

      if (typeof window !== 'undefined') {
        const storedRooms: Room[] = JSON.parse(localStorage.getItem('golden_hotel_rooms') || '[]');
        const updated = storedRooms.map((r) =>
          String(r.room_number) === String(roomNumber) ? { ...r, status: newStatus } : r
        );
        if (!updated.some((r) => String(r.room_number) === String(roomNumber))) {
          const match = rooms.find((r) => String(r.room_number) === String(roomNumber));
          updated.push({
            room_id: match?.room_id || Date.now(),
            room_number: roomNumber,
            status: newStatus,
            type_name: match?.type_name || 'Standard Room',
            price_per_night: match?.price_per_night || 2200,
          } as Room);
        }
        localStorage.setItem('golden_hotel_rooms', JSON.stringify(updated));

        if (newStatus === 'Cleaning') {
          const storedTasks = JSON.parse(localStorage.getItem('golden_hotel_housekeeping_tasks') || '[]');
          const newTask = {
            id: `clean-${Date.now()}`,
            room_number: roomNumber,
            type: 'Turnover Cleaning',
            typeAm: 'የክፍል ጽዳት',
            status: 'Cleaning',
            priority: 'Normal',
            created_at: new Date().toISOString(),
            notes: `Room ${roomNumber} flagged for cleaning by Receptionist.`,
          };
          localStorage.setItem('golden_hotel_housekeeping_tasks', JSON.stringify([newTask, ...storedTasks]));
        }

        window.dispatchEvent(new Event('storage'));
      }

      await API.patch(`/rooms/${roomNumber}/status`, { status: newStatus }).catch(() => {});

      showToast(
        'success',
        lang === 'am' ? 'የክፍል ሁኔታ ተቀይሯል!' : 'Room Status Updated!',
        lang === 'am'
          ? `ክፍል ${roomNumber} ወደ "${newStatus}" ተቀይሯል።`
          : `Room ${roomNumber} status successfully set to "${newStatus}".`
      );
    } catch {
      showToast('error', 'Error', 'Failed to update room status.');
    }
  };

  // Handle Walk-in Quick Booking & Advance Reservations
  const handleCreateWalkin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isWalkinSubmitting) return;

    if (!walkinGuestName.trim() || !walkinPhone.trim()) {
      showToast(
        'error',
        lang === 'am' ? 'ያልተሟላ መረጃ' : 'Missing Information',
        lang === 'am' ? 'እባክዎ የእንግዳውን ሙሉ ስም እና ስልክ ቁጥር ያስገቡ።' : 'Please fill in guest name and contact number.'
      );
      return;
    }

    const chosenRoom =
      rooms.find((r) => String(r.room_id) === walkinRoomId || String(r.room_number) === walkinRoomId) ||
      rooms.find((r) => r.status === 'Available') ||
      { room_id: 1, room_number: '101', price_per_night: 2200, type_name: 'Standard Room', status: 'Available' as const };

    // Prevent booking if room is already Occupied or currently active
    const isRoomAlreadyTaken =
      (chosenRoom as any).status === 'Occupied' ||
      reservations.some(
        (r) =>
          String(r.room_number) === String(chosenRoom.room_number) &&
          (r.status === 'Checked-In' || r.status === 'Confirmed')
      );

    if (isRoomAlreadyTaken) {
      showToast(
        'error',
        lang === 'am' ? 'ክፍሉ ቀደም ሲል ተይዟል' : 'Room Already Reserved',
        lang === 'am'
          ? `ይህ ክፍል (ክፍል ${chosenRoom.room_number}) ቀደም ሲል ተይዟል (Already Reserved)! እባክዎ ሌላ ክፍት ክፍል ይምረጡ።`
          : `Room ${chosenRoom.room_number} is already occupied or reserved! Please choose another room.`
      );
      return;
    }

    setIsWalkinSubmitting(true);

    const nightRate = Number(chosenRoom.price_per_night || (chosenRoom as any).base_price) || 2200;
    const nights = Math.max(1, walkinNights || 1);
    const total = nightRate * nights;

    const checkInDate = walkinCheckIn || new Date().toISOString().slice(0, 10);
    const checkOutDate = new Date(new Date(checkInDate).getTime() + nights * 86400000)
      .toISOString()
      .slice(0, 10);

    const isDirectCheckIn = walkinBookingType === 'Checked-In';

    // Generate a unique reference code: GH-XXXXXX
    const refCode = 'GH-' + Math.floor(100000 + Math.random() * 900000).toString();

    const newRes: Reservation = {
      reservation_id: Date.now(),
      guest_name: walkinGuestName.trim(),
      guest_phone: walkinPhone.trim(),
      guest_email: walkinEmail.trim() || `${walkinGuestName.toLowerCase().replace(/\s+/g, '.')}@hotelguest.com`,
      guest_id_number: walkinIdNumber.trim() || 'ET-FAYDA-' + Math.floor(10000 + Math.random() * 90000),
      identification_type: walkinIdType || 'National ID / Fayda',
      room_number: String(chosenRoom.room_number),
      check_in_date: checkInDate,
      check_out_date: checkOutDate,
      status: isDirectCheckIn ? 'Checked-In' : 'Confirmed',
      total_amount: total,
      notes: walkinNotes.trim() || (isDirectCheckIn ? 'Direct Front Desk Walk-In Check-In' : 'Front Desk Advance Reservation'),
      guests_count: 1,
      created_at: new Date().toISOString(),
      reference_code: refCode,
    };

    try {
      // 1. Send to backend API first
      const res = await API.post('/reservations', {
        guest_name: newRes.guest_name,
        phone_number: newRes.guest_phone,
        email: newRes.guest_email,
        room_id: chosenRoom.room_id,
        room_number: chosenRoom.room_number,
        check_in_date: newRes.check_in_date,
        check_out_date: newRes.check_out_date,
        total_amount: total,
        identification_number: newRes.guest_id_number,
        identification_type: newRes.identification_type,
        notes: newRes.notes,
        status: newRes.status,
      });

      if (res?.data?.reservation_id) {
        newRes.reservation_id = res.data.reservation_id;
      }
      // Capture reference_code returned from backend if available
      if (res?.data?.reference_code) {
        newRes.reference_code = res.data.reference_code;
      }
    } catch (err: any) {
      if (
        err?.response?.status === 409 ||
        err?.status === 409 ||
        err?.response?.data?.message?.includes('ተይዟል') ||
        err?.response?.data?.message?.includes('already reserved')
      ) {
        showToast(
          'error',
          lang === 'am' ? 'ክፍሉ ቀደም ሲል ተይዟል' : 'Room Already Reserved',
          err?.response?.data?.message ||
            (lang === 'am'
              ? `ይህ ክፍል (ክፍል ${chosenRoom.room_number}) ቀደም ሲል ተይዟል (Already Reserved)! እባክዎ ሌላ ክፍት ክፍል ይምረጡ።`
              : `Room ${chosenRoom.room_number} is already reserved! Please choose another room.`)
        );
        setIsWalkinSubmitting(false);
        return;
      }
    }

    try {
      // 2. Update in-memory state
      setReservations((prev) => [newRes, ...prev]);

      // 3. Persist to localStorage (golden_hotel_reservations)
      if (typeof window !== 'undefined') {
        try {
          const storedRes = JSON.parse(localStorage.getItem('golden_hotel_reservations') || '[]');
          localStorage.setItem('golden_hotel_reservations', JSON.stringify([newRes, ...storedRes]));

          if (isDirectCheckIn) {
            const storedRooms: Room[] = JSON.parse(localStorage.getItem('golden_hotel_rooms') || '[]');
            const updatedRooms = storedRooms.map((rm: any) =>
              String(rm.room_number) === String(chosenRoom.room_number) ? { ...rm, status: 'Occupied' } : rm
            );
            if (!updatedRooms.some((rm: any) => String(rm.room_number) === String(chosenRoom.room_number))) {
              updatedRooms.push({
                room_id: chosenRoom.room_id,
                room_number: String(chosenRoom.room_number),
                status: 'Occupied',
                type_name: chosenRoom.type_name || 'Standard Room',
                price_per_night: nightRate,
              } as Room);
            }
            localStorage.setItem('golden_hotel_rooms', JSON.stringify(updatedRooms));
          }

          window.dispatchEvent(new Event('storage'));
        } catch {}
      }

      // 4. Update in-memory room if direct check-in
      if (isDirectCheckIn) {
        setRooms((prev) =>
          prev.map((r) =>
            String(r.room_number) === String(chosenRoom.room_number) ? { ...r, status: 'Occupied' as const } : r
          )
        );
        API.patch(`/rooms/${chosenRoom.room_number}/status`, { status: 'Occupied' }).catch(() => {});
      }

    // Detect if this is a returning guest (matched before saving)
    const guestKey = newRes.guest_name.toLowerCase().trim();
    const existingStats = guestStayStats.get(guestKey);
    const isReturning = Boolean(existingStats && existingStats.count >= 1);
    const stayCount = existingStats ? existingStats.count + 1 : 1;

    // Activity log & toast
    const newLog: ActivityLog = {
      id: Date.now(),
      action: isReturning ? 'Returning Guest Checked-In' : (isDirectCheckIn ? 'Walk-In Booking Created' : 'Reservation Created'),
      actionAm: isReturning
        ? `ተመላሽ እንግዳ ተመዝግቧል (${stayCount}ኛ ቆይታ)`
        : (isDirectCheckIn ? 'አዲስ እንግዳ ተመዝግቧል' : 'አዲስ ሬዘርቬሽን ተመዝግቧል'),
      detail: `${isDirectCheckIn ? 'Walk-in check-in' : 'Reservation'} for ${newRes.guest_name} in Room ${chosenRoom.room_number} (${checkInDate} → ${checkOutDate}) • Total: ETB ${total.toLocaleString()}${isReturning ? ` • ${stayCount}${lang === 'am' ? 'ኛ ቆይታ' : ' stay(s)'}` : ''}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      type: 'booking',
    };
    setActivityLogs((prev) => [newLog, ...prev]);

    setModalMode(null);
    setWalkinGuestName('');
    setWalkinPhone('');
    setWalkinEmail('');
    setWalkinIdNumber('');
    setWalkinNotes('');

      showToast(
        'success',
        lang === 'am'
          ? (isReturning
              ? `ተመላሽ እንግዳ ${newRes.guest_name} እንደገና ገብቷል! (${stayCount}ኛ ቆይታ)`
              : (isDirectCheckIn ? 'አዲስ እንግዳ ገብቷል!' : 'ሬዘርቬሽን ተመዝግቧል!'))
          : (isReturning
              ? `Welcome back, ${newRes.guest_name}! (Stay #${stayCount})`
              : (isDirectCheckIn ? 'Walk-In Check-In Complete!' : 'Reservation Registered!')),
        lang === 'am'
          ? `${newRes.guest_name} ወደ ክፍል ${chosenRoom.room_number} ${isReturning ? `ተሰጥቷቸዋል — ${stayCount}ኛ ቆይታቸው! 🎉` : 'በተሳካ ሁኔታ ተመዝግቧል።'}`
          : `${newRes.guest_name} assigned to Room ${chosenRoom.room_number}.${isReturning ? ` Loyalty stay #${stayCount} recorded! 🎉` : ''}`
      );

      // Broadcast new guest arrival / check-in notification for bell dropdown & all staff dashboards
      broadcastToast(
        isDirectCheckIn ? 'success' : 'info',
        lang === 'am'
          ? (isDirectCheckIn ? `እንግዳ ገብቷል (ክፍል ${chosenRoom.room_number})` : `አዲስ የእንግዳ ምዝገባ (ክፍል ${chosenRoom.room_number})`)
          : (isDirectCheckIn ? `Guest Checked-In (Room ${chosenRoom.room_number})` : `New Guest Arrival (Room ${chosenRoom.room_number})`),
        lang === 'am'
          ? (isDirectCheckIn ? `እንግዳ ${newRes.guest_name} ወደ ክፍል ${chosenRoom.room_number} ገብቷል።` : `አዲስ እንግዳ ${newRes.guest_name} ለክፍል ${chosenRoom.room_number} ተመዝግቧል፤ መግቢያ ይጠብቃል።`)
          : (isDirectCheckIn ? `Guest ${newRes.guest_name} checked into Room ${chosenRoom.room_number}.` : `Guest ${newRes.guest_name} registered for Room ${chosenRoom.room_number} awaiting check-in.`),
        ['Receptionist', 'Front Desk', 'Hotel Manager', 'Manager', 'Super Admin'],
        5000,
        'frontdesk'
      );
    } finally {
      setIsWalkinSubmitting(false);
    }
  };

  // Open edit modal and pre-populate form fields from selected reservation
  const openEditModal = (res: Reservation) => {
    setSelectedRes(res);
    setEditGuestName(res.guest_name || '');
    setEditGuestPhone(res.guest_phone || '');
    setEditGuestEmail(res.guest_email || '');
    setEditGuestIdNumber(res.guest_id_number || '');
    setEditIdType(res.identification_type || 'National ID / Fayda');
    setEditCheckIn(res.check_in_date || '');
    setEditCheckOut(res.check_out_date || '');
    setEditRoomNumber(res.room_number || '');
    setEditTotalAmount(String(res.total_amount || ''));
    setEditNotes(res.notes || '');
    setEditStatus(res.status || 'Confirmed');
    setModalMode('edit-guest');
  };

  // Save edited guest & reservation info to backend + update local state
  const handleSaveEditGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRes) return;
    setEditSaving(true);
    try {
      const payload = {
        guest_name: editGuestName,
        full_name: editGuestName,
        phone_number: editGuestPhone,
        guest_phone: editGuestPhone,
        email: editGuestEmail,
        guest_email: editGuestEmail,
        identification_number: editGuestIdNumber,
        identification_type: editIdType,
        check_in_date: editCheckIn,
        check_out_date: editCheckOut,
        room_number: editRoomNumber,
        total_amount: Number(editTotalAmount),
        notes: editNotes,
        status: editStatus,
      };

      await API.patch(`/reservations/${selectedRes.reservation_id}`, payload).catch(() => {});

      // Update local state immediately
      setReservations((prev) =>
        prev.map((r) =>
          r.reservation_id === selectedRes.reservation_id
            ? {
                ...r,
                guest_name: editGuestName,
                guest_phone: editGuestPhone,
                guest_email: editGuestEmail,
                guest_id_number: editGuestIdNumber,
                identification_type: editIdType,
                check_in_date: editCheckIn,
                check_out_date: editCheckOut,
                room_number: editRoomNumber,
                total_amount: Number(editTotalAmount),
                notes: editNotes,
                status: editStatus as Reservation['status'],
              }
            : r
        )
      );

      // Sync to localStorage
      if (typeof window !== 'undefined') {
        try {
          const stored = JSON.parse(localStorage.getItem('golden_hotel_reservations') || '[]');
          const updated = stored.map((item: any) =>
            item.reservation_id === selectedRes.reservation_id
              ? {
                  ...item,
                  guest_name: editGuestName,
                  guest_phone: editGuestPhone,
                  guest_email: editGuestEmail,
                  guest_id_number: editGuestIdNumber,
                  identification_type: editIdType,
                  check_in_date: editCheckIn,
                  check_out_date: editCheckOut,
                  room_number: editRoomNumber,
                  total_amount: Number(editTotalAmount),
                  notes: editNotes,
                  status: editStatus,
                }
              : item
          );
          localStorage.setItem('golden_hotel_reservations', JSON.stringify(updated));
        } catch {}
      }

      // If dossier modal is open for this guest, update it live
      if (dossierGuest && dossierGuest.reservation_id === selectedRes.reservation_id) {
        setDossierGuest((prev) =>
          prev
            ? {
                ...prev,
                guest_name: editGuestName,
                guest_phone: editGuestPhone,
                guest_email: editGuestEmail,
                guest_id_number: editGuestIdNumber,
                identification_type: editIdType,
                check_in_date: editCheckIn,
                check_out_date: editCheckOut,
                room_number: editRoomNumber,
                total_amount: Number(editTotalAmount),
                notes: editNotes,
                status: editStatus as Reservation['status'],
              }
            : null
        );
      }

      const newLog: ActivityLog = {
        id: Date.now(),
        action: 'Reservation Edited',
        actionAm: 'ሬዘርቬሽን ተስተካክሏል',
        detail: `Updated guest info for ${editGuestName} — Room ${editRoomNumber} (${editCheckIn} → ${editCheckOut})`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        type: 'booking',
      };
      setActivityLogs((prev) => [newLog, ...prev]);

      const updatedName = editGuestName;
      setModalMode(null);
      setSelectedRes(null);

      showToast(
        'success',
        lang === 'am' ? 'መረጃው ተስተካክሏል!' : 'Guest Info Updated!',
        lang === 'am'
          ? `የ${updatedName} መረጃ እና ሬዘርቬሽን በተሳካ ሁኔታ ተስተካክሏል።`
          : `Guest and stay information updated successfully for ${updatedName}.`
      );
    } catch {
      showToast(
        'error',
        lang === 'am' ? 'ስህተት ተከስቷል' : 'Update Failed',
        lang === 'am' ? 'መረጃውን ማስተካከል አልተሳካም።' : 'Error saving changes.'
      );
    } finally {
      setEditSaving(false);
    }
  };

  // Delete reservation with confirmation
  const handleDeleteReservation = async () => {
    if (!selectedRes) return;
    const targetIdStr = String(selectedRes.reservation_id);
    const deletedName = selectedRes.guest_name;
    const roomNum = selectedRes.room_number;
    const wasOccupied = selectedRes.status === 'Checked-In';

    try {
      // 1. Delete from backend database
      await API.delete(`/reservations/${selectedRes.reservation_id}`).catch((err) => {
        console.warn('Backend delete notice:', err);
      });

      // 2. Remove immediately from in-memory reservations state
      setReservations((prev) =>
        prev.filter((r) => String(r.reservation_id) !== targetIdStr)
      );

      // 3. Free the room if it was occupied
      if (wasOccupied) {
        setRooms((prev) =>
          prev.map((rm) =>
            String(rm.room_number) === String(roomNum) ? { ...rm, status: 'Available' as const } : rm
          )
        );
        API.patch(`/rooms/${roomNum}/status`, { status: 'Available' }).catch(() => {});
      }

      // 4. Update localStorage: remove reservation, record in deleted list, clean notifications
      if (typeof window !== 'undefined') {
        try {
          // Remove from stored reservations
          const stored = JSON.parse(localStorage.getItem('golden_hotel_reservations') || '[]');
          const updated = stored.filter((item: any) => String(item.reservation_id) !== targetIdStr);
          localStorage.setItem('golden_hotel_reservations', JSON.stringify(updated));

          // Record in permanent deleted set so re-fetches/samples never revive it
          const deletedList: string[] = JSON.parse(localStorage.getItem('golden_hotel_deleted_reservations') || '[]');
          if (!deletedList.includes(targetIdStr)) {
            deletedList.push(targetIdStr);
            localStorage.setItem('golden_hotel_deleted_reservations', JSON.stringify(deletedList));
          }

          if (wasOccupied) {
            const storedRooms = JSON.parse(localStorage.getItem('golden_hotel_rooms') || '[]');
            const updatedRooms = storedRooms.map((rm: any) =>
              String(rm.room_number) === String(roomNum) ? { ...rm, status: 'Available' } : rm
            );
            localStorage.setItem('golden_hotel_rooms', JSON.stringify(updatedRooms));
          }

          // Clean up related notifications from bell dropdown
          const currentNotifs = JSON.parse(localStorage.getItem('golden_hotel_notifications') || '[]');
          const filteredNotifs = currentNotifs.filter((n: any) =>
            !n.id?.includes(targetIdStr) &&
            !n.message?.includes(deletedName)
          );
          localStorage.setItem('golden_hotel_notifications', JSON.stringify(filteredNotifs));

          window.dispatchEvent(new Event('storage'));
        } catch {}
      }

      if (dossierGuest && String(dossierGuest.reservation_id) === targetIdStr) {
        setDossierGuest(null);
      }

      const newLog: ActivityLog = {
        id: Date.now(),
        action: 'Reservation Deleted',
        actionAm: 'ሬዘርቬሽን ተሰርዟል',
        detail: `Deleted reservation for ${deletedName} — Room ${roomNum}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        type: 'booking',
      };
      setActivityLogs((prev) => [newLog, ...prev]);

      setModalMode(null);
      setSelectedRes(null);

      showToast(
        'info',
        lang === 'am' ? 'ሬዘርቬሽን ተሰርዟል' : 'Reservation Deleted',
        lang === 'am'
          ? `የ${deletedName} ሬዘርቬሽን ከዳታቤዝ ተሰርዟል፤ ክፍሉ ክፍት ሆኗል።`
          : `Reservation for ${deletedName} has been deleted and room released.`
      );
    } catch {
      showToast(
        'error',
        lang === 'am' ? 'ስህተት ተከስቷል' : 'Delete Failed',
        lang === 'am' ? 'ሬዘርቬሽኑን መሰረዝ አልተሳካም።' : 'Error deleting reservation.'
      );
    }
  };

  // Update stay status from Dossier modal
  const handleUpdateStayStatus = async (resId: number, newStatus: Reservation['status']) => {
    try {
      await API.patch(`/reservations/${resId}`, { status: newStatus }).catch(() => {});

      setReservations((prev) =>
        prev.map((r) => (r.reservation_id === resId ? { ...r, status: newStatus } : r))
      );

      if (dossierGuest && dossierGuest.reservation_id === resId) {
        setDossierGuest((prev) => (prev ? { ...prev, status: newStatus } : null));
      }

      if (typeof window !== 'undefined') {
        try {
          const stored = JSON.parse(localStorage.getItem('golden_hotel_reservations') || '[]');
          const updated = stored.map((item: any) =>
            item.reservation_id === resId ? { ...item, status: newStatus } : item
          );
          localStorage.setItem('golden_hotel_reservations', JSON.stringify(updated));
        } catch {}
      }

      showToast(
        'success',
        lang === 'am' ? 'ሁኔታ ተቀይሯል' : 'Status Updated',
        lang === 'am'
          ? `የሬዘርቬሽን #${resId} ሁኔታ ወደ "${newStatus}" ተቀይሯል።`
          : `Reservation #${resId} status updated to "${newStatus}".`
      );
    } catch {
      showToast('error', 'Error', 'Failed to update stay status.');
    }
  };

  // Toggle Personal Task
  const toggleTask = (taskId: number) => {
    setPersonalTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, done: !t.done } : t))
    );
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskText.trim()) return;
    const task: PersonalTask = {
      id: Date.now(),
      text: newTaskText.trim(),
      textAm: newTaskText.trim(),
      done: false,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setPersonalTasks((prev) => [task, ...prev]);
    setNewTaskText('');
  };

  // Toggle Guest Request Status
  const toggleRequestStatus = (reqId: number) => {
    setGuestRequests((prev) =>
      prev.map((r) => {
        if (r.id !== reqId) return r;
        const nextStatus: GuestRequest['status'] =
          r.status === 'Pending' ? 'In-Progress' : r.status === 'In-Progress' ? 'Completed' : 'Pending';
        return { ...r, status: nextStatus };
      })
    );
  };

  // Add Item to Restaurant POS Cart
  const addToCart = (item: PosItem) => {
    if (!item) return;
    const safeId = Number(item.id) || Date.now();
    const safeItem: PosItem = {
      ...item,
      id: safeId,
      name: item.name || 'Custom Dining Item',
      nameAm: item.nameAm || item.name || 'ልዩ ምግብ',
      price: Number(item.price) || 150,
    };
    setPosCart((prev) => {
      const existing = prev.find((c) => Number(c?.item?.id) === safeId);
      if (existing) {
        return prev.map((c) =>
          Number(c?.item?.id) === safeId ? { ...c, quantity: (Number(c.quantity) || 1) + 1 } : c
        );
      }
      return [...prev, { item: safeItem, quantity: 1 }];
    });
  };

  // Update Item Quantity in Cart
  const updateCartQty = (itemId: number, delta: number) => {
    setPosCart((prev) =>
      prev
        .map((c) => {
          if (Number(c?.item?.id) === Number(itemId)) {
            const nextQty = (Number(c.quantity) || 1) + delta;
            return nextQty > 0 ? { ...c, quantity: nextQty } : null;
          }
          return c;
        })
        .filter(Boolean) as PosCartItem[]
    );
  };

  // Place Room Dining Order
  const handlePlaceRoomOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (posCart.length === 0) {
      showToast(
        'error',
        lang === 'am' ? 'ባዶ ትዕዛዝ' : 'Cart is Empty',
        lang === 'am' ? 'እባክዎ መጀመሪያ ከምናሌው ምግብ ወይም መጠጥ ይምረጡ።' : 'Please select at least one item from the menu.'
      );
      return;
    }

    const assignedRoom =
      posSelectedRoom ||
      reservations.find((r) => r.status === 'Checked-In')?.room_number ||
      rooms.find((r) => r.status === 'Occupied')?.room_number ||
      '101';
    const targetGuest =
      reservations.find((r) => String(r.room_number) === assignedRoom)?.guest_name || 'In-House Guest';
    const total = posCart.reduce((sum, c) => sum + c.item.price * c.quantity, 0);
    const orderNo = `RO-${Math.floor(1000 + Math.random() * 9000)}`;

    const newOrder: RoomOrder = {
      id: Date.now(),
      orderNumber: orderNo,
      roomNumber: assignedRoom,
      guestName: targetGuest,
      items: posCart.map((c) => ({ name: c.item.name, qty: c.quantity, price: c.item.price })),
      total,
      paymentType: posPaymentType,
      time: 'Just now',
      status: 'Kitchen',
    };

    setRoomOrders((prev) => [newOrder, ...prev]);

    // If Room Charge, automatically update reservation total amount on the guest's folio
    if (posPaymentType === 'Room Charge') {
      setReservations((prev) =>
        prev.map((r) =>
          String(r.room_number) === assignedRoom ? { ...r, total_amount: Number(r.total_amount) + total } : r
        )
      );
    }

    const newLog: ActivityLog = {
      id: Date.now(),
      action: 'Room Dining Order Dispatched',
      actionAm: 'የክፍል ምግብ ትዕዛዝ ተልኳል',
      detail: `Ticket #${orderNo} sent to kitchen for Room ${assignedRoom} (${targetGuest}) • Total: ETB ${total.toLocaleString()} (${posPaymentType})`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      type: 'request',
    };
    setActivityLogs((prev) => [newLog, ...prev]);

    setPosCart([]);
    setPosOrderNote('');

    showToast(
      'success',
      lang === 'am' ? 'የክፍል ምግብ ትዕዛዝ ተልኳል!' : 'Room Dining Order Sent!',
      lang === 'am'
        ? `ትዕዛዝ #${orderNo} ወደ ኩሽና ተልኳል (ክፍል ${assignedRoom} • ${targetGuest})። ሂሳብ: ${total.toLocaleString()} ብር (${posPaymentType})`
        : `Order #${orderNo} dispatched to kitchen for Room ${assignedRoom} (${targetGuest}). Total: ETB ${total.toLocaleString()} (${posPaymentType}).`
    );
  };

  const receptionistSidebar = (
    <div className="flex flex-col gap-1">
      {/* Quick Walk-in Button */}
      <button
        onClick={() => openNewBookingModal()}
        className="w-full mb-2 px-3 py-2.5 bg-[#183B36] hover:bg-[#122e2a] text-white rounded-xl text-xs font-bold shadow-sm transition flex items-center gap-2 cursor-pointer"
      >
        <Plus className="w-4 h-4 text-[#D4AF37] shrink-0" />
        <span className="truncate">{lang === 'am' ? 'አዲስ እንግዳ መዝግብ' : 'Quick Walk-in'}</span>
      </button>

      {/* Nav Items */}
      {[
        {
          id: 'overview',
          label: { en: 'Reception Overview', am: 'የሪሴፕሽን ዳሽቦርድ' },
          icon: <Sparkles className="w-4 h-4 shrink-0" />,
          badge: null,
        },
        {
          id: 'reservations',
          label: { en: 'Reservations', am: 'ሬዘርቬሽኖች' },
          icon: <CalendarCheck className="w-4 h-4 shrink-0" />,
          badge: reservations.length > 0 ? reservations.length : null,
          badgeColor: 'bg-blue-100 text-blue-700',
        },
        {
          id: 'rooms',
          label: { en: 'Room Matrix & Availability', am: 'የክፍሎች ሁኔታ' },
          icon: <DoorOpen className="w-4 h-4 shrink-0" />,
          badge: rooms.length > 0 ? rooms.length : null,
          badgeColor: 'bg-slate-100 text-slate-600',
        },
        {
          id: 'pos',
          label: { en: 'Restaurant POS & Dining', am: 'ሬስቶራንት & POS' },
          icon: <UtensilsCrossed className="w-4 h-4 shrink-0 text-orange-500" />,
          badge: null,
          badgeColor: '',
        },
        {
          id: 'requests',
          label: { en: 'Guest Service Requests', am: 'የእንግዶች ጥያቄ' },
          icon: <Bell className="w-4 h-4 shrink-0 text-amber-500" />,
          badge: guestRequests.length > 0 ? guestRequests.length : null,
          badgeColor: 'bg-amber-100 text-amber-700',
        },
        {
          id: 'complaints',
          label: { en: 'Guest Complaints', am: 'ቅሬታዎች' },
          icon: <MessageSquareWarning className="w-4 h-4 shrink-0 text-rose-500" />,
          badge: complaints.filter(c => c.status === 'Open' || c.status === 'In Progress').length || null,
          badgeColor: 'bg-rose-100 text-rose-700',
        },
        {
          id: 'payments',
          label: { en: 'Payments & QR Verify', am: 'ክፍያዎች እና QR ማረጋገጫ' },
          icon: <DollarSign className="w-4 h-4 shrink-0 text-emerald-500" />,
          badge: null,
          badgeColor: '',
        },
        {
          id: 'my-activity',
          label: { en: 'My Tasks & Activity History', am: 'የግል ስራዎች እና ታሪክ' },
          icon: <History className="w-4 h-4 shrink-0 text-blue-500" />,
          badge: null,
          badgeColor: '',
        },
      ].map((tab) => (
        <button
          key={tab.id}
          onClick={() => {
            setActiveTab(tab.id as any);
            if (tab.id === 'complaints') fetchComplaints();
          }}
          className={`w-full px-3 py-2.5 rounded-xl text-xs font-semibold transition flex items-center gap-2.5 cursor-pointer group ${
            activeTab === tab.id
              ? 'bg-[#183B36] text-[#D4AF37] shadow-sm font-bold'
              : 'text-[#6B5E55] hover:bg-[#EDE8DF] hover:text-[#183B36]'
          }`}
        >
          {tab.icon}
          <span className="flex-1 text-left leading-tight truncate">
            {lang === 'am' ? tab.label.am : tab.label.en}
          </span>
          {tab.badge !== null && (
            <span
              className={`shrink-0 text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                activeTab === tab.id
                  ? 'bg-[#D4AF37]/20 text-[#D4AF37]'
                  : tab.badgeColor || 'bg-gray-100 text-gray-600'
              }`}
            >
              {tab.badge}
            </span>
          )}
        </button>
      ))}
    </div>
  );

  return (
    <RoleDashboardShell
      role="Receptionist"
      title={{ en: 'Front Desk Reception Dashboard', am: 'የፊት ጠረጴዛ እና ሪሴፕሽን ዳሽቦርድ' }}
      subtitle={{
        en: 'Real-time financial performance, room occupancy, guest services, and workforce',
        am: 'የእውነተኛ ጊዜ የፋይናንስ አፈፃፀም፣ የክፍል ተይዞታ፣ የእንግዳ አገልግሎቶች እና ሰራተኞች',
      }}
      icon={<CalendarCheck className="w-8 h-8 text-blue-600" />}
      sidebar={receptionistSidebar}
      quickLinks={[
        {
          label: { en: 'All Reservations', am: 'ሁሉም ሬዘርቬሽን' },
          onClick: () => setActiveTab('reservations'),
          icon: <CalendarCheck className="w-4 h-4 text-emerald-600" />,
        },
        {
          label: { en: 'Rooms Status', am: 'የክፍሎች ሁኔታ' },
          onClick: () => setActiveTab('rooms'),
          icon: <DoorOpen className="w-4 h-4 text-blue-600" />,
        },
        {
          label: { en: 'Restaurant POS', am: 'ሬስቶራንት & ባር' },
          onClick: () => setActiveTab('pos'),
          icon: <UtensilsCrossed className="w-4 h-4 text-orange-600" />,
        },
      ]}
    >
      {/* =========================================================
          AUTO-DISMISSING TOAST NOTIFICATION POPUP
          ========================================================= */}
      {toast && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[99999] max-w-lg w-[92vw] sm:w-[480px] pointer-events-auto animate-in fade-in slide-in-from-top-4 duration-300">
          <div
            className={`p-4 rounded-2xl shadow-2xl border flex items-start gap-3 relative overflow-hidden backdrop-blur-xl ${
              toast.type === 'success'
                ? 'bg-[#183B36] text-white border-emerald-400/50 shadow-emerald-950/40 ring-1 ring-emerald-400/30'
                : toast.type === 'error'
                ? 'bg-rose-950 text-white border-rose-500/50 shadow-rose-950/40 ring-1 ring-rose-400/30'
                : 'bg-[#1A1512] text-white border-[#D4AF37]/50 shadow-black/50 ring-1 ring-[#D4AF37]/30'
            }`}
          >
            <div className="shrink-0 mt-0.5">
              {toast.type === 'success' && (
                <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-400/40 flex items-center justify-center shadow-inner">
                  <CheckCircle2 className="w-5 h-5 animate-pulse" />
                </div>
              )}
              {toast.type === 'error' && (
                <div className="w-9 h-9 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-400/40 flex items-center justify-center shadow-inner">
                  <AlertCircle className="w-5 h-5 animate-pulse" />
                </div>
              )}
              {toast.type === 'info' && (
                <div className="w-9 h-9 rounded-xl bg-[#D4AF37]/20 text-[#D4AF37] border border-[#D4AF37]/40 flex items-center justify-center shadow-inner">
                  <Sparkles className="w-5 h-5" />
                </div>
              )}
            </div>

            <div className="flex-1 pr-1">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono uppercase tracking-wider font-bold px-1.5 py-0.2 rounded bg-white/10 text-[#D4AF37]">
                  {toast.type.toUpperCase()}
                </span>
                <h4 className="font-serif font-bold text-sm text-white tracking-wide">{toast.title}</h4>
              </div>
              <p className="text-xs text-[#E5DDD5] mt-1 leading-relaxed">{toast.message}</p>
            </div>

            <button
              type="button"
              onClick={() => setToast(null)}
              className="w-7 h-7 rounded-full hover:bg-white/20 text-[#E5DDD5] hover:text-white flex items-center justify-center transition shrink-0 cursor-pointer"
              title="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Countdown timer progress bar (deletes after 4 seconds) */}
            <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/10 overflow-hidden">
              <div
                className={`h-full ${
                  toast.type === 'success' ? 'bg-emerald-400' : toast.type === 'error' ? 'bg-rose-400' : 'bg-[#D4AF37]'
                } transition-all`}
                style={{
                  animation: 'toastCountdown 4s linear forwards',
                }}
              />
            </div>
          </div>
          <style jsx>{`
            @keyframes toastCountdown {
              from {
                width: 100%;
              }
              to {
                width: 0%;
              }
            }
          `}</style>
        </div>
      )}

      <div className="space-y-6">
        {/* =========================================================
            SECTION 1: EXECUTIVE OVERVIEW STAT CARDS (MATCHING SCREENSHOT 2)
            ========================================================= */}
        {/* Active Duty Officer Status Bar */}
        <div className="bg-[#F7F4EE] border border-[#E5DDD5] px-4 py-2.5 rounded-2xl flex flex-wrap items-center justify-between gap-3 text-xs shadow-2xs">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 text-emerald-700 font-bold bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full text-[11px]">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Terminal #2 • Morning Shift (07:00 - 15:30)
            </span>
            <span className="text-[#8B7355] hidden sm:inline">|</span>
            <span className="text-[#183B36] font-semibold hidden sm:inline">
              Officer: <span className="font-bold">{user?.full_name || 'Bethlehem Tsegaye'}</span>
            </span>
            <span className="text-emerald-700 font-semibold flex items-center gap-1 text-[11px] bg-white border border-[#E5DDD5] px-2 py-0.5 rounded-md">
              <BadgeCheck className="w-3.5 h-3.5 text-emerald-600" /> {lang === 'am' ? 'የተረጋገጠ KYC' : 'KYC Certified'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => openNewBookingModal()}
              className="px-3 py-1.5 bg-[#183B36] hover:bg-[#122e2a] text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-2xs cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>{lang === 'am' ? 'ፈጣን ማስገቢያ' : 'Walk-in Check-in'}</span>
            </button>
            <button
              onClick={() => { setSelectedRes(null); setModalMode('payment'); }}
              className="px-3 py-1.5 bg-[#D4AF37] hover:bg-[#c49f2e] text-[#183B36] rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-2xs cursor-pointer"
            >
              <DollarSign className="w-3.5 h-3.5" />
              <span>{lang === 'am' ? 'ክፍያ ተቀበል' : 'Receive Payment'}</span>
            </button>
          </div>
        </div>

        {/* 4 Stat Cards Matching Screenshot 2 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Total Revenue */}
          <div className="bg-white border border-[#E5DDD5] p-5 rounded-3xl shadow-sm flex items-center justify-between hover:shadow-md transition duration-200 group">
            <div>
              <p className="text-[11px] text-[#8B7355] font-bold uppercase tracking-wider">
                {lang === 'am' ? 'አጠቃላይ ገቢ' : 'TOTAL REVENUE'}
              </p>
              <h3 className="text-2xl sm:text-3xl font-bold mt-1 text-[#183B36] font-serif group-hover:text-[#A05C3B] transition">
                ETB {stats.totalPayments.toLocaleString()}
              </h3>
              <p className="text-[11px] text-emerald-700 font-semibold mt-1">
                {lang === 'am' ? '+18% ካለፈው ሳምንት' : '+18% vs last week'}
              </p>
            </div>
            <div className="p-3.5 rounded-full bg-emerald-100 text-emerald-700 shadow-xs flex items-center justify-center shrink-0">
              <DollarSign className="h-6 w-6 stroke-[2.5]" />
            </div>
          </div>

          {/* Card 2: Active Reservations */}
          <div className="bg-white border border-[#E5DDD5] p-5 rounded-3xl shadow-sm flex items-center justify-between hover:shadow-md transition duration-200 group">
            <div>
              <p className="text-[11px] text-[#8B7355] font-bold uppercase tracking-wider">
                {lang === 'am' ? 'ንቁ ሬዘርቬሽኖች' : 'ACTIVE RESERVATIONS'}
              </p>
              <h3 className="text-2xl sm:text-3xl font-bold mt-1 text-[#183B36] font-serif group-hover:text-[#A05C3B] transition">
                {stats.activeReservationsCount}
              </h3>
              <p className="text-[11px] text-[#8B7355] mt-1">
                {lang === 'am' ? 'የተረጋገጡ እና በመጠባበቅ ላይ' : 'Confirmed & pending'}
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#EDE8DF] text-[#183B36] shadow-xs flex items-center justify-center shrink-0">
              <CalendarCheck className="h-6 w-6" />
            </div>
          </div>

          {/* Card 3: Occupancy Rate */}
          <div className="bg-white border border-[#E5DDD5] p-5 rounded-3xl shadow-sm flex items-center justify-between hover:shadow-md transition duration-200 group">
            <div>
              <p className="text-[11px] text-[#8B7355] font-bold uppercase tracking-wider">
                {lang === 'am' ? 'የክፍሎች ተይዞታ' : 'OCCUPANCY RATE'}
              </p>
              <h3 className="text-2xl sm:text-3xl font-bold mt-1 text-[#183B36] font-serif group-hover:text-[#A05C3B] transition">
                {stats.occupancyRate}%
              </h3>
              <p className="text-[11px] text-[#8B7355] mt-1">
                {stats.occupiedRooms} / {stats.totalRooms} {lang === 'am' ? 'ክፍሎች ተይዘዋል' : 'rooms occupied'}
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#F7ECE4] text-[#A05C3B] shadow-xs flex items-center justify-center shrink-0">
              <DoorOpen className="h-6 w-6" />
            </div>
          </div>

          {/* Card 4: Staff On Duty */}
          <div className="bg-white border border-[#E5DDD5] p-5 rounded-3xl shadow-sm flex items-center justify-between hover:shadow-md transition duration-200 group">
            <div>
              <p className="text-[11px] text-[#8B7355] font-bold uppercase tracking-wider">
                {lang === 'am' ? 'የፈረቃ ሰራተኞች' : 'STAFF ON DUTY'}
              </p>
              <h3 className="text-2xl sm:text-3xl font-bold mt-1 text-[#183B36] font-serif group-hover:text-[#A05C3B] transition">
                {stats.staffOnDuty}
              </h3>
              <p className="text-[11px] text-[#8B7355] mt-1">
                {lang === 'am' ? 'ዛሬ የገቡ' : 'Checked-in today'}
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#EEF4EC] text-[#5C7A54] shadow-xs flex items-center justify-center shrink-0">
              <Users className="h-6 w-6" />
            </div>
          </div>
        </div>

        {/* 4 Quick Action Navigation Cards Matching Screenshot 2 */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() => setActiveTab('reservations')}
            className="p-4 bg-white hover:bg-[#FAF8F5] border border-[#E5DDD5] hover:border-[#A05C3B]/50 rounded-2xl transition group flex items-center justify-between shadow-xs cursor-pointer text-left"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-[#EDE8DF] text-[#183B36] rounded-xl group-hover:scale-105 transition">
                <CalendarCheck className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-[#183B36] group-hover:text-[#A05C3B] transition">
                  {lang === 'am' ? 'አዲስ ሬዘርቬሽን' : 'Bookings'}
                </div>
                <div className="text-[10px] text-[#8B7355]">
                  {stats.activeReservationsCount} {lang === 'am' ? 'ንቁ' : 'active'}
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#B5A899] group-hover:text-[#183B36] transition" />
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('rooms')}
            className="p-4 bg-white hover:bg-[#FAF8F5] border border-[#E5DDD5] hover:border-[#A05C3B]/50 rounded-2xl transition group flex items-center justify-between shadow-xs cursor-pointer text-left"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-[#F7ECE4] text-[#A05C3B] rounded-xl group-hover:scale-105 transition">
                <DoorOpen className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-[#183B36] group-hover:text-[#A05C3B] transition">
                  {lang === 'am' ? 'የክፍሎች ማትሪክስ' : 'Room Grid'}
                </div>
                <div className="text-[10px] text-[#8B7355]">
                  {stats.occupiedRooms} / {stats.totalRooms} {lang === 'am' ? 'ተይዘዋል' : 'occupied'}
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#B5A899] group-hover:text-[#183B36] transition" />
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('requests')}
            className="p-4 bg-white hover:bg-[#FAF8F5] border border-[#E5DDD5] hover:border-[#A05C3B]/50 rounded-2xl transition group flex items-center justify-between shadow-xs cursor-pointer text-left"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-amber-50 text-amber-700 rounded-xl group-hover:scale-105 transition">
                <Bell className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-[#183B36] group-hover:text-[#A05C3B] transition">
                  {lang === 'am' ? 'የእንግዶች ጥያቄዎች' : 'Guest Requests'}
                </div>
                <div className="text-[10px] text-[#8B7355]">
                  {guestRequests.filter((r) => r.status !== 'Completed').length} {lang === 'am' ? 'ንቁ ጥያቄዎች' : 'pending'}
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#B5A899] group-hover:text-[#183B36] transition" />
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('payments')}
            className="p-4 bg-white hover:bg-[#FAF8F5] border border-[#E5DDD5] hover:border-[#A05C3B]/50 rounded-2xl transition group flex items-center justify-between shadow-xs cursor-pointer text-left"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-50 text-emerald-700 rounded-xl group-hover:scale-105 transition">
                <CreditCard className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-[#183B36] group-hover:text-[#A05C3B] transition">
                  {lang === 'am' ? 'የክፍያ መዝገብ' : 'Front Desk Billing'}
                </div>
                <div className="text-[10px] text-[#8B7355]">
                  {lang === 'am' ? 'ደረሰኝ እና ክፍያዎች' : 'Payments & Invoicing'}
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#B5A899] group-hover:text-[#183B36] transition" />
          </button>
        </div>

        {/* =========================================================
            TAB CONTENT: OVERVIEW
            ========================================================= */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Live Queue of Arrivals & Departures Side-by-Side */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Expected Arrivals Queue */}
              <div className="bg-white border border-[#E5DDD5] rounded-2xl p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-[#F0EBE1] pb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-blue-500 animate-pulse" />
                    <h3 className="font-bold text-[#183B36] text-sm">
                      {lang === 'am' ? 'የዛሬ መጤ እንግዶች (Arrivals Queue)' : "Today's Arrivals Awaiting Check-In"}
                    </h3>
                  </div>
                  <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full">
                    {reservations.filter((r) => r.status === 'Confirmed').length} Pending
                  </span>
                </div>

                <div className="divide-y divide-[#F7F4EE] space-y-1">
                  {reservations
                    .filter((r) => r.status === 'Confirmed')
                    .slice(0, 4)
                    .map((res) => (
                      <div key={res.reservation_id} className="py-3 flex items-center justify-between gap-3">
                        <div
                          onClick={() => setDossierGuest(res)}
                          className="flex items-center gap-3 cursor-pointer group flex-1 min-w-0"
                          title={lang === 'am' ? 'የተሟላ የእንግዳ መረጃ እና ሰነዶች እይ' : 'Click to view full guest dossier'}
                        >
                          <div className="w-10 h-10 rounded-full bg-blue-50 border border-blue-200 text-blue-800 flex items-center justify-center font-bold text-xs shrink-0 group-hover:border-[#D4AF37] transition">
                            {res.guest_name.split(' ').map((n) => n[0]).join('')}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="font-bold text-[#183B36] group-hover:text-[#A05C3B] text-sm transition truncate flex items-center gap-1 flex-wrap">
                                <span>{res.guest_name}</span>
                                {(() => { const li = getLoyaltyInfo(res); return li ? <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full border shrink-0 ${li.color}`}>{li.emoji} {li.label}</span> : null; })()}
                                <Eye className="w-3 h-3 text-[#A05C3B] opacity-0 group-hover:opacity-100 transition" />
                              </p>
                              <span className="text-[10px] font-mono px-1.5 py-0.5 bg-[#F7F4EE] border border-[#E5DDD5] rounded text-[#8B7355] shrink-0">
                                Room {res.room_number}
                              </span>
                            </div>
                            <p className="text-xs text-[#8B7355] flex items-center gap-2 mt-0.5 truncate">
                              <span>{res.guest_phone}</span> • <span className="font-mono">ETB {Number(res.total_amount).toLocaleString()}</span>
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => setDossierGuest(res)}
                            className="px-2.5 py-1.5 bg-[#FAF3EA] hover:bg-[#F3E7D3] text-[#A05C3B] font-bold text-xs rounded-xl border border-[#E5DDD5] hover:border-[#D4AF37] transition flex items-center gap-1 cursor-pointer"
                            title={lang === 'am' ? 'የእንግዳውን ሰነድ እና KYC እይ' : 'View Guest Dossier & KYC'}
                          >
                            <Eye className="w-3.5 h-3.5 text-[#A05C3B]" />
                            <span className="hidden sm:inline">{lang === 'am' ? 'ሰነዶች' : 'KYC'}</span>
                          </button>
                          <button
                            onClick={() => {
                              setSelectedRes(res);
                              setKeycardNumber(`KC-${res.room_number}`);
                              setModalMode('checkin');
                            }}
                            className="px-3 py-1.5 bg-[#183B36] hover:bg-[#122e2a] text-[#D4AF37] font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1"
                          >
                            <UserCheck className="w-3.5 h-3.5" />
                            <span>{lang === 'am' ? 'አስገባ' : 'Check-In'}</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  {reservations.filter((r) => r.status === 'Confirmed').length === 0 && (
                    <div className="py-8 text-center text-xs text-gray-400">
                      {lang === 'am' ? 'ምንም ያልገቡ እንግዶች የሉም' : 'All expected arrivals for today have been checked in.'}
                    </div>
                  )}
                </div>
              </div>

              {/* In-House Departures Queue */}
              <div className="bg-white border border-[#E5DDD5] rounded-2xl p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-[#F0EBE1] pb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-rose-500" />
                    <h3 className="font-bold text-[#183B36] text-sm">
                      {lang === 'am' ? 'በሆቴል ያሉ እንግዶች (In-House & Departures)' : 'In-House Guests & Express Check-Out'}
                    </h3>
                  </div>
                  <span className="text-xs font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full">
                    {reservations.filter((r) => r.status === 'Checked-In').length} In-House
                  </span>
                </div>

                <div className="divide-y divide-[#F7F4EE] space-y-1">
                  {reservations
                    .filter((r) => r.status === 'Checked-In')
                    .slice(0, 4)
                    .map((res) => (
                      <div key={res.reservation_id} className="py-3 flex items-center justify-between gap-3">
                        <div
                          onClick={() => setDossierGuest(res)}
                          className="flex items-center gap-3 cursor-pointer group flex-1 min-w-0"
                          title={lang === 'am' ? 'የተሟላ የእንግዳ መረጃ እና ሰነዶች እይ' : 'Click to view full guest dossier'}
                        >
                          <div className="w-10 h-10 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center justify-center font-bold text-xs shrink-0 group-hover:border-[#D4AF37] transition">
                            {res.guest_name.split(' ').map((n) => n[0]).join('')}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="font-bold text-[#183B36] group-hover:text-[#A05C3B] text-sm transition truncate flex items-center gap-1 flex-wrap">
                                <span>{res.guest_name}</span>
                                {(() => { const li = getLoyaltyInfo(res); return li ? <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full border shrink-0 ${li.color}`}>{li.emoji} {li.label}</span> : null; })()}
                                <Eye className="w-3 h-3 text-[#A05C3B] opacity-0 group-hover:opacity-100 transition" />
                              </p>
                              <span className="text-[10px] font-mono px-1.5 py-0.5 bg-emerald-100 text-emerald-800 rounded font-bold shrink-0">
                                Room {res.room_number}
                              </span>
                            </div>
                            <p className="text-xs text-[#8B7355] mt-0.5 truncate">
                              Out: <span className="font-mono text-[#183B36]">{res.check_out_date}</span> • Folio: <span className="font-bold">ETB {Number(res.total_amount).toLocaleString()}</span>
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => setDossierGuest(res)}
                            className="px-2.5 py-1.5 bg-[#FAF3EA] hover:bg-[#F3E7D3] text-[#A05C3B] font-bold text-xs rounded-xl border border-[#E5DDD5] hover:border-[#D4AF37] transition flex items-center gap-1 cursor-pointer"
                            title={lang === 'am' ? 'የእንግዳውን ሰነድ እና KYC እይ' : 'View Guest Dossier & KYC'}
                          >
                            <Eye className="w-3.5 h-3.5 text-[#A05C3B]" />
                            <span className="hidden sm:inline">{lang === 'am' ? 'ሰነዶች' : 'KYC'}</span>
                          </button>
                          <button
                            onClick={() => {
                              setSelectedRes(res);
                              setPaymentAmount(String(res.total_amount));
                              setModalMode('payment');
                            }}
                            className="px-2.5 py-1.5 bg-[#F7F4EE] hover:bg-[#E5DDD5] text-[#183B36] font-bold text-xs rounded-xl border border-[#E5DDD5] transition"
                            title="Collect payment"
                          >
                            <DollarSign className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              setSelectedRes(res);
                              setModalMode('checkout');
                            }}
                            className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1"
                          >
                            <LogOut className="w-3.5 h-3.5" />
                            <span>{lang === 'am' ? 'አስወጣ' : 'Check-Out'}</span>
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            </div>

            {/* Live Service Requests & Personal Task Snapshot */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Guest Service Requests */}
              <div className="lg:col-span-2 bg-white border border-[#E5DDD5] rounded-2xl p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-[#F0EBE1] pb-3">
                  <h3 className="font-bold text-[#183B36] text-sm flex items-center gap-2">
                    <Bell className="w-4 h-4 text-[#D4AF37]" />
                    {lang === 'am' ? 'የእንግዶች አገልግሎት ጥያቄዎች' : 'Active Guest Service Requests'}
                  </h3>
                  <button
                    onClick={() => setActiveTab('requests')}
                    className="text-xs text-[#D4AF37] font-bold hover:underline"
                  >
                    {lang === 'am' ? 'ሁሉንም እይ' : 'View All'} &rarr;
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {guestRequests.map((req) => (
                    <div
                      key={req.id}
                      className="p-3.5 rounded-xl border border-[#E5DDD5] bg-[#F7F4EE] flex flex-col justify-between space-y-2 hover:border-[#183B36] transition"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-xs bg-white px-2 py-0.5 rounded border border-[#E5DDD5] text-[#183B36]">
                          Room {req.room}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            req.status === 'Completed'
                              ? 'bg-emerald-100 text-emerald-800'
                              : req.status === 'In-Progress'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-800 animate-pulse'
                          }`}
                        >
                          {req.status}
                        </span>
                      </div>
                      <div>
                        <p className="font-bold text-xs text-[#183B36]">{req.type}</p>
                        <p className="text-[11px] text-[#8B7355]">{req.guestName} • {req.time}</p>
                      </div>
                      <button
                        onClick={() => toggleRequestStatus(req.id)}
                        className="w-full py-1 bg-white hover:bg-[#183B36] hover:text-[#D4AF37] text-[#183B36] border border-[#E5DDD5] rounded-lg text-[11px] font-bold transition text-center"
                      >
                        {req.status === 'Pending'
                          ? (lang === 'am' ? 'ወደ ስራ አስገባ' : 'Mark In-Progress')
                          : req.status === 'In-Progress'
                          ? (lang === 'am' ? 'ተጠናቋል በል' : 'Mark Completed')
                          : (lang === 'am' ? 'እንደገና ክፈት' : 'Reopen Request')}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Personal Checklist Snapshot */}
              <div className="bg-white border border-[#E5DDD5] rounded-2xl p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-[#F0EBE1] pb-3">
                  <h3 className="font-bold text-[#183B36] text-sm flex items-center gap-2">
                    <CheckSquare className="w-4 h-4 text-emerald-600" />
                    {lang === 'am' ? 'የእኔ የስራ ቼክሊስት' : 'My Shift Checklist'}
                  </h3>
                  <button
                    onClick={() => setActiveTab('my-activity')}
                    className="text-xs text-[#D4AF37] font-bold hover:underline"
                  >
                    {lang === 'am' ? 'ሙሉ ታሪክ' : 'Full Log'} &rarr;
                  </button>
                </div>

                <div className="space-y-2.5 text-xs">
                  {personalTasks.map((t) => (
                    <div
                      key={t.id}
                      onClick={() => toggleTask(t.id)}
                      className={`p-2.5 rounded-xl border flex items-start gap-2.5 cursor-pointer transition ${
                        t.done
                          ? 'bg-gray-50 border-gray-200 text-gray-400 line-through'
                          : 'bg-[#F7F4EE] border-[#E5DDD5] text-[#183B36] hover:border-[#183B36]'
                      }`}
                    >
                      {t.done ? (
                        <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <Square className="w-4 h-4 text-gray-400 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <p className="font-medium leading-tight">{lang === 'am' ? t.textAm : t.text}</p>
                        <span className="text-[10px] text-[#8B7355]">{t.time}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================
            TAB CONTENT: RESERVATIONS & GUEST INFORMATION
            ========================================================= */}
        {activeTab === 'reservations' && (
          <div className="bg-white border border-[#E5DDD5] rounded-2xl p-5 shadow-xs space-y-4">
            {/* Search & Status Filters */}
            <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 absolute left-3 top-3 text-gray-400" />
                <input
                  type="text"
                  placeholder={lang === 'am' ? 'በእንግዳ ስም፣ ስልክ፣ ክፍል ወይም በሪፈረንስ/QR ኮድ (GH-...) ፈልግ...' : 'Search by guest name, phone, room, or Booking Ref/QR (GH-...)...'}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 border border-[#E5DDD5] rounded-xl text-xs bg-[#F7F4EE] focus:outline-none focus:ring-2 focus:ring-[#183B36]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <div className="flex flex-wrap gap-1.5">
                  {['all', 'Confirmed', 'Checked-In', 'Checked-Out', 'Cancelled'].map((st) => (
                    <button
                      key={st}
                      onClick={() => setStatusFilter(st)}
                      className={`px-3 py-1.5 rounded-lg font-bold capitalize transition ${
                        statusFilter === st
                          ? 'bg-[#183B36] text-[#D4AF37]'
                          : 'bg-[#F7F4EE] text-[#6B5E55] hover:bg-[#E5DDD5]'
                      }`}
                    >
                      {st === 'all' ? (lang === 'am' ? 'ሁሉም' : 'All') : st}
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => openNewBookingModal()}
                  className="px-3.5 py-1.5 bg-[#183B36] hover:bg-[#122e2a] text-[#D4AF37] font-bold rounded-xl text-xs shadow-xs transition flex items-center gap-1.5 shrink-0 cursor-pointer sm:ml-auto"
                >
                  <Plus className="w-4 h-4" />
                  <span>{lang === 'am' ? 'አዲስ ሬዘርቬሽን' : '+ New Booking'}</span>
                </button>
              </div>
            </div>

            {/* Reservations Table */}
            <div className="overflow-x-auto -mx-2 sm:mx-0">
              <table className="w-full min-w-[760px] text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E5DDD5] bg-[#F7F4EE] text-[#183B36] font-bold">
                    <th className="p-3 rounded-l-lg">{lang === 'am' ? 'እንግዳ' : 'Guest Name & Contact'}</th>
                    <th className="p-3">{lang === 'am' ? 'ክፍል' : 'Room #'}</th>
                    <th className="p-3">{lang === 'am' ? 'የመታወቂያ ቁጥር (KYC)' : 'KYC ID / Fayda'}</th>
                    <th className="p-3">{lang === 'am' ? 'የመግቢያ - የመውጫ ቀን' : 'Stay Dates'}</th>
                    <th className="p-3">{lang === 'am' ? 'ጠቅላላ ክፍያ' : 'Total (ETB)'}</th>
                    <th className="p-3">{lang === 'am' ? 'ሁኔታ' : 'Status'}</th>
                    <th className="p-3 text-right rounded-r-lg">{lang === 'am' ? 'ተግባራት' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F7F4EE]">
                  {filteredReservations.map((res) => {
                    const hasFront = Boolean(res.id_front_image);
                    const hasBack = Boolean(res.id_back_image);
                    const hasIdNum = Boolean(res.guest_id_number);

                    return (
                      <tr key={res.reservation_id} className="hover:bg-[#F7F4EE]/60 transition">
                        {/* Guest Name & Phone */}
                        <td
                          className="p-3 cursor-pointer group"
                          onClick={() => setDossierGuest(res)}
                          title={lang === 'am' ? 'የተሟላ የእንግዳ መረጃ እና ሰነዶች እይ' : 'Click to view full guest dossier & KYC'}
                        >
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-bold text-[#183B36] group-hover:text-[#A05C3B] transition flex items-center gap-1.5 flex-wrap">
                              <span>{res.guest_name}</span>
                              {(() => { const li = getLoyaltyInfo(res); return li ? <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full border shrink-0 ${li.color}`}>{li.emoji} {li.label}</span> : null; })()}
                              <Eye className="w-3.5 h-3.5 text-[#A05C3B] opacity-0 group-hover:opacity-100 transition" />
                            </p>
                          </div>
                          <div className="text-[11px] text-[#8B7355] mt-0.5">
                            {renderPhoneWithFlag(res.guest_phone)}
                          </div>
                        </td>

                        {/* Room Number */}
                        <td className="p-3 font-mono font-bold text-[#183B36]">
                          Room {res.room_number}
                        </td>

                        {/* KYC ID & Documents Badge */}
                        <td
                          className="p-3 cursor-pointer"
                          onClick={() => setDossierGuest(res)}
                          title={lang === 'am' ? 'የመታወቂያ ሰነዶችን እይ' : 'View ID documents'}
                        >
                          {hasFront || hasBack || hasIdNum ? (
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-[#FAF3EA] border border-[#E5DDD5] hover:border-[#D4AF37] rounded-xl text-xs transition">
                              <ShieldCheck className="w-3.5 h-3.5 text-[#A05C3B] shrink-0" />
                              <div className="flex flex-col">
                                <span className="font-mono font-bold text-[11px] text-[#183B36]">
                                  {res.guest_id_number || (lang === 'am' ? 'መታወቂያ ተያይዟል' : 'ID Attached')}
                                </span>
                                <span className="text-[9px] text-[#8B7355] font-semibold flex items-center gap-1">
                                  {hasFront && hasBack ? (
                                    <span className="text-emerald-700 font-bold flex items-center gap-0.5">
                                      <ImageIcon className="w-2.5 h-2.5" /> 2 ገጽ (Front & Back)
                                    </span>
                                  ) : hasFront ? (
                                    <span className="text-blue-700 font-bold flex items-center gap-0.5">
                                      <ImageIcon className="w-2.5 h-2.5" /> 1 ገጽ (Front)
                                    </span>
                                  ) : (
                                    <span>{lang === 'am' ? 'ቁጥር ብቻ' : 'Number on file'}</span>
                                  )}
                                </span>
                              </div>
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-gray-50 border border-gray-200 text-gray-400 rounded-lg text-[10px]">
                              <AlertCircle className="w-3 h-3" />
                              <span>{lang === 'am' ? 'ያለ መታወቂያ' : 'No ID'}</span>
                            </span>
                          )}
                        </td>

                        {/* Dates */}
                        <td className="p-3 font-mono text-[#8B7355]">
                          {res.check_in_date?.slice(0, 10)} &rarr; {res.check_out_date?.slice(0, 10)}
                        </td>

                        {/* Total Amount */}
                        <td className="p-3 font-mono font-bold text-[#183B36]">
                          ETB {Number(res.total_amount).toLocaleString()}
                        </td>

                        {/* Status */}
                        <td className="p-3">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                              res.status === 'Confirmed'
                                ? 'bg-blue-100 text-blue-800'
                                : res.status === 'Checked-In'
                                ? 'bg-emerald-100 text-emerald-800'
                                : res.status === 'Checked-Out'
                                ? 'bg-gray-100 text-gray-700'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {res.status}
                          </span>
                        </td>

                        {/* Action buttons */}
                        <td className="p-3 text-right">
                          <div className="flex items-center justify-end gap-1.5 flex-wrap">
                            {/* 1. VIEW DOSSIER & KYC BUTTON */}
                            <button
                              onClick={() => setDossierGuest(res)}
                              className="px-2.5 py-1 bg-[#FAF3EA] hover:bg-[#F3E7D3] text-[#A05C3B] font-bold rounded-lg border border-[#E5DDD5] hover:border-[#D4AF37] transition text-[11px] flex items-center gap-1 cursor-pointer shadow-2xs"
                              title={lang === 'am' ? 'የተሟላ የእንግዳ መረጃ እና KYC እይ' : 'View Full Guest Identity Dossier & KYC'}
                            >
                              <Eye className="w-3 h-3 text-[#A05C3B]" />
                              <span>{lang === 'am' ? 'ሰነዶች' : 'Dossier'}</span>
                            </button>

                            {/* 2. Edit Guest Info */}
                            <button
                              onClick={() => openEditModal(res)}
                              className="px-2 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold rounded-lg border border-amber-200 transition text-[11px] flex items-center gap-1 cursor-pointer"
                              title="Edit guest info"
                            >
                              <Pencil className="w-3 h-3 text-amber-600" />
                              <span>{lang === 'am' ? 'አርም' : 'Edit'}</span>
                            </button>

                            {/* 3. Delete */}
                            <button
                              onClick={() => {
                                setSelectedRes(res);
                                setModalMode('delete-confirm');
                              }}
                              className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-800 font-bold rounded-lg border border-rose-200 transition text-[11px] flex items-center gap-1 cursor-pointer"
                              title="Delete reservation"
                            >
                              <Trash2 className="w-3 h-3 text-rose-600" />
                              <span>{lang === 'am' ? 'ሰርዝ' : 'Delete'}</span>
                            </button>

                            {/* 4. Check-In */}
                            {res.status === 'Confirmed' && (
                              <button
                                onClick={() => {
                                  setSelectedRes(res);
                                  setKeycardNumber(`KC-${res.room_number}`);
                                  setModalMode('checkin');
                                }}
                                className="px-2.5 py-1 bg-[#183B36] hover:bg-[#122e2a] text-[#D4AF37] font-bold rounded-lg transition text-[11px] flex items-center gap-1 cursor-pointer"
                              >
                                <UserCheck className="w-3 h-3" />
                                <span>{lang === 'am' ? 'አስገባ' : 'Check-In'}</span>
                              </button>
                            )}

                            {/* 5. Pay + Check-Out */}
                            {res.status === 'Checked-In' && (
                              <>
                                <button
                                  onClick={() => {
                                    setSelectedRes(res);
                                    setPaymentAmount(String(res.total_amount));
                                    setModalMode('payment');
                                  }}
                                  className="px-2 py-1 bg-[#F7F4EE] hover:bg-[#E5DDD5] text-[#183B36] font-bold rounded-lg border border-[#E5DDD5] transition text-[11px] cursor-pointer"
                                  title="Add payment"
                                >
                                  <DollarSign className="w-3 h-3" />
                                </button>
                                <button
                                  onClick={() => {
                                    setSelectedRes(res);
                                    setModalMode('checkout');
                                  }}
                                  className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg transition text-[11px] flex items-center gap-1 cursor-pointer"
                                >
                                  <LogOut className="w-3 h-3" />
                                  <span>{lang === 'am' ? 'አስወጣ' : 'Check-Out'}</span>
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* =========================================================
            TAB CONTENT: ROOM AVAILABILITY & BOOKING MATRIX
            ========================================================= */}
        {activeTab === 'rooms' && (
          <div className="space-y-6">
            <div className="bg-white border border-[#E5DDD5] rounded-2xl p-5 shadow-xs space-y-4">
              {/* Header with Title, Stats Badges, and Add Booking Button */}
              <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 border-b border-[#F0EBE1] pb-4">
                <div>
                  <h3 className="font-bold text-[#183B36] text-base flex items-center gap-2">
                    <DoorOpen className="w-5 h-5 text-[#D4AF37]" />
                    {lang === 'am' ? 'የክፍሎች ሁኔታ እና የቦታ መያዣ ሰሌዳ' : 'Visual Room Matrix & Availability Grid'}
                  </h3>
                  <p className="text-xs text-[#8B7355] mt-0.5">
                    {lang === 'am'
                      ? 'ክፍሎችን በፎቅ ወይም በሁኔታ ይመልከቱ፤ ክፍት ክፍል በመምረጥ ወዲያውኑ ያስይዙ ወይም ሁኔታቸውን ይቀይሩ።'
                      : 'Live status of hotel inventory. Click any available room to book, or click an occupied room to view guest folio.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="flex items-center gap-1 font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                      {rooms.filter((r) => r.status === 'Available').length} {lang === 'am' ? 'ክፍት' : 'Available'}
                    </span>
                    <span className="flex items-center gap-1 font-bold text-rose-700 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                      {rooms.filter((r) => r.status === 'Occupied').length} {lang === 'am' ? 'የተያዙ' : 'Occupied'}
                    </span>
                    <span className="flex items-center gap-1 font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                      {rooms.filter((r) => r.status === 'Cleaning').length} {lang === 'am' ? 'ጽዳት' : 'Cleaning'}
                    </span>
                  </div>

                  <button
                    onClick={() => openNewBookingModal()}
                    className="px-3.5 py-1.5 bg-[#183B36] hover:bg-[#122e2a] text-[#D4AF37] font-bold rounded-xl text-xs shadow-xs transition flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{lang === 'am' ? 'ክፍል አስይዝ' : '+ Book Room'}</span>
                  </button>
                </div>
              </div>

              {/* Search & Filter Toolbar */}
              <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
                <div className="relative flex-1 max-w-sm">
                  <Search className="w-4 h-4 absolute left-3 top-3 text-gray-400" />
                  <input
                    type="text"
                    placeholder={lang === 'am' ? 'በክፍል ቁጥር ወይም ዓይነት ፈልግ...' : 'Search by room number or type...'}
                    value={roomSearchQuery}
                    onChange={(e) => setRoomSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 border border-[#E5DDD5] rounded-xl text-xs bg-[#F7F4EE] focus:outline-none focus:ring-2 focus:ring-[#183B36]"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {/* Floor filter */}
                  <select
                    value={roomFilterFloor}
                    onChange={(e) => setRoomFilterFloor(e.target.value)}
                    className="px-3 py-1.5 border border-[#E5DDD5] rounded-xl bg-[#F7F4EE] text-[#183B36] font-semibold focus:outline-none"
                  >
                    <option value="all">{lang === 'am' ? 'ሁሉም ፎቆች' : 'All Floors'}</option>
                    <option value="1">{lang === 'am' ? 'ፎቅ 1' : 'Floor 1'}</option>
                    <option value="2">{lang === 'am' ? 'ፎቅ 2' : 'Floor 2'}</option>
                    <option value="3">{lang === 'am' ? 'ፎቅ 3' : 'Floor 3'}</option>
                    <option value="4">{lang === 'am' ? 'ፎቅ 4' : 'Floor 4'}</option>
                    <option value="5">{lang === 'am' ? 'ፎቅ 5' : 'Floor 5'}</option>
                  </select>

                  {/* Status filter buttons */}
                  {['all', 'Available', 'Occupied', 'Cleaning', 'Maintenance'].map((st) => (
                    <button
                      key={st}
                      onClick={() => setRoomFilterStatus(st)}
                      className={`px-3 py-1.5 rounded-lg font-bold capitalize transition ${
                        roomFilterStatus === st
                          ? 'bg-[#183B36] text-[#D4AF37]'
                          : 'bg-[#F7F4EE] text-[#6B5E55] hover:bg-[#E5DDD5]'
                      }`}
                    >
                      {st === 'all'
                        ? lang === 'am' ? 'ሁሉም' : 'All'
                        : st === 'Available'
                        ? lang === 'am' ? 'ክፍት' : 'Available'
                        : st === 'Occupied'
                        ? lang === 'am' ? 'የተያዘ' : 'Occupied'
                        : st === 'Cleaning'
                        ? lang === 'am' ? 'ጽዳት' : 'Cleaning'
                        : lang === 'am' ? 'ጥገና' : 'Maintenance'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Room Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5 pt-1">
                {displayedRooms.map((rm) => {
                  const inHouseGuest = reservations.find(
                    (r) => String(r.room_number) === String(rm.room_number) && r.status === 'Checked-In'
                  );

                  return (
                    <div
                      key={rm.room_id}
                      onClick={() => {
                        if (rm.status === 'Available') {
                          openNewBookingModal(rm.room_id);
                        } else if (rm.status === 'Occupied' && inHouseGuest) {
                          setDossierGuest(inHouseGuest);
                        }
                      }}
                      className={`p-4 rounded-2xl border transition relative flex flex-col justify-between cursor-pointer group ${
                        rm.status === 'Available'
                          ? 'bg-emerald-50/70 border-emerald-300 hover:border-emerald-600 hover:shadow-md'
                          : rm.status === 'Occupied'
                          ? 'bg-rose-50/70 border-rose-300 hover:border-rose-500 hover:shadow-md'
                          : rm.status === 'Cleaning'
                          ? 'bg-amber-50/70 border-amber-300 hover:border-amber-500 hover:shadow-md'
                          : 'bg-slate-50 border-slate-300'
                      }`}
                    >
                      {/* Top row: Room Number & Status Dropdown Selector */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xl font-serif font-bold text-[#183B36]">{rm.room_number}</span>
                          <span className="text-[10px] text-[#8B7355] font-mono">
                            F{rm.floor || (rm.room_number ? rm.room_number[0] : 1)}
                          </span>
                        </div>

                        {/* Status dropdown selector so Receptionist can change room state */}
                        <select
                          value={rm.status}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => {
                            e.stopPropagation();
                            handleUpdateRoomStatus(String(rm.room_number), e.target.value as Room['status']);
                          }}
                          className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border cursor-pointer outline-none ${
                            rm.status === 'Available'
                              ? 'bg-emerald-600 text-white border-emerald-700'
                              : rm.status === 'Occupied'
                              ? 'bg-rose-600 text-white border-rose-700'
                              : rm.status === 'Cleaning'
                              ? 'bg-amber-500 text-white border-amber-600'
                              : 'bg-slate-600 text-white border-slate-700'
                          }`}
                        >
                          <option value="Available" className="bg-white text-gray-900">Available</option>
                          <option value="Occupied" className="bg-white text-gray-900">Occupied</option>
                          <option value="Cleaning" className="bg-white text-gray-900">Cleaning</option>
                          <option value="Maintenance" className="bg-white text-gray-900">Maintenance</option>
                        </select>
                      </div>

                      {/* Middle: Room Type and Rate */}
                      <div className="mt-3 space-y-1">
                        <p className="text-xs font-bold text-[#183B36] truncate">{rm.type_name || 'Standard Room'}</p>
                        <p className="text-[11px] font-mono text-[#8B7355]">
                          ETB {(rm.price_per_night || 2200).toLocaleString()}{' '}
                          <span className="text-[9px]">/night</span>
                        </p>
                      </div>

                      {/* Bottom action / In-House Guest banner */}
                      <div className="mt-3 pt-2.5 border-t border-black/5 flex items-center justify-between text-[11px]">
                        {rm.status === 'Available' && (
                          <div className="flex items-center justify-between w-full">
                            <span className="text-emerald-700 font-bold hover:underline flex items-center gap-1">
                              <Plus className="w-3 h-3" /> {lang === 'am' ? 'አሁን አስይዝ' : 'Book Room'}
                            </span>
                          </div>
                        )}

                        {rm.status === 'Occupied' && (
                          <div className="flex items-center justify-between w-full gap-1">
                            <div className="truncate flex-1 min-w-0" title={inHouseGuest?.guest_name || 'Occupied'}>
                              <span className="text-[10px] text-rose-800 font-bold truncate block">
                                {inHouseGuest?.guest_name || (lang === 'am' ? 'እንግዳ አለበት' : 'Guest In-House')}
                              </span>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              {inHouseGuest && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedRes(inHouseGuest);
                                    setModalMode('checkout');
                                  }}
                                  className="px-2 py-0.5 bg-rose-600 hover:bg-rose-700 text-white rounded font-bold text-[9px] transition"
                                >
                                  {lang === 'am' ? 'አስወጣ' : 'Out'}
                                </button>
                              )}
                            </div>
                          </div>
                        )}

                        {rm.status === 'Cleaning' && (
                          <div className="flex items-center justify-between w-full">
                            <span className="text-[10px] text-amber-700 font-semibold">
                              {lang === 'am' ? 'ጽዳት ላይ...' : 'Cleaning...'}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleMarkRoomClean(String(rm.room_number));
                              }}
                              className="px-2 py-0.5 bg-amber-600 hover:bg-emerald-700 text-white rounded font-bold text-[9px] transition flex items-center gap-1 shadow-2xs cursor-pointer"
                              title={lang === 'am' ? 'ጽዳት መጠናቀቁን አረጋግጥ' : 'Mark as Clean & Ready'}
                            >
                              <CheckCircle2 className="w-2.5 h-2.5" />
                              {lang === 'am' ? 'ጽዳት ተጠናቋል' : 'Mark Clean'}
                            </button>
                          </div>
                        )}

                        {rm.status === 'Maintenance' && (
                          <div className="flex items-center justify-between w-full">
                            <span className="text-[10px] text-slate-600 font-semibold">
                              {lang === 'am' ? 'ጥገና ላይ' : 'Maintenance'}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleUpdateRoomStatus(String(rm.room_number), 'Available');
                              }}
                              className="px-2 py-0.5 bg-slate-700 hover:bg-emerald-700 text-white rounded font-bold text-[9px] transition"
                            >
                              {lang === 'am' ? 'ክፈት' : 'Make Ready'}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {displayedRooms.length === 0 && (
                <div className="py-12 text-center text-xs text-gray-500 space-y-2">
                  <p>{lang === 'am' ? 'ምንም የሚዛመድ ክፍል አልተገኘም።' : 'No rooms matching your search criteria.'}</p>
                  <button
                    onClick={() => {
                      setRoomSearchQuery('');
                      setRoomFilterStatus('all');
                      setRoomFilterFloor('all');
                    }}
                    className="px-3 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg font-bold text-xs"
                  >
                    {lang === 'am' ? 'ማጣሪያዎቹን አጥፋ' : 'Reset Filters'}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* =========================================================
            TAB CONTENT: GUEST SERVICE REQUESTS
            ========================================================= */}
        {activeTab === 'requests' && (
          <div className="bg-white border border-[#E5DDD5] rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex justify-between items-center border-b border-[#F0EBE1] pb-3">
              <div>
                <h3 className="font-bold text-[#183B36] text-base flex items-center gap-2">
                  <Bell className="w-5 h-5 text-[#D4AF37]" />
                  {lang === 'am' ? 'የእንግዶች አገልግሎት ጥያቄዎች አስተዳደር' : 'In-House Guest Requests & Concierge Dispatch'}
                </h3>
                <p className="text-xs text-[#8B7355]">
                  {lang === 'am' ? 'የእንቅልፍ ማንቂያ፣ ተጨማሪ ፎጣ፣ የታክሲ ጥሪ እና ሌሎች ጥያቄዎችን ይቆጣጠሩ' : 'Log, track, and dispatch requests to Housekeeping, Concierge, and Room Service.'}
                </p>
              </div>
            </div>

            <div className="divide-y divide-[#F7F4EE]">
              {guestRequests.map((req) => (
                <div key={req.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#F7F4EE] border border-[#E5DDD5] flex items-center justify-center font-bold font-mono text-xs text-[#183B36] shrink-0">
                      {req.room}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-sm text-[#183B36]">{req.type}</p>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                            req.priority === 'Urgent'
                              ? 'bg-rose-100 text-rose-800'
                              : req.priority === 'High'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-blue-100 text-blue-800'
                          }`}
                        >
                          {req.priority}
                        </span>
                      </div>
                      <p className="text-xs text-[#8B7355] mt-0.5">
                        Guest: <span className="font-medium text-[#183B36]">{req.guestName}</span> • Logged: {req.time}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`text-xs px-3 py-1 rounded-full font-bold ${
                        req.status === 'Completed'
                          ? 'bg-emerald-100 text-emerald-800'
                          : req.status === 'In-Progress'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {req.status}
                    </span>
                    <button
                      onClick={() => toggleRequestStatus(req.id)}
                      className="px-3 py-1 bg-[#183B36] hover:bg-[#122e2a] text-[#D4AF37] rounded-xl text-xs font-bold transition"
                    >
                      {lang === 'am' ? 'ሁኔታ ቀይር' : 'Toggle Status'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* =========================================================
            TAB CONTENT: AUTHORIZED FRONT DESK PAYMENTS
            ========================================================= */}
        {activeTab === 'payments' && (
          <div className="space-y-6">
            <ReceiptVerifierPanel
              staffName={user?.full_name || 'Receptionist'}
              staffRole="Receptionist"
              darkTheme={false}
            />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Payment Terminal Card */}
            <div className="lg:col-span-2 bg-white border border-[#E5DDD5] rounded-2xl p-6 shadow-xs space-y-4">
              <div className="border-b border-[#F0EBE1] pb-3">
                <h3 className="font-bold text-[#183B36] text-base flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-emerald-600" />
                  {lang === 'am' ? 'የፊት ጠረጴዛ የተፈቀደ የክፍያ መቀበያ' : 'Front Desk Authorized Payment Terminal'}
                </h3>
                <p className="text-xs text-[#8B7355]">
                  {lang === 'am' ? 'ጥሬ ገንዘብ፣ ቴሌብር፣ የሲቢኢ ብር እና ካርድ ክፍያዎችን በአስተማማኝ ሁኔታ ይመዝግቡ።' : 'Collect room tariff, advance deposits, and settlement folios directly with digital receipt.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-[#183B36] block mb-1">
                    {lang === 'am' ? 'የክፍሉ ቁጥር ወይም እንግዳ' : 'Target Guest / Room'}
                  </label>
                  <select
                    value={selectedRes ? selectedRes.reservation_id : ''}
                    onChange={(e) => {
                      const found = reservations.find((r) => String(r.reservation_id) === e.target.value);
                      setSelectedRes(found || null);
                      if (found) setPaymentAmount(String(found.total_amount));
                    }}
                    className="w-full p-2.5 border border-[#E5DDD5] rounded-xl text-xs bg-[#F7F4EE] focus:ring-2 focus:ring-[#183B36]"
                  >
                    <option value="">-- {lang === 'am' ? 'እንግዳ ይምረጡ' : 'Select Checked-In Guest'} --</option>
                    {reservations.map((r) => (
                      <option key={r.reservation_id} value={r.reservation_id}>
                        Room {r.room_number} - {r.guest_name} (ETB {Number(r.total_amount).toLocaleString()})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-[#183B36] block mb-1">
                    {lang === 'am' ? 'የክፍያ መጠን (ETB)' : 'Payment Amount (ETB)'}
                  </label>
                  <input
                    type="number"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    placeholder="e.g. 4500"
                    className="w-full p-2.5 border border-[#E5DDD5] rounded-xl text-xs bg-[#F7F4EE] font-mono font-bold focus:ring-2 focus:ring-[#183B36]"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[#183B36] block mb-2">
                  {lang === 'am' ? 'የክፍያ ዘዴ' : 'Select Payment Method'}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {[
                    { id: 'Telebirr', name: 'Telebirr', icon: <Smartphone className="w-4 h-4 text-emerald-600" /> },
                    { id: 'CBE Birr', name: 'CBE Birr', icon: <CreditCard className="w-4 h-4 text-purple-600" /> },
                    { id: 'Cash', name: 'Cash (ጥሬ ገንዘብ)', icon: <DollarSign className="w-4 h-4 text-amber-600" /> },
                    { id: 'Card', name: 'Visa / Mastercard', icon: <CreditCard className="w-4 h-4 text-blue-600" /> },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setPaymentMethod(m.id as any)}
                      className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition text-xs font-bold ${
                        paymentMethod === m.id
                          ? 'border-[#183B36] bg-[#183B36] text-[#D4AF37] shadow-sm'
                          : 'border-[#E5DDD5] bg-[#F7F4EE] text-[#183B36] hover:bg-[#E5DDD5]'
                      }`}
                    >
                      {m.icon}
                      <span>{m.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[#183B36] block mb-1">
                  {lang === 'am' ? 'የማረጋገጫ ኮድ / Transaction Ref' : 'Transaction Reference / Receipt Voucher #'}
                </label>
                <input
                  type="text"
                  value={paymentRef}
                  onChange={(e) => setPaymentRef(e.target.value)}
                  placeholder="e.g. TB9982412 or CBE-48192"
                  className="w-full p-2.5 border border-[#E5DDD5] rounded-xl text-xs bg-[#F7F4EE] font-mono focus:ring-2 focus:ring-[#183B36]"
                />
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleProcessPayment}
                  className="w-full py-3 bg-[#183B36] hover:bg-[#122e2a] text-[#D4AF37] font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-2"
                >
                  <Receipt className="w-4 h-4" />
                  <span>{lang === 'am' ? 'ክፍያውን መዝግብ እና ደረሰኝ አትም' : 'Post Payment & Generate Official Voucher'}</span>
                </button>
              </div>
            </div>

            {/* Live Voucher Receipt Generator Display */}
            <div className="bg-[#F7F4EE] border border-[#E5DDD5] rounded-2xl p-5 shadow-xs flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between border-b border-[#E5DDD5] pb-2">
                  <span className="font-serif font-bold text-sm text-[#183B36]">Official Voucher Preview</span>
                  <Printer className="w-4 h-4 text-[#D4AF37] cursor-pointer" onClick={() => window.print()} />
                </div>

                {paymentSuccessReceipt ? (
                  <div className="mt-3 bg-white p-4 rounded-xl border border-[#E5DDD5] space-y-2.5 text-xs">
                    <div className="text-center border-b border-dashed border-gray-300 pb-2">
                      <p className="font-serif font-bold text-[#183B36]">GOLDEN HOTEL & SUITES</p>
                      <p className="text-[10px] text-gray-500">Addis Ababa, Ethiopia</p>
                      <p className="text-[11px] font-mono font-bold text-emerald-700 mt-1">
                        PAID - {paymentSuccessReceipt.receiptNumber}
                      </p>
                    </div>

                    <div className="space-y-1 text-[11px]">
                      <div className="flex justify-between">
                        <span className="text-gray-500">Guest:</span>
                        <span className="font-bold text-[#183B36]">{paymentSuccessReceipt.guestName}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Room:</span>
                        <span className="font-mono font-bold">{paymentSuccessReceipt.roomNumber}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Method:</span>
                        <span className="font-bold">{paymentSuccessReceipt.method}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Ref Code:</span>
                        <span className="font-mono">{paymentSuccessReceipt.ref}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Date/Time:</span>
                        <span className="font-mono">{paymentSuccessReceipt.timestamp}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Cashier:</span>
                        <span className="font-bold">{paymentSuccessReceipt.cashier}</span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-dashed border-gray-300 flex justify-between items-center">
                      <span className="font-bold text-xs text-[#183B36]">TOTAL PAID:</span>
                      <span className="font-mono font-bold text-base text-[#183B36]">
                        ETB {paymentSuccessReceipt.amount.toLocaleString()}
                      </span>
                    </div>

                    {(() => {
                      const recData: OfficialReceiptData = {
                        reference: paymentSuccessReceipt.receiptNumber,
                        receiptType: 'Room Reservation Receipt',
                        guestName: paymentSuccessReceipt.guestName,
                        location: `Room ${paymentSuccessReceipt.roomNumber}`,
                        paymentMethod: paymentSuccessReceipt.method,
                        paymentReference: paymentSuccessReceipt.ref,
                        statusLabel: 'Paid at Front Desk',
                        subtotal: paymentSuccessReceipt.amount,
                        total: paymentSuccessReceipt.amount,
                        currency: 'ETB',
                        items: [
                          {
                            name: `Room ${paymentSuccessReceipt.roomNumber} Folio Payment`,
                            qty: 1,
                            unitPrice: paymentSuccessReceipt.amount,
                            totalPrice: paymentSuccessReceipt.amount,
                          },
                        ],
                      };
                      return (
                        <div className="pt-2 border-t border-dashed border-gray-300 flex items-center justify-between gap-3">
                          <img
                            src={getReceiptQrImageUrl(recData, 140)}
                            alt="Voucher QR"
                            className="w-16 h-16 rounded-lg border border-[#E5DDD5] p-0.5 bg-white shrink-0"
                          />
                          <div className="flex-1 space-y-1.5">
                            <p className="text-[10px] text-[#6B5E55] flex items-center gap-1 font-semibold">
                              <QrCode className="w-3 h-3 text-[#A05C3B]" />
                              <span>Scan to Verify Voucher</span>
                            </p>
                            <button
                              type="button"
                              onClick={() => downloadOfficialReceipt(recData)}
                              className="w-full py-1.5 px-2.5 rounded-lg bg-[#183B36] text-[#D4AF37] text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <Download className="w-3 h-3" />
                              <span>Download Receipt</span>
                            </button>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                ) : (
                  <div className="py-16 text-center text-xs text-gray-400">
                    <Receipt className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                    Enter amount and submit payment to generate official printable receipt.
                  </div>
                )}
              </div>

              <div className="text-[10px] text-[#8B7355] text-center">
                Audited and encrypted under Golden Hotel ERP Finance Engine.
              </div>
            </div>
          </div>
          </div>
        )}

        {/* =========================================================
            TAB CONTENT: PERSONAL TASKS & ACTIVITY HISTORY ONLY
            ========================================================= */}
        {activeTab === 'my-activity' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Personal Shift Tasks & Handover */}
            <div className="space-y-6">
              <div className="bg-white border border-[#E5DDD5] rounded-2xl p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-[#F0EBE1] pb-3">
                  <h3 className="font-bold text-[#183B36] text-sm flex items-center gap-2">
                    <CheckSquare className="w-4 h-4 text-emerald-600" />
                    {lang === 'am' ? 'የእኔ የግል የስራ ቼክሊስት' : 'My Personal Duty Checklist'}
                  </h3>
                  <span className="text-xs font-bold text-emerald-700">
                    {personalTasks.filter((t) => t.done).length} / {personalTasks.length} Completed
                  </span>
                </div>

                <form onSubmit={handleAddTask} className="flex gap-2">
                  <input
                    type="text"
                    value={newTaskText}
                    onChange={(e) => setNewTaskText(e.target.value)}
                    placeholder={lang === 'am' ? 'አዲስ ተግባር አስገባ...' : 'Add personal reminder or task...'}
                    className="flex-1 p-2 border border-[#E5DDD5] rounded-xl text-xs bg-[#F7F4EE] focus:ring-2 focus:ring-[#183B36]"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-2 bg-[#183B36] hover:bg-[#122e2a] text-[#D4AF37] font-bold text-xs rounded-xl shadow-xs transition"
                  >
                    + Add
                  </button>
                </form>

                <div className="space-y-2 text-xs">
                  {personalTasks.map((t) => (
                    <div
                      key={t.id}
                      onClick={() => toggleTask(t.id)}
                      className={`p-3 rounded-xl border flex items-start justify-between gap-3 cursor-pointer transition ${
                        t.done
                          ? 'bg-gray-50 border-gray-200 text-gray-400 line-through'
                          : 'bg-[#F7F4EE] border-[#E5DDD5] text-[#183B36] hover:border-[#183B36]'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        {t.done ? (
                          <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                          <Square className="w-4 h-4 text-gray-400 shrink-0 mt-0.5" />
                        )}
                        <span>{lang === 'am' ? t.textAm : t.text}</span>
                      </div>
                      <span className="text-[10px] text-[#8B7355] shrink-0">{t.time}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Shift Handover Notes */}
              <div className="bg-white border border-[#E5DDD5] rounded-2xl p-5 shadow-xs space-y-3">
                <h3 className="font-bold text-[#183B36] text-sm flex items-center gap-2 border-b border-[#F0EBE1] pb-2">
                  <FileText className="w-4 h-4 text-[#D4AF37]" />
                  {lang === 'am' ? 'ለቀጣዩ ፈረቃ ማስተላለፊያ ማስታወሻ' : 'Shift Handover Notes for Next Receptionist'}
                </h3>
                <textarea
                  rows={3}
                  value={handoverNote}
                  onChange={(e) => setHandoverNote(e.target.value)}
                  className="w-full p-2.5 border border-[#E5DDD5] rounded-xl text-xs bg-[#F7F4EE] text-[#183B36] focus:ring-2 focus:ring-[#183B36]"
                />
                <button
                  type="button"
                  onClick={() =>
                    showToast(
                      'success',
                      lang === 'am' ? 'ማስታወሻ ተቀምጧል' : 'Handover Note Saved',
                      lang === 'am'
                        ? 'የፈረቃ ማስታወሻው ወደ ፊት ጠረጴዛ መዝገብ በተሳካ ሁኔታ ተቀምጧል።'
                        : 'Handover notes saved to Front Desk shift log.'
                    )
                  }
                  className="px-4 py-2 bg-[#183B36] hover:bg-[#122e2a] text-white font-bold text-xs rounded-xl transition cursor-pointer"
                >
                  {lang === 'am' ? 'ማስታወሻውን መዝግብ' : 'Save Handover Note'}
                </button>
              </div>
            </div>

            {/* Personal Activity Log Stream (Scoped to this receptionist only) */}
            <div className="bg-white border border-[#E5DDD5] rounded-2xl p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-[#F0EBE1] pb-3">
                <h3 className="font-bold text-[#183B36] text-sm flex items-center gap-2">
                  <History className="w-4 h-4 text-blue-600" />
                  {lang === 'am' ? 'የእኔ የግል የስራ እንቅስቃሴ ታሪክ' : 'My Personal Session Audit Trail'}
                </h3>
                <span className="text-[11px] text-gray-500 font-mono">Today's logs</span>
              </div>

              <div className="divide-y divide-[#F7F4EE] space-y-2">
                {activityLogs.map((log) => (
                  <div key={log.id} className="py-3 flex items-start gap-3">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-bold ${
                        log.type === 'checkin'
                          ? 'bg-blue-100 text-blue-800'
                          : log.type === 'checkout'
                          ? 'bg-rose-100 text-rose-800'
                          : log.type === 'payment'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {log.type === 'checkin' ? 'IN' : log.type === 'checkout' ? 'OUT' : 'ETB'}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <p className="font-bold text-xs text-[#183B36]">
                          {lang === 'am' ? log.actionAm : log.action}
                        </p>
                        <span className="text-[10px] font-mono text-gray-400">{log.timestamp}</span>
                      </div>
                      <p className="text-xs text-[#6B5E55] mt-0.5 leading-relaxed">{log.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* =========================================================
            TAB CONTENT: GUEST COMPLAINTS MANAGEMENT
            ========================================================= */}
        {activeTab === 'complaints' && (
          <div className="space-y-5">
            {/* Header */}
            <div className="bg-white border border-[#E5DDD5] rounded-3xl p-6 shadow-xs flex flex-col md:flex-row justify-between md:items-center gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-rose-50 border border-rose-200 text-rose-800 rounded-full text-xs font-bold mb-2">
                  <MessageSquareWarning className="w-3.5 h-3.5 text-rose-600" />
                  <span>{lang === 'am' ? 'የእንግዶች ቅሬታዎች' : 'Guest Complaints Management'}</span>
                </div>
                <h3 className="font-serif font-bold text-xl text-[#183B36]">
                  {lang === 'am' ? 'ቅሬታዎችን ይቆጣጠሩ' : 'Review, Assign & Resolve Guest Complaints'}
                </h3>
                <p className="text-xs text-[#8B7355] mt-0.5">
                  {lang === 'am' ? 'እንግዳ ካቀረቡ ቅሬታዎች ይዩ፣ ሰራተኛ ይምደቡ፣ መፍትሄ ያስፍሩ' : 'Guests submit complaints from their dashboard — track and resolve them here.'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="text-center px-4 py-2 bg-rose-50 border border-rose-200 rounded-xl">
                  <p className="text-xl font-serif font-bold text-rose-800">{complaints.filter(c => c.status === 'Open').length}</p>
                  <p className="text-[10px] text-rose-600 font-bold uppercase">Open</p>
                </div>
                <div className="text-center px-4 py-2 bg-amber-50 border border-amber-200 rounded-xl">
                  <p className="text-xl font-serif font-bold text-amber-800">{complaints.filter(c => c.status === 'In Progress').length}</p>
                  <p className="text-[10px] text-amber-600 font-bold uppercase">In Progress</p>
                </div>
                <div className="text-center px-4 py-2 bg-emerald-50 border border-emerald-200 rounded-xl">
                  <p className="text-xl font-serif font-bold text-emerald-800">{complaints.filter(c => c.status === 'Resolved').length}</p>
                  <p className="text-[10px] text-emerald-600 font-bold uppercase">Resolved</p>
                </div>
                <button onClick={fetchComplaints} className="p-2.5 bg-white border border-[#E5DDD5] rounded-xl hover:bg-gray-50 transition cursor-pointer" title="Refresh">
                  <RefreshCw className={`w-4 h-4 text-[#183B36] ${complaintsLoading ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            {/* Filters & Sorting */}
            <div className="flex flex-wrap gap-2 items-center">
              <div className="relative">
                <select value={complaintSortFilter} onChange={e => setComplaintSortFilter(e.target.value as any)}
                  className="pl-3 pr-8 py-2 border border-[#E5DDD5] rounded-xl text-xs font-bold bg-[#183B36] text-[#D4AF37] focus:outline-none focus:ring-2 focus:ring-[#183B36] appearance-none shadow-xs">
                  <option value="newest">{lang === 'am' ? '⏱️ አዲስ የቀረበው ከላይ (Newest First)' : '⏱️ Newest First (Latest on Top)'}</option>
                  <option value="oldest">{lang === 'am' ? '⏳ ቆየት ያለው ከላይ (Oldest First)' : '⏳ Oldest First'}</option>
                  <option value="priority">{lang === 'am' ? '🚨 አስቸኳይ ቅድሚያ (Priority First)' : '🚨 Urgent / Priority First'}</option>
                </select>
                <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#D4AF37] pointer-events-none" />
              </div>
              <div className="relative">
                <select value={complaintStatusFilter} onChange={e => setComplaintStatusFilter(e.target.value)}
                  className="pl-3 pr-8 py-2 border border-[#E5DDD5] rounded-xl text-xs font-bold bg-white text-[#183B36] focus:outline-none focus:ring-2 focus:ring-[#183B36] appearance-none">
                  {['All', 'Open', 'In Progress', 'Resolved', 'Closed'].map(s => <option key={s} value={s}>{s === 'All' ? (lang === 'am' ? 'ሁሉም ሁኔታ' : 'All Statuses') : s}</option>)}
                </select>
                <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
              </div>
              <div className="relative">
                <select value={complaintCategoryFilter} onChange={e => setComplaintCategoryFilter(e.target.value)}
                  className="pl-3 pr-8 py-2 border border-[#E5DDD5] rounded-xl text-xs font-bold bg-white text-[#183B36] focus:outline-none focus:ring-2 focus:ring-[#183B36] appearance-none">
                  {COMPLAINT_CATEGORIES_FILTER.map(c => <option key={c} value={c}>{c === 'All' ? (lang === 'am' ? 'ሁሉም ምድብ' : 'All Categories') : c}</option>)}
                </select>
                <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
              </div>
              <span className="text-xs text-[#8B7355] ml-auto font-medium">{filteredComplaints.length} {lang === 'am' ? 'ቅሬታዎች' : 'complaint(s) shown'}</span>
            </div>

            {/* Complaints List */}
            {complaintsLoading ? (
              <div className="flex items-center justify-center py-20 text-[#8B7355] text-sm gap-3">
                <RefreshCw className="w-5 h-5 animate-spin" />
                <span>{lang === 'am' ? 'ቅሬታዎችን እየጫነ...' : 'Loading complaints...'}</span>
              </div>
            ) : filteredComplaints.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 gap-3 text-[#8B7355]">
                <CheckCircle2 className="w-12 h-12 text-emerald-400" />
                <p className="font-bold text-lg">{lang === 'am' ? 'ቅሬታ የለም!' : 'No Complaints Found!'}</p>
                <p className="text-xs">{lang === 'am' ? 'ምንም ቅሬታ አልቀረበም።' : 'No complaints match the current filters.'}</p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredComplaints.map((c) => {
                  const priorityColors: Record<string, string> = {
                    Urgent: 'bg-rose-100 text-rose-800 border-rose-300',
                    High:   'bg-orange-100 text-orange-800 border-orange-300',
                    Medium: 'bg-amber-100 text-amber-800 border-amber-300',
                    Low:    'bg-gray-100 text-gray-600 border-gray-300',
                  };
                  const statusColors: Record<string, string> = {
                    'Open':        'bg-rose-50 text-rose-700 border-rose-200',
                    'In Progress': 'bg-amber-50 text-amber-800 border-amber-200',
                    'Resolved':    'bg-emerald-50 text-emerald-800 border-emerald-200',
                    'Closed':      'bg-gray-100 text-gray-600 border-gray-200',
                  };
                  const isUrgent = c.priority === 'Urgent' || c.priority === 'High';
                  const relativeTime = formatRelativeTime(c.created_at);
                  const isRecent = (Date.now() - new Date(c.created_at || 0).getTime()) < 3600000;

                  return (
                    <div key={String(c.complaint_id)}
                      className={`bg-white border rounded-2xl p-5 shadow-xs hover:shadow-sm transition ${isUrgent && c.status === 'Open' ? 'border-rose-300 ring-1 ring-rose-200' : 'border-[#E5DDD5]'}`}>
                      <div className="flex items-start justify-between gap-3 flex-wrap">
                        <div className="flex items-start gap-3 flex-1 min-w-0">
                          {/* Priority dot / icon */}
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 font-bold text-lg border ${priorityColors[c.priority] || 'bg-gray-100 text-gray-700 border-gray-300'}`}>
                            {c.priority === 'Urgent' ? '🚨' : c.priority === 'High' ? '⚠️' : c.priority === 'Medium' ? '📋' : '📌'}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2 mb-1">
                              <span className="font-serif font-bold text-sm text-[#183B36]">
                                {c.guest_name}
                              </span>
                              {c.room_number && (
                                <span className="text-[10px] px-2 py-0.5 bg-[#F7F4EE] border border-[#E5DDD5] rounded-full font-mono text-[#6B5E55]">
                                  Room {c.room_number}
                                </span>
                              )}
                              <span className={`text-[10px] px-2 py-0.5 rounded-full border font-bold ${priorityColors[c.priority]}`}>
                                {c.priority}
                              </span>
                              <span className={`text-[10px] px-2 py-0.5 rounded-full border font-bold ${statusColors[c.status] || ''}`}>
                                {c.status}
                              </span>
                              <span className="text-[10px] px-2 py-0.5 bg-purple-50 text-purple-700 border border-purple-200 rounded-full font-bold">
                                {c.category}
                              </span>

                              {/* Relative Time Badge (e.g. "Just now", "5 min ago") */}
                              <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-bold flex items-center gap-1 ${
                                isRecent
                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300 animate-pulse'
                                  : 'bg-gray-100 text-gray-600 border border-gray-200'
                              }`}>
                                <Clock className="w-3 h-3" />
                                {relativeTime}
                              </span>
                            </div>
                            <p className="text-xs text-[#6B5E55] leading-relaxed line-clamp-2">{c.description}</p>
                            <div className="flex flex-wrap items-center gap-3 mt-2 text-[10px] text-[#8B7355]">
                              <span className="font-mono">📅 {new Date(c.created_at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</span>
                              {c.assigned_to && <span>👤 {lang === 'am' ? 'ተሰጥቷል:' : 'Assigned:'} {c.assigned_to}</span>}
                            </div>
                            {c.resolution_notes && (
                              <div className="mt-2 p-2 bg-emerald-50 border border-emerald-200 rounded-lg text-[11px] text-emerald-800">
                                <span className="font-bold">{lang === 'am' ? 'መፍትሄ: ' : 'Resolution: '}</span>{c.resolution_notes}
                              </div>
                            )}
                          </div>
                        </div>
                        {/* Action button */}
                        {c.status !== 'Resolved' && c.status !== 'Closed' && (
                          <button
                            onClick={() => {
                              setSelectedComplaint(c);
                              setResolveStatus(c.status === 'Open' ? 'In Progress' : 'Resolved');
                              setResolveAssign(c.assigned_to || '');
                              setResolveNotes(c.resolution_notes || '');
                            }}
                            className="shrink-0 px-4 py-2 bg-[#183B36] hover:bg-[#122e2a] text-[#D4AF37] font-bold rounded-xl text-xs shadow-sm transition flex items-center gap-1.5 cursor-pointer"
                          >
                            <Send className="w-3.5 h-3.5" />
                            {lang === 'am' ? 'ምላሽ ስጥ' : 'Respond'}
                          </button>
                        )}
                        {(c.status === 'Resolved' || c.status === 'Closed') && (
                          <span className="shrink-0 px-3 py-1.5 bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold rounded-xl text-[11px] flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {lang === 'am' ? 'ተፈትቷል' : 'Resolved'}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* =========================================================
            TAB CONTENT: RESTAURANT POS & IN-ROOM DINING TERMINAL
            ========================================================= */}
        {activeTab === 'pos' && (

          <div className="space-y-6">
            {/* Top POS Header & Room Target Selector */}
            <div className="bg-white border border-[#E5DDD5] rounded-3xl p-6 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-orange-50 border border-orange-200 text-orange-800 rounded-full text-xs font-bold mb-2">
                  <UtensilsCrossed className="w-3.5 h-3.5 text-orange-600" />
                  <span>{lang === 'am' ? 'የፊት ጠረጴዛ የምግብ ቤት POS' : 'Front Desk In-Room Dining & POS Terminal'}</span>
                </div>
                <h3 className="font-serif font-bold text-xl text-[#183B36]">
                  {lang === 'am' ? 'የክፍል ውስጥ ምግብ እና መጠጥ ትዕዛዝ' : 'Guest Room Dining & Kitchen Dispatch'}
                </h3>
                <p className="text-xs text-[#8B7355] mt-0.5">
                  {lang === 'am'
                    ? 'ለክፍል እንግዶች ምግብ እና መጠጥ ይዘዙ፤ በቀጥታ ወደ ኩሽና ይላኩ እንዲሁም ሂሳቡን ወደ ክፍሉ መዝገብ ይጫኑ።'
                    : 'Take guest dining orders, dispatch tickets to the kitchen, and automatically charge to their room folio.'}
                </p>
              </div>

              {/* Room Selector Dropdown */}
              <div className="w-full md:w-auto bg-[#F7F4EE] border border-[#E5DDD5] p-3 rounded-2xl flex items-center gap-3">
                <div>
                  <span className="text-[10px] text-[#8B7355] font-bold uppercase tracking-wider block">
                    {lang === 'am' ? 'የሚላክበት ክፍል:' : 'Deliver to Room:'}
                  </span>
                  <select
                    value={
                      posSelectedRoom ||
                      reservations.find((r) => r.status === 'Checked-In')?.room_number ||
                      rooms.find((r) => r.status === 'Occupied')?.room_number ||
                      '101'
                    }
                    onChange={(e) => setPosSelectedRoom(e.target.value)}
                    className="mt-0.5 font-bold text-xs text-[#183B36] bg-white border border-[#E5DDD5] rounded-xl px-3 py-1.5 focus:ring-2 focus:ring-[#183B36] focus:outline-none"
                  >
                    {reservations
                      .filter((r) => r.status === 'Checked-In' || r.status === 'Confirmed')
                      .map((r) => (
                        <option key={r.reservation_id} value={r.room_number}>
                          Room {r.room_number} — {r.guest_name} ({r.status})
                        </option>
                      ))}
                    {rooms.map((rm) => (
                      <option key={rm.room_id} value={rm.room_number}>
                        Room {rm.room_number} ({rm.status})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="w-10 h-10 rounded-xl bg-orange-100 text-orange-800 flex items-center justify-center font-bold text-sm shrink-0">
                  <ShoppingBag className="w-5 h-5 text-orange-600" />
                </div>
              </div>
            </div>

            {/* POS Main Working Area: Menu Catalog (Left) + Order Cart (Right) */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Column: Menu Items Catalog */}
              <div className="lg:col-span-2 space-y-4">
                {/* Category Filters */}
                <div className="flex flex-wrap gap-2 pb-1">
                  {[
                    { id: 'all', label: { en: 'All Menu Items', am: 'ሁሉም' } },
                    { id: 'traditional', label: { en: 'Ethiopian Heritage', am: 'የሀበሻ ባህላዊ' } },
                    { id: 'steaks', label: { en: 'Steaks & Tibs', am: 'ጥብስ እና ስቴክ' } },
                    { id: 'breakfast', label: { en: 'Breakfast', am: 'ቁርስ' } },
                    { id: 'drinks', label: { en: 'Beverages & Bar', am: 'መጠጦች' } },
                  ].map((cat) => {
                    const count =
                      cat.id === 'all'
                        ? posCatalog.length
                        : posCatalog.filter((item) => item.category === cat.id).length;
                    return (
                      <button
                        key={cat.id}
                        onClick={() => setPosCategory(cat.id)}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                          posCategory === cat.id
                            ? 'bg-[#183B36] text-[#D4AF37] shadow-sm'
                            : 'bg-white text-[#6B5E55] hover:bg-[#F7F4EE] border border-[#E5DDD5]'
                        }`}
                      >
                        <span>{lang === 'am' ? cat.label.am : cat.label.en}</span>
                        <span
                          className={`text-[10px] px-1.5 py-0.2 rounded-full font-semibold ${
                            posCategory === cat.id
                              ? 'bg-[#D4AF37]/20 text-[#D4AF37]'
                              : 'bg-gray-100 text-[#8B7355]'
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Dish Cards Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {posCatalog.filter((item) => posCategory === 'all' || item.category === posCategory).map(
                    (dish) => (
                      <div
                        key={dish.id}
                        className="bg-white border border-[#E5DDD5] hover:border-[#D4AF37] rounded-2xl p-4 shadow-xs flex flex-col justify-between transition group"
                      >
                        <div className="space-y-2.5">
                          <div className="relative h-32 rounded-xl overflow-hidden bg-gray-100">
                            <img
                              src={dish.image}
                              alt={dish.name}
                              className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                            />
                            <span className="absolute top-2 right-2 bg-black/60 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded-md">
                              ETB {dish.price}
                            </span>
                          </div>

                          <div>
                            <h4 className="font-bold text-[#183B36] text-sm leading-tight">
                              {lang === 'am' ? dish.nameAm : dish.name}
                            </h4>
                            <p className="text-[11px] text-[#8B7355] line-clamp-2 mt-1 leading-snug">
                              {dish.description}
                            </p>
                          </div>
                        </div>

                        <div className="pt-3 mt-2 border-t border-[#F7F4EE] flex items-center justify-between">
                          <span className="text-xs font-mono font-bold text-[#183B36]">
                            ETB {dish.price.toLocaleString()}
                          </span>
                          <button
                            type="button"
                            onClick={() => addToCart(dish)}
                            className="px-3 py-1.5 bg-[#183B36] hover:bg-[#122e2a] text-[#D4AF37] text-xs font-bold rounded-xl transition flex items-center gap-1 shadow-xs cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>{lang === 'am' ? 'እዘዝ' : 'Add to Order'}</span>
                          </button>
                        </div>
                      </div>
                    )
                  )}
                </div>
              </div>

              {/* Right Column: Order Ticket / Cart */}
              <div className="bg-white border border-[#E5DDD5] rounded-3xl p-5 shadow-xs flex flex-col justify-between space-y-4">
                <div className="space-y-4">
                  {/* Cart Header */}
                  <div className="flex items-center justify-between border-b border-[#F0EBE1] pb-3">
                    <div className="flex items-center gap-2">
                      <Receipt className="w-5 h-5 text-orange-600" />
                      <h4 className="font-serif font-bold text-base text-[#183B36]">
                        {lang === 'am' ? 'የትዕዛዝ ደረሰኝ (Order Slip)' : 'Live Room Order Slip'}
                      </h4>
                    </div>
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-800">
                      Room{' '}
                      {posSelectedRoom ||
                        reservations?.find((r) => r?.status === 'Checked-In')?.room_number ||
                        rooms?.find((r) => r?.status === 'Occupied')?.room_number ||
                        '101'}
                    </span>
                  </div>

                  {/* Cart Items List */}
                  {posCart.length === 0 ? (
                    <div className="text-center py-10 space-y-2 bg-[#F7F4EE] rounded-2xl border border-dashed border-[#E5DDD5] p-6">
                      <UtensilsCrossed className="w-8 h-8 text-gray-300 mx-auto" />
                      <p className="text-xs text-[#8B7355] font-medium">
                        {lang === 'am' ? 'ምንም ምግብ አልተመረጠም' : 'No dining items selected yet.'}
                      </p>
                      <p className="text-[11px] text-gray-400">
                        {lang === 'am' ? 'ከግራ በኩል ምግብ ይምረጡ' : 'Click "+ Add to Order" from the menu catalog.'}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
                      {posCart.map((cartItem) => {
                        const itemPrice = Number(cartItem?.item?.price) || 0;
                        const itemQty = Number(cartItem?.quantity) || 1;
                        const itemId = cartItem?.item?.id || Math.random();
                        return (
                          <div
                            key={itemId}
                            className="p-3 bg-[#F7F4EE] border border-[#E5DDD5] rounded-xl flex items-center justify-between gap-2"
                          >
                            <div className="flex-1 min-w-0">
                              <p className="font-bold text-xs text-[#183B36] truncate">
                                {lang === 'am' ? (cartItem?.item?.nameAm || cartItem?.item?.name || 'ምግብ') : (cartItem?.item?.name || cartItem?.item?.nameAm || 'Item')}
                              </p>
                              <p className="text-[10px] text-[#8B7355] font-mono">
                                ETB {itemPrice} each
                              </p>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => updateCartQty(Number(cartItem?.item?.id), -1)}
                                className="w-6 h-6 rounded-lg bg-white border border-[#E5DDD5] text-gray-700 flex items-center justify-center hover:bg-gray-100 transition cursor-pointer"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="font-bold font-mono text-xs w-5 text-center text-[#183B36]">
                                {itemQty}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateCartQty(Number(cartItem?.item?.id), 1)}
                                className="w-6 h-6 rounded-lg bg-white border border-[#E5DDD5] text-gray-700 flex items-center justify-center hover:bg-gray-100 transition cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                              <span className="font-mono font-bold text-xs text-[#183B36] min-w-[55px] text-right">
                                ETB {(itemPrice * itemQty).toLocaleString()}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Payment Type Selection */}
                  <div className="space-y-1.5 pt-2 border-t border-[#F0EBE1]">
                    <label className="text-xs font-bold text-[#183B36] block">
                      {lang === 'am' ? 'የክፍያ አከፋፈል ዘዴ:' : 'Billing & Payment Method:'}
                    </label>
                    <div className="grid grid-cols-3 gap-1.5 text-[11px] font-bold">
                      {[
                        { id: 'Room Charge', label: { en: 'Room Folio', am: 'በክፍል ሂሳብ' } },
                        { id: 'Paid Cash', label: { en: 'Cash', am: 'በጥሬ ገንዘብ' } },
                        { id: 'Paid Telebirr', label: { en: 'Telebirr', am: 'ቴሌብር' } },
                      ].map((pm) => (
                        <button
                          key={pm.id}
                          type="button"
                          onClick={() => setPosPaymentType(pm.id as any)}
                          className={`p-2 rounded-xl border text-center transition cursor-pointer ${
                            posPaymentType === pm.id
                              ? 'bg-[#183B36] text-[#D4AF37] border-[#183B36]'
                              : 'bg-[#F7F4EE] text-gray-700 border-[#E5DDD5] hover:bg-gray-100'
                          }`}
                        >
                          {lang === 'am' ? pm.label.am : pm.label.en}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Special Chef Instructions */}
                  <div>
                    <label className="text-xs font-bold text-[#183B36] block mb-1">
                      {lang === 'am' ? 'ለኩሽና ልዩ ማስታወሻ:' : 'Kitchen / Chef Instructions:'}
                    </label>
                    <input
                      type="text"
                      value={posOrderNote}
                      onChange={(e) => setPosOrderNote(e.target.value)}
                      placeholder={lang === 'am' ? 'ምሳሌ: ቅቤ ይጨመር፣ ያለ ቃሪያ...' : 'e.g. Extra hot pepper, deliver hot...'}
                      className="w-full p-2.5 border border-[#E5DDD5] rounded-xl text-xs bg-[#F7F4EE] text-[#183B36] focus:ring-2 focus:ring-[#183B36]"
                    />
                  </div>
                </div>

                {/* Subtotal & Place Order Action */}
                <div className="space-y-3 pt-3 border-t border-[#F0EBE1]">
                  <div className="space-y-1 text-xs">
                    {(() => {
                      const posSubtotal = posCart.reduce(
                        (sum, c) => sum + (Number(c?.item?.price) || 0) * (Number(c?.quantity) || 0),
                        0
                      );
                      const posServiceFee = Math.round(posSubtotal * 0.1);
                      const posGrandTotal = Math.round(posSubtotal + posServiceFee);
                      return (
                        <>
                          <div className="flex justify-between text-[#8B7355]">
                            <span>{lang === 'am' ? 'ድምር:' : 'Subtotal:'}</span>
                            <span className="font-mono">
                              ETB {posSubtotal.toLocaleString()}
                            </span>
                          </div>
                          <div className="flex justify-between text-[#8B7355]">
                            <span>{lang === 'am' ? 'የአገልግሎት ክፍያ (10%):' : 'Room Service Fee (10%):'}</span>
                            <span className="font-mono">
                              ETB {posServiceFee.toLocaleString()}
                            </span>
                          </div>
                          <div className="flex justify-between font-bold text-sm text-[#183B36] pt-1 border-t border-[#F0EBE1]">
                            <span>{lang === 'am' ? 'ጠቅላላ ሂሳብ:' : 'Grand Total:'}</span>
                            <span className="font-mono text-base text-emerald-800">
                              ETB {posGrandTotal.toLocaleString()}
                            </span>
                          </div>
                        </>
                      );
                    })()}
                  </div>

                  <button
                    type="button"
                    onClick={handlePlaceRoomOrder}
                    disabled={posCart.length === 0}
                    className="w-full py-3 bg-[#183B36] hover:bg-[#122e2a] text-[#D4AF37] font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                  >
                    <UtensilsCrossed className="w-4 h-4" />
                    <span>
                      {lang === 'am'
                        ? 'ትዕዛዙን ወደ ኩሽና ላክ እና ወደ ሂሳብ ጨምር'
                        : 'Send to Kitchen & Charge to Room'}
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* Bottom Row: Active In-Room Dining Orders Live Tracker */}
            <div className="bg-white border border-[#E5DDD5] rounded-3xl p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-[#F0EBE1] pb-3">
                <div className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-orange-600" />
                  <h4 className="font-serif font-bold text-base text-[#183B36]">
                    {lang === 'am' ? 'የዛሬ የክፍል ምግብ ትዕዛዞች ሁኔታ' : 'Active Room Dining Tickets & Delivery Status'}
                  </h4>
                </div>
                <span className="text-xs font-bold text-orange-800 bg-orange-50 px-2.5 py-0.5 rounded-full border border-orange-200">
                  {roomOrders.length} Tickets Today
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {roomOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="p-4 rounded-2xl border border-[#E5DDD5] bg-[#F7F4EE] space-y-2.5 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-xs text-[#183B36]">
                          #{ord.orderNumber}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            ord.status === 'Kitchen'
                              ? 'bg-amber-100 text-amber-800 animate-pulse'
                              : ord.status === 'Delivering'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {ord.status === 'Kitchen'
                            ? 'Cooking in Kitchen'
                            : ord.status === 'Delivering'
                            ? 'On the Way to Room'
                            : 'Delivered to Room'}
                        </span>
                      </div>

                      <div className="mt-1">
                        <p className="font-bold text-xs text-[#183B36]">
                          Room {ord.roomNumber} • {ord.guestName}
                        </p>
                        <p className="text-[10px] text-[#8B7355] font-mono">{ord.time}</p>
                      </div>

                      <div className="mt-2 space-y-1 text-xs border-t border-[#E5DDD5] pt-2">
                        {ord.items.map((it, idx) => (
                          <div key={idx} className="flex justify-between text-[11px] text-[#183B36]">
                            <span>
                              {it.qty}x {it.name}
                            </span>
                            <span className="font-mono">ETB {it.price * it.qty}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-[#E5DDD5] flex items-center justify-between text-xs">
                      <div>
                        <span className="text-[10px] text-gray-500 block">{ord.paymentType}</span>
                        <span className="font-mono font-bold text-emerald-800">
                          ETB {ord.total.toLocaleString()}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          setRoomOrders((prev) =>
                            prev.map((o) =>
                              o.id === ord.id
                                ? {
                                    ...o,
                                    status:
                                      o.status === 'Kitchen'
                                        ? 'Delivering'
                                        : o.status === 'Delivering'
                                        ? 'Delivered'
                                        : 'Kitchen',
                                  }
                                : o
                            )
                          )
                        }
                        className="px-2.5 py-1 bg-white hover:bg-gray-100 text-[#183B36] font-bold text-[10px] rounded-lg border border-[#E5DDD5] transition cursor-pointer"
                      >
                        {ord.status === 'Kitchen'
                          ? 'Set Delivering ➔'
                          : ord.status === 'Delivering'
                          ? 'Set Delivered ✓'
                          : 'Re-open'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* =========================================================
            MODALS (Check-in, Check-out, Walk-in Booking)
            ========================================================= */}

        {/* 1. CHECK-IN MODAL */}
        {modalMode === 'checkin' && selectedRes && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white border border-[#E5DDD5] rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-[#F0EBE1] pb-3">
                <div className="flex items-center gap-2">
                  <UserCheck className="w-6 h-6 text-emerald-600" />
                  <h3 className="font-serif font-bold text-lg text-[#183B36]">
                    {lang === 'am' ? 'የእንግዳ መግቢያ ማረጋገጫ' : 'Perform Guest Check-In'}
                  </h3>
                </div>
                <button onClick={() => setModalMode(null)} className="p-1 rounded-full hover:bg-gray-100">
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>

              <div className="bg-[#F7F4EE] p-4 rounded-2xl border border-[#E5DDD5] space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#8B7355]">Guest Name:</span>
                  <span className="font-bold text-[#183B36]">{selectedRes.guest_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#8B7355]">Assigned Room:</span>
                  <span className="font-mono font-bold text-[#183B36]">Room {selectedRes.room_number}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#8B7355]">Contact Phone:</span>
                  <span className="font-mono">{selectedRes.guest_phone}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#8B7355]">Stay Duration:</span>
                  <span className="font-mono">{selectedRes.check_in_date} &rarr; {selectedRes.check_out_date}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#8B7355]">Total Room Charge:</span>
                  <span className="font-mono font-bold text-emerald-800">ETB {Number(selectedRes.total_amount).toLocaleString()}</span>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="font-bold text-[#183B36] block mb-1">
                    {lang === 'am' ? 'የተመደበ የቁልፍ ካርድ ቁጥር' : 'Assign RFID Keycard Number'}
                  </label>
                  <input
                    type="text"
                    value={keycardNumber}
                    onChange={(e) => setKeycardNumber(e.target.value)}
                    className="w-full p-2.5 border border-[#E5DDD5] rounded-xl font-mono text-xs bg-[#F7F4EE] focus:ring-2 focus:ring-[#183B36]"
                  />
                </div>

                <label className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={kycVerified}
                    onChange={(e) => setKycVerified(e.target.checked)}
                    className="rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  <span className="text-xs text-emerald-900 font-bold">
                    {lang === 'am' ? 'የእንግዳው ፋይዳ/ፓስፖርት መታወቂያ ተረጋግጧል' : 'National ID / Fayda / Passport physically verified'}
                  </span>
                </label>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-xs"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handlePerformCheckIn}
                  className="flex-1 py-2.5 bg-[#183B36] hover:bg-[#122e2a] text-[#D4AF37] font-bold rounded-xl text-xs shadow-md"
                >
                  {lang === 'am' ? 'መግቢያውን አረጋግጥ' : 'Confirm Check-In'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 2. CHECK-OUT MODAL */}
        {modalMode === 'checkout' && selectedRes && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white border border-[#E5DDD5] rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-[#F0EBE1] pb-3">
                <div className="flex items-center gap-2">
                  <LogOut className="w-6 h-6 text-rose-600" />
                  <h3 className="font-serif font-bold text-lg text-[#183B36]">
                    {lang === 'am' ? 'የእንግዳ መውጫ ማረጋገጫ' : 'Confirm Guest Check-Out'}
                  </h3>
                </div>
                <button onClick={() => setModalMode(null)} className="p-1 rounded-full hover:bg-gray-100">
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>

              <div className="bg-[#F7F4EE] p-4 rounded-2xl border border-[#E5DDD5] space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#8B7355]">Guest Name:</span>
                  <span className="font-bold text-[#183B36]">{selectedRes.guest_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#8B7355]">Vacating Room:</span>
                  <span className="font-mono font-bold text-[#183B36]">Room {selectedRes.room_number}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#8B7355]">Total Folio Settled:</span>
                  <span className="font-mono font-bold text-emerald-700">ETB {Number(selectedRes.total_amount).toLocaleString()}</span>
                </div>
              </div>

              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 space-y-1">
                <p className="font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-amber-700" />
                  Keycard returned to Front Desk
                </p>
                <p className="text-[11px] text-amber-800">
                  Room {selectedRes.room_number} will immediately transition to <strong>Cleaning</strong> status on the Housekeeping Dashboard.
                </p>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-xs"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handlePerformCheckOut}
                  className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs shadow-md"
                >
                  {lang === 'am' ? 'መውጫውን አጠናቅ' : 'Complete Check-Out'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 3. NEW BOOKING & WALK-IN MODAL */}
        {modalMode === 'new-booking' && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white border border-[#E5DDD5] rounded-3xl p-6 max-w-xl w-full shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-[#F0EBE1] pb-3">
                <div className="flex items-center gap-2">
                  {matchedReturningGuest ? (
                    <>
                      <RefreshCw className="w-5 h-5 text-emerald-600" />
                      <h3 className="font-serif font-bold text-lg text-[#183B36]">
                        {lang === 'am'
                          ? `🔄 ተመላሽ እንግዳ — ${matchedReturningGuest.guest.guest_name} (${matchedReturningGuest.count + 1}ኛ ቆይታ)`
                          : `🔄 Returning Guest — ${matchedReturningGuest.guest.guest_name} (Stay #${matchedReturningGuest.count + 1})`}
                      </h3>
                    </>
                  ) : (
                    <>
                      <Plus className="w-5 h-5 text-[#D4AF37]" />
                      <h3 className="font-serif font-bold text-lg text-[#183B36]">
                        {lang === 'am' ? 'አዲስ እንግዳ እና ሬዘርቬሽን ምዝገባ' : 'New Guest Booking & Check-In'}
                      </h3>
                    </>
                  )}
                </div>
                <button onClick={() => setModalMode(null)} className="p-1 rounded-full hover:bg-gray-100 cursor-pointer">
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>

              {/* Mode Selector: Walk-In Check-In vs Advance Reservation */}
              <div className="grid grid-cols-2 gap-2 bg-[#F7F4EE] p-1 rounded-2xl border border-[#E5DDD5]">
                <button
                  type="button"
                  onClick={() => setWalkinBookingType('Checked-In')}
                  className={`py-2 text-xs font-bold rounded-xl transition cursor-pointer ${
                    walkinBookingType === 'Checked-In'
                      ? 'bg-[#183B36] text-[#D4AF37] shadow-xs'
                      : 'text-[#6B5E55] hover:text-[#183B36]'
                  }`}
                >
                  {lang === 'am' ? 'ፈጣን ማስገቢያ (Walk-In Check-In)' : 'Immediate Walk-In Check-In'}
                </button>
                <button
                  type="button"
                  onClick={() => setWalkinBookingType('Confirmed')}
                  className={`py-2 text-xs font-bold rounded-xl transition cursor-pointer ${
                    walkinBookingType === 'Confirmed'
                      ? 'bg-[#183B36] text-[#D4AF37] shadow-xs'
                      : 'text-[#6B5E55] hover:text-[#183B36]'
                  }`}
                >
                  {lang === 'am' ? 'የቅድሚያ ሬዘርቬሽን (Advance Booking)' : 'Advance Confirmed Reservation'}
                </button>
              </div>

              <form onSubmit={handleCreateWalkin} className="space-y-3.5 text-xs">

                {/* ── 1. QUICK PICK RETURNING GUEST CHIPS ── */}
                {returningGuestsList.length > 0 && (
                  <div className="bg-[#FAF8F5] p-3 rounded-2xl border border-[#E5DDD5] space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-[#8B7355] flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
                        {lang === 'am' ? 'ተደጋጋሚ/ተመላሽ ደንበኞች (በ1-ክሊክ መረጃውን አምጣ)፦' : 'Quick Pick Returning Guest (1-Click Auto-Fill):'}
                      </span>
                      <span className="text-[10px] text-gray-400 font-mono">
                        {returningGuestsList.length} {lang === 'am' ? 'ተመዝግቧል' : 'saved'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {returningGuestsList.slice(0, 6).map((rg) => {
                        const isSelected = walkinGuestName.toLowerCase().trim() === rg.guest.guest_name.toLowerCase().trim();
                        return (
                          <button
                            key={rg.guest.guest_name}
                            type="button"
                            onClick={() => applyReturningGuest(rg.guest, rg.count)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border ${
                              isSelected
                                ? 'bg-[#183B36] text-[#D4AF37] border-[#183B36] shadow-sm ring-2 ring-[#D4AF37]/50'
                                : 'bg-white text-[#183B36] border-[#E5DDD5] hover:border-[#D4AF37] hover:bg-[#F7F4EE]'
                            }`}
                          >
                            <span>{rg.count >= 4 ? '👑' : '🔄'}</span>
                            <span>{rg.guest.guest_name}</span>
                            <span className="text-[10px] opacity-75 font-normal">({rg.count} ቆይታ)</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* ── 2. CELEBRATORY WELCOME BACK BANNER ────────────────── */}
                {matchedReturningGuest && (
                  <div className={`rounded-2xl border-2 p-4 ${
                    matchedReturningGuest.count >= 4
                      ? 'bg-gradient-to-r from-yellow-50 via-amber-50 to-amber-100/60 border-yellow-400 shadow-md'
                      : 'bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-100/60 border-emerald-400 shadow-md'
                  } flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs`}>
                    <div className="flex items-start gap-3">
                      <div className="text-3xl shrink-0 p-1 bg-white/80 rounded-xl shadow-xs">
                        {matchedReturningGuest.count >= 4 ? '👑' : '🎉'}
                      </div>
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className={`font-extrabold text-base ${matchedReturningGuest.count >= 4 ? 'text-yellow-900' : 'text-emerald-900'}`}>
                            {lang === 'am'
                              ? `እንኳን በደህና መጡ በድጋሚ፣ ${matchedReturningGuest.guest.guest_name}!`
                              : `Welcome Back, ${matchedReturningGuest.guest.guest_name}!`}
                          </p>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#183B36] text-[#D4AF37]">
                            {matchedReturningGuest.count + 1}ኛ ቆይታ (Stay #{matchedReturningGuest.count + 1})
                          </span>
                        </div>
                        <p className={`text-[11px] font-medium ${matchedReturningGuest.count >= 4 ? 'text-yellow-800' : 'text-emerald-800'}`}>
                          {lang === 'am'
                            ? `የቀደመ ክፍል: Room ${matchedReturningGuest.lastRoom} • ✆ ${matchedReturningGuest.guest.guest_phone || 'ስልክ አልተመዘገበም'} • ፋይዳ: ${matchedReturningGuest.guest.guest_id_number || 'የተያያዘ'}`
                            : `Previous stay: Room ${matchedReturningGuest.lastRoom} • ✆ ${matchedReturningGuest.guest.guest_phone || 'No phone'} • Fayda ID: ${matchedReturningGuest.guest.guest_id_number || 'On file'}`}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => applyReturningGuest(matchedReturningGuest.guest, matchedReturningGuest.count)}
                      className={`shrink-0 px-4 py-2.5 rounded-xl font-extrabold text-xs cursor-pointer transition shadow-sm flex items-center justify-center gap-1.5 ${
                        matchedReturningGuest.count >= 4
                          ? 'bg-yellow-600 hover:bg-yellow-700 text-white'
                          : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{lang === 'am' ? '⚡ የቀደመ መረጃዬን በሙሉ አምጣ' : '⚡ Auto-Fill All Details'}</span>
                    </button>
                  </div>
                )}

                {/* Guest Personal Info */}
                <div className="space-y-3 bg-[#FAF8F5] p-3.5 rounded-2xl border border-[#F0EBE1]">
                  <p className="font-bold text-[#183B36] flex items-center gap-1.5 text-xs">
                    <User className="w-3.5 h-3.5 text-[#D4AF37]" />
                    {lang === 'am' ? 'የእንግዳ መረጃ' : 'Guest Identification Details'}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="relative">
                      <label className="font-semibold text-[#183B36] block mb-1">
                        {lang === 'am' ? 'የእንግዳ ሙሉ ስም *' : 'Guest Full Name *'}
                      </label>
                      <input
                        type="text"
                        required
                        value={walkinGuestName}
                        onChange={(e) => {
                          setWalkinGuestName(e.target.value);
                          setShowNameDropdown(true);
                        }}
                        onFocus={() => setShowNameDropdown(true)}
                        placeholder="e.g. Dawit Haile"
                        className="w-full p-2.5 border border-[#E5DDD5] rounded-xl bg-white focus:ring-2 focus:ring-[#183B36]"
                      />

                      {/* Live Autocomplete Suggestions Dropdown */}
                      {showNameDropdown && nameSuggestions.length > 0 && (
                        <div className="absolute z-30 left-0 right-0 mt-1 bg-white border-2 border-[#D4AF37] rounded-xl shadow-xl overflow-hidden divide-y divide-[#F0EBE1] max-h-52 overflow-y-auto">
                          {nameSuggestions.map((s) => (
                            <div
                              key={s.guest.guest_name}
                              onMouseDown={(e) => {
                                e.preventDefault();
                                applyReturningGuest(s.guest, s.count);
                              }}
                              className="p-2.5 hover:bg-[#FAF8F5] cursor-pointer flex items-center justify-between transition"
                            >
                              <div>
                                <p className="font-bold text-[#183B36] flex items-center gap-1.5 text-xs">
                                  <span>{s.count >= 4 ? '👑' : '🔄'}</span>
                                  <span>{s.guest.guest_name}</span>
                                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 font-bold">
                                    {s.count}ኛ ቆይታ
                                  </span>
                                </p>
                                <p className="text-[11px] text-[#8B7355]">
                                  ✆ {s.guest.guest_phone || 'ስልክ የለም'} • Fayda: {s.guest.guest_id_number || 'የተመዘገበ'}
                                </p>
                              </div>
                              <span className="text-[10px] font-bold text-[#183B36] bg-[#F7F4EE] px-2 py-1 rounded-lg border border-[#E5DDD5]">
                                {lang === 'am' ? 'መረጃ አምጣ ↵' : 'Select ↵'}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="font-semibold text-[#183B36] block mb-1">
                        {lang === 'am' ? 'ስልክ ቁጥር *' : 'Phone Number *'}
                      </label>
                      <input
                        type="text"
                        required
                        value={walkinPhone}
                        onChange={(e) => setWalkinPhone(e.target.value)}
                        placeholder="+251 9..."
                        className="w-full p-2.5 border border-[#E5DDD5] rounded-xl bg-white focus:ring-2 focus:ring-[#183B36]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="font-semibold text-[#183B36] block mb-1">
                        {lang === 'am' ? 'የኢሜይል አድራሻ' : 'Email (Optional)'}
                      </label>
                      <input
                        type="email"
                        value={walkinEmail}
                        onChange={(e) => setWalkinEmail(e.target.value)}
                        placeholder="guest@example.com"
                        className="w-full p-2.5 border border-[#E5DDD5] rounded-xl bg-white focus:ring-2 focus:ring-[#183B36]"
                      />
                    </div>

                    <div>
                      <label className="font-semibold text-[#183B36] block mb-1">
                        {lang === 'am' ? 'የሰነድ ዓይነት' : 'ID Document Type'}
                      </label>
                      <select
                        value={walkinIdType}
                        onChange={(e) => setWalkinIdType(e.target.value)}
                        className="w-full p-2.5 border border-[#E5DDD5] rounded-xl bg-white focus:ring-2 focus:ring-[#183B36]"
                      >
                        <option value="National ID / Fayda">National ID / Fayda (ፋይዳ)</option>
                        <option value="Passport">Passport (ፓስፖርት)</option>
                        <option value="Driver's License">Driver's License (መንጃ ፈቃድ)</option>
                        <option value="Diplomatic Passport">Diplomatic Passport</option>
                      </select>
                    </div>

                    <div>
                      <label className="font-semibold text-[#183B36] block mb-1">
                        {lang === 'am' ? 'የፋይዳ/መታወቂያ ቁጥር' : 'KYC ID / Fayda Number'}
                      </label>
                      <input
                        type="text"
                        value={walkinIdNumber}
                        onChange={(e) => setWalkinIdNumber(e.target.value)}
                        placeholder="ET-FAYDA-..."
                        className="w-full p-2.5 border border-[#E5DDD5] rounded-xl bg-white focus:ring-2 focus:ring-[#183B36]"
                      />
                    </div>
                  </div>
                </div>

                {/* ── RETURNING GUEST ALERT CARD ─────────────────────────── */}
                {matchedReturningGuest && (
                  <div className={`rounded-2xl border-2 p-3.5 ${
                    matchedReturningGuest.count >= 4
                      ? 'bg-yellow-50 border-yellow-300'
                      : 'bg-emerald-50 border-emerald-300'
                  } flex items-start gap-3 text-xs animate-pulse-once`}>
                    <div className="text-2xl shrink-0">
                      {matchedReturningGuest.count >= 4 ? '👑' : '🔄'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`font-extrabold text-sm ${matchedReturningGuest.count >= 4 ? 'text-yellow-800' : 'text-emerald-800'}`}>
                        {lang === 'am'
                          ? `ተመላሽ ደንበኛ ተገኝቷል፦ ${matchedReturningGuest.guest.guest_name}`
                          : `Returning Guest Found: ${matchedReturningGuest.guest.guest_name}`}
                      </p>
                      <p className={`mt-0.5 ${matchedReturningGuest.count >= 4 ? 'text-yellow-700' : 'text-emerald-700'}`}>
                        {lang === 'am'
                          ? `${matchedReturningGuest.count + 1}ኛ ቆይታ • ቀዳሚ ክፍል: ${matchedReturningGuest.lastRoom} • ✆ ${matchedReturningGuest.guest.guest_phone}`
                          : `Stay #${matchedReturningGuest.count + 1} • Last room: ${matchedReturningGuest.lastRoom} • ✆ ${matchedReturningGuest.guest.guest_phone}`}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setWalkinGuestName(matchedReturningGuest.guest.guest_name);
                        setWalkinPhone(matchedReturningGuest.guest.guest_phone || '');
                        setWalkinEmail(matchedReturningGuest.guest.guest_email || '');
                        setWalkinIdNumber(matchedReturningGuest.guest.guest_id_number || '');
                        setWalkinIdType(matchedReturningGuest.guest.identification_type || 'National ID / Fayda');
                      }}
                      className={`shrink-0 px-3 py-1.5 rounded-xl font-bold text-[11px] cursor-pointer transition ${
                        matchedReturningGuest.count >= 4
                          ? 'bg-yellow-600 hover:bg-yellow-700 text-white'
                          : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      }`}
                    >
                      {lang === 'am' ? '✓ መረጃ ሙላ' : '✓ Auto-Fill'}
                    </button>
                  </div>
                )}

                {/* Room & Stay Details */}
                <div className="space-y-3 bg-[#FAF8F5] p-3.5 rounded-2xl border border-[#F0EBE1]">
                  <p className="font-bold text-[#183B36] flex items-center gap-1.5 text-xs">
                    <DoorOpen className="w-3.5 h-3.5 text-[#D4AF37]" />
                    {lang === 'am' ? 'የክፍል እና የቆይታ መረጃ' : 'Room Assignment & Stay Dates'}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="font-semibold text-[#183B36] block mb-1">
                        {lang === 'am' ? 'የሚመደብ ክፍል *' : 'Assign Room *'}
                      </label>
                      <select
                        value={walkinRoomId}
                        onChange={(e) => setWalkinRoomId(e.target.value)}
                        className="w-full p-2.5 border border-[#E5DDD5] rounded-xl bg-white focus:ring-2 focus:ring-[#183B36] font-medium"
                      >
                        {rooms.map((rm) => (
                          <option key={rm.room_id} value={rm.room_id}>
                            Room {rm.room_number} — {rm.type_name || 'Standard'} (ETB {(rm.price_per_night || 2200).toLocaleString()}/nt) {rm.status !== 'Available' ? `[${rm.status}]` : '• [Available]'}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="font-semibold text-[#183B36] block mb-1">
                        {lang === 'am' ? 'የመግቢያ ቀን (Check-In)' : 'Check-In Date'}
                      </label>
                      <input
                        type="date"
                        value={walkinCheckIn || new Date().toISOString().slice(0, 10)}
                        onChange={(e) => setWalkinCheckIn(e.target.value)}
                        className="w-full p-2.5 border border-[#E5DDD5] rounded-xl bg-white focus:ring-2 focus:ring-[#183B36] font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="font-semibold text-[#183B36] block mb-1">
                        {lang === 'am' ? 'የቆይታ ቀናት (Nights)' : 'Number of Nights'}
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={walkinNights}
                        onChange={(e) => setWalkinNights(Math.max(1, Number(e.target.value)))}
                        className="w-full p-2.5 border border-[#E5DDD5] rounded-xl bg-white font-mono focus:ring-2 focus:ring-[#183B36]"
                      />
                    </div>

                    <div>
                      <label className="font-semibold text-[#183B36] block mb-1">
                        {lang === 'am' ? 'የመውጫ ቀን (Check-Out)' : 'Check-Out Date'}
                      </label>
                      <div className="p-2.5 border border-[#E5DDD5] rounded-xl bg-[#EDE8DF]/50 font-mono text-[#183B36] font-semibold">
                        {new Date(
                          new Date(walkinCheckIn || new Date().toISOString().slice(0, 10)).getTime() +
                            (walkinNights || 1) * 86400000
                        )
                          .toISOString()
                          .slice(0, 10)}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="font-semibold text-[#183B36] block mb-1">
                      {lang === 'am' ? 'ልዩ ማስታወሻ ወይም ጥያቄ' : 'Notes / Special Requests'}
                    </label>
                    <input
                      type="text"
                      value={walkinNotes}
                      onChange={(e) => setWalkinNotes(e.target.value)}
                      placeholder={lang === 'am' ? 'ለምሳሌ፡ የኤርፖርት ትራንስፖርት፣ ተጨማሪ ትራስ...' : 'e.g. Airport shuttle pickup, extra pillows'}
                      className="w-full p-2.5 border border-[#E5DDD5] rounded-xl bg-white focus:ring-2 focus:ring-[#183B36]"
                    />
                  </div>
                </div>

                {/* Live Folio Summary Card */}
                {(() => {
                  const chosen =
                    rooms.find((r) => String(r.room_id) === walkinRoomId || String(r.room_number) === walkinRoomId) ||
                    rooms.find((r) => r.status === 'Available') ||
                    rooms[0] ||
                    { price_per_night: 2200, room_number: '101' };
                  const rate = Number(chosen.price_per_night || (chosen as any).base_price) || 2200;
                  const total = rate * (walkinNights || 1);

                  return (
                    <div className="bg-[#183B36] text-white p-4 rounded-2xl flex items-center justify-between shadow-sm">
                      <div>
                        <p className="text-[10px] text-[#D4AF37] font-bold uppercase tracking-wider">
                          {lang === 'am' ? 'የክፍል ሂሳብ ስሌት' : 'TOTAL FOLIO ESTIMATE'}
                        </p>
                        <p className="text-xs text-white/80 mt-0.5">
                          Room {chosen.room_number} • {walkinNights} {walkinNights === 1 ? 'night' : 'nights'} @ ETB {rate.toLocaleString()}/nt
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xl font-bold font-serif text-[#D4AF37]">
                          ETB {total.toLocaleString()}
                        </p>
                        <span className="text-[10px] text-white/70">
                          {walkinBookingType === 'Checked-In'
                            ? (lang === 'am' ? 'ወዲያውኑ የሚከፈል / ክፍያ ላይ' : 'Due upon check-in')
                            : (lang === 'am' ? 'በመድረሻ ወቅት የሚከፈል' : 'Pay on arrival')}
                        </span>
                      </div>
                    </div>
                  );
                })()}

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalMode(null)}
                    className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-xs transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isWalkinSubmitting}
                    className="flex-1 py-3 bg-[#183B36] hover:bg-[#122e2a] disabled:bg-gray-400 disabled:cursor-not-allowed text-[#D4AF37] font-bold rounded-xl text-xs shadow-md transition flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {isWalkinSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-[#D4AF37]" />
                        <span>{lang === 'am' ? 'በማስኬድ ላይ...' : 'Processing...'}</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4" />
                        <span>
                          {walkinBookingType === 'Checked-In'
                            ? (lang === 'am' ? 'መዝግብ እና ክፍል አስረክብ' : 'Check-In & Assign Keycard')
                            : (lang === 'am' ? 'ሬዘርቬሽን አስቀምጥ' : 'Confirm Reservation')}
                        </span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* =========================================================
            MODAL 4: EDIT GUEST INFORMATION
            ========================================================= */}
        {modalMode === 'edit-guest' && selectedRes && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white border border-[#E5DDD5] rounded-3xl p-6 max-w-2xl w-full shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-[#F0EBE1] pb-3">
                <div className="flex items-center gap-2">
                  <svg className="w-6 h-6 text-amber-600" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                  <h3 className="font-serif font-bold text-lg text-[#183B36]">
                    {lang === 'am' ? 'የእንግዳ እና ሬዘርቬሽን መረጃ ማስተካከያ' : 'Edit Guest & Reservation Information'}
                  </h3>
                </div>
                <button onClick={() => { setModalMode(null); setSelectedRes(null); }} className="p-1 rounded-full hover:bg-gray-100">
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>

              <form onSubmit={handleSaveEditGuest} className="space-y-4 text-xs">
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs font-medium">
                  {lang === 'am'
                    ? `ሬዘርቬሽን #${selectedRes.reservation_id} — ሁሉም ለውጦች ወዲያውኑ ወደ ሱፐርቤዝ ዳታቤዝ ይቀመጣሉ።`
                    : `Reservation #${selectedRes.reservation_id} — All changes are saved directly to the Supabase database.`}
                </div>

                {/* Guest Info Section */}
                <div className="space-y-3">
                  <h4 className="font-bold text-[#183B36] text-sm border-b border-[#F0EBE1] pb-1">
                    {lang === 'am' ? '① የእንግዳ ዝርዝር' : '① Guest Personal Information'}
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="font-bold text-[#183B36] block mb-1">{lang === 'am' ? 'ሙሉ ስም' : 'Full Name *'}</label>
                      <input
                        type="text"
                        required
                        value={editGuestName}
                        onChange={(e) => setEditGuestName(e.target.value)}
                        className="w-full p-2.5 border border-[#E5DDD5] rounded-xl bg-[#F7F4EE] focus:ring-2 focus:ring-[#183B36]"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-[#183B36] block mb-1">{lang === 'am' ? 'ስልክ ቁጥር' : 'Phone Number'}</label>
                      <input
                        type="text"
                        value={editGuestPhone}
                        onChange={(e) => setEditGuestPhone(e.target.value)}
                        className="w-full p-2.5 border border-[#E5DDD5] rounded-xl bg-[#F7F4EE] font-mono focus:ring-2 focus:ring-[#183B36]"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-[#183B36] block mb-1">{lang === 'am' ? 'ኢሜይል' : 'Email Address'}</label>
                      <input
                        type="email"
                        value={editGuestEmail}
                        onChange={(e) => setEditGuestEmail(e.target.value)}
                        className="w-full p-2.5 border border-[#E5DDD5] rounded-xl bg-[#F7F4EE] focus:ring-2 focus:ring-[#183B36]"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-[#183B36] block mb-1">{lang === 'am' ? 'የፋይዳ / መታወቂያ ቁጥር' : 'KYC ID / Fayda Number'}</label>
                      <input
                        type="text"
                        value={editGuestIdNumber}
                        onChange={(e) => setEditGuestIdNumber(e.target.value)}
                        placeholder="ET-FAYDA-..."
                        className="w-full p-2.5 border border-[#E5DDD5] rounded-xl bg-[#F7F4EE] font-mono focus:ring-2 focus:ring-[#183B36]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="font-bold text-[#183B36] block mb-1">{lang === 'am' ? 'የመታወቂያ አይነት' : 'ID Document Type'}</label>
                      <select
                        value={editIdType}
                        onChange={(e) => setEditIdType(e.target.value)}
                        className="w-full p-2.5 border border-[#E5DDD5] rounded-xl bg-[#F7F4EE] focus:ring-2 focus:ring-[#183B36]"
                      >
                        {['National ID / Fayda', 'Passport', 'Driver\'s License', 'Diplomatic Passport', 'Other'].map((t) => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Reservation Details Section */}
                <div className="space-y-3">
                  <h4 className="font-bold text-[#183B36] text-sm border-b border-[#F0EBE1] pb-1">
                    {lang === 'am' ? '② የሬዘርቬሽን ዝርዝር' : '② Reservation & Stay Details'}
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="font-bold text-[#183B36] block mb-1">{lang === 'am' ? 'የክፍል ቁጥር' : 'Room Number'}</label>
                      <input
                        type="text"
                        value={editRoomNumber}
                        onChange={(e) => setEditRoomNumber(e.target.value)}
                        className="w-full p-2.5 border border-[#E5DDD5] rounded-xl bg-[#F7F4EE] font-mono focus:ring-2 focus:ring-[#183B36]"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-[#183B36] block mb-1">{lang === 'am' ? 'ሁኔታ' : 'Reservation Status'}</label>
                      <select
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value)}
                        className="w-full p-2.5 border border-[#E5DDD5] rounded-xl bg-[#F7F4EE] focus:ring-2 focus:ring-[#183B36]"
                      >
                        {['Confirmed', 'Checked-In', 'Checked-Out', 'Cancelled'].map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="font-bold text-[#183B36] block mb-1">{lang === 'am' ? 'የመግቢያ ቀን' : 'Check-In Date'}</label>
                      <input
                        type="date"
                        value={editCheckIn}
                        onChange={(e) => setEditCheckIn(e.target.value)}
                        className="w-full p-2.5 border border-[#E5DDD5] rounded-xl bg-[#F7F4EE] focus:ring-2 focus:ring-[#183B36]"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-[#183B36] block mb-1">{lang === 'am' ? 'የመውጫ ቀን' : 'Check-Out Date'}</label>
                      <input
                        type="date"
                        value={editCheckOut}
                        onChange={(e) => setEditCheckOut(e.target.value)}
                        className="w-full p-2.5 border border-[#E5DDD5] rounded-xl bg-[#F7F4EE] focus:ring-2 focus:ring-[#183B36]"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-[#183B36] block mb-1">{lang === 'am' ? 'ጠቅላላ ክፍያ (ETB)' : 'Total Amount (ETB)'}</label>
                      <input
                        type="number"
                        value={editTotalAmount}
                        onChange={(e) => setEditTotalAmount(e.target.value)}
                        className="w-full p-2.5 border border-[#E5DDD5] rounded-xl bg-[#F7F4EE] font-mono focus:ring-2 focus:ring-[#183B36]"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-[#183B36] block mb-1">{lang === 'am' ? 'ማስታወሻ' : 'Notes / Special Requests'}</label>
                      <input
                        type="text"
                        value={editNotes}
                        onChange={(e) => setEditNotes(e.target.value)}
                        placeholder="e.g. Airport pickup, extra pillows..."
                        className="w-full p-2.5 border border-[#E5DDD5] rounded-xl bg-[#F7F4EE] focus:ring-2 focus:ring-[#183B36]"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => { setModalMode(null); setSelectedRes(null); }}
                    className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-xs"
                  >
                    {lang === 'am' ? 'ሰርዝ' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    disabled={editSaving}
                    className="flex-1 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs shadow-md disabled:opacity-60 flex items-center justify-center gap-2"
                  >
                    {editSaving ? (
                      <>
                        <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
                        {lang === 'am' ? 'እየቀመጠ ነው...' : 'Saving...'}
                      </>
                    ) : (
                      lang === 'am' ? 'ለውጦቹን ወደ ዳታቤዝ አስቀምጥ' : 'Save Changes to Database'
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* =========================================================
            MODAL 5: DELETE CONFIRMATION
            ========================================================= */}
        {modalMode === 'delete-confirm' && selectedRes && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white border border-rose-200 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-rose-100 pb-3">
                <div className="flex items-center gap-2">
                  <svg className="w-6 h-6 text-rose-600" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                  <h3 className="font-serif font-bold text-lg text-rose-800">
                    {lang === 'am' ? 'ሬዘርቬሽን ሰርዝ — ማረጋገጫ' : 'Delete Reservation — Confirm'}
                  </h3>
                </div>
                <button onClick={() => { setModalMode(null); setSelectedRes(null); }} className="p-1 rounded-full hover:bg-rose-50">
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>

              <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 text-xs space-y-2">
                <p className="font-bold text-rose-900 text-sm">
                  {lang === 'am' ? 'ይህ ድርጊት ሊቀለበስ አይችልም!' : 'This action cannot be undone!'}
                </p>
                <p className="text-rose-700">
                  {lang === 'am'
                    ? `የ${selectedRes.guest_name}ን ሬዘርቬሽን ከዳታቤዝ ለዘለዓለም ይሰርዛሉ። ክፍሉ ወዲያውኑ ክፍት ይሆናል።`
                    : `You are about to permanently delete the reservation for ${selectedRes.guest_name}. The room will be released immediately.`}
                </p>
                <div className="mt-2 p-2 bg-white rounded-xl border border-rose-100 font-mono text-[11px] space-y-1 text-rose-800">
                  <div className="flex justify-between"><span>Guest:</span><span className="font-bold">{selectedRes.guest_name}</span></div>
                  <div className="flex justify-between"><span>Room:</span><span className="font-bold">Room {selectedRes.room_number}</span></div>
                  <div className="flex justify-between"><span>Stay:</span><span>{selectedRes.check_in_date} → {selectedRes.check_out_date}</span></div>
                  <div className="flex justify-between"><span>Total:</span><span className="font-bold">ETB {Number(selectedRes.total_amount).toLocaleString()}</span></div>
                </div>
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => { setModalMode(null); setSelectedRes(null); }}
                  className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-xs"
                >
                  {lang === 'am' ? 'ተሰናብቱ' : 'Keep Reservation'}
                </button>
                <button
                  type="button"
                  onClick={handleDeleteReservation}
                  className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs shadow-md flex items-center justify-center gap-1.5"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                  {lang === 'am' ? 'አዎ፣ ሬዘርቬሽኑን ሰርዝ' : 'Yes, Delete Permanently'}
                </button>
              </div>
            </div>
          </div>
        )}
        {/* =========================================================
            MODAL: RESOLVE / RESPOND TO COMPLAINT
            ========================================================= */}
        {selectedComplaint && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden border border-[#E5DDD5] animate-in zoom-in-95 duration-200">
              {/* Header */}
              <div className="bg-rose-700 p-5 flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                    <MessageSquareWarning className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <p className="text-[11px] font-mono text-rose-200 uppercase tracking-widest">
                      {lang === 'am' ? 'ቅሬታ ምላሽ' : `Complaint #${selectedComplaint.complaint_id}`}
                    </p>
                    <h2 className="text-base font-serif font-bold text-white">{selectedComplaint.guest_name}</h2>
                    <p className="text-xs text-rose-200">{selectedComplaint.category}{selectedComplaint.room_number ? ` · Room ${selectedComplaint.room_number}` : ''}</p>
                  </div>
                </div>
                <button onClick={() => setSelectedComplaint(null)}
                  className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleResolveComplaint} className="p-6 space-y-4">
                {/* Complaint summary */}
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 leading-relaxed">
                  <span className="font-bold block mb-1">{lang === 'am' ? 'ቅሬታ ዝርዝር:' : 'Complaint:'}</span>
                  {selectedComplaint.description}
                </div>

                {/* New status */}
                <div>
                  <label className="text-xs font-bold text-[#183B36] block mb-2">
                    {lang === 'am' ? 'አዲስ ሁኔታ *' : 'Update Status *'}
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {['In Progress', 'Resolved', 'Closed'].map(s => (
                      <button key={s} type="button" onClick={() => setResolveStatus(s)}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                          resolveStatus === s
                            ? s === 'Resolved' ? 'bg-emerald-600 text-white border-emerald-600'
                              : s === 'Closed' ? 'bg-gray-700 text-white border-gray-700'
                              : 'bg-amber-500 text-white border-amber-500'
                            : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                        }`}>
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Assigned to */}
                <div>
                  <label className="text-xs font-bold text-[#183B36] block mb-1">
                    {lang === 'am' ? 'ለማን ተሰጠ?' : 'Assign To (staff name or department)'}
                  </label>
                  <input type="text" value={resolveAssign} onChange={e => setResolveAssign(e.target.value)}
                    placeholder={lang === 'am' ? 'ሰራተኛ ወይም ክፍል...' : 'e.g. Housekeeping, Maintenance, Yonas...'}
                    className="w-full p-2.5 border border-[#E5DDD5] rounded-xl text-xs bg-[#F7F4EE] focus:outline-none focus:ring-2 focus:ring-[#183B36]" />
                </div>

                {/* Resolution notes */}
                <div>
                  <label className="text-xs font-bold text-[#183B36] block mb-1">
                    {lang === 'am' ? 'የመፍትሄ ማስታወሻ *' : 'Resolution / Action Notes *'}
                  </label>
                  <textarea required value={resolveNotes} onChange={e => setResolveNotes(e.target.value)}
                    rows={3} placeholder={lang === 'am' ? 'ምን እርምጃ ተወሰደ...' : 'Describe the action taken to resolve this complaint...'}
                    className="w-full p-2.5 border border-[#E5DDD5] rounded-xl text-xs bg-[#F7F4EE] focus:outline-none focus:ring-2 focus:ring-[#183B36] resize-none" />
                </div>

                <div className="flex gap-2 pt-1">
                  <button type="button" onClick={() => setSelectedComplaint(null)}
                    className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-xs cursor-pointer">
                    {lang === 'am' ? 'ሰርዝ' : 'Cancel'}
                  </button>
                  <button type="submit" disabled={resolveSaving}
                    className="flex-1 py-2.5 bg-[#183B36] hover:bg-[#122e2a] text-[#D4AF37] font-bold rounded-xl text-xs shadow-md disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer">
                    {resolveSaving
                      ? <><RefreshCw className="w-4 h-4 animate-spin" />{lang === 'am' ? 'እየቀመጠ...' : 'Saving...'}</>
                      : <><Send className="w-4 h-4" />{lang === 'am' ? 'ምላሽ ላክ' : 'Save Response'}</>}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* =========================================================
            MODAL 6: FULL GUEST IDENTITY & RESERVATION STAY DOSSIER
            ========================================================= */}
        {dossierGuest && (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-50 p-4 overflow-y-auto">
            <div className="bg-white rounded-3xl w-full max-w-4xl shadow-2xl overflow-hidden my-8 animate-in zoom-in-95 duration-200 border border-[#E5DDD5]">
              
              {/* Dossier Header */}
              <div className="bg-[#183B36] text-white p-6 sm:p-8 flex items-start justify-between relative overflow-hidden">
                <div className="relative z-10 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-0.5 rounded-full bg-white/20 backdrop-blur-md text-[11px] font-bold text-[#D4AF37]">
                      #{dossierGuest.reservation_id}
                    </span>
                    <span
                      className={`px-3 py-0.5 rounded-full text-[11px] font-bold ${
                        dossierGuest.status === 'Confirmed' || dossierGuest.status === 'Checked-In'
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                          : 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                      }`}
                    >
                      {dossierGuest.status}
                    </span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-serif font-bold text-white mt-1">
                    {dossierGuest.guest_name}
                  </h2>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <p className="text-xs text-[#E5DDD5]/90">
                      {lang === 'am' ? 'የተሟላ የእንግዳ መረጃ እና የመታወቂያ ሰነዶች ማረጋገጫ' : 'Full Guest Identity & Reservation Stay Dossier'}
                    </p>
                    {(() => {
                      const li = getLoyaltyInfo(dossierGuest);
                      return li ? (
                        <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border ${li.color}`}>
                          {li.emoji} {li.label}
                        </span>
                      ) : null;
                    })()}
                  </div>
                </div>

                <div className="flex items-center gap-2.5 relative z-10">
                  <button
                    onClick={() => window.print()}
                    className="px-3.5 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                    title="Print Guest Folio / Dossier"
                  >
                    <Printer className="w-4 h-4 text-[#D4AF37]" />
                    <span className="hidden sm:inline">{lang === 'am' ? 'ፎርም አትም' : 'Print Dossier'}</span>
                  </button>
                  <button
                    onClick={() => setDossierGuest(null)}
                    className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Decorative background glow */}
                <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-[#D4AF37]/15 rounded-full blur-2xl pointer-events-none" />
              </div>

              {/* Dossier Body */}
              <div className="p-6 sm:p-8 space-y-6 max-h-[75vh] overflow-y-auto bg-[#FDFBF7]">
                
                {/* SECTION 1: GUEST ID DOCUMENTS (FRONT & BACK KYC) */}
                <div className="bg-white border border-[#E5DDD5] rounded-2xl p-6 shadow-xs space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-[#EDE8DF] gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-[#F7ECE4] text-[#A05C3B] flex items-center justify-center font-bold">
                        <ShieldCheck className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-serif font-bold text-base text-[#183B36]">
                          {lang === 'am' ? 'የእንግዳ መታወቂያ ሰነዶች (KYC Identity Documents)' : 'Guest Identification Documents (KYC)'}
                        </h3>
                        <p className="text-xs text-[#8B7355]">
                          {dossierGuest.identification_type || 'National ID / Fayda / Passport'}
                        </p>
                      </div>
                    </div>

                    {dossierGuest.guest_id_number && (
                      <div className="flex items-center gap-2 bg-[#F7F4EE] px-3.5 py-1.5 rounded-xl border border-[#E5DDD5]">
                        <span className="text-[11px] text-[#8B7355] font-semibold">{lang === 'am' ? 'መታወቂያ ቁጥር:' : 'ID Number:'}</span>
                        <span className="font-mono font-bold text-xs text-[#183B36]">{dossierGuest.guest_id_number}</span>
                        <button
                          onClick={() => copyToClipboard(dossierGuest.guest_id_number!)}
                          className="text-[#A05C3B] hover:text-[#183B36] p-1 rounded-md transition cursor-pointer"
                          title="Copy ID Number"
                        >
                          {copiedId ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* ID Images: Front Side & Back Side side-by-side */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                    
                    {/* Front Side Document Card */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#183B36] flex items-center gap-1.5">
                          <ImageIcon className="w-3.5 h-3.5 text-[#A05C3B]" />
                          {lang === 'am' ? 'የመታወቂያው ፊት ገጽ (Front Side)' : 'Front Side Document'}
                        </span>
                        {dossierGuest.id_front_image && (
                          <button
                            onClick={() => setLightboxImage({ url: dossierGuest.id_front_image!, title: `${dossierGuest.guest_name} - Front ID` })}
                            className="text-[11px] text-[#A05C3B] hover:text-[#183B36] font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Maximize2 className="w-3 h-3" />
                            <span>{lang === 'am' ? 'አጉላ' : 'Zoom'}</span>
                          </button>
                        )}
                      </div>

                      <div className="border-2 border-dashed border-[#E5DDD5] rounded-2xl overflow-hidden bg-[#FAF8F5] relative group min-h-[220px] flex items-center justify-center">
                        {dossierGuest.id_front_image ? (
                          <>
                            <img
                              src={dossierGuest.id_front_image}
                              alt="Guest ID Front"
                              className="w-full h-56 object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                            <div
                              onClick={() => setLightboxImage({ url: dossierGuest.id_front_image!, title: `${dossierGuest.guest_name} - Front ID` })}
                              className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white cursor-pointer"
                            >
                              <Maximize2 className="w-8 h-8 text-[#D4AF37] mb-1" />
                              <span className="text-xs font-bold">{lang === 'am' ? 'ሙሉ ምስል ለማየት ይጫኑ' : 'Click to View Full Resolution'}</span>
                            </div>
                          </>
                        ) : (
                          <div className="p-8 text-center text-[#8B7355] space-y-2">
                            <ImageIcon className="w-10 h-10 mx-auto text-gray-300" />
                            <p className="text-xs font-medium">
                              {lang === 'am' ? 'የፊት ገጽ ምስል አልተጫነም' : 'No front ID image attached'}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Back Side Document Card */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#183B36] flex items-center gap-1.5">
                          <ImageIcon className="w-3.5 h-3.5 text-[#A05C3B]" />
                          {lang === 'am' ? 'የመታወቂያው ጀርባ ገጽ (Back Side)' : 'Back Side Document'}
                        </span>
                        {dossierGuest.id_back_image && (
                          <button
                            onClick={() => setLightboxImage({ url: dossierGuest.id_back_image!, title: `${dossierGuest.guest_name} - Back ID` })}
                            className="text-[11px] text-[#A05C3B] hover:text-[#183B36] font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Maximize2 className="w-3 h-3" />
                            <span>{lang === 'am' ? 'አጉላ' : 'Zoom'}</span>
                          </button>
                        )}
                      </div>

                      <div className="border-2 border-dashed border-[#E5DDD5] rounded-2xl overflow-hidden bg-[#FAF8F5] relative group min-h-[220px] flex items-center justify-center">
                        {dossierGuest.id_back_image ? (
                          <>
                            <img
                              src={dossierGuest.id_back_image}
                              alt="Guest ID Back"
                              className="w-full h-56 object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                            <div
                              onClick={() => setLightboxImage({ url: dossierGuest.id_back_image!, title: `${dossierGuest.guest_name} - Back ID` })}
                              className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white cursor-pointer"
                            >
                              <Maximize2 className="w-8 h-8 text-[#D4AF37] mb-1" />
                              <span className="text-xs font-bold">{lang === 'am' ? 'ሙሉ ምስል ለማየት ይጫኑ' : 'Click to View Full Resolution'}</span>
                            </div>
                          </>
                        ) : (
                          <div className="p-8 text-center text-[#8B7355] space-y-2">
                            <ImageIcon className="w-10 h-10 mx-auto text-gray-300" />
                            <p className="text-xs font-medium">
                              {lang === 'am' ? 'የጀርባ ገጽ ምስል አልተጫነም' : 'No back ID image attached'}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                  </div>
                </div>

                {/* SECTION 2: GUEST CONTACT & STAY SPECIFICATIONS */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  
                  {/* Contact Information */}
                  <div className="bg-white border border-[#E5DDD5] rounded-2xl p-5 shadow-xs space-y-4">
                    <h4 className="font-serif font-bold text-sm text-[#183B36] flex items-center gap-2 pb-2 border-b border-[#EDE8DF]">
                      <User className="w-4 h-4 text-[#A05C3B]" />
                      {lang === 'am' ? 'የእንግዳ አድራሻ እና ግንኙነት' : 'Guest Contact Details'}
                    </h4>

                    <div className="space-y-3 text-xs">
                      <div className="flex justify-between items-center py-1">
                        <span className="text-[#8B7355] font-medium">{lang === 'am' ? 'ሙሉ ስም:' : 'Full Name:'}</span>
                        <span className="font-bold text-[#183B36]">{dossierGuest.guest_name}</span>
                      </div>

                      <div className="flex justify-between items-center py-1 border-t border-[#EDE8DF]">
                        <span className="text-[#8B7355] font-medium">{lang === 'am' ? 'ስልክ ቁጥር:' : 'Phone Number:'}</span>
                        <span className="font-mono font-bold text-[#183B36]">
                          {renderPhoneWithFlag(dossierGuest.guest_phone)}
                        </span>
                      </div>

                      <div className="flex justify-between items-center py-1 border-t border-[#EDE8DF]">
                        <span className="text-[#8B7355] font-medium">{lang === 'am' ? 'ኢሜይል:' : 'Email Address:'}</span>
                        <span className="font-medium text-[#183B36]">
                          {dossierGuest.guest_email ? (
                            <a href={`mailto:${dossierGuest.guest_email}`} className="text-[#A05C3B] hover:underline font-bold">
                              {dossierGuest.guest_email}
                            </a>
                          ) : (
                            <span className="text-gray-400">—</span>
                          )}
                        </span>
                      </div>

                      <div className="flex justify-between items-center py-1 border-t border-[#EDE8DF]">
                        <span className="text-[#8B7355] font-medium">{lang === 'am' ? 'የእንግዶች ብዛት:' : 'Guests Count:'}</span>
                        <span className="font-bold text-[#183B36] flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-[#D4AF37]" />
                          {dossierGuest.guests_count || 1} {lang === 'am' ? 'ሰው' : 'Guest(s)'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Stay & Room Allocation */}
                  <div className="bg-white border border-[#E5DDD5] rounded-2xl p-5 shadow-xs space-y-4">
                    <h4 className="font-serif font-bold text-sm text-[#183B36] flex items-center gap-2 pb-2 border-b border-[#EDE8DF]">
                      <BedDouble className="w-4 h-4 text-[#A05C3B]" />
                      {lang === 'am' ? 'የክፍል እና የቆይታ መረጃ' : 'Room & Stay Schedule'}
                    </h4>

                    <div className="space-y-3 text-xs">
                      <div className="flex justify-between items-center py-1">
                        <span className="text-[#8B7355] font-medium">{lang === 'am' ? 'የተመደበ ክፍል:' : 'Assigned Room:'}</span>
                        <span className="font-bold text-base text-[#A05C3B]">Room #{dossierGuest.room_number}</span>
                      </div>

                      <div className="flex justify-between items-center py-1 border-t border-[#EDE8DF]">
                        <span className="text-[#8B7355] font-medium">{lang === 'am' ? 'የመግቢያ ቀን (Check-In):' : 'Check-In Date:'}</span>
                        <span className="font-mono font-bold text-[#183B36]">{dossierGuest.check_in_date?.slice(0, 10)}</span>
                      </div>

                      <div className="flex justify-between items-center py-1 border-t border-[#EDE8DF]">
                        <span className="text-[#8B7355] font-medium">{lang === 'am' ? 'የመውጫ ቀን (Check-Out):' : 'Check-Out Date:'}</span>
                        <span className="font-mono font-bold text-[#183B36]">{dossierGuest.check_out_date?.slice(0, 10)}</span>
                      </div>

                      <div className="flex justify-between items-center py-1 border-t border-[#EDE8DF]">
                        <span className="text-[#8B7355] font-medium">{lang === 'am' ? 'ጠቅላላ ክፍያ (Total Bill):' : 'Total Amount:'}</span>
                        <span className="font-serif font-bold text-base text-[#183B36]">
                          ETB {Number(dossierGuest.total_amount || 0).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>

                </div>

                {/* Special Notes / Requests if present */}
                {dossierGuest.notes && (
                  <div className="bg-[#FAF8F5] border border-[#E5DDD5] rounded-2xl p-4 space-y-1 text-xs">
                    <span className="font-bold text-[#A05C3B] uppercase tracking-wider text-[10px]">
                      {lang === 'am' ? 'የእንግዳው ልዩ ማስታወሻ / ጥያቄዎች' : 'Special Guest Instructions & Requests'}
                    </span>
                    <p className="text-[#6B5E55] leading-relaxed italic">
                      "{dossierGuest.notes}"
                    </p>
                  </div>
                )}

                {/* SECTION 3: RECEPTIONIST ACTION CONTROLS */}
                <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-[#EDE8DF]">
                  {/* Status buttons */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-[#8B7355]">
                      {lang === 'am' ? 'ሁኔታ ቀይር:' : 'Change Status:'}
                    </span>
                    {(['Confirmed', 'Checked-In', 'Checked-Out', 'Cancelled'] as Reservation['status'][]).map((st) => (
                      <button
                        key={st}
                        onClick={() => handleUpdateStayStatus(dossierGuest.reservation_id, st)}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold transition border cursor-pointer ${
                          dossierGuest.status === st
                            ? 'bg-[#183B36] text-[#D4AF37] border-[#183B36] shadow-xs'
                            : 'bg-white text-[#6B5E55] border-[#E5DDD5] hover:border-[#183B36]'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>

                  {/* Action buttons */}
                  <div className="flex items-center gap-2 flex-wrap">
                    {/* Check-In quick button if confirmed */}
                    {dossierGuest.status === 'Confirmed' && (
                      <button
                        onClick={() => {
                          const resToCheckin = dossierGuest;
                          setDossierGuest(null);
                          setSelectedRes(resToCheckin);
                          setKeycardNumber(`KC-${resToCheckin.room_number}`);
                          setModalMode('checkin');
                        }}
                        className="px-3.5 py-2 rounded-full bg-[#183B36] hover:bg-[#122e2a] text-[#D4AF37] text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>{lang === 'am' ? 'አስገባ' : 'Check-In'}</span>
                      </button>
                    )}

                    {/* Check-Out quick button if checked-in */}
                    {dossierGuest.status === 'Checked-In' && (
                      <button
                        onClick={() => {
                          const resToCheckout = dossierGuest;
                          setDossierGuest(null);
                          setSelectedRes(resToCheckout);
                          setModalMode('checkout');
                        }}
                        className="px-3.5 py-2 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>{lang === 'am' ? 'አስወጣ' : 'Check-Out'}</span>
                      </button>
                    )}

                    {/* Edit Information */}
                    <button
                      onClick={() => {
                        const resToEdit = dossierGuest;
                        setDossierGuest(null);
                        openEditModal(resToEdit);
                      }}
                      className="px-3.5 py-2 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5 text-amber-600" />
                      <span>{lang === 'am' ? 'መረጃ አርም' : 'Edit Information'}</span>
                    </button>

                    {/* Delete Reservation */}
                    <button
                      onClick={() => {
                        const resToDelete = dossierGuest;
                        setDossierGuest(null);
                        setSelectedRes(resToDelete);
                        setModalMode('delete-confirm');
                      }}
                      className="px-3.5 py-2 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                      <span>{lang === 'am' ? 'ሰርዝ' : 'Delete'}</span>
                    </button>

                    {/* Close Modal */}
                    <button
                      onClick={() => setDossierGuest(null)}
                      className="px-5 py-2 rounded-full bg-gray-100 hover:bg-gray-200 text-[#183B36] text-xs font-bold transition cursor-pointer"
                    >
                      {lang === 'am' ? 'ዝጋ' : 'Close Dossier'}
                    </button>
                  </div>
                </div>

              </div>

            </div>
          </div>
        )}

        {/* =========================================================
            MODAL 7: FULLSCREEN ID IMAGE LIGHTBOX
            ========================================================= */}
        {lightboxImage && (
          <div
            className="fixed inset-0 bg-black/90 backdrop-blur-md flex items-center justify-center z-[9999] p-4 animate-in fade-in duration-200"
            onClick={() => setLightboxImage(null)}
          >
            <div
              className="relative max-w-4xl max-h-[90vh] bg-[#111] p-3 rounded-2xl shadow-2xl overflow-hidden flex flex-col items-center border border-white/10"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-full flex items-center justify-between p-3 text-white border-b border-white/10">
                <span className="font-bold text-xs text-[#D4AF37]">{lightboxImage.title}</span>
                <div className="flex items-center gap-3">
                  <a
                    href={lightboxImage.url}
                    download="guest_id_document.jpg"
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1 rounded-full bg-white/20 hover:bg-white/30 text-white text-xs font-bold transition flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{lang === 'am' ? 'አውርድ' : 'Download'}</span>
                  </a>
                  <button
                    onClick={() => setLightboxImage(null)}
                    className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center text-white transition cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="p-4 overflow-auto flex items-center justify-center max-h-[75vh]">
                <img
                  src={lightboxImage.url}
                  alt={lightboxImage.title}
                  className="max-h-[70vh] w-auto object-contain rounded-xl shadow-lg"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </RoleDashboardShell>
  );
}
