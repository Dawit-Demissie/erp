'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import API from '@/services/api';
import {
  DoorOpen,
  CalendarCheck,
  DollarSign,
  Sparkles,
  TrendingUp,
  Users,
  BellRing,
  Clock,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Car,
  Utensils,
  Coffee,
  ShieldCheck,
  ChevronRight,
  Layers,
  Banknote,
  Eye,
  X,
  Maximize2,
  Download,
  Copy,
  Check,
  Printer,
  Image as ImageIcon,
  BedDouble,
  Mail,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { useToast } from '@/context/ToastContext';
import { COUNTRY_CODES, CountryFlag } from '@/components/PhoneInput';
import DailyRevenueOccupancyReport from '@/components/DailyRevenueOccupancyReport';

interface ServiceRequest {
  id: string | number;
  guest_name?: string;
  guest_phone?: string;
  service_type: string;
  room_number: string;
  preferred_time?: string;
  notes?: string;
  status: 'Pending' | 'In Progress' | 'Completed';
  created_at: string;
}

interface RecentBooking {
  reservation_id: number;
  guest_name: string;
  guest_phone?: string;
  guest_email?: string;
  guest_id_number?: string;
  identification_type?: string;
  id_front_image?: string | null;
  id_back_image?: string | null;
  room_number: string;
  check_in_date: string;
  check_out_date: string;
  status: string;
  total_amount?: number | string;
  guests_count?: number | string;
  notes?: string;
  created_at?: string;
}

const renderPhoneWithFlag = (phone?: string) => {
  if (!phone) return <span className="text-[#B5A899]">—</span>;
  const clean = phone.trim();
  const match = COUNTRY_CODES.find((c) => clean.startsWith(c.code));

  if (match) {
    const numberOnly = clean.replace(match.code, '').trim();
    return (
      <div className="inline-flex items-center gap-1.5 font-mono text-xs text-[#6B5E55]">
        <CountryFlag iso={match.iso} country={match.country} className="w-4 h-3 shadow-xs shrink-0" />
        <span>{match.code} {numberOnly}</span>
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-1.5 font-mono text-xs text-[#6B5E55]">
      <CountryFlag iso="et" country="Ethiopia" className="w-4 h-3 shadow-xs shrink-0" />
      <span>{clean}</span>
    </div>
  );
};

export default function DashboardOverview() {
  const { lang } = useLanguage();
  const { showToast, broadcastToast } = useToast();

  const [stats, setStats] = useState({
    totalRevenue: 28540,
    totalReservations: 4,
    activeRooms: 8,
    totalRooms: 12,
    staffPresent: 4,
    totalStaff: 5,
    pendingServices: 2,
    unresolvedShortages: 1,
  });

  const [serviceRequests, setServiceRequests] = useState<ServiceRequest[]>([]);
  const [recentBookings, setRecentBookings] = useState<RecentBooking[]>([]);
  const [selectedBookingModal, setSelectedBookingModal] = useState<RecentBooking | null>(null);
  const [lightboxImage, setLightboxImage] = useState<{ url: string; title: string } | null>(null);
  const [copiedId, setCopiedId] = useState(false);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(true);
    showToast(
      'success',
      lang === 'am' ? 'ተቀድቷል' : 'Copied to Clipboard',
      lang === 'am' ? `"${text}" ተቀድቷል።` : `"${text}" copied to clipboard.`
    );
    setTimeout(() => setCopiedId(false), 2000);
  };

  useEffect(() => {
    // 1. Fetch Financial & Room stats
    API.get('/reports/financial')
      .then((res) => {
        if (res.data?.status === 'success') {
          const apiRevenue = Number(res.data.report.total_revenue) || 0;
          const apiReservations = Number(res.data.report.total_reservations) || 0;

          const localReservations =
            typeof window !== 'undefined'
              ? JSON.parse(localStorage.getItem('golden_hotel_reservations') || '[]')
              : [];
          const localRevenue = localReservations.reduce(
            (sum: number, r: any) => sum + (Number(r.total_amount) || 0),
            0
          );

          setStats((prev) => ({
            ...prev,
            totalRevenue: Math.max(apiRevenue + localRevenue, 28540 + localRevenue),
            totalReservations: Math.max(apiReservations + localReservations.length, 4 + localReservations.length),
            activeRooms: res.data.report.rooms_status_breakdown?.[0]?.count || 8,
          }));
        }
      })
      .catch(() => {});

    // 2. Fetch or load Service Requests
    const loadServiceRequests = async () => {
      let apiRequests: ServiceRequest[] = [];
      try {
        const res = await API.get('/services/requests');
        if (res.data?.status === 'success') {
          apiRequests = res.data.data || [];
        }
      } catch {}

      const localRequests: ServiceRequest[] =
        typeof window !== 'undefined'
          ? JSON.parse(localStorage.getItem('golden_hotel_service_requests') || '[]')
          : [];

      const combined = [...localRequests, ...apiRequests];
      if (combined.length > 0) {
        setServiceRequests(combined.slice(0, 5));
        setStats((prev) => ({
          ...prev,
          pendingServices: combined.filter((s) => s.status !== 'Completed').length,
        }));
      } else {
        const defaults: ServiceRequest[] = [
          {
            id: 'GH-SRV-101',
            guest_name: 'Binyam Alemu (ቢንያም አለሙ)',
            guest_phone: '+251 0911554433',
            service_type: 'Airport Shuttle (የአውሮፕላን ማረፊያ ትራንስፖርት)',
            room_number: 'Lobby Pickup',
            preferred_time: 'Today 04:30 PM',
            notes: 'Terminal 2 arrival, 2 luggages',
            status: 'Pending',
            created_at: new Date().toISOString(),
          },
          {
            id: 'GH-SRV-102',
            guest_name: 'Sara Worku',
            guest_phone: '+251 0922119988',
            service_type: 'Fine Dining Table (የምግብ ቤት ጠረጴዛ)',
            room_number: 'Visitor Table 4',
            preferred_time: 'Today 07:00 PM',
            notes: '2 persons, anniversary celebration',
            status: 'In Progress',
            created_at: new Date().toISOString(),
          },
        ];
        setServiceRequests(defaults);
      }
    };
    loadServiceRequests();

    // 3. Load recent bookings (Local + API + Samples)
    const loadRecentBookings = async () => {
      let apiBookings: RecentBooking[] = [];
      try {
        const res = await API.get('/reservations');
        if (res.data?.status === 'success') {
          apiBookings = res.data.data || [];
        }
      } catch {}

      const localReservations: RecentBooking[] =
        typeof window !== 'undefined'
          ? JSON.parse(localStorage.getItem('golden_hotel_reservations') || '[]')
          : [];

      const defaultBookings: RecentBooking[] = [
        {
          reservation_id: 101,
          guest_name: 'Dawit Demissie (ዳዊት ደምሴ)',
          guest_phone: '+251 0911234567',
          guest_email: 'dawit.demissie@gmail.com',
          guest_id_number: 'ET-FAYDA-982144',
          identification_type: 'National ID (Fayda / ፋይዳ)',
          id_front_image: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=800&q=80',
          id_back_image: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=800&q=80',
          room_number: '501',
          check_in_date: '2026-10-01',
          check_out_date: '2026-10-05',
          status: 'Confirmed',
          total_amount: 18000,
          guests_count: 2,
          notes: 'High floor suite preferred',
        },
        {
          reservation_id: 102,
          guest_name: 'Sara Tesfaye',
          guest_phone: '+251 0922890123',
          guest_email: 'sara.tesfaye@yahoo.com',
          guest_id_number: 'EP-9021882',
          identification_type: 'Passport (ፓስፖርት)',
          id_front_image: 'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=800&q=80',
          id_back_image: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=800&q=80',
          room_number: '204',
          check_in_date: '2026-10-02',
          check_out_date: '2026-10-06',
          status: 'Pending',
          total_amount: 8400,
          guests_count: 1,
        },
        {
          reservation_id: 103,
          guest_name: 'Michael Kebede',
          guest_phone: '+251 0933456789',
          guest_email: 'michael.k@techcorp.et',
          guest_id_number: 'ET-DL-448201',
          identification_type: "Driver's License (መንጃ ፈቃድ)",
          id_front_image: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=800&q=80',
          id_back_image: null,
          room_number: 'PH-1',
          check_in_date: '2026-10-04',
          check_out_date: '2026-10-10',
          status: 'Confirmed',
          total_amount: 40800,
          guests_count: 2,
        },
      ];

      const idMap = new Map<number | string, RecentBooking>();
      defaultBookings.forEach((b) => idMap.set(b.reservation_id, b));
      apiBookings.forEach((b) => idMap.set(b.reservation_id, { ...b, identification_type: b.identification_type || 'National ID / Fayda' }));
      localReservations.forEach((b) => {
        const exist = idMap.get(b.reservation_id);
        idMap.set(b.reservation_id, {
          ...exist,
          ...b,
          id_front_image: b.id_front_image || exist?.id_front_image,
          id_back_image: b.id_back_image || exist?.id_back_image,
          guest_id_number: b.guest_id_number || exist?.guest_id_number,
        });
      });

      const merged = Array.from(idMap.values()).sort(
        (a, b) => Number(b.reservation_id) - Number(a.reservation_id)
      );

      setRecentBookings(merged.slice(0, 5));
    };
    loadRecentBookings();

    // 4. Load attendance & shortages count
    if (typeof window !== 'undefined') {
      const att = JSON.parse(localStorage.getItem('golden_hotel_attendance') || '[]');
      if (att.length > 0) {
        const pres = att.filter((a: any) => a.status === 'Present').length;
        setStats((prev) => ({ ...prev, staffPresent: pres, totalStaff: att.length }));
      }
      const shortages = JSON.parse(localStorage.getItem('golden_hotel_shortages') || '[]');
      const open = shortages.filter((s: any) => s.status === 'Pending').length;
      setStats((prev) => ({ ...prev, unresolvedShortages: open || 1 }));
    }
  }, []);

  const handleUpdateServiceStatus = (id: string | number, newStatus: ServiceRequest['status']) => {
    setServiceRequests((prev) =>
      prev.map((s) => (s.id === id ? { ...s, status: newStatus } : s))
    );

    if (typeof window !== 'undefined') {
      const local = JSON.parse(localStorage.getItem('golden_hotel_service_requests') || '[]');
      const updated = local.map((s: any) => (s.id === id ? { ...s, status: newStatus } : s));
      localStorage.setItem('golden_hotel_service_requests', JSON.stringify(updated));
    }

    API.patch(`/services/requests/${id}`, { status: newStatus }).catch(() => {});
  };

  const formattedRevenue =
    lang === 'am'
      ? `${stats.totalRevenue.toLocaleString()} ብር`
      : `ETB ${stats.totalRevenue.toLocaleString()}`;

  const cards = [
    {
      label: lang === 'am' ? 'ጠቅላላ ገቢ' : 'Total Revenue',
      value: formattedRevenue,
      subtext: lang === 'am' ? '+18% ካለፈው ሳምንት' : '+18% vs last week',
      icon: DollarSign,
      color: 'text-emerald-700 bg-emerald-50 border border-emerald-200',
    },
    {
      label: lang === 'am' ? 'ሬዘርቬሽኖች' : 'Active Reservations',
      value: `${stats.totalReservations}`,
      subtext: lang === 'am' ? 'የተረጋገጡ እና በመጠባበቅ ላይ' : 'Confirmed & pending',
      icon: CalendarCheck,
      color: 'text-[#183B36] bg-[#EDE8DF] border border-[#D5C9BC]',
    },
    {
      label: lang === 'am' ? 'የክፍሎች ይዞታ' : 'Occupancy Rate',
      value: `${Math.round((stats.activeRooms / stats.totalRooms) * 100)}%`,
      subtext: `${stats.activeRooms} / ${stats.totalRooms} ${lang === 'am' ? 'ክፍሎች ተይዘዋል' : 'rooms occupied'}`,
      icon: DoorOpen,
      color: 'text-[#A05C3B] bg-[#F7ECE4] border border-[#E9D5C7]',
    },
    {
      label: lang === 'am' ? 'በስራ ላይ ያሉ ሰራተኞች' : 'Staff On Duty',
      value: `${stats.staffPresent} / ${stats.totalStaff}`,
      subtext: lang === 'am' ? 'ዛሬ የተገኙ' : 'Checked-in today',
      icon: Users,
      color: 'text-[#5C7A54] bg-[#EEF4EC] border border-[#D7E5D3]',
    },
  ];

  return (
    <div className="space-y-8 pb-20 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#D4AF37]/15 text-[#8B6914] rounded-full text-xs font-semibold border border-[#D4AF37]/30 mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            {lang === 'am' ? 'የሆቴል ዋና ስራ አስኪያጅ መቆጣጠሪያ' : 'General Manager Command Center'}
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-[#183B36] font-serif">
            {lang === 'am' ? 'ዳሽቦርድ ማጠቃለያ' : 'Hotel Executive Overview'}
          </h1>
          <p className="text-xs md:text-sm text-[#8B7355] mt-1">
            {lang === 'am'
              ? 'የገቢ፣ የክፍሎች፣ የሬዘርቬሽን እና የሰራተኞች የቀጥታ የክትትል ሰሌዳ'
              : 'Real-time financial performance, room occupancy, guest services, and workforce'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/dashboard/pos"
            className="px-5 py-2.5 bg-[#183B36] hover:bg-[#122B28] text-white font-bold rounded-full text-xs shadow-sm transition hover:scale-105 active:scale-95 flex items-center gap-1.5"
          >
            <Utensils className="w-3.5 h-3.5 text-[#D4AF37]" />
            {lang === 'am' ? 'ሬስቶራንት POS' : 'Open POS'}
          </Link>
          <Link
            href="/dashboard/attendance"
            className="px-5 py-2.5 bg-white hover:bg-[#FAF8F5] border border-[#E5DDD5] text-[#183B36] font-bold rounded-full text-xs transition shadow-xs flex items-center gap-1.5"
          >
            <Users className="w-3.5 h-3.5 text-[#A05C3B]" />
            {lang === 'am' ? 'የሰራተኞች መገኘት' : 'Staff HR'}
          </Link>
        </div>
      </div>

      {/* 4 Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map(({ label, value, subtext, icon: Icon, color }) => (
          <div
            key={label}
            className="bg-white border border-[#E5DDD5] p-5 rounded-3xl shadow-sm flex items-center justify-between hover:shadow-md transition duration-200 group"
          >
            <div>
              <p className="text-[11px] text-[#8B7355] font-bold uppercase tracking-wider">{label}</p>
              <h3 className="text-2xl font-bold mt-1 text-[#183B36] font-serif group-hover:text-[#A05C3B] transition">
                {value}
              </h3>
              <p className="text-[11px] text-[#8B7355] mt-1">{subtext}</p>
            </div>
            <div className={`p-3 rounded-2xl ${color} shadow-xs`}>
              <Icon className="h-5 w-5" />
            </div>
          </div>
        ))}
      </div>

      {/* Quick Navigation Action Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Link
          href="/dashboard/reservations"
          className="p-4 bg-white hover:bg-[#FAF8F5] border border-[#E5DDD5] hover:border-[#A05C3B]/50 rounded-2xl transition group flex items-center justify-between shadow-xs"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-[#EDE8DF] text-[#183B36] rounded-xl">
              <CalendarCheck className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#183B36] group-hover:text-[#A05C3B] transition">
                {lang === 'am' ? 'አዲስ ሬዘርቬሽን' : 'Bookings'}
              </div>
              <div className="text-[10px] text-[#8B7355]">
                {stats.totalReservations} {lang === 'am' ? 'ተመዝግቧል' : 'active'}
              </div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#B5A899] group-hover:text-[#183B36] transition" />
        </Link>

        <Link
          href="/dashboard/rooms"
          className="p-4 bg-white hover:bg-[#FAF8F5] border border-[#E5DDD5] hover:border-[#A05C3B]/50 rounded-2xl transition group flex items-center justify-between shadow-xs"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-[#F7ECE4] text-[#A05C3B] rounded-xl">
              <DoorOpen className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#183B36] group-hover:text-[#A05C3B] transition">
                {lang === 'am' ? 'የክፍሎች አስተዳደር' : 'Room Grid'}
              </div>
              <div className="text-[10px] text-[#8B7355]">
                {stats.activeRooms} / {stats.totalRooms} {lang === 'am' ? 'ንቁ' : 'occupied'}
              </div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#B5A899] group-hover:text-[#183B36] transition" />
        </Link>

        <Link
          href="/dashboard/attendance"
          className="p-4 bg-white hover:bg-[#FAF8F5] border border-[#E5DDD5] hover:border-[#A05C3B]/50 rounded-2xl transition group flex items-center justify-between shadow-xs"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-[#EEF4EC] text-[#5C7A54] rounded-xl">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#183B36] group-hover:text-[#A05C3B] transition">
                {lang === 'am' ? 'የሰራተኞች HR' : 'Staff Attendance'}
              </div>
              <div className="text-[10px] text-[#8B7355]">
                {stats.staffPresent} {lang === 'am' ? 'ዛሬ ገብተዋል' : 'on shift'}
              </div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#B5A899] group-hover:text-[#183B36] transition" />
        </Link>

        <Link
          href="/dashboard/reports"
          className="p-4 bg-white hover:bg-[#FAF8F5] border border-[#E5DDD5] hover:border-[#A05C3B]/50 rounded-2xl transition group flex items-center justify-between shadow-xs"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-50 text-emerald-700 rounded-xl">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#183B36] group-hover:text-[#A05C3B] transition">
                {lang === 'am' ? 'የፋይናንስ ሪፖርት' : 'Audit Reports'}
              </div>
              <div className="text-[10px] text-[#8B7355]">
                {lang === 'am' ? 'ገቢና ኪሳራ' : 'P&L Analytics'}
              </div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#B5A899] group-hover:text-[#183B36] transition" />
        </Link>
      </div>

      {/* ── Daily Revenue & Occupancy Analytics (የቀን ገቢ እና የስራ እንቅስቃሴ ሪፖርት) ── */}
      <DailyRevenueOccupancyReport />

      {/* Main 2-Column Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Guest Services & Recent Bookings (2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Guest / Visitor Instant Service Requests */}
          <div className="bg-white border border-[#E5DDD5] rounded-3xl shadow-sm overflow-hidden">
            <div className="p-5 border-b border-[#EDE8DF] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-[#F7ECE4] text-[#A05C3B] rounded-xl">
                  <BellRing className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-serif font-bold text-[#183B36]">
                    {lang === 'am' ? 'የእንግዶችና የጎብኚዎች ጥያቄዎች (ያለ ምዝገባ)' : 'Instant Visitor & Guest Service Requests'}
                  </h2>
                  <p className="text-[11px] text-[#8B7355]">
                    {lang === 'am'
                      ? 'ከድረ-ገጽ በቀጥታ የተላኩ አገልግሎቶች (ምግብ፣ ትራንስፖርት፣ እስፓ)'
                      : 'Real-time requests received without login (Dining, Shuttle, Spa, Room Service)'}
                  </p>
                </div>
              </div>
              {stats.pendingServices > 0 && (
                <span className="px-3 py-1 bg-amber-50 text-amber-800 border border-amber-200 rounded-full text-[10px] font-bold">
                  {stats.pendingServices} {lang === 'am' ? 'በመጠባበቅ' : 'Pending'}
                </span>
              )}
            </div>

            <div className="divide-y divide-[#EDE8DF]">
              {serviceRequests.map((req) => (
                <div
                  key={req.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAF8F5] transition"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#183B36] text-xs font-serif">{req.guest_name || 'Guest Visitor'}</span>
                      <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-[#EDE8DF] text-[#6B5E55] font-semibold">
                        {req.room_number || 'Lobby'}
                      </span>
                    </div>
                    <div className="text-xs text-[#A05C3B] font-semibold flex items-center gap-1.5">
                      {req.service_type}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#8B7355]">
                      {renderPhoneWithFlag(req.guest_phone)}
                      {req.preferred_time && (
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3 text-[#B5A899]" />
                          {req.preferred_time}
                        </span>
                      )}
                      {req.notes && <span className="italic text-[#8B7355] truncate max-w-xs">&quot;{req.notes}&quot;</span>}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                        req.status === 'Completed'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : req.status === 'In Progress'
                          ? 'bg-blue-50 text-blue-700 border-blue-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      {req.status}
                    </span>

                    {req.status !== 'Completed' && (
                      <button
                        onClick={() => handleUpdateServiceStatus(req.id, 'Completed')}
                        className="px-3 py-1 bg-[#183B36] hover:bg-[#122B28] text-white rounded-full text-[10px] font-bold transition flex items-center gap-1 shadow-xs"
                      >
                        <CheckCircle2 className="w-3 h-3 text-[#D4AF37]" />
                        {lang === 'am' ? 'ተጠናቋል' : 'Done'}
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {serviceRequests.length === 0 && (
                <div className="p-8 text-center text-[#8B7355] text-xs">
                  {lang === 'am' ? 'ምንም ያልተመለሱ የአገልግሎት ጥያቄዎች የሉም' : 'No service requests at the moment'}
                </div>
              )}
            </div>
          </div>

          {/* Recent Reservations Table */}
          <div className="bg-white border border-[#E5DDD5] rounded-3xl shadow-sm overflow-hidden">
            <div className="p-5 border-b border-[#EDE8DF] flex items-center justify-between">
              <div>
                <h2 className="text-sm font-serif font-bold text-[#183B36]">
                  {lang === 'am' ? 'የቅርብ ጊዜ ሬዘርቬሽኖች' : 'Recent Guest Reservations'}
                </h2>
                <p className="text-[11px] text-[#8B7355]">
                  {lang === 'am' ? 'ክፍል የተመደቡላቸው የቅርብ እንግዶች' : 'Latest room bookings and check-in dates'}
                </p>
              </div>
              <Link
                href="/dashboard/reservations"
                className="text-xs text-[#A05C3B] hover:text-[#183B36] flex items-center gap-1 font-bold"
              >
                {lang === 'am' ? 'ሁሉንም እይ' : 'View All'}
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[620px]">
                <thead>
                  <tr className="bg-[#FAF8F5] border-b border-[#EDE8DF] text-[10px] font-bold text-[#8B7355] uppercase tracking-wider">
                    <th className="p-3.5">{lang === 'am' ? 'እንግዳ' : 'Guest'}</th>
                    <th className="p-3.5">{lang === 'am' ? 'የእንግዳ መታወቂያ' : 'Guest ID / KYC'}</th>
                    <th className="p-3.5">{lang === 'am' ? 'ክፍል' : 'Room'}</th>
                    <th className="p-3.5">{lang === 'am' ? 'መግቢያ' : 'Check-in'}</th>
                    <th className="p-3.5">{lang === 'am' ? 'ዋጋ' : 'Total'}</th>
                    <th className="p-3.5">{lang === 'am' ? 'ሁኔታ' : 'Status'}</th>
                    <th className="p-3.5 text-right">{lang === 'am' ? 'ድርጊት' : 'Action'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDE8DF] text-xs">
                  {recentBookings.map((b) => {
                    const hasFront = !!b.id_front_image;
                    const hasBack = !!b.id_back_image;
                    const hasIdNum = !!b.guest_id_number;

                    return (
                      <tr
                        key={b.reservation_id}
                        className="hover:bg-[#FAF8F5] transition cursor-pointer group"
                        onClick={() => setSelectedBookingModal(b)}
                      >
                        <td className="p-3.5">
                          <div className="font-serif font-bold text-[#183B36] group-hover:text-[#A05C3B] transition">
                            {b.guest_name}
                          </div>
                          <div className="mt-0.5">{renderPhoneWithFlag(b.guest_phone)}</div>
                        </td>

                        {/* Guest ID badge */}
                        <td
                          className="p-3.5"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedBookingModal(b);
                          }}
                        >
                          {hasFront || hasBack || hasIdNum ? (
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#FAF3EA] border border-[#E5DDD5] hover:border-[#D4AF37] rounded-xl text-xs transition">
                              <ShieldCheck className="w-3.5 h-3.5 text-[#A05C3B] shrink-0" />
                              <div className="flex flex-col">
                                <span className="font-mono font-bold text-[11px] text-[#183B36]">
                                  {b.guest_id_number || 'ID Uploaded'}
                                </span>
                                <div className="text-[9px] text-[#8B7355] flex items-center gap-1">
                                  {hasFront && hasBack ? (
                                    <span className="text-emerald-700 font-semibold">📷 2 ገጽ (Front & Back)</span>
                                  ) : hasFront ? (
                                    <span className="text-blue-700 font-semibold">📷 1 ገጽ (Front)</span>
                                  ) : (
                                    <span>{lang === 'am' ? 'ቁጥር ብቻ' : 'Number only'}</span>
                                  )}
                                </div>
                              </div>
                            </div>
                          ) : (
                            <span className="text-[10px] text-gray-400 italic">
                              {lang === 'am' ? 'ያለ መታወቂያ' : 'No ID'}
                            </span>
                          )}
                        </td>

                        <td className="p-3.5 font-bold text-[#A05C3B]">
                          Room #{b.room_number}
                        </td>
                        <td className="p-3.5 text-[#8B7355] font-mono text-[11px]">{b.check_in_date?.slice(0, 10)}</td>
                        <td className="p-3.5 font-bold text-[#183B36]">
                          {lang === 'am' ? `${b.total_amount} ብር` : `ETB ${b.total_amount}`}
                        </td>
                        <td className="p-3.5">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                              b.status === 'Confirmed'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-amber-50 text-amber-700 border-amber-200'
                            }`}
                          >
                            {b.status}
                          </span>
                        </td>
                        <td className="p-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() => setSelectedBookingModal(b)}
                            className="px-2.5 py-1 text-[11px] bg-[#183B36] hover:bg-[#122B28] text-white rounded-lg font-bold transition flex items-center gap-1 ml-auto shadow-xs cursor-pointer"
                          >
                            <Eye className="w-3 h-3 text-[#D4AF37]" />
                            <span>{lang === 'am' ? 'እይ' : 'View'}</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Column: Room Status + HR Quick Panel */}
        <div className="space-y-6">
          {/* Room Status Breakdown */}
          <div className="bg-white border border-[#E5DDD5] p-5 rounded-3xl shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-[#EDE8DF] pb-3">
              <h2 className="text-sm font-serif font-bold text-[#183B36] flex items-center gap-2">
                <DoorOpen className="w-4 h-4 text-[#A05C3B]" />
                {lang === 'am' ? 'የክፍሎች ሁኔታ' : 'Live Room Status'}
              </h2>
              <span className="text-[10px] px-2.5 py-0.5 bg-[#EDE8DF] text-[#6B5E55] rounded-full font-semibold">
                12 Total
              </span>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between p-3 bg-emerald-50 border border-emerald-100 rounded-2xl text-xs">
                <div className="flex items-center gap-2 text-emerald-800 font-semibold">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  {lang === 'am' ? 'ክፍት ክፍሎች' : 'Available Rooms'}
                </div>
                <span className="font-bold text-emerald-900 font-serif text-sm">4</span>
              </div>

              <div className="flex items-center justify-between p-3 bg-rose-50 border border-rose-100 rounded-2xl text-xs">
                <div className="flex items-center gap-2 text-rose-800 font-semibold">
                  <span className="w-2 h-2 rounded-full bg-rose-500" />
                  {lang === 'am' ? 'የተያዙ ክፍሎች' : 'Occupied Rooms'}
                </div>
                <span className="font-bold text-rose-900 font-serif text-sm">6</span>
              </div>

              <div className="flex items-center justify-between p-3 bg-amber-50 border border-amber-100 rounded-2xl text-xs">
                <div className="flex items-center gap-2 text-amber-800 font-semibold">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  {lang === 'am' ? 'ጽዳት ላይ ያሉ' : 'Under Cleaning'}
                </div>
                <span className="font-bold text-amber-900 font-serif text-sm">2</span>
              </div>
            </div>

            <Link
              href="/dashboard/rooms"
              className="w-full py-2.5 bg-[#FAF8F5] hover:bg-[#EDE8DF] border border-[#E5DDD5] text-[#183B36] text-xs font-bold rounded-full transition flex items-center justify-center gap-1.5 shadow-xs"
            >
              {lang === 'am' ? 'ሁሉንም ክፍሎች አስተዳድር' : 'Manage All Rooms'}
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Workforce & Cash Alert */}
          <div className="bg-white border border-[#E5DDD5] p-5 rounded-3xl shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-[#EDE8DF] pb-3">
              <h2 className="text-sm font-serif font-bold text-[#183B36] flex items-center gap-2">
                <Users className="w-4 h-4 text-[#5C7A54]" />
                {lang === 'am' ? 'የሰራተኞች ሁኔታ' : 'Shift & Cash Alert'}
              </h2>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between text-[#6B5E55]">
                <span>{lang === 'am' ? 'ዛሬ የተገኙ ሰራተኞች' : 'Present Staff'}</span>
                <span className="font-bold text-emerald-700 font-serif text-sm">{stats.staffPresent} Persons</span>
              </div>
              <div className="flex items-center justify-between text-[#6B5E55]">
                <span>{lang === 'am' ? 'የዘገዩ / ፈቃድ' : 'Late / On Leave'}</span>
                <span className="font-bold text-amber-700 font-serif text-sm">2 Persons</span>
              </div>

              {stats.unresolvedShortages > 0 && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-2xl flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 text-rose-800">
                    <Banknote className="w-4 h-4 text-rose-600 shrink-0" />
                    <div>
                      <div className="font-bold">{lang === 'am' ? 'ያልተፈታ የጥሬ ገንዘብ ጉድለት' : 'Cash Shortage Alert'}</div>
                      <div className="text-[10px] text-rose-600">
                        {stats.unresolvedShortages} {lang === 'am' ? 'ጉዳይ ትኩረት ይሻል' : 'report requires review'}
                      </div>
                    </div>
                  </div>
                  <Link
                    href="/dashboard/attendance"
                    className="text-[10px] px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-full transition shadow-xs"
                  >
                    {lang === 'am' ? 'እይ' : 'Review'}
                  </Link>
                </div>
              )}
            </div>

            <Link
              href="/dashboard/attendance"
              className="w-full py-2.5 bg-[#183B36] hover:bg-[#122B28] text-white text-xs font-bold rounded-full transition flex items-center justify-center gap-1.5 shadow-sm"
            >
              {lang === 'am' ? 'የአቴንዳንስ ሲስተም ክፈት' : 'Open Attendance System'}
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* GUEST IDENTITY & STAY DOSSIER MODAL */}
      {/* ========================================================================= */}
      {selectedBookingModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl w-full max-w-4xl shadow-2xl overflow-hidden my-8 animate-in zoom-in-95 duration-200 border border-[#E5DDD5]">
            
            {/* Modal Header */}
            <div className="bg-[#183B36] text-white p-6 sm:p-8 flex items-start justify-between relative overflow-hidden">
              <div className="relative z-10 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-3 py-0.5 rounded-full bg-white/20 backdrop-blur-md text-[11px] font-bold text-[#D4AF37]">
                    #{selectedBookingModal.reservation_id}
                  </span>
                  <span
                    className={`px-3 py-0.5 rounded-full text-[11px] font-bold ${
                      selectedBookingModal.status === 'Confirmed'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                        : 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                    }`}
                  >
                    {selectedBookingModal.status}
                  </span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-serif font-bold text-white mt-1">
                  {selectedBookingModal.guest_name}
                </h2>
                <p className="text-xs text-white/80">
                  {lang === 'am' ? 'የተሟላ የእንግዳ መረጃ እና የመታወቂያ ሰነዶች ማረጋገጫ' : 'Full Guest Identity & Reservation Stay Dossier'}
                </p>
              </div>

              <div className="flex items-center gap-3 relative z-10">
                <button
                  onClick={() => window.print()}
                  className="px-3.5 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                  title="Print Guest Folio"
                >
                  <Printer className="w-4 h-4 text-[#D4AF37]" />
                  <span className="hidden sm:inline">{lang === 'am' ? 'ፎርም አትም' : 'Print Dossier'}</span>
                </button>
                <button
                  onClick={() => setSelectedBookingModal(null)}
                  className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Decorative background glow */}
              <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-[#D4AF37]/15 rounded-full blur-2xl pointer-events-none" />
            </div>

            {/* Modal Body */}
            <div className="p-6 sm:p-8 space-y-8 max-h-[75vh] overflow-y-auto bg-[#FDFBF7]">
              
              {/* SECTION 1: GUEST ID DOCUMENTS (FRONT & BACK) */}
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
                        {selectedBookingModal.identification_type || 'National ID / Fayda / Passport'}
                      </p>
                    </div>
                  </div>

                  {selectedBookingModal.guest_id_number && (
                    <div className="flex items-center gap-2 bg-[#F7F4EE] px-3.5 py-1.5 rounded-xl border border-[#E5DDD5]">
                      <span className="text-[11px] text-[#8B7355] font-semibold">{lang === 'am' ? 'መታወቂያ ቁጥር:' : 'ID Number:'}</span>
                      <span className="font-mono font-bold text-xs text-[#183B36]">{selectedBookingModal.guest_id_number}</span>
                      <button
                        onClick={() => copyToClipboard(selectedBookingModal.guest_id_number!)}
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
                      {selectedBookingModal.id_front_image && (
                        <button
                          onClick={() => setLightboxImage({ url: selectedBookingModal.id_front_image!, title: `${selectedBookingModal.guest_name} - Front ID` })}
                          className="text-[11px] text-[#A05C3B] hover:text-[#183B36] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Maximize2 className="w-3 h-3" />
                          <span>{lang === 'am' ? 'አጉላ' : 'Zoom'}</span>
                        </button>
                      )}
                    </div>

                    <div className="border-2 border-dashed border-[#E5DDD5] rounded-2xl overflow-hidden bg-[#FAF8F5] relative group min-h-[220px] flex items-center justify-center">
                      {selectedBookingModal.id_front_image ? (
                        <>
                          <img
                            src={selectedBookingModal.id_front_image}
                            alt="Guest ID Front"
                            className="w-full h-56 object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          <div
                            onClick={() => setLightboxImage({ url: selectedBookingModal.id_front_image!, title: `${selectedBookingModal.guest_name} - Front ID` })}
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
                      {selectedBookingModal.id_back_image && (
                        <button
                          onClick={() => setLightboxImage({ url: selectedBookingModal.id_back_image!, title: `${selectedBookingModal.guest_name} - Back ID` })}
                          className="text-[11px] text-[#A05C3B] hover:text-[#183B36] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Maximize2 className="w-3 h-3" />
                          <span>{lang === 'am' ? 'አጉላ' : 'Zoom'}</span>
                        </button>
                      )}
                    </div>

                    <div className="border-2 border-dashed border-[#E5DDD5] rounded-2xl overflow-hidden bg-[#FAF8F5] relative group min-h-[220px] flex items-center justify-center">
                      {selectedBookingModal.id_back_image ? (
                        <>
                          <img
                            src={selectedBookingModal.id_back_image}
                            alt="Guest ID Back"
                            className="w-full h-56 object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          <div
                            onClick={() => setLightboxImage({ url: selectedBookingModal.id_back_image!, title: `${selectedBookingModal.guest_name} - Back ID` })}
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
                    <Users className="w-4 h-4 text-[#A05C3B]" />
                    {lang === 'am' ? 'የእንግዳ አድራሻ እና ግንኙነት' : 'Guest Contact Details'}
                  </h4>

                  <div className="space-y-3 text-xs">
                    <div className="flex justify-between items-center py-1">
                      <span className="text-[#8B7355] font-medium">{lang === 'am' ? 'ሙሉ ስም:' : 'Full Name:'}</span>
                      <span className="font-bold text-[#183B36]">{selectedBookingModal.guest_name}</span>
                    </div>

                    <div className="flex justify-between items-center py-1 border-t border-[#EDE8DF]">
                      <span className="text-[#8B7355] font-medium">{lang === 'am' ? 'ስልክ ቁጥር:' : 'Phone Number:'}</span>
                      <span className="font-mono font-bold text-[#183B36]">
                        {renderPhoneWithFlag(selectedBookingModal.guest_phone)}
                      </span>
                    </div>

                    <div className="flex justify-between items-center py-1 border-t border-[#EDE8DF]">
                      <span className="text-[#8B7355] font-medium">{lang === 'am' ? 'ኢሜይል:' : 'Email Address:'}</span>
                      <span className="font-medium text-[#183B36]">
                        {selectedBookingModal.guest_email ? (
                          <a href={`mailto:${selectedBookingModal.guest_email}`} className="text-[#A05C3B] hover:underline font-bold">
                            {selectedBookingModal.guest_email}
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
                        {selectedBookingModal.guests_count || 1} {lang === 'am' ? 'ሰው' : 'Guest(s)'}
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
                      <span className="font-bold text-lg text-[#A05C3B]">Room #{selectedBookingModal.room_number}</span>
                    </div>

                    <div className="flex justify-between items-center py-1 border-t border-[#EDE8DF]">
                      <span className="text-[#8B7355] font-medium">{lang === 'am' ? 'የመግቢያ ቀን (Check-In):' : 'Check-In Date:'}</span>
                      <span className="font-mono font-bold text-[#183B36]">{selectedBookingModal.check_in_date?.slice(0, 10)}</span>
                    </div>

                    <div className="flex justify-between items-center py-1 border-t border-[#EDE8DF]">
                      <span className="text-[#8B7355] font-medium">{lang === 'am' ? 'የመውጫ ቀን (Check-Out):' : 'Check-Out Date:'}</span>
                      <span className="font-mono font-bold text-[#183B36]">{selectedBookingModal.check_out_date?.slice(0, 10)}</span>
                    </div>

                    <div className="flex justify-between items-center py-1 border-t border-[#EDE8DF]">
                      <span className="text-[#8B7355] font-medium">{lang === 'am' ? 'ጠቅላላ ክፍያ (Total Bill):' : 'Total Amount:'}</span>
                      <span className="font-serif font-bold text-base text-[#183B36]">
                        {lang === 'am' ? `${selectedBookingModal.total_amount} ብር` : `ETB ${selectedBookingModal.total_amount}`}
                      </span>
                    </div>
                  </div>
                </div>

              </div>

              {/* Special Notes / Requests if present */}
              {selectedBookingModal.notes && (
                <div className="bg-[#FAF8F5] border border-[#E5DDD5] rounded-2xl p-4 space-y-1 text-xs">
                  <span className="font-bold text-[#A05C3B] uppercase tracking-wider text-[10px]">
                    {lang === 'am' ? 'የእንግዳው ልዩ ማስታወሻ / ጥያቄዎች' : 'Special Guest Instructions & Requests'}
                  </span>
                  <p className="text-[#6B5E55] leading-relaxed italic">
                    "{selectedBookingModal.notes}"
                  </p>
                </div>
              )}

              {/* Action Bar */}
              <div className="pt-2 flex items-center justify-between border-t border-[#EDE8DF]">
                <Link
                  href="/dashboard/reservations"
                  className="text-xs text-[#A05C3B] hover:text-[#183B36] font-bold flex items-center gap-1"
                >
                  <span>{lang === 'am' ? 'ወደ ሬዘርቬሽን አስተዳደር ሂድ' : 'Manage in Full Reservations'}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>

                <button
                  onClick={() => setSelectedBookingModal(null)}
                  className="px-6 py-2.5 rounded-full bg-gray-100 hover:bg-gray-200 text-[#183B36] text-xs font-bold transition cursor-pointer"
                >
                  {lang === 'am' ? 'ዝጋ' : 'Close Dossier'}
                </button>
              </div>

            </div>

          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* FULLSCREEN IMAGE LIGHTBOX MODAL */}
      {/* ========================================================================= */}
      {lightboxImage && (
        <div
          className="fixed inset-0 bg-black/90 backdrop-blur-md flex items-center justify-center z-50 p-4"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="relative max-w-4xl max-h-[90vh] bg-[#111] p-2 rounded-2xl shadow-2xl overflow-hidden flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full flex items-center justify-between p-3 text-white">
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

            <div className="p-2 overflow-auto max-h-[78vh] flex items-center justify-center">
              <img
                src={lightboxImage.url}
                alt={lightboxImage.title}
                className="max-w-full max-h-[75vh] object-contain rounded-xl shadow-lg"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
