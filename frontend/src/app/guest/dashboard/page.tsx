'use client';

import React, { useState, useEffect, useRef } from 'react';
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
  Users,
  LogOut,
  Loader2,
  Star,
} from 'lucide-react';
import RoleDashboardShell from '@/components/RoleDashboardShell';
import { useLanguage } from '@/context/LanguageContext';
import { useAuth } from '@/context/AuthContext';
import API from '@/services/api';
import CustomerReviewModal from '@/components/CustomerReviewModal';

// ── Types ─────────────────────────────────────────────────────────────────────
interface GuestReservation {
  reservation_id: number | string;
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
  created_at?: string;
}

interface ToastMsg {
  id: number;
  type: 'success' | 'error' | 'info';
  title: string;
  message: string;
}

const COMPLAINT_CATEGORIES = [
  { value: 'Room Cleanliness',    label_am: 'የክፍል ንጽሕና' },
  { value: 'Noise / Disturbance', label_am: 'ጫጫታ / ረብሻ' },
  { value: 'Room Facilities',     label_am: 'የክፍል ዕቃዎች' },
  { value: 'Food & Restaurant',   label_am: 'ምግብ / ሬስቶራንት' },
  { value: 'Staff Behavior',      label_am: 'የሰራተኛ አመለካከት' },
  { value: 'Wi-Fi / Internet',    label_am: 'ዋይፋይ / ኢንተርኔት' },
  { value: 'Billing / Payment',   label_am: 'ክፍያ / ደረሰኝ' },
  { value: 'Safety & Security',   label_am: 'ደህንነት' },
  { value: 'Other',               label_am: 'ሌላ' },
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

const nightsBetween = (checkIn?: string, checkOut?: string): number => {
  if (!checkIn || !checkOut) return 0;
  try {
    const diff = new Date(checkOut).getTime() - new Date(checkIn).getTime();
    return Math.max(0, Math.round(diff / 86400000));
  } catch { return 0; }
};

const statusColor = (s: string) => {
  if (s === 'Checked-In')  return 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30';
  if (s === 'Confirmed')   return 'bg-blue-500/20 text-blue-200 border-blue-400/30';
  if (s === 'Checked-Out') return 'bg-gray-500/20 text-gray-300 border-gray-400/30';
  return 'bg-amber-500/20 text-amber-200 border-amber-400/30';
};

// ── Component ─────────────────────────────────────────────────────────────────
export default function GuestDashboard() {
  const { lang } = useLanguage();
  const { user } = useAuth();

  // ── Reservation state ──────────────────────────────────────────────────────
  const [reservation, setReservation] = useState<GuestReservation | null>(null);
  const [resLoading, setResLoading] = useState(true);
  const [activeRequest, setActiveRequest] = useState<string | null>(null);

  // ── Toast ──────────────────────────────────────────────────────────────────
  const [toast, setToast] = useState<ToastMsg | null>(null);
  const toastTimer = useRef<NodeJS.Timeout | null>(null);

  const showToast = (type: ToastMsg['type'], title: string, message: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), type, title, message });
    toastTimer.current = setTimeout(() => setToast(null), 4500);
  };

  // ── Review & Rating modal state ───────────────────────────────────────────
  const [showReviewModal, setShowReviewModal] = useState(false);

  // ── Complaint form state ───────────────────────────────────────────────────
  const [showComplaintModal, setShowComplaintModal] = useState(false);
  const [cCategory, setCCategory] = useState('Room Cleanliness');
  const [cPriority, setCPriority] = useState('Medium');
  const [cDescription, setCDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  // ── Load guest's own reservation ───────────────────────────────────────────
  useEffect(() => {
    loadMyReservation();
  }, [user]);

  const loadMyReservation = async () => {
    setResLoading(true);
    try {
      const guestEmail = user?.email?.toLowerCase().trim();
      const guestName  = user?.full_name?.toLowerCase().trim();

      // 1) Try localStorage first (receptionist adds reservations there)
      const lsRaw = typeof window !== 'undefined'
        ? localStorage.getItem('golden_hotel_reservations')
        : null;
      let lsReservations: GuestReservation[] = [];
      if (lsRaw) {
        try { lsReservations = JSON.parse(lsRaw) || []; } catch { lsReservations = []; }
      }

      // Helper: does this reservation belong to the logged-in guest?
      const isMatch = (r: GuestReservation) => {
        if (!guestEmail && !guestName) return false;
        const rEmail = (r.guest_email || '').toLowerCase().trim();
        const rName  = (r.guest_name  || '').toLowerCase().trim();
        if (guestEmail && rEmail && rEmail === guestEmail) return true;
        if (guestName  && rName  && rName.includes(guestName)) return true;
        return false;
      };

      // Prefer active reservations (Checked-In > Confirmed > others)
      const scoreStatus = (s: string) =>
        s === 'Checked-In' ? 3 : s === 'Confirmed' ? 2 : s === 'Checked-Out' ? 1 : 0;

      // Try localStorage
      const lsMatch = lsReservations
        .filter(isMatch)
        .sort((a, b) => scoreStatus(b.status) - scoreStatus(a.status))[0];

      if (lsMatch) { setReservation(lsMatch); setResLoading(false); return; }

      // 2) Try API
      const res = await API.get('/reservations').catch(() => null);
      const apiList: GuestReservation[] = res?.data?.data || [];
      const apiMatch = apiList
        .filter(isMatch)
        .sort((a, b) => scoreStatus(b.status) - scoreStatus(a.status))[0];

      if (apiMatch) { setReservation(apiMatch); setResLoading(false); return; }

      // 3) Demo fallback: if the user is the demo guest, show demo reservation
      if (guestEmail === 'guest@goldenhotel.com' || guestName?.includes('guest')) {
        setReservation({
          reservation_id: 'DEMO-001',
          guest_name: user?.full_name || 'Hotel Guest',
          guest_email: user?.email,
          guest_phone: '+251 911 000 009',
          room_number: '304',
          room_type: 'Deluxe King Suite',
          check_in_date: new Date(Date.now() - 2 * 86400000).toISOString().split('T')[0],
          check_out_date: new Date(Date.now() + 2 * 86400000).toISOString().split('T')[0],
          status: 'Checked-In',
          total_amount: 14850,
          guests_count: 2,
          notes: 'Late checkout requested.',
        });
      } else {
        setReservation(null); // No reservation found for this guest
      }
    } finally {
      setResLoading(false);
    }
  };

  // ── Service trigger ────────────────────────────────────────────────────────
  const [requestedServices, setRequestedServices] = useState<Set<string>>(new Set());

  const triggerService = (serviceId: string, serviceName: string) => {
    setActiveRequest(serviceName);
    setRequestedServices((prev) => new Set(prev).add(serviceId));

    const roomNum = String(reservation?.room_number || '');
    const guestName = user?.full_name || reservation?.guest_name || 'In-House Guest';
    const isClean =
      serviceId === 'cleaning' ||
      serviceName.toLowerCase().includes('clean') ||
      serviceName.includes('እጠቡ') ||
      serviceName.includes('ጽዳት');

    if (typeof window !== 'undefined') {
      try {
        if (serviceId === 'dining' || serviceName.startsWith('Order:')) {
          const dishClean = serviceName.replace('Order:', '').trim();
          const price = dishClean.includes('Ribeye') ? 1150 : dishClean.includes('Coffee') ? 250 : 650;
          const prepMin = dishClean.includes('Coffee') ? 10 : dishClean.includes('Ribeye') ? 30 : 25;
          API.post('/pos', {
            room_number: roomNum || '101',
            reservation_id: reservation?.reservation_id || undefined,
            items: [{
              item_name: dishClean,
              quantity: 1,
              unit_price: price,
            }],
            kds_category: 'Food',
            prep_time_minutes: prepMin,
            special_notes: `In-Room Dining Order from Room ${roomNum || '101'} (${guestName})`,
          }).catch(() => {});
        }

        if (isClean && roomNum) {
          // Create Housekeeping task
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
            notes: `Instant request via Guest Dashboard for Room ${roomNum}. Linen change & sanitization requested.`,
          };
          localStorage.setItem('golden_hotel_housekeeping_tasks', JSON.stringify([newTask, ...storedTasks]));

          // Update room status to Cleaning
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

        // Add to receptionist guest requests
        const storedReqs = JSON.parse(localStorage.getItem('golden_hotel_guest_requests') || '[]');
        const newReq = {
          id: Date.now(),
          room: roomNum || '—',
          guestName: guestName,
          type: serviceName,
          time: 'Just now',
          status: 'Pending',
          priority: isClean ? 'Urgent' : 'Normal',
        };
        // Broadcast real-time toast to all open staff roles
        const broadcastPayload = {
          id: `toast-${Date.now()}`,
          type: isClean ? 'info' : 'info',
          title: isClean
            ? (lang === 'am' ? '🧹 የክፍል ጽዳት ጥያቄ ደርሷል!' : '🧹 Room Cleaning Alert!')
            : (lang === 'am' ? '🛎️ አዲስ የእንግዳ ጥያቄ' : '🛎️ New Guest Request'),
          message: isClean
            ? `ክፍል ${roomNum || '—'} (${guestName}): የክፍል ጽዳት በአስቸኳይ ተጠይቋል`
            : `ክፍል ${roomNum || '—'} (${guestName}): ${serviceName}`,
          targetRoles: isClean
            ? ['Housekeeper', 'Housekeeping', 'Receptionist', 'Front Desk', 'Manager', 'Hotel Manager', 'Super Admin']
            : ['Receptionist', 'Front Desk', 'Manager', 'Hotel Manager', 'Super Admin'],
          category: isClean ? 'housekeeping' : 'frontdesk',
          timestamp: Date.now(),
        };
        localStorage.setItem('golden_hotel_toast_broadcast', JSON.stringify(broadcastPayload));

        window.dispatchEvent(new Event('storage'));
      } catch (err) {
        console.error('Failed to dispatch service request:', err);
      }
    }

    showToast(
      'success',
      isClean
        ? (lang === 'am' ? 'የጽዳት ጥያቄ ተልኳል!' : 'Cleaning Request Sent!')
        : (lang === 'am' ? 'ጥያቄ ተልኳል!' : 'Request Sent!'),
      isClean
        ? (lang === 'am'
            ? `የክፍል ${roomNum} የጽዳት ጥያቄዎ ወደ Housekeeping ተልኳል። ሠራተኞቻችን በአስቸኳይ ይደርሳሉ!`
            : `Room ${roomNum} cleaning request sent to Housekeeping. Staff will assist immediately!`)
        : (lang === 'am'
            ? `"${serviceName}" ጥያቄዎ ወደ Front Desk ተልኳል። ሠራተኞቻችን በአጭር ጊዜ ውስጥ ይደርሳሉ።`
            : `"${serviceName}" request dispatched. Staff will assist shortly.`)
    );
    setTimeout(() => setActiveRequest(null), 3000);
  };

  // ── Submit complaint ───────────────────────────────────────────────────────
  const handleSubmitComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cDescription.trim()) {
      showToast('error',
        lang === 'am' ? 'ዝርዝሩን ይሙሉ' : 'Description Required',
        lang === 'am' ? 'እባክዎ ቅሬታዎን ዝርዝር ያስገቡ።' : 'Please describe your complaint before submitting.'
      );
      return;
    }
    setSubmitting(true);
    try {
      const res = await API.post('/complaints', {
        guest_name:  user?.full_name || 'Hotel Guest',
        room_number: reservation?.room_number || '—',
        category:    cCategory,
        description: cDescription,
        priority:    cPriority,
      }).catch(() => null);

      const id = res?.data?.data?.complaint_id || `#${Math.floor(Math.random() * 90000) + 10000}`;
      
      // Also persist to localStorage so receptionist sees it immediately even without backend or offline
      if (typeof window !== 'undefined') {
        const localComplaints = JSON.parse(localStorage.getItem('golden_hotel_complaints') || '[]');
        const newComplaint = {
          complaint_id: id,
          guest_name: user?.full_name || 'Hotel Guest',
          room_number: reservation?.room_number || '—',
          category: cCategory,
          description: cDescription,
          priority: cPriority,
          status: 'Open',
          created_at: new Date().toISOString(),
        };
        localStorage.setItem('golden_hotel_complaints', JSON.stringify([newComplaint, ...localComplaints]));

        // Broadcast complaint alert to Receptionist, Manager, Admin
        const complaintToast = {
          id: `complaint-${Date.now()}`,
          type: 'error',
          title: lang === 'am' ? '🚨 አዲስ የእንግዳ ቅሬታ ደርሷል!' : '🚨 New Guest Complaint Alert!',
          message: `ክፍል ${reservation?.room_number || '—'} (${user?.full_name || 'Guest'}): ${cCategory} - ${cDescription.slice(0, 60)}...`,
          targetRoles: ['Receptionist', 'Front Desk', 'Manager', 'Hotel Manager', 'Admin', 'Super Admin'],
          timestamp: Date.now(),
        };
        localStorage.setItem('golden_hotel_toast_broadcast', JSON.stringify(complaintToast));
        window.dispatchEvent(new Event('storage'));
      }

      setSubmittedId(String(id));
      setCDescription(''); setCCategory('Room Cleanliness'); setCPriority('Medium');
      setShowComplaintModal(false);
      showToast('success',
        lang === 'am' ? 'ቅሬታ ተቀብሏል!' : 'Complaint Received!',
        lang === 'am'
          ? `ቅሬታ #${id} ወደ Front Desk ተልኳል። በቅርቡ ምላሽ ይሰጥዎታል።`
          : `Your complaint #${id} has been sent to the Front Desk. We'll resolve it shortly.`
      );
    } finally {
      setSubmitting(false);
    }
  };

  const nights = nightsBetween(reservation?.check_in_date, reservation?.check_out_date);

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <RoleDashboardShell
      role="Guest"
      title={{ en: `Welcome, ${user?.full_name || 'Valued Guest'}`, am: `እንኳን ወደ ጎልደን ሆቴል በደህና መጡ!` }}
      subtitle={{
        en: 'Your personal digital concierge — room info, services, Wi-Fi & complaint center',
        am: 'የክፍልዎ ዲጂታል ረዳት — ክፍሎ፣ አገልግሎቶች፣ ዋይፋይ እና ቅሬታ ቅፅ',
      }}
      icon={<Sparkles className="w-8 h-8 text-[#D4AF37]" />}
    >
      {/* ── TOAST ── */}
      {toast && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[99999] max-w-lg w-[92vw] pointer-events-auto animate-in fade-in slide-in-from-top-4 duration-300">
          <div className={`p-4 rounded-2xl shadow-2xl border flex items-start gap-3 relative overflow-hidden backdrop-blur-xl ${
            toast.type === 'success' ? 'bg-[#183B36] border-emerald-400/50 text-white'
            : toast.type === 'error' ? 'bg-rose-950 border-rose-500/50 text-white'
            : 'bg-[#1A1512] border-[#D4AF37]/50 text-white'
          }`}>
            <div className="shrink-0 mt-0.5">
              {toast.type === 'success' && <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-400/40 flex items-center justify-center"><CheckCircle2 className="w-5 h-5" /></div>}
              {toast.type === 'error'   && <div className="w-9 h-9 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-400/40 flex items-center justify-center"><AlertCircle className="w-5 h-5" /></div>}
              {toast.type === 'info'    && <div className="w-9 h-9 rounded-xl bg-[#D4AF37]/20 text-[#D4AF37] border border-[#D4AF37]/40 flex items-center justify-center"><Bell className="w-5 h-5" /></div>}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-serif font-bold text-sm">{toast.title}</p>
              <p className="text-xs text-white/80 mt-0.5 break-words">{toast.message}</p>
            </div>
            <button onClick={() => setToast(null)} className="w-7 h-7 rounded-full hover:bg-white/20 flex items-center justify-center cursor-pointer shrink-0"><X className="w-4 h-4" /></button>
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-white/10 overflow-hidden">
              <div className={`h-full ${toast.type === 'success' ? 'bg-emerald-400' : toast.type === 'error' ? 'bg-rose-400' : 'bg-[#D4AF37]'}`}
                style={{ animation: 'toastBar 4.5s linear forwards' }} />
            </div>
          </div>
          <style jsx>{`@keyframes toastBar { from { width: 100% } to { width: 0% } }`}</style>
        </div>
      )}

      {/* ── LOADING ── */}
      {resLoading ? (
        <div className="flex flex-col items-center justify-center py-32 gap-4 text-[#8B7355]">
          <Loader2 className="w-10 h-10 animate-spin text-[#D4AF37]" />
          <p className="font-serif text-lg font-bold text-[#183B36]">
            {lang === 'am' ? 'የእርስዎን ሬዘርቬሽን እየጫነ...' : 'Loading your reservation...'}
          </p>
        </div>
      ) : !reservation ? (
        /* ── NO RESERVATION FOUND ── */
        <div className="flex flex-col items-center justify-center py-24 gap-5 text-center">
          <div className="w-20 h-20 rounded-3xl bg-amber-50 border-2 border-amber-200 flex items-center justify-center">
            <BedDouble className="w-10 h-10 text-amber-400" />
          </div>
          <div>
            <h2 className="text-xl font-serif font-bold text-[#183B36]">
              {lang === 'am' ? 'ምንም ሬዘርቬሽን አልተገኘም' : 'No Active Reservation Found'}
            </h2>
            <p className="text-sm text-[#8B7355] mt-1 max-w-sm">
              {lang === 'am'
                ? `${user?.email || ''} ለሚለው ኢሜይል የቀረበ ሬዘርቬሽን አልተገኘም። Front Desk ያነጋግሩ።`
                : `No reservation was found for ${user?.email || 'your account'}. Please visit the Front Desk or contact reception.`}
            </p>
          </div>
          <div className="flex gap-3 flex-wrap justify-center">
            <button onClick={loadMyReservation}
              className="flex items-center gap-2 px-5 py-2.5 bg-[#183B36] text-[#D4AF37] font-bold rounded-xl text-sm cursor-pointer hover:bg-[#122e2a] transition">
              <RefreshCw className="w-4 h-4" />
              {lang === 'am' ? 'እንደገና ሞክር' : 'Try Again'}
            </button>
            <button onClick={() => setShowComplaintModal(true)}
              className="flex items-center gap-2 px-5 py-2.5 bg-rose-600 text-white font-bold rounded-xl text-sm cursor-pointer hover:bg-rose-700 transition">
              <PhoneCall className="w-4 h-4" />
              {lang === 'am' ? 'Front Desk ጥሪ' : 'Contact Front Desk'}
            </button>
          </div>
        </div>
      ) : (
        /* ── MAIN DASHBOARD (reservation found) ── */
        <div className="space-y-6">
          {/* ── Room Info Row ── */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Dark Room Card */}
            <div className="bg-[#183B36] text-white p-6 rounded-2xl shadow-md space-y-3 relative overflow-hidden md:col-span-1">
              <div className="absolute top-0 right-0 p-6 opacity-10">
                <BedDouble className="w-28 h-28 text-[#D4AF37]" />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-widest text-[#D4AF37]">
                  {lang === 'am' ? 'የተመደበ ክፍል' : 'Your Room'}
                </span>
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${statusColor(reservation.status)}`}>
                  {reservation.status}
                </span>
              </div>
              <div>
                <p className="text-4xl font-serif font-bold text-[#F7F4EE]">Room {reservation.room_number}</p>
                <p className="text-xs text-[#E5DDD5]/80 mt-0.5">
                  {reservation.room_type || 'Hotel Room'} • Reservation #{reservation.reservation_id}
                </p>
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
                <div className="flex items-center gap-2 pt-1">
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
                <span className="flex items-center gap-1.5">
                  <Wifi className="w-4 h-4 text-[#D4AF37]" />
                  {lang === 'am' ? 'ዋይፋይ' : 'Room Wi-Fi'}
                </span>
                <span className="text-emerald-700 font-bold">500 Mbps</span>
              </div>
              <div className="bg-white border border-[#E5DDD5] p-3 rounded-xl space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#8B7355]">SSID:</span>
                  <span className="font-mono font-bold text-[#183B36]">GoldenHotel_Guest_5G</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#8B7355]">Password:</span>
                  <span className="font-mono font-bold text-[#183B36] select-all">GoldenVIP#2026</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#8B7355]">Room:</span>
                  <span className="font-mono font-bold text-[#183B36]">{reservation.room_number}</span>
                </div>
              </div>
              <p className="text-[11px] text-[#8B7355]">
                {lang === 'am' ? 'ያልተገደበ ኢንተርኔት' : 'Complimentary unlimited access.'}
              </p>
            </div>

            {/* Folio / Billing Card */}
            <div className="bg-[#F7F4EE] border border-[#E5DDD5] p-6 rounded-2xl shadow-xs space-y-3">
              <div className="flex items-center justify-between text-xs font-bold text-[#183B36]">
                <span className="flex items-center gap-1.5">
                  <Receipt className="w-4 h-4 text-[#183B36]" />
                  {lang === 'am' ? 'የሂሳብ ማጠቃለያ' : 'Stay Folio'}
                </span>
                <span className="text-xs font-mono text-[#8B7355]">ETB</span>
              </div>
              <div>
                <p className="text-3xl font-serif font-bold text-[#183B36]">
                  ETB {Number(reservation.total_amount || 0).toLocaleString()}
                </p>
                <p className="text-xs text-[#8B7355] mt-0.5">
                  {nights > 0
                    ? `${nights} ${lang === 'am' ? 'ሌሊት' : 'night(s)'} · Room ${reservation.room_number}`
                    : `Room ${reservation.room_number}`}
                </p>
              </div>
              <div className="space-y-1 text-[11px] pt-1 border-t border-[#E5DDD5]">
                <div className="flex justify-between text-[#6B5E55]">
                  <span>{lang === 'am' ? 'ሬዘርቬሽን ሁኔታ' : 'Reservation Status'}</span>
                  <span className={`font-bold px-2 py-0.5 rounded-full text-[10px] ${
                    reservation.status === 'Checked-In'  ? 'bg-emerald-100 text-emerald-700'
                    : reservation.status === 'Confirmed' ? 'bg-blue-100 text-blue-700'
                    : 'bg-gray-100 text-gray-600'
                  }`}>{reservation.status}</span>
                </div>
                {reservation.notes && (
                  <p className="text-[#8B7355] italic truncate" title={reservation.notes}>
                    📝 {reservation.notes}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* ── Services + Complaint ── */}
          <div className="bg-white border border-[#E5DDD5] rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-start justify-between flex-wrap gap-3">
              <div>
                <h3 className="font-bold text-[#183B36] text-base flex items-center gap-2">
                  <Bell className="w-5 h-5 text-[#D4AF37]" />
                  {lang === 'am' ? 'ፈጣን አገልግሎት' : 'Instant Room Services'}
                </h3>
                <p className="text-xs text-[#8B7355] mt-0.5">
                  {lang === 'am' ? 'ከታች ካሉት አዝራሮች አንዱን ይምረጡ።' : 'Tap to notify our hospitality team immediately.'}
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setShowReviewModal(true)}
                  className="flex items-center gap-2 px-4 py-2.5 bg-[#183B36] hover:bg-[#122e2a] text-[#D4AF37] font-bold rounded-xl text-xs shadow transition cursor-pointer hover:scale-102 active:scale-98"
                >
                  <Star className="w-4 h-4 fill-current text-[#D4AF37]" />
                  {lang === 'am' ? '⭐ Review ይስጡ' : '⭐ Rate & Review'}
                </button>
                <button
                  onClick={() => setShowComplaintModal(true)}
                  className="flex items-center gap-2 px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs shadow transition cursor-pointer"
                >
                  <MessageSquareWarning className="w-4 h-4" />
                  {lang === 'am' ? 'ቅሬታ አቅርቡ' : 'File a Complaint'}
                </button>
              </div>
            </div>

            {/* Complaint submitted tracker */}
            {submittedId && (
              <div className="flex items-center gap-3 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs">
                <CheckCircle2 className="w-4 h-4 text-rose-600 shrink-0" />
                <p className="text-rose-800">
                  {lang === 'am'
                    ? `ቅሬታ #${submittedId} ተቀብሏል — Front Desk በቅርቡ ምላሽ ይሰጥዎታል።`
                    : `Complaint #${submittedId} received — Front Desk will contact you shortly.`}
                </p>
                <button onClick={() => setSubmittedId(null)} className="ml-auto text-rose-400 hover:text-rose-600 cursor-pointer">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                { id: 'towels',    name: 'Fresh Towels',         am: 'ፎጣ ይምጣልኝ',      icon: <Sparkles className="w-5 h-5" /> },
                { id: 'cleaning',  name: 'Clean Room Now',       am: 'ክፍሌን እጠቡ',       icon: <BedDouble className="w-5 h-5" /> },
                { id: 'water',     name: 'Bottled Water',        am: 'የታሸገ ውሃ',        icon: <Coffee className="w-5 h-5" /> },
                { id: 'laundry',   name: 'Laundry Pick-up',      am: 'የልብስ ማጠቢያ',     icon: <Sparkles className="w-5 h-5" /> },
                { id: 'wakeup',    name: 'Wake-up Call (06:30)', am: 'ማንቂያ ጥሪ',       icon: <Clock className="w-5 h-5" /> },
                { id: 'reception', name: 'Call Reception',       am: 'ሪሴፕሽን ጥራ',      icon: <PhoneCall className="w-5 h-5" /> },
              ].map((btn) => (
                <button key={btn.id} type="button"
                  onClick={() => triggerService(btn.id, lang === 'am' ? btn.am : btn.name)}
                  className={`flex flex-col items-center justify-center p-4 rounded-xl border transition duration-150 text-center space-y-2 cursor-pointer
                    ${activeRequest === (lang === 'am' ? btn.am : btn.name) || requestedServices.has(btn.id)
                      ? 'bg-[#183B36] text-[#D4AF37] border-[#183B36]'
                      : 'border-[#E5DDD5] bg-[#F7F4EE] hover:bg-[#183B36] hover:text-[#D4AF37] text-[#183B36]'}`}>
                  <div className={`p-2 rounded-full shadow-xs ${
                    activeRequest === (lang === 'am' ? btn.am : btn.name) || requestedServices.has(btn.id)
                      ? 'bg-[#122e2a] text-[#D4AF37]'
                      : 'bg-white text-[#183B36] group-hover:bg-[#122e2a]'}`}>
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

          {/* ── Dining + Amenities ── */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-[#E5DDD5] rounded-2xl p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-[#F0EBE1] pb-3">
                <h3 className="font-bold text-[#183B36] flex items-center gap-2">
                  <Utensils className="w-5 h-5 text-orange-600" />
                  {lang === 'am' ? 'የክፍል ምግብ' : 'In-Room Dining Specials'}
                </h3>
                <span className="text-xs text-emerald-700 font-bold">Kitchen Open 24/7</span>
              </div>
              <div className="space-y-3 text-sm">
                {[
                  { dish: 'Traditional Doro Wat with Injera',          price: 'ETB 650',   time: '20-25 min', badge: 'Chef Special' },
                  { dish: 'Golden Prime Ribeye Steak with Herb Butter', price: 'ETB 1,150', time: '30 min',    badge: 'Popular' },
                  { dish: 'Ethiopian Highland Coffee Pot & Pastries',   price: 'ETB 250',   time: '10 min',    badge: 'Express' },
                ].map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 rounded-xl bg-[#F7F4EE] border border-[#E5DDD5]">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-bold text-[#183B36] text-xs">{item.dish}</p>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-orange-100 text-orange-800 font-bold">{item.badge}</span>
                      </div>
                      <p className="text-[11px] text-[#8B7355]">{item.time}</p>
                    </div>
                    <div className="text-right shrink-0 ml-3">
                      <p className="font-bold text-[#183B36] font-mono text-xs">{item.price}</p>
                      <button type="button" onClick={() => triggerService('dining', `Order: ${item.dish}`)}
                        className="mt-1 text-[11px] px-2.5 py-1 bg-[#183B36] text-[#D4AF37] font-bold rounded-lg hover:bg-[#122e2a] cursor-pointer">
                        {lang === 'am' ? 'እዘዝ' : 'Order'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-[#E5DDD5] rounded-2xl p-6 shadow-xs space-y-4">
              <h3 className="font-bold text-[#183B36] flex items-center gap-2 border-b border-[#F0EBE1] pb-3">
                <Sparkles className="w-5 h-5 text-[#D4AF37]" />
                {lang === 'am' ? 'የሆቴል መገልገያዎች' : 'Hotel Amenities & Hours'}
              </h3>
              <div className="space-y-3 text-xs">
                {[
                  { name: 'Skyview Rooftop Lounge & Cocktail Bar', hours: '04:00 PM – 01:00 AM', location: '7th Floor' },
                  { name: 'Heated Indoor Swimming Pool & Sauna',    hours: '06:00 AM – 10:00 PM', location: 'Ground Floor West' },
                  { name: 'Executive Fitness & Wellness Center',    hours: 'Open 24 Hours',        location: 'Basement Level 1' },
                  { name: 'Main Dining Restaurant (Breakfast)',     hours: '06:30 AM – 10:30 AM', location: 'Lobby Level' },
                ].map((a, idx) => (
                  <div key={idx} className="flex justify-between items-center p-2.5 rounded-xl border border-[#F0EBE1] hover:bg-[#F7F4EE]">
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

      {/* ════════════════════════════════════════════════════════
          MODAL: FILE A COMPLAINT
      ════════════════════════════════════════════════════════ */}
      {showComplaintModal && (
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
                    <p className="text-xs text-rose-200 mt-0.5">Room {reservation.room_number} · {user?.full_name}</p>
                  )}
                </div>
              </div>
              <button onClick={() => setShowComplaintModal(false)}
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitComplaint} className="p-6 space-y-4">
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800">
                {lang === 'am'
                  ? 'ቅሬታዎ ወዲያውኑ ወደ Front Desk ይላካል። ሠራተኛ በ30 ደቂቃ ምላሽ ይሰጥዎታል።'
                  : 'Your complaint is sent immediately to the Front Desk. Staff will respond within 30 minutes.'}
              </div>

              {/* Category */}
              <div>
                <label className="text-xs font-bold text-[#183B36] block mb-1">
                  {lang === 'am' ? 'ቅሬታ ምድብ *' : 'Category *'}
                </label>
                <div className="relative">
                  <select required value={cCategory} onChange={e => setCCategory(e.target.value)}
                    className="w-full p-2.5 pr-8 border border-[#E5DDD5] rounded-xl text-xs bg-[#F7F4EE] focus:outline-none focus:ring-2 focus:ring-rose-500 appearance-none">
                    {COMPLAINT_CATEGORIES.map(c => (
                      <option key={c.value} value={c.value}>{lang === 'am' ? c.label_am : c.value}</option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                </div>
              </div>

              {/* Priority */}
              <div>
                <label className="text-xs font-bold text-[#183B36] block mb-2">
                  {lang === 'am' ? 'አስቸኳይነት' : 'Priority'}
                </label>
                <div className="flex gap-2 flex-wrap">
                  {PRIORITIES.map(p => (
                    <button key={p.value} type="button" onClick={() => setCPriority(p.value)}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-bold border transition cursor-pointer ${
                        cPriority === p.value ? 'ring-2 ring-offset-1 ring-rose-500 ' + p.color : p.color + ' opacity-70 hover:opacity-100'
                      }`}>
                      {lang === 'am' ? p.am : p.value}
                    </button>
                  ))}
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="text-xs font-bold text-[#183B36] block mb-1">
                  {lang === 'am' ? 'ቅሬታ ዝርዝር *' : 'Description *'}
                </label>
                <textarea required value={cDescription} onChange={e => setCDescription(e.target.value)}
                  rows={4} maxLength={800}
                  placeholder={lang === 'am' ? 'ቅሬታዎን በዝርዝር ይግለፁ...' : 'Describe the issue in detail so we can resolve it quickly...'}
                  className="w-full p-3 border border-[#E5DDD5] rounded-xl text-xs bg-[#F7F4EE] focus:outline-none focus:ring-2 focus:ring-rose-500 resize-none" />
                <p className="text-[10px] text-gray-400 text-right mt-0.5">{cDescription.length}/800</p>
              </div>

              <div className="flex gap-2 pt-1">
                <button type="button" onClick={() => setShowComplaintModal(false)}
                  className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-xs cursor-pointer">
                  {lang === 'am' ? 'ሰርዝ' : 'Cancel'}
                </button>
                <button type="submit" disabled={submitting}
                  className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs shadow-md disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer">
                  {submitting
                    ? <><RefreshCw className="w-4 h-4 animate-spin" />{lang === 'am' ? 'እየተላከ...' : 'Submitting...'}</>
                    : <><Send className="w-4 h-4" />{lang === 'am' ? 'ቅሬታ ላክ' : 'Submit Complaint'}</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Review & Rating Modal */}
      <CustomerReviewModal
        isOpen={showReviewModal}
        onClose={() => setShowReviewModal(false)}
        initialCategory="Room"
        initialRoomNumber={reservation?.room_number ? String(reservation.room_number) : ''}
      />
    </RoleDashboardShell>
  );
}
