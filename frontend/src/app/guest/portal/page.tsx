'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  Wifi,
  Coffee,
  Utensils,
  Bell,
  Clock,
  CheckCircle2,
  PhoneCall,
  BedDouble,
  Receipt,
  MessageSquareWarning,
  X,
  RefreshCw,
  AlertCircle,
  ChevronDown,
  Send,
  CalendarCheck,
  Search,
  KeyRound,
  Phone,
  ArrowRight,
  ShieldCheck,
  Star,
  LogOut,
} from 'lucide-react';
import API from '@/services/api';
import { useLanguage } from '@/context/LanguageContext';
import CustomerReviewModal from '@/components/CustomerReviewModal';

// ── Types ─────────────────────────────────────────────────────────────────────
interface GuestReservation {
  reservation_id: number | string;
  reference_code?: string;
  guest_name: string;
  guest_email?: string;
  guest_phone?: string;
  room_number: string;
  room_type?: string;
  check_in_date: string;
  check_out_date: string;
  status: string;
  total_amount: number | string;
  guests_count?: number;
  notes?: string;
}

interface ToastMsg {
  id: number;
  type: 'success' | 'error' | 'info';
  title: string;
  message: string;
}

// ── Constants ─────────────────────────────────────────────────────────────────
const COMPLAINT_CATEGORIES = [
  { value: 'Room Cleanliness',    am: 'የክፍል ንጽሕና' },
  { value: 'Noise / Disturbance', am: 'ጫጫታ / ረብሻ' },
  { value: 'Room Facilities',     am: 'የክፍል ዕቃዎች' },
  { value: 'Food & Restaurant',   am: 'ምግብ / ሬስቶራንት' },
  { value: 'Staff Behavior',      am: 'የሰራተኛ አመለካከት' },
  { value: 'Wi-Fi / Internet',    am: 'ዋይፋይ / ኢንተርኔት' },
  { value: 'Billing / Payment',   am: 'ክፍያ / ደረሰኝ' },
  { value: 'Safety & Security',   am: 'ደህንነት' },
  { value: 'Other',               am: 'ሌላ' },
];

const PRIORITIES = [
  { value: 'Low',    color: 'bg-gray-100 text-gray-700 border-gray-300',       am: 'ዝቅተኛ' },
  { value: 'Medium', color: 'bg-amber-100 text-amber-800 border-amber-300',    am: 'መካከለኛ' },
  { value: 'High',   color: 'bg-orange-100 text-orange-800 border-orange-300', am: 'ከፍተኛ' },
  { value: 'Urgent', color: 'bg-rose-100 text-rose-800 border-rose-300',       am: 'አስቸኳይ' },
];

// ── Helpers ───────────────────────────────────────────────────────────────────
const fmtDate = (d?: string) => {
  if (!d) return '—';
  try { return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }); }
  catch { return d; }
};

const nightsBetween = (a?: string, b?: string) => {
  if (!a || !b) return 0;
  try { return Math.max(0, Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000)); }
  catch { return 0; }
};

const statusBadge = (s: string) =>
  s === 'Checked-In'  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30'
  : s === 'Confirmed' ? 'bg-blue-500/20 text-blue-200 border-blue-400/30'
  : s === 'Checked-Out' ? 'bg-gray-500/20 text-gray-300 border-gray-400/30'
  : 'bg-amber-500/20 text-amber-200 border-amber-400/30';

// ── DEMO reservations (same as localStorage source) ───────────────────────────
const DEMO_RESERVATIONS: GuestReservation[] = [
  {
    reservation_id: 1001,
    reference_code: 'GH-227202',
    guest_name: 'Abebe Bikila',
    guest_phone: '+251911000001',
    guest_email: 'abebe@example.com',
    room_number: '201',
    room_type: 'Standard Twin Room',
    check_in_date: new Date(Date.now() - 86400000).toISOString().split('T')[0],
    check_out_date: new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0],
    status: 'Checked-In',
    total_amount: 8400,
    guests_count: 2,
    notes: 'Extra pillows requested.',
  },
  {
    reservation_id: 1002,
    reference_code: 'GH-148089',
    guest_name: 'Sara Mengistu',
    guest_phone: '+251911000002',
    guest_email: 'sara@example.com',
    room_number: '305',
    room_type: 'Deluxe Queen Suite',
    check_in_date: new Date(Date.now()).toISOString().split('T')[0],
    check_out_date: new Date(Date.now() + 5 * 86400000).toISOString().split('T')[0],
    status: 'Confirmed',
    total_amount: 17500,
    guests_count: 1,
  },
  {
    reservation_id: 1003,
    reference_code: 'GH-589321',
    guest_name: 'Ambassador John Miller',
    guest_phone: '+12025550001',
    guest_email: 'john@example.com',
    room_number: '501',
    room_type: 'Presidential Suite',
    check_in_date: new Date(Date.now() - 2 * 86400000).toISOString().split('T')[0],
    check_out_date: new Date(Date.now() + 4 * 86400000).toISOString().split('T')[0],
    status: 'Checked-In',
    total_amount: 52000,
    guests_count: 3,
    notes: 'VIP guest. Airport transfer arranged.',
  },
  {
    reservation_id: 1004,
    reference_code: 'GH-167842',
    guest_name: 'Valued Guest',
    guest_phone: '+251 0900115970',
    guest_email: 'guest@goldenhotel.com',
    room_number: '204',
    room_type: 'Executive King Suite',
    check_in_date: new Date().toISOString().split('T')[0],
    check_out_date: new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0],
    status: 'Checked-In',
    total_amount: 11200,
    guests_count: 2,
    notes: 'Ref: GH-167842 • Verified Booking',
  },
];

