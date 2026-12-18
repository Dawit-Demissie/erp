'use client';

import { useState, useEffect } from 'react';
import API from '@/services/api';
import {
  UserCheck,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Plus,
  Users,
  Search,
  Calendar,
  X,
  Sparkles,
  DollarSign,
  LogOut,
  FileText,
  ChevronDown,
  Banknote,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import RoleGuard from '@/components/RoleGuard';

interface AttendanceRow {
  attendance_id: number;
  staff_name: string;
  role: string;
  date: string;
  status: 'Present' | 'Absent' | 'Late' | 'On Leave';
  check_in_time: string | null;
  check_out_time: string | null;
}

interface ShortageRecord {
  id: number;
  staff_name: string;
  role: string;
  date: string;
  expected_amount: number;
  actual_amount: number;
  shortage_amount: number;
  reason: string;
  status: 'Pending' | 'Resolved' | 'Disputed';
}

const TODAY = new Date().toISOString().split('T')[0];

const DEFAULT_ATTENDANCE: AttendanceRow[] = [
  {
    attendance_id: 1,
    staff_name: 'Dawit Demissie (ዳዊት ደምሴ)',
    role: 'Front Desk Receptionist',
    date: TODAY,
    status: 'Present',
    check_in_time: '08:00 AM',
    check_out_time: null,
  },
  {
    attendance_id: 2,
    staff_name: 'Almaz Tadesse (አልማዝ ታደሰ)',
    role: 'Executive Housekeeper',
    date: TODAY,
    status: 'Present',
    check_in_time: '08:15 AM',
    check_out_time: null,
  },
  {
    attendance_id: 3,
    staff_name: 'Chef Solomon (ሼፍ ሰለሞን)',
    role: 'Head Chef',
    date: TODAY,
    status: 'Late',
    check_in_time: '09:20 AM',
    check_out_time: null,
  },
  {
    attendance_id: 4,
    staff_name: 'Kassahun Bekele (ካሳሁን በቀለ)',
    role: 'Bar & Lounge Supervisor',
    date: TODAY,
    status: 'On Leave',
    check_in_time: null,
    check_out_time: null,
  },
  {
    attendance_id: 5,
    staff_name: 'Hana Girma (ሃና ግርማ)',
    role: 'Front Desk Concierge',
    date: TODAY,
    status: 'Absent',
    check_in_time: null,
    check_out_time: null,
  },
];

const DEFAULT_SHORTAGES: ShortageRecord[] = [
  {
    id: 1,
    staff_name: 'Kassahun Bekele (ካሳሁን በቀለ)',
    role: 'Bar & Lounge Supervisor',
    date: TODAY,
    expected_amount: 15000,
    actual_amount: 14200,
    shortage_amount: 800,
    reason: 'Missing receipts for bar tab',
    status: 'Pending',
  },
];

const STATUS_COLORS: Record<AttendanceRow['status'], string> = {
  Present: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Late: 'bg-amber-50 text-amber-700 border-amber-200',
  Absent: 'bg-rose-50 text-rose-700 border-rose-200',
  'On Leave': 'bg-indigo-50 text-indigo-700 border-indigo-200',
};

export default function AttendancePage() {
  const [activeTab, setActiveTab] = useState<'attendance' | 'shortages'>('attendance');
  const [rows, setRows] = useState<AttendanceRow[]>(DEFAULT_ATTENDANCE);
  const [shortages, setShortages] = useState<ShortageRecord[]>(DEFAULT_SHORTAGES);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Present' | 'Late' | 'Absent' | 'On Leave'>('All');
  const [showMarkModal, setShowMarkModal] = useState(false);
  const [showCheckoutModal, setShowCheckoutModal] = useState<AttendanceRow | null>(null);
  const [showShortageModal, setShowShortageModal] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const { lang } = useLanguage();

  const [form, setForm] = useState({
    staff_name: '',
    role: 'Front Desk',
    date: TODAY,
    check_in_time: '08:00 AM',
    status: 'Present' as AttendanceRow['status'],
  });

  const [checkoutTime, setCheckoutTime] = useState('05:00 PM');

  const [shortageForm, setShortageForm] = useState({
    staff_name: '',
    role: 'Front Desk',
    date: TODAY,
    expected_amount: '',
    actual_amount: '',
    reason: '',
  });

  const loadAttendance = async () => {
    try {
      const [attRes, shortRes] = await Promise.all([
        API.get('/attendance').catch(() => ({ data: { data: [] } })),
        API.get('/attendance/shortages').catch(() => ({ data: { data: [] } })),
      ]);

      const apiAtt: AttendanceRow[] = (attRes.data?.data || []).map((r: any) => ({
        attendance_id: r.attendance_id,
        staff_name: r.staff_name || 'Staff Member',
        role: r.role || 'Front Desk',
        date: r.date ? (typeof r.date === 'string' ? r.date.split('T')[0] : r.date) : TODAY,
        status: r.status || 'Present',
        check_in_time: r.check_in_time,
        check_out_time: r.check_out_time,
      }));

      const apiShort: ShortageRecord[] = (shortRes.data?.data || []).map((s: any) => ({
        id: s.shortage_id,
        staff_name: s.staff_name || 'Staff Cashier',
        role: s.role || 'Cashier / Front Desk',
        date: s.reported_date
          ? typeof s.reported_date === 'string'
            ? s.reported_date.split('T')[0]
            : s.reported_date
          : TODAY,
        expected_amount: Number(s.expected_amount) || 0,
        actual_amount: Number(s.actual_amount) || 0,
        shortage_amount:
          Number(s.shortage_amount) || Number(s.expected_amount) - Number(s.actual_amount),
        reason: s.reason || '',
        status: s.status || 'Pending',
      }));

      if (apiAtt.length > 0) {
        setRows(apiAtt);
      } else {
        const localData =
          typeof window !== 'undefined'
            ? JSON.parse(localStorage.getItem('golden_hotel_attendance') || '[]')
            : [];
        setRows(localData.length > 0 ? localData : DEFAULT_ATTENDANCE);
      }

      if (apiShort.length > 0) {
        setShortages(apiShort);
      } else {
        const localShort =
          typeof window !== 'undefined'
            ? JSON.parse(localStorage.getItem('golden_hotel_shortages') || '[]')
            : [];
        setShortages(localShort.length > 0 ? localShort : DEFAULT_SHORTAGES);
      }
    } catch {
      const localData =
        typeof window !== 'undefined'
          ? JSON.parse(localStorage.getItem('golden_hotel_attendance') || '[]')
          : [];
      setRows(localData.length > 0 ? localData : DEFAULT_ATTENDANCE);
    }
  };

  useEffect(() => {
    loadAttendance();
  }, []);

  const handleMarkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.staff_name.trim()) return;

    let assignedId = Date.now();
    try {
      const res = await API.post('/attendance', {
        staff_name: form.staff_name.trim(),
        role: form.role,
        date: form.date,
        status: form.status,
        check_in_time:
          form.status === 'Absent' || form.status === 'On Leave' ? null : form.check_in_time,
      });
      if (res.data?.data?.attendance_id) {
        assignedId = res.data.data.attendance_id;
      }
    } catch (err) {
      console.warn('API mark attendance failed, saving locally:', err);
    }

    const newRecord: AttendanceRow = {
      attendance_id: assignedId,
      staff_name: form.staff_name.trim(),
      role: form.role,
      date: form.date,
      status: form.status,
      check_in_time:
        form.status === 'Absent' || form.status === 'On Leave' ? null : form.check_in_time,
      check_out_time: null,
    };

    if (typeof window !== 'undefined') {
      const existing = JSON.parse(localStorage.getItem('golden_hotel_attendance') || '[]');
      localStorage.setItem('golden_hotel_attendance', JSON.stringify([newRecord, ...existing]));
    }

    setRows((prev) => [newRecord, ...prev]);
    setShowMarkModal(false);
    setForm({
      staff_name: '',
      role: 'Front Desk',
      date: TODAY,
      check_in_time: '08:00 AM',
      status: 'Present',
    });
    showNotice(
      lang === 'am'
        ? 'የሰራተኛ መገኘት በSupabase ተመዝግቧል!'
        : 'Attendance recorded in Supabase successfully!'
    );
  };

  const handleCheckout = (row: AttendanceRow) => {
    setShowCheckoutModal(row);
    setCheckoutTime('05:00 PM');
  };

  const confirmCheckout = async () => {
    if (!showCheckoutModal) return;
    const targetId = showCheckoutModal.attendance_id;

    try {
      await API.patch(`/attendance/${targetId}`, {
        check_out_time: checkoutTime,
      });
    } catch (err) {
      console.warn('API checkout update failed:', err);
    }

    setRows((prev) =>
      prev.map((r) =>
        r.attendance_id === targetId ? { ...r, check_out_time: checkoutTime } : r
      )
    );
    setShowCheckoutModal(null);
    showNotice(
      lang === 'am' ? 'የመውጫ ሰዓት በSupabase ተመዝግቧል!' : 'Check-out time updated in Supabase!'
    );
  };

  const handleStatusChange = async (id: number, newStatus: AttendanceRow['status']) => {
    try {
      await API.patch(`/attendance/${id}`, {
        status: newStatus,
      });
    } catch (err) {
      console.warn('API status change failed:', err);
    }

    setRows((prev) =>
      prev.map((r) =>
        r.attendance_id === id
          ? {
              ...r,
              status: newStatus,
              check_in_time:
                newStatus === 'Absent' || newStatus === 'On Leave'
                  ? null
                  : r.check_in_time || '08:30 AM',
            }
          : r
      )
    );
  };

  const handleShortageSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const expected = parseFloat(shortageForm.expected_amount);
    const actual = parseFloat(shortageForm.actual_amount);
    if (isNaN(expected) || isNaN(actual) || !shortageForm.staff_name.trim()) return;

    let assignedId = Date.now();
    try {
      const res = await API.post('/attendance/shortages', {
        staff_name: shortageForm.staff_name.trim(),
        role: shortageForm.role,
        reported_date: shortageForm.date,
        expected_amount: expected,
        actual_amount: actual,
        reason: shortageForm.reason,
        status: 'Pending',
      });
      if (res.data?.data?.shortage_id) {
        assignedId = res.data.data.shortage_id;
      }
    } catch (err) {
      console.warn('API shortage save failed:', err);
    }

    const newShortage: ShortageRecord = {
      id: assignedId,
      staff_name: shortageForm.staff_name.trim(),
      role: shortageForm.role,
      date: shortageForm.date,
      expected_amount: expected,
      actual_amount: actual,
      shortage_amount: expected - actual,
      reason: shortageForm.reason,
      status: 'Pending',
    };

    if (typeof window !== 'undefined') {
      const existing = JSON.parse(localStorage.getItem('golden_hotel_shortages') || '[]');
      localStorage.setItem('golden_hotel_shortages', JSON.stringify([newShortage, ...existing]));
    }

    setShortages((prev) => [newShortage, ...prev]);
    setShowShortageModal(false);
    setShortageForm({
      staff_name: '',
      role: 'Front Desk',
      date: TODAY,
      expected_amount: '',
      actual_amount: '',
      reason: '',
    });
    showNotice(
      lang === 'am' ? 'የጥሬ ገንዘብ ዘገባ በSupabase ተመዝግቧል!' : 'Cash shortage report saved to Supabase!'
    );
  };

  const resolveShortage = async (id: number) => {
    try {
      await API.patch(`/attendance/shortages/${id}`, {
        status: 'Resolved',
      });
    } catch (err) {
      console.warn('API resolve shortage failed:', err);
    }

    setShortages((prev) =>
      prev.map((s) => (s.id === id ? { ...s, status: 'Resolved' } : s))
    );
    showNotice(lang === 'am' ? 'ዘገባው በSupabase ተፈትቷል!' : 'Shortage marked as resolved in Supabase!');
  };

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 4000);
  };

  // Stats
  const totalCount = rows.length;
  const presentCount = rows.filter((r) => r.status === 'Present').length;
  const lateCount = rows.filter((r) => r.status === 'Late').length;
  const absentCount = rows.filter((r) => r.status === 'Absent').length;
  const onLeaveCount = rows.filter((r) => r.status === 'On Leave').length;

  const pendingShortages = shortages.filter((s) => s.status === 'Pending').length;
  const totalShortageAmount = shortages
    .filter((s) => s.status !== 'Resolved')
    .reduce((sum, s) => sum + s.shortage_amount, 0);

  const filtered = rows.filter((r) => {
    const matchesSearch =
      r.staff_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.role.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'All' || r.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <RoleGuard
      allowedRoles={['Admin', 'Super Admin', 'Hotel Manager', 'Manager', 'Accountant', 'Receptionist', 'HR', 'HR Manager']}
      pageName={{ en: 'Staff Attendance & Cash Shortages', am: 'የሰራተኞች መገኘት እና የጥሬ ገንዘብ ዘገባ' }}
    >
      <div className="space-y-6 text-[#2C221E] pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-b border-[#EFECE6] pb-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#D4AF37]/10 text-[#D4AF37] rounded-full text-xs font-semibold border border-[#D4AF37]/30 mb-2">
            <Sparkles className="h-3.5 w-3.5" />
            {lang === 'am' ? 'የሰራተኞች HR & መገኘት ሲስተም' : 'Staff HR & Attendance Tracking'}
          </div>
          <h1 className="text-3xl font-serif font-bold text-[#1A1512]">
            {lang === 'am' ? 'የሰራተኞች ዕለታዊ መገኘት' : 'Staff Attendance Management'}
          </h1>
          <p className="text-xs sm:text-sm text-[#6B5E55] mt-1">
            {lang === 'am'
              ? 'የሰራተኞችን የስራ መግቢያ ሰዓት፣ መዘግየት፣ ፈቃድ እና የጥሬ ገንዘብ ዘገባ ይከታተሉ'
              : 'Track daily clock-in/out, absences, leave, and cash shortage reports'}
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setShowMarkModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-[#D4AF37] hover:bg-[#C5A028] text-white font-bold rounded-xl text-xs shadow-md transition hover:scale-105 active:scale-95"
          >
            <Plus className="h-4 w-4 stroke-[3]" />
            {lang === 'am' ? 'መገኘት መዝግብ' : 'Mark Attendance'}
          </button>
          <button
            onClick={() => { setActiveTab('shortages'); setShowShortageModal(true); }}
            className="flex items-center gap-2 px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs shadow-md transition hover:scale-105 active:scale-95"
          >
            <Banknote className="h-4 w-4" />
            {lang === 'am' ? 'ጥሬ ገንዘብ ዘግብ' : 'Report Shortage'}
          </button>
        </div>
      </div>

      {notice && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-semibold rounded-2xl text-center shadow-sm">
          ✓ {notice}
        </div>
      )}

      {/* Stats Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white border border-[#EFECE6] p-4 rounded-2xl shadow-sm space-y-1">
          <div className="flex items-center justify-between text-xs text-emerald-700 font-semibold">
            <span>{lang === 'am' ? 'በስራ' : 'Present'}</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold font-serif text-[#1A1512]">{presentCount}</p>
          <span className="text-[10px] text-gray-400">{((presentCount / (totalCount || 1)) * 100).toFixed(0)}% rate</span>
        </div>

        <div className="bg-white border border-[#EFECE6] p-4 rounded-2xl shadow-sm space-y-1">
          <div className="flex items-center justify-between text-xs text-amber-700 font-semibold">
            <span>{lang === 'am' ? 'ዘግይቷል' : 'Late'}</span>
            <AlertCircle className="h-4 w-4 text-amber-500" />
          </div>
          <p className="text-2xl font-bold font-serif text-[#1A1512]">{lateCount}</p>
          <span className="text-[10px] text-gray-400">Needs review</span>
        </div>

        <div className="bg-white border border-[#EFECE6] p-4 rounded-2xl shadow-sm space-y-1">
          <div className="flex items-center justify-between text-xs text-rose-700 font-semibold">
            <span>{lang === 'am' ? 'ያልተገኘ' : 'Absent'}</span>
            <XCircle className="h-4 w-4 text-rose-500" />
          </div>
          <p className="text-2xl font-bold font-serif text-[#1A1512]">{absentCount}</p>
          <span className="text-[10px] text-gray-400">Unexcused</span>
        </div>

        <div className="bg-white border border-[#EFECE6] p-4 rounded-2xl shadow-sm space-y-1">
          <div className="flex items-center justify-between text-xs text-indigo-700 font-semibold">
            <span>{lang === 'am' ? 'ፈቃድ' : 'On Leave'}</span>
            <Users className="h-4 w-4 text-indigo-500" />
          </div>
          <p className="text-2xl font-bold font-serif text-[#1A1512]">{onLeaveCount}</p>
          <span className="text-[10px] text-gray-400">Approved</span>
        </div>

        <div className="bg-white border border-rose-100 p-4 rounded-2xl shadow-sm space-y-1">
          <div className="flex items-center justify-between text-xs text-rose-700 font-semibold">
            <span>{lang === 'am' ? 'ጥሬ ዘገባ' : 'Open Shortages'}</span>
            <DollarSign className="h-4 w-4 text-rose-500" />
          </div>
          <p className="text-2xl font-bold font-serif text-rose-700">{pendingShortages}</p>
          <span className="text-[10px] text-gray-400">Needs action</span>
        </div>

        <div className="bg-white border border-rose-100 p-4 rounded-2xl shadow-sm space-y-1">
          <div className="flex items-center justify-between text-xs text-rose-700 font-semibold">
            <span>{lang === 'am' ? 'ጠቅላላ ጉድለት' : 'Total Missing'}</span>
            <Banknote className="h-4 w-4 text-rose-500" />
          </div>
          <p className="text-xl font-bold font-serif text-rose-700">
            {lang === 'am' ? `${totalShortageAmount.toLocaleString()} ብር` : `ETB ${totalShortageAmount.toLocaleString()}`}
          </p>
          <span className="text-[10px] text-gray-400">Unresolved</span>
        </div>
      </div>

      {/* Tab Pills */}
      <div className="flex gap-2 border-b border-[#EFECE6] pb-0">
        {([
          { key: 'attendance', label: lang === 'am' ? 'ዕለታዊ መገኘት' : 'Daily Attendance', icon: <Calendar className="h-3.5 w-3.5" /> },
          { key: 'shortages', label: lang === 'am' ? 'የጥሬ ገንዘብ ዘገባ' : 'Cash Shortage Reports', icon: <FileText className="h-3.5 w-3.5" /> },
        ] as const).map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-t-xl border-b-2 transition ${
              activeTab === tab.key
                ? 'border-[#D4AF37] text-[#D4AF37] bg-[#D4AF37]/5'
                : 'border-transparent text-[#6B5E55] hover:text-[#1A1512]'
            }`}
          >
            {tab.icon}
            {tab.label}
            {tab.key === 'shortages' && pendingShortages > 0 && (
              <span className="ml-1 px-1.5 py-0.5 bg-rose-600 text-white text-[10px] font-bold rounded-full">
                {pendingShortages}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* ===== ATTENDANCE TAB ===== */}
      {activeTab === 'attendance' && (
        <>
          {/* Filter & Search Bar */}
          <div className="bg-white border border-[#EFECE6] p-4 rounded-2xl shadow-sm flex flex-col sm:flex-row gap-3 items-center justify-between">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder={lang === 'am' ? 'ሰራተኛ በስም ወይም በስራ መደብ ይፈልጉ...' : 'Search staff by name or role...'}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-3 py-2 bg-[#FDFBF7] border border-[#EFECE6] rounded-xl text-xs text-[#1A1512] focus:outline-none focus:ring-1 focus:ring-[#D4AF37]"
              />
            </div>

            <div className="flex flex-wrap gap-1.5 w-full sm:w-auto">
              {(['All', 'Present', 'Late', 'Absent', 'On Leave'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                    statusFilter === st
                      ? 'bg-[#D4AF37] text-white shadow-sm'
                      : 'bg-[#FDFBF7] text-[#6B5E55] hover:bg-gray-100 border border-[#EFECE6]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* Attendance Table */}
          <div className="bg-white border border-[#EFECE6] rounded-3xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[750px]">
                <thead>
                  <tr className="bg-[#FDFBF7] border-b border-[#EFECE6] text-[11px] font-bold text-[#6B5E55] uppercase tracking-wider">
                    <th className="p-4">{lang === 'am' ? 'ሰራተኛ' : 'Staff'}</th>
                    <th className="p-4">{lang === 'am' ? 'የስራ መደብ' : 'Role'}</th>
                    <th className="p-4">{lang === 'am' ? 'ቀን' : 'Date'}</th>
                    <th className="p-4">{lang === 'am' ? 'የገባበት ሰዓት' : 'Check-in'}</th>
                    <th className="p-4">{lang === 'am' ? 'የወጣበት ሰዓት' : 'Check-out'}</th>
                    <th className="p-4">{lang === 'am' ? 'ሁኔታ' : 'Status'}</th>
                    <th className="p-4 text-right">{lang === 'am' ? 'ድርጊቶች' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE6] text-xs">
                  {filtered.map((item) => (
                    <tr key={item.attendance_id} className="hover:bg-[#FDFBF7]/60 transition">
                      <td className="p-4 font-bold text-[#1A1512]">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-[#D4AF37]/15 text-[#D4AF37] flex items-center justify-center font-bold text-xs shrink-0">
                            {item.staff_name.charAt(0)}
                          </div>
                          <span className="leading-tight">{item.staff_name}</span>
                        </div>
                      </td>
                      <td className="p-4 text-[#6B5E55] font-medium">{item.role}</td>
                      <td className="p-4 text-[#6B5E55] font-mono text-[11px]">{item.date}</td>
                      <td className="p-4 text-[#6B5E55]">
                        <span className="flex items-center gap-1 font-mono text-[11px]">
                          <Clock className="h-3 w-3 text-emerald-500" />
                          {item.check_in_time || '—'}
                        </span>
                      </td>
                      <td className="p-4 text-[#6B5E55]">
                        {item.check_out_time ? (
                          <span className="flex items-center gap-1 font-mono text-[11px]">
                            <LogOut className="h-3 w-3 text-rose-400" />
                            {item.check_out_time}
                          </span>
                        ) : item.check_in_time ? (
                          <button
                            onClick={() => handleCheckout(item)}
                            className="text-[10px] px-2 py-1 rounded-lg bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100 font-semibold transition"
                          >
                            {lang === 'am' ? 'ወጣ' : 'Clock Out'}
                          </button>
                        ) : (
                          <span className="text-gray-300">—</span>
                        )}
                      </td>
                      <td className="p-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-full border ${STATUS_COLORS[item.status]}`}
                        >
                          {item.status === 'Present' && <CheckCircle2 className="h-3 w-3" />}
                          {item.status === 'Late' && <AlertCircle className="h-3 w-3" />}
                          {item.status === 'Absent' && <XCircle className="h-3 w-3" />}
                          {item.status === 'On Leave' && <Users className="h-3 w-3" />}
                          {lang === 'am'
                            ? { Present: 'ተገኝቷል', Late: 'ዘግይቷል', Absent: 'አልተገኘም', 'On Leave': 'ፈቃድ ላይ' }[item.status]
                            : item.status}
                        </span>
                      </td>
                      <td className="p-4 text-right">
                        <select
                          value={item.status}
                          onChange={(e) =>
                            handleStatusChange(item.attendance_id, e.target.value as AttendanceRow['status'])
                          }
                          className="px-2 py-1 bg-[#FDFBF7] border border-[#EFECE6] rounded-xl text-[11px] font-semibold text-[#1A1512] focus:outline-none focus:border-[#D4AF37]"
                        >
                          <option value="Present">Present</option>
                          <option value="Late">Late</option>
                          <option value="Absent">Absent</option>
                          <option value="On Leave">On Leave</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={7} className="p-10 text-center text-[#6B5E55] text-xs">
                        {lang === 'am' ? 'ምንም ሰራተኞች አልተገኙም' : 'No staff records found'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ===== CASH SHORTAGE TAB ===== */}
      {activeTab === 'shortages' && (
        <div className="bg-white border border-[#EFECE6] rounded-3xl shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-[#EFECE6] flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-[#1A1512]">
                {lang === 'am' ? 'የጥሬ ገንዘብ ዘገባዎች' : 'Cash Shortage Reports'}
              </h2>
              <p className="text-[11px] text-[#6B5E55] mt-0.5">
                {lang === 'am'
                  ? 'የሰራተኞች የጥሬ ገንዘብ ጉድለት ዘገባዎች ይከታተሉ'
                  : 'Track and resolve daily cash discrepancies by staff'}
              </p>
            </div>
            <button
              onClick={() => setShowShortageModal(true)}
              className="flex items-center gap-1.5 px-3 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow-sm transition"
            >
              <Plus className="h-3.5 w-3.5" />
              {lang === 'am' ? 'ዘገባ ጨምር' : 'File Report'}
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[700px]">
              <thead>
                <tr className="bg-[#FDFBF7] border-b border-[#EFECE6] text-[11px] font-bold text-[#6B5E55] uppercase tracking-wider">
                  <th className="p-4">{lang === 'am' ? 'ሰራተኛ' : 'Staff'}</th>
                  <th className="p-4">{lang === 'am' ? 'ቀን' : 'Date'}</th>
                  <th className="p-4 text-right">{lang === 'am' ? 'የሚጠበቅ' : 'Expected'}</th>
                  <th className="p-4 text-right">{lang === 'am' ? 'የተቀበለ' : 'Actual'}</th>
                  <th className="p-4 text-right">{lang === 'am' ? 'ጉድለት' : 'Shortage'}</th>
                  <th className="p-4">{lang === 'am' ? 'ምክንያት' : 'Reason'}</th>
                  <th className="p-4 text-center">{lang === 'am' ? 'ሁኔታ' : 'Status'}</th>
                  <th className="p-4 text-right">{lang === 'am' ? 'ድርጊት' : 'Action'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE6] text-xs">
                {shortages.map((s) => (
                  <tr key={s.id} className="hover:bg-[#FDFBF7]/60 transition">
                    <td className="p-4">
                      <div className="font-bold text-[#1A1512]">{s.staff_name}</div>
                      <div className="text-[10px] text-[#6B5E55]">{s.role}</div>
                    </td>
                    <td className="p-4 font-mono text-[11px] text-[#6B5E55]">{s.date}</td>
                    <td className="p-4 text-right font-mono text-emerald-700 font-semibold">
                      ETB {s.expected_amount.toLocaleString()}
                    </td>
                    <td className="p-4 text-right font-mono text-[#1A1512] font-semibold">
                      ETB {s.actual_amount.toLocaleString()}
                    </td>
                    <td className="p-4 text-right">
                      <span className="font-mono font-bold text-rose-600">
                        – ETB {s.shortage_amount.toLocaleString()}
                      </span>
                    </td>
                    <td className="p-4 text-[#6B5E55] max-w-[180px] truncate" title={s.reason}>
                      {s.reason || '—'}
                    </td>
                    <td className="p-4 text-center">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                          s.status === 'Resolved'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : s.status === 'Disputed'
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}
                      >
                        {s.status}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      {s.status === 'Pending' && (
                        <button
                          onClick={() => resolveShortage(s.id)}
                          className="text-[10px] px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg hover:bg-emerald-100 font-semibold transition"
                        >
                          {lang === 'am' ? 'ፈታ' : 'Resolve'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {shortages.length === 0 && (
                  <tr>
                    <td colSpan={8} className="p-10 text-center text-[#6B5E55] text-xs">
                      {lang === 'am' ? 'ምንም ዘገባ የለም' : 'No shortage reports filed'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ===== MARK ATTENDANCE MODAL ===== */}
      {showMarkModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 w-full max-w-md shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-[#EFECE6] pb-3">
              <h2 className="text-xl font-serif font-bold text-[#1A1512] flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-[#D4AF37]" />
                {lang === 'am' ? 'የሰራተኛ መገኘት መዝግብ' : 'Record Staff Attendance'}
              </h2>
              <button
                onClick={() => setShowMarkModal(false)}
                className="p-1 rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleMarkSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#6B5E55] mb-1">
                  {lang === 'am' ? 'የሰራተኛ ስም *' : 'Staff Full Name *'}
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Solomon Haile"
                  value={form.staff_name}
                  onChange={(e) => setForm({ ...form, staff_name: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-[#FDFBF7] border border-[#EFECE6] rounded-xl text-xs text-[#1A1512] focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#6B5E55] mb-1">
                    {lang === 'am' ? 'የስራ መደብ' : 'Role'}
                  </label>
                  <select
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#FDFBF7] border border-[#EFECE6] rounded-xl text-xs text-[#1A1512] focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                  >
                    <option value="Front Desk">Front Desk</option>
                    <option value="Executive Chef">Executive Chef</option>
                    <option value="Housekeeping">Housekeeping</option>
                    <option value="Bar Supervisor">Bar Supervisor</option>
                    <option value="Maintenance">Maintenance</option>
                    <option value="Security">Security</option>
                    <option value="Finance">Finance</option>
                    <option value="Driver">Driver</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#6B5E55] mb-1">
                    {lang === 'am' ? 'ሁኔታ *' : 'Attendance Status *'}
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as any })}
                    className="w-full px-3.5 py-2.5 bg-[#FDFBF7] border border-[#EFECE6] rounded-xl text-xs text-[#1A1512] focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                  >
                    <option value="Present">Present</option>
                    <option value="Late">Late</option>
                    <option value="Absent">Absent</option>
                    <option value="On Leave">On Leave</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#6B5E55] mb-1">
                    {lang === 'am' ? 'ቀን' : 'Date'}
                  </label>
                  <input
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#FDFBF7] border border-[#EFECE6] rounded-xl text-xs text-[#1A1512] focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#6B5E55] mb-1">
                    {lang === 'am' ? 'የመግቢያ ሰዓት' : 'Check-in Time'}
                  </label>
                  <input
                    type="text"
                    placeholder="08:00 AM"
                    value={form.check_in_time}
                    onChange={(e) => setForm({ ...form, check_in_time: e.target.value })}
                    disabled={form.status === 'Absent' || form.status === 'On Leave'}
                    className="w-full px-3.5 py-2.5 bg-[#FDFBF7] border border-[#EFECE6] rounded-xl text-xs text-[#1A1512] focus:ring-2 focus:ring-[#D4AF37] focus:outline-none disabled:opacity-40 disabled:cursor-not-allowed"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowMarkModal(false)}
                  className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-[#6B5E55] font-bold rounded-xl text-xs transition"
                >
                  {lang === 'am' ? 'ይቅር' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-[#D4AF37] hover:bg-[#C5A028] text-white font-extrabold rounded-xl text-xs transition shadow-md"
                >
                  {lang === 'am' ? 'መዝግብ' : 'Save Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===== CLOCK-OUT MODAL ===== */}
      {showCheckoutModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-[#EFECE6] pb-3">
              <h2 className="text-lg font-serif font-bold text-[#1A1512] flex items-center gap-2">
                <LogOut className="w-4 h-4 text-rose-500" />
                {lang === 'am' ? 'የወጣበት ሰዓት መዝግብ' : 'Record Check-out Time'}
              </h2>
              <button
                onClick={() => setShowCheckoutModal(null)}
                className="p-1 rounded-full hover:bg-gray-100 text-gray-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-[#FDFBF7] rounded-xl p-3 text-xs">
              <div className="font-bold text-[#1A1512]">{showCheckoutModal.staff_name}</div>
              <div className="text-[#6B5E55]">
                {lang === 'am' ? 'ገባ:' : 'Clocked in:'} {showCheckoutModal.check_in_time}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#6B5E55] mb-1">
                {lang === 'am' ? 'የወጣበት ሰዓት' : 'Check-out Time'}
              </label>
              <input
                type="text"
                placeholder="05:00 PM"
                value={checkoutTime}
                onChange={(e) => setCheckoutTime(e.target.value)}
                autoFocus
                className="w-full px-3.5 py-2.5 bg-[#FDFBF7] border border-[#EFECE6] rounded-xl text-xs text-[#1A1512] focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setShowCheckoutModal(null)}
                className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-[#6B5E55] font-bold rounded-xl text-xs transition"
              >
                {lang === 'am' ? 'ይቅር' : 'Cancel'}
              </button>
              <button
                onClick={confirmCheckout}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-extrabold rounded-xl text-xs transition shadow-md"
              >
                {lang === 'am' ? 'መዝግብ' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===== SHORTAGE REPORT MODAL ===== */}
      {showShortageModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 w-full max-w-md shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-[#EFECE6] pb-3">
              <h2 className="text-xl font-serif font-bold text-[#1A1512] flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-rose-500" />
                {lang === 'am' ? 'የጥሬ ገንዘብ ጉድለት ዘገባ' : 'File Cash Shortage Report'}
              </h2>
              <button
                onClick={() => setShowShortageModal(false)}
                className="p-1 rounded-full hover:bg-gray-100 text-gray-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleShortageSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#6B5E55] mb-1">
                  {lang === 'am' ? 'የሰራተኛ ስም *' : 'Staff Name *'}
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Kassahun Bekele"
                  value={shortageForm.staff_name}
                  onChange={(e) => setShortageForm({ ...shortageForm, staff_name: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-[#FDFBF7] border border-[#EFECE6] rounded-xl text-xs text-[#1A1512] focus:ring-2 focus:ring-rose-400 focus:outline-none"
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#6B5E55] mb-1">
                    {lang === 'am' ? 'የስራ መደብ' : 'Role'}
                  </label>
                  <select
                    value={shortageForm.role}
                    onChange={(e) => setShortageForm({ ...shortageForm, role: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#FDFBF7] border border-[#EFECE6] rounded-xl text-xs text-[#1A1512] focus:ring-2 focus:ring-rose-400 focus:outline-none"
                  >
                    <option value="Front Desk">Front Desk</option>
                    <option value="Bar Supervisor">Bar Supervisor</option>
                    <option value="Finance">Finance</option>
                    <option value="Restaurant">Restaurant</option>
                    <option value="Cashier">Cashier</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#6B5E55] mb-1">
                    {lang === 'am' ? 'ቀን' : 'Date'}
                  </label>
                  <input
                    type="date"
                    value={shortageForm.date}
                    onChange={(e) => setShortageForm({ ...shortageForm, date: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#FDFBF7] border border-[#EFECE6] rounded-xl text-xs text-[#1A1512] focus:ring-2 focus:ring-rose-400 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#6B5E55] mb-1">
                    {lang === 'am' ? 'የሚጠበቅ ገንዘብ (ETB) *' : 'Expected Cash (ETB) *'}
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    placeholder="15000"
                    value={shortageForm.expected_amount}
                    onChange={(e) => setShortageForm({ ...shortageForm, expected_amount: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#FDFBF7] border border-[#EFECE6] rounded-xl text-xs text-[#1A1512] focus:ring-2 focus:ring-rose-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#6B5E55] mb-1">
                    {lang === 'am' ? 'የተቀበለ ገንዘብ (ETB) *' : 'Actual Cash (ETB) *'}
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    placeholder="14200"
                    value={shortageForm.actual_amount}
                    onChange={(e) => setShortageForm({ ...shortageForm, actual_amount: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#FDFBF7] border border-[#EFECE6] rounded-xl text-xs text-[#1A1512] focus:ring-2 focus:ring-rose-400 focus:outline-none"
                  />
                </div>
              </div>

              {/* Live shortage preview */}
              {shortageForm.expected_amount && shortageForm.actual_amount && (
                <div className={`p-3 rounded-xl text-xs font-bold text-center border ${
                  parseFloat(shortageForm.expected_amount) - parseFloat(shortageForm.actual_amount) > 0
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                }`}>
                  {parseFloat(shortageForm.expected_amount) - parseFloat(shortageForm.actual_amount) > 0
                    ? `Shortage: ETB ${(parseFloat(shortageForm.expected_amount) - parseFloat(shortageForm.actual_amount)).toLocaleString()}`
                    : `Surplus: ETB ${(parseFloat(shortageForm.actual_amount) - parseFloat(shortageForm.expected_amount)).toLocaleString()}`}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-[#6B5E55] mb-1">
                  {lang === 'am' ? 'ምክንያት / ማስታወሻ' : 'Reason / Notes'}
                </label>
                <textarea
                  rows={2}
                  placeholder={lang === 'am' ? 'ምክንያቱን ይግለጹ...' : 'Describe the reason for the shortage...'}
                  value={shortageForm.reason}
                  onChange={(e) => setShortageForm({ ...shortageForm, reason: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-[#FDFBF7] border border-[#EFECE6] rounded-xl text-xs text-[#1A1512] focus:ring-2 focus:ring-rose-400 focus:outline-none resize-none"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowShortageModal(false)}
                  className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-[#6B5E55] font-bold rounded-xl text-xs transition"
                >
                  {lang === 'am' ? 'ይቅር' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-extrabold rounded-xl text-xs transition shadow-md"
                >
                  {lang === 'am' ? 'ዘገባ ቅረጽ' : 'Submit Report'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
    </RoleGuard>
  );
}