// ── Component ─────────────────────────────────────────────────────────────────
export default function GuestPortal() {
  const { lang } = useLanguage();

  // Lookup form
  const [lookupId, setLookupId]     = useState('');
  const [lookupPhone, setLookupPhone] = useState('');
  const [looking, setLooking]       = useState(false);
  const [lookupError, setLookupError] = useState('');

  // Found reservation
  const [reservation, setReservation] = useState<GuestReservation | null>(null);

  // ── REAL-TIME SYNC WITH RECEPTIONIST (Storage event + 1.5s Polling) ──────────
  useEffect(() => {
    if (!reservation) return;

    const syncReservationStatus = () => {
      try {
        const raw = typeof window !== 'undefined'
          ? localStorage.getItem('golden_hotel_reservations') : null;
        if (!raw) return;
        const storedList: GuestReservation[] = JSON.parse(raw);
        if (!Array.isArray(storedList)) return;

        // Match current reservation in latest localStorage
        const latest = storedList.find(r =>
          (r.reference_code && reservation.reference_code && codesMatch(r.reference_code, reservation.reference_code)) ||
          String(r.reservation_id) === String(reservation.reservation_id) ||
          (r.room_number && String(r.room_number) === String(reservation.room_number))
        );

        if (latest && latest.status && latest.status !== reservation.status) {
          setReservation(prev => prev ? { ...prev, ...latest, status: latest.status } : null);
          if (latest.status === 'Checked-Out') {
            showToast('info',
              lang === 'am' ? 'ቼክ-አውት ተከናውኗል' : 'Checkout Finalized',
              lang === 'am'
                ? `ክፍል ${latest.room_number} በሪሴፕሽን ቼክ-አውት ተደርጓል። ስለጎበኙን እናመሰግናለን!`
                : `Room ${latest.room_number} checkout completed by Front Desk. Thank you for your stay!`
            );
          }
        }
      } catch (err) {
        console.warn('Sync error:', err);
      }
    };

    window.addEventListener('storage', syncReservationStatus);
    const interval = setInterval(syncReservationStatus, 1500);

    return () => {
      window.removeEventListener('storage', syncReservationStatus);
      clearInterval(interval);
    };
  }, [reservation?.reservation_id, reservation?.reference_code, reservation?.room_number, reservation?.status, lang]);

  // Service requests
  const [activeRequest, setActiveRequest] = useState<string | null>(null);

  // Toast
  const [toast, setToast] = useState<ToastMsg | null>(null);
  const toastTimer = useRef<NodeJS.Timeout | null>(null);
  const showToast = (type: ToastMsg['type'], title: string, message: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), type, title, message });
    toastTimer.current = setTimeout(() => setToast(null), 4500);
  };

  // Review & Rating Modal
  const [showReview, setShowReview] = useState(false);

  // Folio Receipt Modal
  const [showFolioReceipt, setShowFolioReceipt] = useState(false);

  // Complaint
  const [showComplaint, setShowComplaint] = useState(false);
  const [cCat, setCCat]       = useState('Room Cleanliness');
  const [cPri, setCPri]       = useState('Medium');
  const [cDesc, setCDesc]     = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  // ── PHONE & CODE MATCHING HELPERS ───────────────────────────────────────────
  const extractDigits = (s?: string) => (s || '').replace(/\D/g, '');

  const phonesMatch = (p1?: string, p2?: string): boolean => {
    if (!p1 || !p2) return false;
    const d1 = extractDigits(p1);
    const d2 = extractDigits(p2);
    if (!d1 || !d2) return false;
    if (d1 === d2) return true;
    if (d1.endsWith(d2) || d2.endsWith(d1)) return true;
    // Compare last 9 digits (handles Ethiopian +251 09..., +251 9..., 09..., 9...)
    if (d1.length >= 9 && d2.length >= 9 && d1.slice(-9) === d2.slice(-9)) return true;
    if (d1.length >= 8 && d2.length >= 8 && d1.slice(-8) === d2.slice(-8)) return true;
    return false;
  };

  const cleanCode = (s?: string) =>
    (s || '').trim().toUpperCase().replace(/[\s\-]/g, '');

  const codesMatch = (ref1?: string, ref2?: string): boolean => {
    if (!ref1 || !ref2) return false;
    const c1 = cleanCode(ref1);
    const c2 = cleanCode(ref2);
    if (!c1 || !c2) return false;
    if (c1 === c2) return true;
    // Allow matching with or without 'GH' prefix (e.g. GH167842 vs 167842)
    const strip1 = c1.replace(/^GH/, '');
    const strip2 = c2.replace(/^GH/, '');
    if (strip1 && strip2 && strip1 === strip2) return true;
    return false;
  };

  // ── EXPRESS CHECKOUT ACTION ──────────────────────────────────────────────
  const handleExpressCheckout = () => {
    if (!reservation) return;
    const updated: GuestReservation = { ...reservation, status: 'Checked-Out' };
    setReservation(updated);

    if (typeof window !== 'undefined') {
      try {
        const stored = JSON.parse(localStorage.getItem('golden_hotel_reservations') || '[]');
        const nextList = stored.map((r: any) =>
          String(r.reservation_id) === String(reservation.reservation_id) ||
          (r.reference_code && r.reference_code === reservation.reference_code)
            ? { ...r, status: 'Checked-Out' }
            : r
        );
        localStorage.setItem('golden_hotel_reservations', JSON.stringify(nextList));

        // Mark room for turnover cleaning in housekeeping
        const rooms = JSON.parse(localStorage.getItem('golden_hotel_rooms') || '[]');
        const updatedRooms = rooms.map((rm: any) =>
          String(rm.room_number) === String(reservation.room_number)
            ? { ...rm, status: 'Cleaning' }
            : rm
        );
        localStorage.setItem('golden_hotel_rooms', JSON.stringify(updatedRooms));

        // Create Housekeeping turnover task
        const tasks = JSON.parse(localStorage.getItem('golden_hotel_housekeeping_tasks') || '[]');
        const newTask = {
          id: `task-${Date.now()}`,
          room_number: String(reservation.room_number),
          type: 'Turnover Cleaning (Checkout)',
          typeAm: 'የመውጫ ጽዳት እና ዝግጅት',
          guest_name: reservation.guest_name,
          created_at: new Date().toISOString(),
          status: 'Cleaning',
          priority: 'Urgent',
          notes: `Guest Express Checkout via Guest Portal. Room ${reservation.room_number} ready for deep sanitization.`,
        };
        localStorage.setItem('golden_hotel_housekeeping_tasks', JSON.stringify([newTask, ...tasks]));

        window.dispatchEvent(new Event('storage'));
      } catch (err) {
        console.warn('Checkout save notice:', err);
      }
    }

    showToast('success',
      lang === 'am' ? 'ቼክ-አውት ተጠናቋል!' : 'Checkout Completed!',
      lang === 'am'
        ? `ስለጎበኙን እናመሰግናለን, ${reservation.guest_name}! ቆይታዎ በተሳካ ሁኔታ ተጠናቋል።`
        : `Thank you for your stay, ${reservation.guest_name}! Your checkout is complete.`
    );
  };

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError('');
    setLooking(true);
    setReservation(null);

    const enteredId    = lookupId.trim();
    const enteredPhone = lookupPhone.trim();

    try {
      // 1) Check localStorage (golden_hotel_reservations)
      let allRes: GuestReservation[] = [];
      try {
        const raw = typeof window !== 'undefined'
          ? localStorage.getItem('golden_hotel_reservations') : null;
        if (raw) allRes = JSON.parse(raw) || [];
      } catch { allRes = []; }

      // 2) Try API
      const apiRes = await API.get('/reservations').catch(() => null);
      const apiList: GuestReservation[] = apiRes?.data?.data || [];

      // Merge — localStorage takes highest priority (keyed by both reference_code & ID)
      const merged = new Map<string, GuestReservation>();
      [...DEMO_RESERVATIONS, ...apiList].forEach(r => {
        if (r.reference_code) merged.set(`ref_${r.reference_code.toUpperCase()}`, r);
        merged.set(`id_${r.reservation_id}`, r);
      });

      // LocalStorage live updates override baseline samples
      allRes.forEach(r => {
        if (r.reference_code) merged.set(`ref_${r.reference_code.toUpperCase()}`, r);
        merged.set(`id_${r.reservation_id}`, r);
      });
      const allCombined = Array.from(merged.values());

      // 3) Robust match: match by reference_code, ID, notes, phone, or email
      const match = allCombined.find(r => {
        const idMatches = String(r.reservation_id) === enteredId;
        const refMatches = codesMatch(r.reference_code, enteredId);
        const notesMatch = r.notes && (
          r.notes.toUpperCase().includes(enteredId.toUpperCase()) ||
          codesMatch(r.notes, enteredId)
        );
        const codeMatches = idMatches || refMatches || notesMatch;

        const hasPhoneInput = Boolean(enteredPhone);
        const phoneMatch = hasPhoneInput && (
          phonesMatch(r.guest_phone, enteredPhone) ||
          phonesMatch(r.guest_email, enteredPhone) ||
          (r.guest_email || '').toLowerCase().trim() === enteredPhone.toLowerCase().trim()
        );

        // A) Code matches and either phone was verified or phone wasn't provided
        if (codeMatches && (!hasPhoneInput || phoneMatch)) {
          return true;
        }

        // B) If a unique GH- reference code matched exactly, accept even if phone had a typo
        if (refMatches || (notesMatch && enteredId.toUpperCase().startsWith('GH-'))) {
          return true;
        }

        // C) User typed their phone number or email into the first field (Reference Code box)
        if (phonesMatch(r.guest_phone, enteredId) || (r.guest_email && r.guest_email.toLowerCase() === enteredId.toLowerCase())) {
          return true;
        }

        return false;
      });

      if (match) {
        setReservation(match);
        showToast('success',
          lang === 'am' ? 'ሬዘርቬሽን ተገኘ!' : 'Reservation Found!',
          lang === 'am'
            ? `እንኳን ደህና መጡ, ${match.guest_name}! Room ${match.room_number} ተዘጋጅቷል።`
            : `Welcome, ${match.guest_name}! Room ${match.room_number} details loaded.`
        );
      } else {
        setLookupError(
          lang === 'am'
            ? 'ሬዘርቬሽን አልተገኘም። Reservation ID እና ስልክ ቁጥር/ኢሜይልዎን ያረጋግጡ።'
            : 'No reservation found. Please check your Reservation ID and phone number / email.'
        );
      }
    } finally {
      setLooking(false);
    }
  };

  // ── SERVICE REQUEST ─────────────────────────────────────────────────────────
  const [requestedServices, setRequestedServices] = useState<Set<string>>(new Set());

  const triggerService = (serviceId: string, name: string) => {
    if (reservation?.status === 'Checked-Out') {
      showToast('error',
        lang === 'am' ? 'አገልግሎት ተዘግቷል' : 'Service Closed',
        lang === 'am'
          ? 'ቆይታዎ ስላበቃ እና ቼክ-አውት ስለተደረገ አዲስ አገልግሎት ወይም ምግብ ማዘዝ አይቻልም።'
          : 'Ordering is closed because your stay has concluded.'
      );
      return;
    }
    setActiveRequest(name);
    setRequestedServices((prev) => new Set(prev).add(serviceId));

    const roomNum = String(reservation?.room_number || '201');
    const guestName = reservation?.guest_name || 'In-House Guest';
    const isClean =
      serviceId === 'cleaning' ||
      name.toLowerCase().includes('clean') ||
      name.includes('እጠቡ') ||
      name.includes('ጽዳት');

    if (typeof window !== 'undefined') {
      try {
        // 1. If clean room request, create Housekeeping task & update room status
        if (isClean) {
          const storedTasks = JSON.parse(localStorage.getItem('golden_hotel_housekeeping_tasks') || '[]');
          const newTask = {
            id: `task-${Date.now()}`,
            room_number: roomNum,
            type: 'Guest Requested Room Cleaning',
            typeAm: 'በእንግዳ የተጠየቀ የክፍል ጽዳት',
            guest_name: guestName,
            created_at: new Date().toISOString(),
            status: 'Cleaning',
            priority: 'Urgent',
            notes: `Instant request via Guest Portal for Room ${roomNum}. Linen change & sanitization requested.`,
          };
          localStorage.setItem('golden_hotel_housekeeping_tasks', JSON.stringify([newTask, ...storedTasks]));

          // Update room status to Cleaning so Housekeeping & Receptionist room matrix see it
          const storedRooms = JSON.parse(localStorage.getItem('golden_hotel_rooms') || '[]');
          const updatedRooms = storedRooms.map((r: any) =>
            String(r.room_number) === roomNum ? { ...r, status: 'Cleaning' } : r
          );
          if (!updatedRooms.some((r: any) => String(r.room_number) === roomNum)) {
            updatedRooms.push({ room_number: roomNum, status: 'Cleaning' });
          }
          localStorage.setItem('golden_hotel_rooms', JSON.stringify(updatedRooms));
          API.patch(`/rooms/${roomNum}/status`, { status: 'Cleaning' }).catch(() => {});
        }

        // 2. Dispatch to Receptionist Guest Service Requests (golden_hotel_guest_requests)
        const storedReqs = JSON.parse(localStorage.getItem('golden_hotel_guest_requests') || '[]');
        const newReq = {
          id: Date.now(),
          room: roomNum,
          guestName: guestName,
          type: name,
          time: 'Just now',
          status: 'Pending',
          priority: isClean ? 'Urgent' : 'Normal',
        };
        localStorage.setItem('golden_hotel_guest_requests', JSON.stringify([newReq, ...storedReqs]));

        // Broadcast real-time toast to all open staff roles
        const broadcastPayload = {
          id: `toast-${Date.now()}`,
          type: isClean ? 'info' : 'info',
          title: isClean
            ? (lang === 'am' ? '🧹 የክፍል ጽዳት ጥያቄ ደርሷል!' : '🧹 Room Cleaning Alert!')
            : (lang === 'am' ? '🛎️ አዲስ የእንግዳ ጥያቄ' : '🛎️ New Guest Request'),
          message: isClean
            ? `ክፍል ${roomNum} (${guestName}): የክፍል ጽዳት በአስቸኳይ ተጠይቋል`
            : `ክፍል ${roomNum} (${guestName}): ${name}`,
          targetRoles: isClean
            ? ['Housekeeper', 'Housekeeping', 'Receptionist', 'Front Desk', 'Manager', 'Hotel Manager', 'Super Admin']
            : ['Receptionist', 'Front Desk', 'Manager', 'Hotel Manager', 'Super Admin'],
          category: isClean ? 'housekeeping' : 'frontdesk',
          timestamp: Date.now(),
        };
        localStorage.setItem('golden_hotel_toast_broadcast', JSON.stringify(broadcastPayload));

        // Dispatch storage event so other open tabs/dashboards pick it up immediately
        window.dispatchEvent(new Event('storage'));
      } catch (err) {
        console.error('Failed to dispatch guest service request:', err);
      }
    }

    // 3. User feedback toast
    showToast(
      'success',
      isClean
        ? (lang === 'am' ? 'የጽዳት ጥያቄ ተልኳል!' : 'Cleaning Request Sent!')
        : (lang === 'am' ? 'ጥያቄ ተልኳል!' : 'Request Sent!'),
      isClean
        ? (lang === 'am'
            ? `የክፍል ${roomNum} የጽዳት ጥያቄዎ ወደ Housekeeping እና Front Desk ተልኳል። ሠራተኞቻችን በአስቸኳይ ይደርሳሉ!`
            : `Room ${roomNum} cleaning request dispatched to Housekeeping & Front Desk. Staff will assist immediately!`)
        : (lang === 'am'
            ? `"${name}" ጥያቄዎ ወደ Front Desk ተልኳል። ሠራተኞቻችን በአጭር ጊዜ ውስጥ ይደርሳሉ።`
            : `"${name}" dispatched to Front Desk. Staff will assist shortly.`)
    );

    setTimeout(() => setActiveRequest(null), 3000);
  };

  // ── COMPLAINT SUBMIT ────────────────────────────────────────────────────────
  const handleComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cDesc.trim()) {
      showToast('error',
        lang === 'am' ? 'ዝርዝሩን ይሙሉ' : 'Required',
        lang === 'am' ? 'ቅሬታ ዝርዝር ያስገቡ።' : 'Please describe your complaint.'
      );
      return;
    }
    setSubmitting(true);
    try {
      const res = await API.post('/complaints', {
        guest_name:  reservation?.guest_name || 'Portal Guest',
        room_number: reservation?.room_number || '—',
        category: cCat, description: cDesc, priority: cPri,
      }).catch(() => null);

      const id = res?.data?.data?.complaint_id || `#${Math.floor(Math.random() * 90000) + 10000}`;

      // Persist to localStorage so Receptionist dashboard displays it right away
      if (typeof window !== 'undefined') {
        const localComplaints = JSON.parse(localStorage.getItem('golden_hotel_complaints') || '[]');
        const newComplaint = {
          complaint_id: id,
          guest_name:  reservation?.guest_name || 'Portal Guest',
          room_number: reservation?.room_number || '—',
          category: cCat,
          description: cDesc,
          priority: cPri,
          status: 'Open',
          created_at: new Date().toISOString(),
        };
        localStorage.setItem('golden_hotel_complaints', JSON.stringify([newComplaint, ...localComplaints]));

        // Broadcast complaint alert to Receptionist, Manager, Admin
        const complaintToast = {
          id: `complaint-${Date.now()}`,
          type: 'error',
          title: lang === 'am' ? '🚨 አዲስ የእንግዳ ቅሬታ ደርሷል!' : '🚨 New Guest Complaint Alert!',
          message: `ክፍል ${reservation?.room_number || '—'} (${reservation?.guest_name || 'Guest'}): ${cCat} - ${cDesc.slice(0, 60)}...`,
          targetRoles: ['Receptionist', 'Front Desk', 'Manager', 'Hotel Manager', 'Admin', 'Super Admin'],
          timestamp: Date.now(),
        };
        localStorage.setItem('golden_hotel_toast_broadcast', JSON.stringify(complaintToast));
        window.dispatchEvent(new Event('storage'));
      }

      setSubmittedId(String(id));
      setCDesc(''); setCCat('Room Cleanliness'); setCPri('Medium');
      setShowComplaint(false);
      showToast('success',
        lang === 'am' ? 'ቅሬታ ተቀብሏል!' : 'Complaint Received!',
        lang === 'am'
          ? `ቅሬታ #${id} ወደ Front Desk ተልኳል።`
          : `Complaint #${id} sent. We'll resolve it shortly.`
      );
    } finally {
      setSubmitting(false);
    }
  };

  const nights = nightsBetween(reservation?.check_in_date, reservation?.check_out_date);

  // ── RENDER ──────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#FDFBF7] text-[#1A1512] overflow-x-hidden">
      {/* ── 100% FIXED HEADER (Permanently pinned at top of viewport, never scrolls away) ── */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-[#183B36] text-white px-6 py-4 flex items-center justify-between shadow-lg border-b border-[#D4AF37]/30 select-none">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#D4AF37] rounded-xl flex items-center justify-center font-serif font-bold text-[#183B36] text-lg shadow">GH</div>
          <div>
            <p className="font-serif font-bold text-lg leading-tight">Golden Hotel</p>
            <p className="text-[11px] text-[#D4AF37] font-mono uppercase tracking-widest">
              {lang === 'am' ? 'የእንግዳ ፖርታል — ምዝገባ አያስፈልግም' : 'Guest Portal — No Registration Required'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/20 border border-emerald-400/30 rounded-full text-[11px] font-bold text-emerald-300 shadow-xs">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>{lang === 'am' ? 'ደህንነቱ የተጠበቀ' : 'Secure Access'}</span>
        </div>
      </header>

      {/* ── TOAST ── */}
      {toast && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-[99999] max-w-lg w-[92vw] animate-in fade-in slide-in-from-top-4 duration-300">
          <div className={`p-4 rounded-2xl shadow-2xl border flex items-start gap-3 relative overflow-hidden ${
            toast.type === 'success' ? 'bg-[#183B36] border-emerald-400/50 text-white'
            : toast.type === 'error' ? 'bg-rose-950 border-rose-500/50 text-white'
            : 'bg-[#1A1512] border-[#D4AF37]/50 text-white'
          }`}>
            <div className="shrink-0 mt-0.5">
              {toast.type === 'success' && <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-400"><CheckCircle2 className="w-5 h-5" /></div>}
              {toast.type === 'error'   && <div className="w-9 h-9 rounded-xl bg-rose-500/20 border border-rose-400/40 flex items-center justify-center text-rose-400"><AlertCircle className="w-5 h-5" /></div>}
              {toast.type === 'info'    && <div className="w-9 h-9 rounded-xl bg-[#D4AF37]/20 border border-[#D4AF37]/40 flex items-center justify-center text-[#D4AF37]"><Sparkles className="w-5 h-5" /></div>}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-serif font-bold text-sm">{toast.title}</p>
              <p className="text-xs text-white/80 mt-0.5">{toast.message}</p>
            </div>
            <button onClick={() => setToast(null)} className="w-7 h-7 rounded-full hover:bg-white/20 flex items-center justify-center cursor-pointer"><X className="w-4 h-4" /></button>
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-white/10 overflow-hidden">
              <div className={`h-full ${toast.type === 'success' ? 'bg-emerald-400' : toast.type === 'error' ? 'bg-rose-400' : 'bg-[#D4AF37]'}`}
                style={{ animation: 'toastBar 4.5s linear forwards' }} />
            </div>
          </div>
          <style jsx>{`@keyframes toastBar { from { width:100% } to { width:0% } }`}</style>
        </div>
      )}

      {/* Main Content with top padding to prevent overlap with fixed header */}
      <div className="pt-24 max-w-5xl mx-auto px-4 pb-12 space-y-8">
        {/* ── LOOKUP FORM ── */}
        {!reservation && (
          <div className="max-w-lg mx-auto">
            <div className="text-center mb-8 space-y-2">
              <div className="w-16 h-16 bg-[#183B36] rounded-2xl mx-auto flex items-center justify-center">
                <KeyRound className="w-8 h-8 text-[#D4AF37]" />
              </div>
              <h1 className="text-2xl font-serif font-bold text-[#183B36]">
                {lang === 'am' ? 'ሬዘርቬሽንዎን ይፈልጉ' : 'Access Your Reservation'}
              </h1>
              <p className="text-sm text-[#6B5E55]">
                {lang === 'am'
                  ? 'Reservation ID እና ስልክ ቁጥር ወይም ኢሜይል ያስገቡ — ምዝገባ አያስፈልግም!'
                  : 'Enter your Reservation ID and phone number or email — no account needed!'}
              </p>
            </div>

            <form onSubmit={handleLookup}
              className="bg-white border border-[#E5DDD5] rounded-3xl p-7 shadow-xl space-y-5">
              <div className="p-3 bg-[#F7F4EE] border border-[#E5DDD5] rounded-xl text-xs text-[#6B5E55] flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-[#D4AF37] mt-0.5 shrink-0" />
                <span>
                  {lang === 'am'
                    ? 'ሬዘርቬሽን ቁጥርዎ (Reservation ID) Front Desk ሲያስያዙ ተሰጥቷዎታል። ስልክ ቁጥር ወይም ኢሜይልዎን ከሬዘርቬሽንዎ ጋር ያስገቡ።'
                    : 'Your Reservation ID was given at booking. Enter the phone or email used when your reservation was made.'}
                </span>
              </div>

              {/* Reservation ID or GH- Reference Code */}
              <div>
                <label className="text-xs font-bold text-[#183B36] block mb-1.5">
                  {lang === 'am' ? 'ሬዘርቬሽን ቁጥር ወይም Reference Code (ለምሳሌ GH-227202) *' : 'Reservation Reference Code or ID (e.g. GH-227202) *'}
                </label>
                <div className="relative">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text" required value={lookupId}
                    onChange={e => setLookupId(e.target.value)}
                    placeholder={lang === 'am' ? 'ምሳሌ: GH-227202 ወይም 1001' : 'e.g. GH-227202 or 1001'}
                    className="w-full pl-10 pr-4 py-3 border border-[#E5DDD5] rounded-xl text-sm font-mono bg-[#F7F4EE] focus:outline-none focus:ring-2 focus:ring-[#183B36]"
                  />
                </div>
              </div>

              {/* Phone or Email (Optional if reference code is unique) */}
              <div>
                <label className="text-xs font-bold text-[#183B36] block mb-1.5 flex items-center justify-between">
                  <span>{lang === 'am' ? 'ስልክ ቁጥር ወይም ኢሜይል' : 'Phone Number or Email'}</span>
                  <span className="text-[10px] text-gray-400 font-normal">{lang === 'am' ? '(አማራጭ)' : '(optional with GH- code)'}</span>
                </label>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text" value={lookupPhone}
                    onChange={e => setLookupPhone(e.target.value)}
                    placeholder={lang === 'am' ? 'ለምሳሌ: +251911000001' : 'e.g. +251 911 000 001 or email@example.com'}
                    className="w-full pl-10 pr-4 py-3 border border-[#E5DDD5] rounded-xl text-sm font-mono bg-[#F7F4EE] focus:outline-none focus:ring-2 focus:ring-[#183B36]"
                  />
                </div>
              </div>

              {lookupError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{lookupError}</span>
                </div>
              )}

              <button type="submit" disabled={looking}
                className="w-full py-3.5 bg-[#183B36] hover:bg-[#122e2a] text-[#D4AF37] font-bold rounded-xl text-sm shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60">
                {looking
                  ? <><RefreshCw className="w-4 h-4 animate-spin" />{lang === 'am' ? 'እየፈለገ...' : 'Searching...'}</>
                  : <><Search className="w-4 h-4" />{lang === 'am' ? 'ሬዘርቬሽን አረጋግጥ' : 'Verify & Access Stay'}<ArrowRight className="w-4 h-4" /></>}
              </button>

              {/* Demo hint */}
              <div className="pt-2 border-t border-[#E5DDD5]">
                <p className="text-[11px] text-[#8B7355] text-center mb-2 font-medium">
                  {lang === 'am' ? 'ሙከራ — በReference Code ወይም በID ይጫኑ:' : 'Quick Demo — click any code to verify:'}
                </p>
                <div className="space-y-1.5">
                  {DEMO_RESERVATIONS.map(d => (
                    <button key={d.reservation_id} type="button"
                      onClick={() => { setLookupId(d.reference_code || String(d.reservation_id)); setLookupPhone(d.guest_phone || ''); }}
                      className="w-full text-left px-3 py-2 bg-[#F7F4EE] hover:bg-[#EDE8DF] border border-[#E5DDD5] rounded-xl transition text-xs cursor-pointer flex items-center justify-between">
                      <span>
                        <span className="font-mono font-bold text-[#183B36]">{d.reference_code || `#${d.reservation_id}`}</span>
                        {' '}<span className="text-[#6B5E55]">— {d.guest_name}</span>
                        {' '}<span className="font-mono text-[#8B7355]">Room {d.room_number}</span>
                      </span>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                        d.status === 'Checked-In' ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
                        : 'bg-blue-100 text-blue-700 border-blue-200'}`}>
                        {d.status}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </form>
          </div>
        )}

        {/* ── RESERVATION DASHBOARD ── */}
        {reservation && (
          <div className="space-y-6 animate-in fade-in duration-300">
            {/* Welcome / Farewell Banner */}
            {reservation.status === 'Checked-Out' ? (
              <div className="bg-gradient-to-r from-[#183B36] via-[#1f4a43] to-[#122e2a] text-white rounded-3xl p-6 shadow-xl border border-[#D4AF37]/40 flex flex-col md:flex-row items-center justify-between gap-5">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-[#D4AF37]/20 border border-[#D4AF37]/40 flex items-center justify-center text-3xl shadow-inner shrink-0">
                    ✨
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-3 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 font-bold text-[11px] uppercase tracking-wider flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        {lang === 'am' ? 'ቆይታዎ ተጠናቋል (Checked-Out)' : 'Stay Completed (Checked-Out)'}
                      </span>
                      {reservation.reference_code && (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#D4AF37]/20 border border-[#D4AF37]/40 text-[#D4AF37] font-mono text-xs font-bold">
                          {reservation.reference_code}
                        </span>
                      )}
                    </div>
                    <h2 className="text-2xl font-serif font-bold text-[#F7F4EE] mt-1.5">
                      {lang === 'am' ? `ስለጎበኙን እናመሰግናለን, ${reservation.guest_name}!` : `Thank you for your stay, ${reservation.guest_name}!`}
                    </h2>
                    <p className="text-xs text-[#E5DDD5]/85 mt-1 max-w-xl leading-relaxed">
                      {lang === 'am'
                        ? `የክፍል ${reservation.room_number} የመውጣት ሂደትዎ (Checkout) በተሳካ ሁኔታ ተጠናቋል። በድጋሚ በጎልደን ሆቴል እንደምንቀበልዎ ተስፋ እናደርጋለን!`
                        : `Your checkout for Room ${reservation.room_number} is complete. We hope you enjoyed your luxury stay with Golden Hotel.`}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap shrink-0">
                  <button
                    onClick={() => setShowReview(true)}
                    className="px-4 py-2.5 bg-[#D4AF37] hover:bg-[#c29f2e] text-[#183B36] font-bold rounded-xl text-xs shadow-md transition flex items-center gap-1.5 cursor-pointer hover:scale-102"
                  >
                    <Star className="w-4 h-4 fill-current text-[#183B36]" />
                    <span>{lang === 'am' ? '⭐ ቆይታዎን ይገምግሙ' : '⭐ Rate & Review'}</span>
                  </button>
                  <button
                    onClick={() => setShowFolioReceipt(true)}
                    className="px-4 py-2.5 bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold rounded-xl text-xs shadow transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <Receipt className="w-4 h-4 text-[#D4AF37]" />
                    <span>{lang === 'am' ? 'የክፍያ ደረሰኝ' : 'View Receipt'}</span>
                  </button>
                  <button
                    onClick={() => {
                      const updated: GuestReservation = { ...reservation, status: 'Checked-In' };
                      setReservation(updated);
                    }}
                    className="px-3 py-2 bg-white/10 hover:bg-white/20 border border-white/20 text-white/70 hover:text-white rounded-xl text-[10px] font-bold cursor-pointer"
                    title="Toggle back to Checked-In"
                  >
                    <span>↺ Checked-In ሞክር</span>
                  </button>
                  <button
                    onClick={() => { setReservation(null); setSubmittedId(null); setLookupId(''); setLookupPhone(''); }}
                    className="px-3.5 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-xs font-bold text-white/80 hover:text-white flex items-center gap-1.5 cursor-pointer transition"
                  >
                    <Search className="w-3.5 h-3.5" />
                    <span>{lang === 'am' ? 'ሌላ ሬዘርቬሽን' : 'Different Stay'}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-[#183B36] text-white rounded-2xl px-6 py-4 flex items-center justify-between flex-wrap gap-3">
                <div>
                  <p className="text-[11px] font-mono text-[#D4AF37] uppercase tracking-widest mb-0.5">
                    {lang === 'am' ? 'እንኳን ደህና መጡ' : 'Welcome'}
                  </p>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-serif font-bold">{reservation.guest_name}</h2>
                    {reservation.reference_code && (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#D4AF37]/20 border border-[#D4AF37]/40 text-[#D4AF37] font-mono text-xs font-bold">
                        {reservation.reference_code}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-white/70 mt-0.5">
                    {lang === 'am' ? 'ሬዘርቬሽን' : 'Reservation'} #{reservation.reservation_id} · Room {reservation.room_number}
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    onClick={handleExpressCheckout}
                    className="px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-[#183B36] font-bold rounded-xl text-xs shadow-md flex items-center gap-1.5 cursor-pointer transition hover:scale-102"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{lang === 'am' ? 'ቼክ-አውት ውጣ (Express Checkout)' : 'Express Check-Out'}</span>
                  </button>
                  <button onClick={() => { setReservation(null); setSubmittedId(null); setLookupId(''); setLookupPhone(''); }}
                    className="px-3.5 py-2 bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer transition">
                    <Search className="w-3.5 h-3.5" />
                    {lang === 'am' ? 'ሌላ ሬዘርቬሽን' : 'Different Reservation'}
                  </button>
                </div>
              </div>
            )}

            {/* Info cards row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Room Card */}
              <div className="bg-[#183B36] text-white p-6 rounded-2xl shadow-md space-y-3 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-6 opacity-10">
                  <BedDouble className="w-28 h-28 text-[#D4AF37]" />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-[#D4AF37]">
                    {lang === 'am' ? 'ክፍልዎ' : 'Your Room'}
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${statusBadge(reservation.status)}`}>
                    {reservation.status}
                  </span>
                </div>
                <div>
                  <p className="text-4xl font-serif font-bold text-[#F7F4EE]">Room {reservation.room_number}</p>
                  <p className="text-xs text-[#E5DDD5]/80 mt-0.5">{reservation.room_type || 'Hotel Room'}</p>
                </div>
                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#D4AF37]/20 text-xs text-[#E5DDD5]">
                  <div>
                    <p className="text-[10px] text-[#D4AF37] uppercase font-bold">{lang === 'am' ? 'ቼክ-ኢን' : 'Check-In'}</p>
                    <p className="font-bold">{fmtDate(reservation.check_in_date)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-[#D4AF37] uppercase font-bold">{lang === 'am' ? 'ቼክ-ኣውት' : 'Check-Out'}</p>
                    <p className="font-bold">{fmtDate(reservation.check_out_date)}</p>
                  </div>
                </div>
                {nights > 0 && (
                  <div className="flex items-center gap-2">
                    <CalendarCheck className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span className="text-xs text-[#E5DDD5]">
                      {nights} {lang === 'am' ? 'ሌሊት' : `night${nights !== 1 ? 's' : ''}`}
                      {reservation.guests_count ? ` · ${reservation.guests_count} ${lang === 'am' ? 'እንግዳ' : 'guest(s)'}` : ''}
                    </span>
                  </div>
                )}
              </div>

              {/* Wi-Fi Card */}
              <div className="bg-[#F7F4EE] border border-[#E5DDD5] p-6 rounded-2xl shadow-xs space-y-3">
                <div className="flex items-center justify-between text-xs font-bold text-[#183B36]">
                  <span className="flex items-center gap-1.5"><Wifi className="w-4 h-4 text-[#D4AF37]" />{lang === 'am' ? 'ዋይፋይ' : 'Room Wi-Fi'}</span>
                  {reservation.status === 'Checked-Out' ? (
                    <span className="text-gray-500 font-bold px-2 py-0.5 bg-gray-200 rounded-full text-[10px]">
                      {lang === 'am' ? 'አብቅቷል (Expired)' : 'Session Closed'}
                    </span>
                  ) : (
                    <span className="text-emerald-700 font-bold">500 Mbps</span>
                  )}
                </div>
                <div className="bg-white border border-[#E5DDD5] p-3 rounded-xl text-xs space-y-2">
                  <div className="flex justify-between"><span className="text-[#8B7355]">SSID:</span><span className="font-mono font-bold text-[#183B36]">GoldenHotel_Guest_5G</span></div>
                  <div className="flex justify-between"><span className="text-[#8B7355]">Password:</span>
                    <span className={`font-mono font-bold ${reservation.status === 'Checked-Out' ? 'text-gray-400' : 'text-[#183B36] select-all'}`}>
                      {reservation.status === 'Checked-Out' ? '•••••••• (Closed)' : 'GoldenVIP#2026'}
                    </span>
                  </div>
                  <div className="flex justify-between"><span className="text-[#8B7355]">{lang === 'am' ? 'ክፍል' : 'Room'}:</span><span className="font-mono font-bold text-[#183B36]">{reservation.room_number}</span></div>
                </div>
                <p className="text-[11px] text-[#8B7355]">
                  {reservation.status === 'Checked-Out'
                    ? (lang === 'am' ? 'የክፍል ዋይፋይ መዳረሻ ቼክ-አውት ሲያደርጉ አብቅቷል።' : 'In-room Wi-Fi concluded upon checkout.')
                    : (lang === 'am' ? 'ያልተገደበ ነፃ ኢንተርኔት' : 'Complimentary unlimited access.')}
                </p>
              </div>

              {/* Folio Card */}
              <div className="bg-[#F7F4EE] border border-[#E5DDD5] p-6 rounded-2xl shadow-xs space-y-3">
                <div className="flex items-center justify-between text-xs font-bold text-[#183B36]">
                  <span className="flex items-center gap-1.5"><Receipt className="w-4 h-4" />{lang === 'am' ? 'የሂሳብ ማጠቃለያ' : 'Stay Folio'}</span>
                  <span className="font-mono text-[#8B7355]">ETB</span>
                </div>
                <div>
                  <p className="text-3xl font-serif font-bold text-[#183B36]">
                    ETB {Number(reservation.total_amount || 0).toLocaleString()}
                  </p>
                  <p className="text-xs text-[#8B7355] mt-0.5">
                    {nights > 0 ? `${nights} ${lang === 'am' ? 'ሌሊት' : 'nights'} ·` : ''} Room {reservation.room_number}
                  </p>
                </div>
                <div className="pt-1 border-t border-[#E5DDD5] space-y-2 text-[11px]">
                  <div className="flex justify-between text-[#6B5E55]">
                    <span>{lang === 'am' ? 'ሁኔታ' : 'Status'}</span>
                    <span className={`font-bold px-2 py-0.5 rounded-full text-[10px] ${
                      reservation.status === 'Checked-In'  ? 'bg-emerald-100 text-emerald-700'
                      : reservation.status === 'Confirmed' ? 'bg-blue-100 text-blue-700'
                      : 'bg-gray-100 text-gray-600'}`}>{reservation.status}</span>
                  </div>
                  {reservation.notes && (
                    <p className="text-[#8B7355] italic truncate" title={reservation.notes}>📝 {reservation.notes}</p>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowFolioReceipt(true)}
                    className="w-full py-1.5 px-3 bg-[#183B36]/10 hover:bg-[#183B36]/20 text-[#183B36] font-bold rounded-lg text-[10px] flex items-center justify-center gap-1 transition cursor-pointer"
                  >
                    <Receipt className="w-3 h-3" />
                    <span>{lang === 'am' ? 'የክፍያ ዝርዝር ደረሰኝ ይመልከቱ' : 'View Full Itemized Folio'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Services or Post-Stay Actions */}
            {reservation.status === 'Checked-Out' ? (
              <div className="bg-white border border-[#E5DDD5] rounded-3xl p-8 shadow-xs text-center space-y-6">
                <div className="w-16 h-16 rounded-3xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto text-3xl shadow-xs">
                  🛎️
                </div>
                <div className="max-w-lg mx-auto space-y-2">
                  <h3 className="text-xl font-serif font-bold text-[#183B36]">
                    {lang === 'am' ? 'የክፍል ውስጥ አገልግሎቶች ተዘግተዋል' : 'In-Room Services Concluded'}
                  </h3>
                  <p className="text-xs text-[#8B7355] leading-relaxed">
                    {lang === 'am'
                      ? `የክፍል ${reservation.room_number} የመቆያ ጊዜዎ ተጠናቆ ቼክ-አውት ስላደረጉ የክፍል ውስጥ አገልግሎቶች (ጽዳት፣ ምግብ፣ ፎጣ) ተዘግተዋል። ስለ ምርጫዎ ከልብ እናመሰግናለን!`
                      : `In-room requests and dining are now closed for Room ${reservation.room_number} as checkout is finalized. We truly appreciate you choosing Golden Hotel Addis Ababa.`}
                  </p>
                </div>

                {/* Post-Stay Action Buttons */}
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    onClick={() => setShowReview(true)}
                    className="px-5 py-3 bg-[#183B36] hover:bg-[#122e2a] text-[#D4AF37] font-bold rounded-2xl text-xs shadow-md transition flex items-center gap-2 cursor-pointer hover:scale-102"
                  >
                    <Star className="w-4 h-4 fill-current text-[#D4AF37]" />
                    <span>{lang === 'am' ? '⭐ ቆይታዎን ደረጃ ይስጡ (Review)' : '⭐ Rate & Review Your Stay'}</span>
                  </button>

                  <button
                    onClick={() => setShowFolioReceipt(true)}
                    className="px-5 py-3 bg-[#F7F4EE] hover:bg-[#EDE8DF] border border-[#E5DDD5] text-[#183B36] font-bold rounded-2xl text-xs shadow-xs transition flex items-center gap-2 cursor-pointer"
                  >
                    <Receipt className="w-4 h-4 text-[#8B7355]" />
                    <span>{lang === 'am' ? 'የመጨረሻ ደረሰኝ ያውርዱ / ይመልከቱ' : 'View / Print Final Receipt'}</span>
                  </button>

                  <a
                    href="/"
                    className="px-5 py-3 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white font-bold rounded-2xl text-xs shadow-md transition flex items-center gap-2"
                  >
                    <ArrowRight className="w-4 h-4" />
                    <span>{lang === 'am' ? 'ቀጣይ ቆይታ ያስይዙ (Book Again)' : 'Book Your Next Stay'}</span>
                  </a>
                </div>
              </div>
            ) : (
              <div className="bg-white border border-[#E5DDD5] rounded-2xl p-6 shadow-xs space-y-4">
                <div className="flex items-start justify-between flex-wrap gap-3">
                  <div>
                    <h3 className="font-bold text-[#183B36] flex items-center gap-2">
                      <Bell className="w-5 h-5 text-[#D4AF37]" />
                      {lang === 'am' ? 'ፈጣን አገልግሎት' : 'Instant Room Services'}
                    </h3>
                    <p className="text-xs text-[#8B7355] mt-0.5">
                      {lang === 'am' ? 'አዝራር ይጫኑ — ሠራተኛ ይደርስዎታል' : 'Tap a button — our team will assist immediately.'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <button onClick={() => setShowReview(true)}
                      className="flex items-center gap-2 px-4 py-2.5 bg-[#183B36] hover:bg-[#122e2a] text-[#D4AF37] font-bold rounded-xl text-xs shadow cursor-pointer transition hover:scale-102 active:scale-98">
                      <Star className="w-4 h-4 fill-current text-[#D4AF37]" />
                      {lang === 'am' ? '⭐ Review ይስጡ' : '⭐ Rate & Review'}
                    </button>
                    <button onClick={() => setShowComplaint(true)}
                      className="flex items-center gap-2 px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs shadow cursor-pointer transition">
                      <MessageSquareWarning className="w-4 h-4" />
                      {lang === 'am' ? 'ቅሬታ አቅርቡ' : 'File a Complaint'}
                    </button>
                  </div>
                </div>

                {submittedId && (
                  <div className="flex items-center gap-3 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs">
                    <CheckCircle2 className="w-4 h-4 text-rose-600 shrink-0" />
                    <p className="text-rose-800">
                      {lang === 'am'
                        ? `ቅሬታ #${submittedId} ተቀብሏል — Front Desk ምላሽ ይሰጥዎታል።`
                        : `Complaint #${submittedId} received — Front Desk will contact you shortly.`}
                    </p>
                    <button onClick={() => setSubmittedId(null)} className="ml-auto cursor-pointer text-rose-400 hover:text-rose-600"><X className="w-3.5 h-3.5" /></button>
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  {[
                    { id: 'towels',    name: 'Fresh Towels',         am: 'ፎጣ ይምጣልኝ',  icon: <Sparkles className="w-5 h-5" /> },
                    { id: 'cleaning',  name: 'Clean Room',           am: 'ክፍሌን እጠቡ',  icon: <BedDouble className="w-5 h-5" /> },
                    { id: 'water',     name: 'Bottled Water',        am: 'የታሸገ ውሃ',   icon: <Coffee className="w-5 h-5" /> },
                    { id: 'laundry',   name: 'Laundry Pick-up',      am: 'ልብስ ማጠቢያ',  icon: <Sparkles className="w-5 h-5" /> },
                    { id: 'wakeup',    name: 'Wake-up (06:30)',       am: 'ማንቂያ ጥሪ',   icon: <Clock className="w-5 h-5" /> },
                    { id: 'reception', name: 'Call Reception',        am: 'ሪሴፕሽን ጥራ',  icon: <PhoneCall className="w-5 h-5" /> },
                  ].map(btn => (
                    <button key={btn.id} type="button"
                      onClick={() => triggerService(btn.id, lang === 'am' ? btn.am : btn.name)}
                      className={`flex flex-col items-center justify-center p-4 rounded-xl border transition text-center space-y-2 cursor-pointer
                        ${activeRequest === (lang === 'am' ? btn.am : btn.name) || requestedServices.has(btn.id)
                          ? 'bg-[#183B36] text-[#D4AF37] border-[#183B36]'
                          : 'border-[#E5DDD5] bg-[#F7F4EE] hover:bg-[#183B36] hover:text-[#D4AF37] text-[#183B36]'}`}>
                      <div className={`p-2 rounded-full shadow-xs ${
                        activeRequest === (lang === 'am' ? btn.am : btn.name) || requestedServices.has(btn.id)
                          ? 'bg-[#122e2a] text-[#D4AF37]' : 'bg-white text-[#183B36]'}`}>
                        {requestedServices.has(btn.id) ? <CheckCircle2 className="w-5 h-5 text-emerald-400" /> : btn.icon}
                      </div>
                      <span className="text-xs font-bold leading-tight">
                        {requestedServices.has(btn.id)
                          ? (lang === 'am' ? `${btn.am} (ተልኳል ✓)` : `${btn.name} (Sent ✓)`)
                          : (lang === 'am' ? btn.am : btn.name)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Dining + Amenities */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white border border-[#E5DDD5] rounded-2xl p-6 shadow-xs space-y-3">
                <div className="flex items-center justify-between border-b border-[#F0EBE1] pb-3">
                  <h3 className="font-bold text-[#183B36] flex items-center gap-2 text-sm">
                    <Utensils className={`w-4 h-4 ${reservation.status === 'Checked-Out' ? 'text-gray-400' : 'text-orange-600'}`} />
                    {lang === 'am' ? 'የክፍል ምግብ' : 'In-Room Dining'}
                  </h3>
                  {reservation.status === 'Checked-Out' ? (
                    <span className="text-xs text-rose-600 bg-rose-50 border border-rose-200 px-2.5 py-0.5 rounded-full font-bold">
                      {lang === 'am' ? 'ተዘግቷል (Closed)' : 'Closed'}
                    </span>
                  ) : (
                    <span className="text-xs text-emerald-700 font-bold">24/7</span>
                  )}
                </div>

                {reservation.status === 'Checked-Out' ? (
                  <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl text-center space-y-1.5 my-2">
                    <p className="text-xs font-bold text-gray-700">
                      {lang === 'am' ? 'የክፍል ውስጥ ምግብ ማዘዣ ተዘግቷል' : 'In-Room Dining Closed'}
                    </p>
                    <p className="text-[11px] text-gray-500 leading-relaxed">
                      {lang === 'am'
                        ? `ክፍል ${reservation.room_number} ቼክ-አውት ስለተደረገ አዲስ ምግብ ወደ ክፍል ማዘዝ አይቻልም። በሆቴሉ ሬስቶራንት ወይም በሎቢ ላውንጅ መስተናገድ ይችላሉ።`
                        : `In-room dining is disabled for Room ${reservation.room_number} as checkout is finalized. You are warmly welcome to visit our ground floor restaurant or Skyview lounge.`}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5 text-xs">
                    {[
                      { dish: 'Doro Wat with Injera',        price: 'ETB 650',   time: '20-25 min', badge: 'Chef Special' },
                      { dish: 'Prime Ribeye Steak',          price: 'ETB 1,150', time: '30 min',    badge: 'Popular' },
                      { dish: 'Ethiopian Coffee & Pastries', price: 'ETB 250',   time: '10 min',    badge: 'Express' },
                    ].map((item, i) => (
                      <div key={i} className="flex items-center justify-between p-2.5 rounded-xl bg-[#F7F4EE] border border-[#E5DDD5]">
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p className="font-bold text-[#183B36]">{item.dish}</p>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-orange-100 text-orange-800 font-bold">{item.badge}</span>
                          </div>
                          <p className="text-[#8B7355]">{item.time}</p>
                        </div>
                        <div className="text-right shrink-0 ml-2">
                          <p className="font-bold text-[#183B36] font-mono">{item.price}</p>
                          <button onClick={() => triggerService('dining', `Order: ${item.dish}`)}
                            className="mt-1 px-2 py-0.5 bg-[#183B36] text-[#D4AF37] text-[10px] font-bold rounded-lg hover:bg-[#122e2a] cursor-pointer">
                            {lang === 'am' ? 'እዘዝ' : 'Order'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white border border-[#E5DDD5] rounded-2xl p-6 shadow-xs space-y-3">
                <h3 className="font-bold text-[#183B36] flex items-center gap-2 text-sm border-b border-[#F0EBE1] pb-3">
                  <Sparkles className="w-4 h-4 text-[#D4AF37]" />
                  {lang === 'am' ? 'የሆቴል መገልገያዎች' : 'Amenities & Hours'}
                </h3>
                <div className="space-y-2 text-xs">
                  {[
                    { name: 'Skyview Rooftop Lounge',  hours: '4 PM – 1 AM',  location: '7th Floor' },
                    { name: 'Indoor Pool & Sauna',      hours: '6 AM – 10 PM', location: 'Ground Floor West' },
                    { name: 'Fitness & Wellness Center',hours: 'Open 24 hrs',  location: 'Basement Level 1' },
                    { name: 'Breakfast Buffet',          hours: '6:30 – 10:30 AM', location: 'Lobby' },
                  ].map((a, i) => (
                    <div key={i} className="flex justify-between items-center p-2.5 rounded-xl border border-[#F0EBE1] hover:bg-[#F7F4EE]">
                      <div>
                        <p className="font-bold text-[#183B36]">{a.name}</p>
                        <p className="text-[#8B7355]">{a.location}</p>
                      </div>
                      <span className="font-mono text-gray-600 bg-gray-100 px-2 py-1 rounded text-[10px] shrink-0 ml-2">{a.hours}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ════════════════════════════════════════════════════════
          MODAL: FILE A COMPLAINT
      ════════════════════════════════════════════════════════ */}
      {showComplaint && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden border border-[#E5DDD5] animate-in zoom-in-95 duration-200">
            <div className="bg-rose-700 p-5 flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                  <MessageSquareWarning className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-[11px] font-mono text-rose-200 uppercase tracking-widest">
                    {lang === 'am' ? 'ቅሬታ ቅፅ' : 'Guest Complaint Form'}
                  </p>
                  <h2 className="text-lg font-serif font-bold text-white">
                    {lang === 'am' ? 'ቅሬታዎን ያቅርቡ' : 'File a Complaint'}
                  </h2>
                  {reservation && (
                    <p className="text-xs text-rose-200 mt-0.5">Room {reservation.room_number} · {reservation.guest_name}</p>
                  )}
                </div>
              </div>
              <button onClick={() => setShowComplaint(false)}
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleComplaint} className="p-6 space-y-4">
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800">
                {lang === 'am'
                  ? 'ቅሬታዎ ወዲያውኑ ወደ Front Desk ይላካል። ሠራተኛ በ30 ደቂቃ ምላሽ ይሰጥዎታል።'
                  : 'Your complaint goes directly to the Front Desk. Staff will respond within 30 minutes.'}
              </div>

              <div>
                <label className="text-xs font-bold text-[#183B36] block mb-1">{lang === 'am' ? 'ምድብ *' : 'Category *'}</label>
                <div className="relative">
                  <select required value={cCat} onChange={e => setCCat(e.target.value)}
                    className="w-full p-2.5 pr-8 border border-[#E5DDD5] rounded-xl text-xs bg-[#F7F4EE] focus:outline-none focus:ring-2 focus:ring-rose-500 appearance-none">
                    {COMPLAINT_CATEGORIES.map(c => <option key={c.value} value={c.value}>{lang === 'am' ? c.am : c.value}</option>)}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[#183B36] block mb-2">{lang === 'am' ? 'አስቸኳይነት' : 'Priority'}</label>
                <div className="flex gap-2 flex-wrap">
                  {PRIORITIES.map(p => (
                    <button key={p.value} type="button" onClick={() => setCPri(p.value)}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-bold border transition cursor-pointer ${
                        cPri === p.value ? 'ring-2 ring-offset-1 ring-rose-500 ' + p.color : p.color + ' opacity-70 hover:opacity-100'}`}>
                      {lang === 'am' ? p.am : p.value}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[#183B36] block mb-1">{lang === 'am' ? 'ዝርዝር *' : 'Describe the issue *'}</label>
                <textarea required value={cDesc} onChange={e => setCDesc(e.target.value)}
                  rows={4} maxLength={800}
                  placeholder={lang === 'am' ? 'ቅሬታዎን ያስገቡ...' : 'Describe what happened in detail...'}
                  className="w-full p-3 border border-[#E5DDD5] rounded-xl text-xs bg-[#F7F4EE] focus:outline-none focus:ring-2 focus:ring-rose-500 resize-none" />
                <p className="text-[10px] text-gray-400 text-right">{cDesc.length}/800</p>
              </div>

              <div className="flex gap-2">
                <button type="button" onClick={() => setShowComplaint(false)}
                  className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-xs cursor-pointer">
                  {lang === 'am' ? 'ሰርዝ' : 'Cancel'}
                </button>
                <button type="submit" disabled={submitting}
                  className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs shadow-md disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer">
                  {submitting
                    ? <><RefreshCw className="w-4 h-4 animate-spin" />{lang === 'am' ? 'እየተላከ...' : 'Submitting...'}</>
                    : <><Send className="w-4 h-4" />{lang === 'am' ? 'ቅሬታ ላክ' : 'Submit'}</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Review & Rating Modal */}
      <CustomerReviewModal
        isOpen={showReview}
        onClose={() => setShowReview(false)}
        initialCategory="Room"
        initialRoomNumber={reservation?.room_number ? String(reservation.room_number) : ''}
      />

      {/* ── FOLIO RECEIPT / INVOICE MODAL ── */}
      {showFolioReceipt && reservation && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-[#E5DDD5] space-y-6 max-h-[92vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-start justify-between border-b border-[#E5DDD5] pb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xl">🏨</span>
                  <h3 className="font-serif font-bold text-xl text-[#183B36]">Golden Hotel</h3>
                </div>
                <p className="text-[11px] text-[#8B7355]">Bole Road, Addis Ababa, Ethiopia · +251 11 612 3456</p>
              </div>
              <button
                onClick={() => setShowFolioReceipt(false)}
                className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Invoice meta & Stamp */}
            <div className="flex items-center justify-between bg-[#F7F4EE] p-4 rounded-2xl border border-[#E5DDD5]">
              <div>
                <p className="text-[10px] text-[#8B7355] uppercase font-bold tracking-wider">
                  {lang === 'am' ? 'የደረሰኝ ቁጥር' : 'Folio / Invoice No.'}
                </p>
                <p className="font-mono font-bold text-sm text-[#183B36]">
                  INV-{reservation.reference_code || reservation.reservation_id}
                </p>
                <p className="text-[10px] text-gray-500 mt-0.5">
                  {new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                </p>
              </div>

              <div className="px-3 py-1 bg-emerald-100 border border-emerald-300 text-emerald-800 rounded-xl text-center">
                <p className="text-[9px] uppercase font-black tracking-widest">{lang === 'am' ? 'ክፍያ' : 'Payment'}</p>
                <p className="text-xs font-black">{lang === 'am' ? '✓ ተከፍሏል (PAID)' : '✓ PAID IN FULL'}</p>
              </div>
            </div>

            {/* Guest & Room Details */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-[#FAF8F5] p-3 rounded-xl border border-[#EDE8DF]">
                <p className="text-[10px] text-[#8B7355] font-bold uppercase">{lang === 'am' ? 'እንግዳ' : 'Guest Name'}</p>
                <p className="font-bold text-[#183B36]">{reservation.guest_name}</p>
                {reservation.guest_phone && <p className="text-[11px] text-gray-600 mt-0.5">{reservation.guest_phone}</p>}
              </div>
              <div className="bg-[#FAF8F5] p-3 rounded-xl border border-[#EDE8DF]">
                <p className="text-[10px] text-[#8B7355] font-bold uppercase">{lang === 'am' ? 'የተያዘ ክፍል' : 'Room Assigned'}</p>
                <p className="font-bold text-[#183B36]">Room {reservation.room_number}</p>
                <p className="text-[11px] text-gray-600 mt-0.5">{reservation.room_type || 'Standard Room'}</p>
              </div>
            </div>

            {/* Dates row */}
            <div className="flex justify-between items-center text-xs p-3 bg-white border border-[#E5DDD5] rounded-xl">
              <div>
                <p className="text-[10px] text-[#8B7355]">{lang === 'am' ? 'ቼክ-ኢን' : 'Check-In'}</p>
                <p className="font-bold text-[#183B36]">{fmtDate(reservation.check_in_date)}</p>
              </div>
              <div className="text-center font-mono text-[11px] text-[#8B7355]">
                {nights} {lang === 'am' ? 'ሌሊቶች' : `night${nights !== 1 ? 's' : ''}`}
              </div>
              <div className="text-right">
                <p className="text-[10px] text-[#8B7355]">{lang === 'am' ? 'ቼክ-ኣውት' : 'Check-Out'}</p>
                <p className="font-bold text-[#183B36]">{fmtDate(reservation.check_out_date)}</p>
              </div>
            </div>

            {/* Line Items Table */}
            <div className="border border-[#E5DDD5] rounded-2xl overflow-hidden text-xs">
              <div className="bg-[#F7F4EE] px-4 py-2 font-bold text-[#183B36] flex justify-between">
                <span>{lang === 'am' ? 'የአገልግሎት ዝርዝር' : 'Description'}</span>
                <span>{lang === 'am' ? 'መጠን (ETB)' : 'Amount (ETB)'}</span>
              </div>
              <div className="p-4 space-y-2">
                <div className="flex justify-between text-gray-700">
                  <span>Room Stay ({nights || 1} nights · Room {reservation.room_number})</span>
                  <span className="font-mono">ETB {(Number(reservation.total_amount || 0) * 0.85).toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between text-gray-500 text-[11px]">
                  <span>VAT & Tourism Tax (15%)</span>
                  <span className="font-mono">ETB {(Number(reservation.total_amount || 0) * 0.15).toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                </div>
                <div className="border-t border-[#E5DDD5] pt-2 flex justify-between font-bold text-sm text-[#183B36]">
                  <span>{lang === 'am' ? 'ጠቅላላ የተከፈለ' : 'Total Paid Amount'}</span>
                  <span className="font-mono text-[#183B36]">ETB {Number(reservation.total_amount || 0).toLocaleString()}</span>
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E5DDD5]">
              <button
                type="button"
                onClick={() => setShowFolioReceipt(false)}
                className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-xs cursor-pointer"
              >
                {lang === 'am' ? 'ዝጋ' : 'Close'}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-5 py-2.5 bg-[#183B36] hover:bg-[#122e2a] text-[#D4AF37] font-bold rounded-xl text-xs shadow-md transition flex items-center gap-2 cursor-pointer"
              >
                <Receipt className="w-4 h-4" />
                <span>{lang === 'am' ? 'ደረሰኝ አትም / Print' : 'Print Folio Receipt'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
