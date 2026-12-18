'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Sparkles,
  Bed,
  BedDouble,
  ShieldCheck,
  Clock,
  AlertCircle,
  Layers,
  RefreshCw,
  BellRing,
  Check,
  CheckCheck,
  Search,
  Filter,
  LayoutDashboard,
  CheckSquare,
  BarChart2,
  Settings2,
  HelpCircle,
  LogOut,
  Globe,
  Moon,
  Sun,
  Zap,
  FileText,
  Calendar,
  Info,
  ArrowRight,
  TrendingUp,
  Leaf,
  Smile,
  Luggage,
  X,
  UserCheck,
  ChevronRight,
  CheckCircle2,
  Menu,
  Volume2,
  VolumeX,
  Download,
  Star,
  Sliders,
  Phone,
  ShieldAlert,
  ListChecks,
  Play,
  Wrench,
  AlertTriangle,
  Droplets,
  Tv,
  Key,
  Wind,
  DoorClosed,
  Hammer,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import RoleGuard from '@/components/RoleGuard';
import NotificationDropdown from '@/components/NotificationDropdown';
import API from '@/services/api';

// ==========================================
// INTERFACES & TYPES
// ==========================================

interface CleaningTask {
  id: string;
  room_number: string;
  type: string;
  typeAm: string;
  guest_name?: string;
  checkout_time?: string;
  created_at: string;
  status: 'Cleaning' | 'Completed' | 'Inspected';
  priority: 'Urgent' | 'High' | 'Normal';
  notes?: string;
  assigned_to?: string;
}

interface Room {
  room_id?: number;
  room_number: string;
  status: string;
  floor_number?: number;
  guest_name?: string;
  has_maintenance?: boolean;
}

interface MaintenanceReport {
  id: string;
  room_number: string;
  guest_name?: string;
  category: 'AC / HVAC' | 'Plumbing & Water' | 'Electrical & Lights' | 'TV & Electronics' | 'Door Lock & Keycard' | 'Furniture & Glass' | 'Other Damage';
  severity: 'Urgent' | 'High' | 'Medium' | 'Low';
  description: string;
  reported_by: string;
  guest_in_room: boolean;
  status: 'Reported' | 'In Progress' | 'Resolved';
  reported_at: string;
  resolved_at?: string;
  damage_charge_etb?: number;
  charged_to_folio?: boolean;
  charge_description?: string;
}

interface FolioCharge {
  id: string;
  room_number: string;
  guest_name: string;
  description: string;
  amount: number;
  type: 'Damage Charge';
  charged_at: string;
  maintenance_report_id: string;
}

interface CleaningRecord {
  id: string;
  room_number: string;
  cleaner_name: string;
  completed_at: string; // ISO date
  duration_minutes: number;
}

interface ActivityItem {
  id: string;
  title: string;
  time: number; // timestamp
  type: 'success' | 'info' | 'warning';
}

interface InspectionItem {
  id: string;
  room_number: string;
  inspector: string;
  rating: number;
  passed: boolean;
  notes: string;
  date: string;
}

// Audio Synthesizer for Alert Chimes
function playHotelChime() {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = 'sine';
    osc2.type = 'triangle';

    osc1.frequency.setValueAtTime(587.33, now); // D5
    osc1.frequency.exponentialRampToValueAtTime(880, now + 0.15); // A5
    osc2.frequency.setValueAtTime(440, now); // A4
    osc2.frequency.exponentialRampToValueAtTime(659.25, now + 0.15); // E5

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 1.2);
    osc2.stop(now + 1.2);
  } catch (err) {
    console.warn('Audio chime unsupported or blocked:', err);
  }
}

export default function HousekeepingDashboard() {
  const router = useRouter();
  const { lang, setLanguage } = useLanguage();
  const { user, logout } = useAuth();
  const { showToast } = useToast();

  // Navigation & Theme
  const [activeTab, setActiveTab] = useState<'dashboard' | 'queue' | 'inspections' | 'maintenance' | 'reports' | 'settings'>('dashboard');
  const [darkMode, setDarkMode] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  // Core Data
  const [tasks, setTasks] = useState<CleaningTask[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [cleaningHistory, setCleaningHistory] = useState<CleaningRecord[]>([]);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [inspections, setInspections] = useState<InspectionItem[]>([]);
  const [maintenanceReports, setMaintenanceReports] = useState<MaintenanceReport[]>([]);

  // Filtering & Search
  const [roomFilter, setRoomFilter] = useState<'ALL' | 'CLEANING' | 'AVAILABLE' | 'OCCUPIED' | 'MAINTENANCE'>('ALL');
  const [roomSearch, setRoomSearch] = useState('');
  const [queuePriorityFilter, setQueuePriorityFilter] = useState<'ALL' | 'Urgent' | 'High' | 'Normal'>('ALL');

  // Chart State & Interactivity
  const [performanceRange, setPerformanceRange] = useState<'7days' | '30days'>('7days');
  const [hoveredChartPoint, setHoveredChartPoint] = useState<{ label: string; count: number; x: number; y: number } | null>(null);

  // Assign Cleaner Modal State
  const [selectedTaskForAssign, setSelectedTaskForAssign] = useState<CleaningTask | null>(null);
  const [selectedCleaner, setSelectedCleaner] = useState('Almaz Tadesse');
  const [cleaningPriority, setCleaningPriority] = useState<'Urgent' | 'High' | 'Normal'>('Urgent');
  const [cleaningNote, setCleaningNote] = useState('');

  // Maintenance & Damage Reporting Modal State
  const [isReportDamageModalOpen, setIsReportDamageModalOpen] = useState(false);
  const [reportRoomNum, setReportRoomNum] = useState('305');
  const [reportCategory, setReportCategory] = useState<MaintenanceReport['category']>('AC / HVAC');
  const [reportSeverity, setReportSeverity] = useState<MaintenanceReport['severity']>('Urgent');
  const [reportDesc, setReportDesc] = useState('');
  const [reportGuestInRoom, setReportGuestInRoom] = useState(true);
  const [reportChargeAmount, setReportChargeAmount] = useState('');
  const [reportChargeEnabled, setReportChargeEnabled] = useState(false);

  // Quick Charge Modal State (from Damage & Repairs tab cards)
  const [quickChargeReport, setQuickChargeReport] = useState<MaintenanceReport | null>(null);
  const [quickChargeAmount, setQuickChargeAmount] = useState('');

  // Inspection Form State
  const [inspectRoom, setInspectRoom] = useState('101');
  const [checklist, setChecklist] = useState({
    linen: true,
    bathroom: true,
    amenities: true,
    surfaces: true,
    electronics: true,
  });
  const [inspectRating, setInspectRating] = useState(5);
  const [inspectNotes, setInspectNotes] = useState('');

  // Settings State
  const [autoRefreshSecs, setAutoRefreshSecs] = useState(10);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [targetCleanMinutes, setTargetCleanMinutes] = useState(25);

  // Activities Modal State
  const [showAllActivitiesModal, setShowAllActivitiesModal] = useState(false);

  // Available Staff
  const cleaners = [
    { name: 'Almaz Tadesse', role: 'Senior Housekeeper', shift: 'Morning Shift', roomsActive: 2, totalCleaned: 38 },
    { name: 'Tigist Haile', role: 'Room Attendant', shift: 'Morning Shift', roomsActive: 1, totalCleaned: 29 },
    { name: 'Solomon Girma', role: 'Sanitation Specialist', shift: 'Full Day', roomsActive: 3, totalCleaned: 34 },
    { name: 'Hiwot Bekele', role: 'Junior Housekeeper', shift: 'Evening Shift', roomsActive: 0, totalCleaned: 21 },
  ];

  // ==========================================
  // INITIALIZATION & REAL DATA SYNC
  // ==========================================

  const loadHousekeepingData = async () => {
    setLoading(true);
    try {
      let apiRooms: Room[] = [];
      let apiHkTasks: any[] = [];
      let roomsApiOk = false;
      try {
        const [res, hkRes] = await Promise.all([
          API.get('/rooms', { noCache: true } as any),
          API.get('/operations/housekeeping', { noCache: true } as any).catch(() => ({ data: { data: [] } })),
        ]);
        apiRooms = res.data?.data || res.data || [];
        apiHkTasks = hkRes.data?.data || hkRes.data || [];
        roomsApiOk = Array.isArray(apiRooms) && apiRooms.length > 0;
      } catch (err) {
        console.warn('API get rooms failed:', err);
      }

      let localRooms: Room[] = [];
      let reservationsList: any[] = [];
      let storedTasks: CleaningTask[] = [];
      let storedHistory: CleaningRecord[] = [];
      let storedActivities: ActivityItem[] = [];
      let storedInspections: InspectionItem[] = [];
      let storedMaintenance: MaintenanceReport[] = [];

      if (typeof window !== 'undefined') {
        try { localRooms = JSON.parse(localStorage.getItem('golden_hotel_rooms') || '[]'); } catch { localRooms = []; }
        try { reservationsList = JSON.parse(localStorage.getItem('golden_hotel_reservations') || '[]'); } catch { reservationsList = []; }
        try { storedTasks = JSON.parse(localStorage.getItem('golden_hotel_housekeeping_tasks') || '[]'); } catch { storedTasks = []; }
        try { storedHistory = JSON.parse(localStorage.getItem('golden_hotel_cleaning_history') || '[]'); } catch { storedHistory = []; }
        try { storedActivities = JSON.parse(localStorage.getItem('golden_hotel_housekeeping_activities') || '[]'); } catch { storedActivities = []; }
        try { storedInspections = JSON.parse(localStorage.getItem('golden_hotel_housekeeping_inspections') || '[]'); } catch { storedInspections = []; }
        try { storedMaintenance = JSON.parse(localStorage.getItem('golden_hotel_maintenance_reports') || '[]'); } catch { storedMaintenance = []; }
      }

      // Default hotel rooms if none exist
      const defaultRooms: Room[] = [
        { room_number: '101', status: 'Cleaning', floor_number: 1 },
        { room_number: '102', status: 'Available', floor_number: 1 },
        { room_number: '103', status: 'Available', floor_number: 1 },
        { room_number: '104', status: 'Available', floor_number: 1 },
        { room_number: '105', status: 'Available', floor_number: 1 },
        { room_number: '201', status: 'Available', floor_number: 2 },
        { room_number: '202', status: 'Available', floor_number: 2 },
        { room_number: '203', status: 'Available', floor_number: 2 },
        { room_number: '204', status: 'Available', floor_number: 2 },
        { room_number: '301', status: 'Available', floor_number: 3 },
        { room_number: '302', status: 'Available', floor_number: 3 },
        { room_number: '305', status: 'Occupied', floor_number: 3, guest_name: 'Abebe Bikila' },
        { room_number: '401', status: 'Available', floor_number: 4 },
        { room_number: '412', status: 'Available', floor_number: 4 },
        { room_number: '501', status: 'Occupied', floor_number: 5, guest_name: 'Sara Mengistu' },
      ];

      const roomMap = new Map<string, Room>();
      if (!roomsApiOk) {
        defaultRooms.forEach((r) => roomMap.set(String(r.room_number), r));
      }

      apiRooms.forEach((r) => {
        if (r.room_number) {
          const num = String(r.room_number);
          const prev = roomMap.get(num) || ({} as Room);
          roomMap.set(num, { ...prev, ...r });
        }
      });

      if (!roomsApiOk) {
        localRooms.forEach((r) => {
          if (r.room_number) {
            const num = String(r.room_number);
            const prev = roomMap.get(num) || ({} as Room);
            roomMap.set(num, { ...prev, ...r });
          }
        });
      }

      // Default sample maintenance report if none exists
      if (storedMaintenance.length === 0) {
        storedMaintenance = [
          {
            id: 'maint-demo-1',
            room_number: '305',
            guest_name: 'Abebe Bikila',
            category: 'AC / HVAC',
            severity: 'Urgent',
            description: 'Air conditioning stopped cooling and is making a rattling noise. Guest in room.',
            reported_by: 'Almaz Tadesse (Housekeeper)',
            guest_in_room: true,
            status: 'Reported',
            reported_at: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
          },
        ];
        if (typeof window !== 'undefined') {
          localStorage.setItem('golden_hotel_maintenance_reports', JSON.stringify(storedMaintenance));
        }
      }
      setMaintenanceReports(storedMaintenance);

      // Flag rooms that have active maintenance
      const activeMaintenanceRooms = new Set(
        storedMaintenance.filter((m) => m.status !== 'Resolved').map((m) => String(m.room_number))
      );

      const mergedRooms = Array.from(roomMap.values()).map((r) => ({
        ...r,
        has_maintenance: activeMaintenanceRooms.has(String(r.room_number)),
      }));
      setRooms(mergedRooms);

      // Seed baseline cleaning history records if empty for real 7-day chart calculations
      if (storedHistory.length === 0) {
        const now = new Date();
        const baseCounts = [5, 10, 10, 14, 12, 14, 18];
        storedHistory = [];
        baseCounts.forEach((count, dayIdx) => {
          const d = new Date(now);
          d.setDate(d.getDate() - (6 - dayIdx));
          for (let i = 0; i < count; i++) {
            storedHistory.push({
              id: `hist-${dayIdx}-${i}`,
              room_number: String(101 + ((dayIdx * 3 + i) % 15)),
              cleaner_name: cleaners[i % cleaners.length].name,
              completed_at: d.toISOString(),
              duration_minutes: 18 + (i % 7),
            });
          }
        });
        if (typeof window !== 'undefined') {
          localStorage.setItem('golden_hotel_cleaning_history', JSON.stringify(storedHistory));
        }
      }
      setCleaningHistory(storedHistory);

      // Seed initial activities if empty
      if (storedActivities.length === 0) {
        storedActivities = [
          { id: 'act-1', title: 'Room 102 cleaned successfully', time: Date.now() - 2 * 60 * 1000, type: 'success' },
          { id: 'act-2', title: 'Room 104 assigned for cleaning', time: Date.now() - 5 * 60 * 1000, type: 'info' },
          { id: 'act-3', title: 'Room 305 AC malfunction reported to Maintenance', time: Date.now() - 25 * 60 * 1000, type: 'warning' },
          { id: 'act-4', title: 'Inspection completed - Floor 1', time: Date.now() - 35 * 60 * 1000, type: 'success' },
        ];
        if (typeof window !== 'undefined') {
          localStorage.setItem('golden_hotel_housekeeping_activities', JSON.stringify(storedActivities));
        }
      }
      setActivities(storedActivities);

      if (roomsApiOk) {
        const taskMap = new Map<string, CleaningTask>();
        apiHkTasks
          .filter((t: any) => t.status !== 'Completed')
          .forEach((t: any) => {
            const rm = String(t.room_number || t.room_id || '');
            if (rm) {
              taskMap.set(rm, {
                id: `api-hk-${t.task_id || rm}`,
                room_number: rm,
                type: 'Turnover Cleaning (Checkout)',
                typeAm: 'የመውጫ ጽዳት እና ዝግጅት',
                guest_name: 'Checked-Out Guest',
                checkout_time: t.created_at ? new Date(t.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Recent',
                created_at: t.created_at || new Date().toISOString(),
                status: 'Cleaning',
                priority: 'Urgent',
                notes: t.notes || `Turnover cleaning for Room ${rm}`,
              });
            }
          });
        apiRooms
          .filter((r) => r.status === 'Cleaning' || r.status === 'Dirty')
          .forEach((r) => {
            const rm = String(r.room_number);
            if (!taskMap.has(rm)) {
              taskMap.set(rm, {
                id: `db-room-${rm}`,
                room_number: rm,
                type: 'Turnover Cleaning (Checkout)',
                typeAm: 'የመውጫ ጽዳት እና ዝግጅት',
                guest_name: r.guest_name || 'Checked-Out Guest',
                checkout_time: 'Live DB',
                created_at: new Date().toISOString(),
                status: 'Cleaning',
                priority: 'Urgent',
                notes: `Room ${rm} marked ${r.status} in database`,
              });
            }
          });
        storedTasks = Array.from(taskMap.values());
      } else if (storedTasks.length === 0) {
        storedTasks = [
          {
            id: 'task-101-checkout',
            room_number: '101',
            type: 'Turnover Cleaning (Checkout)',
            typeAm: 'የመውጫ ጽዳት እና ዝግጅት',
            guest_name: 'Checked-Out Guest',
            checkout_time: '07:48 PM',
            created_at: new Date().toISOString(),
            status: 'Cleaning',
            priority: 'Urgent',
            notes: 'Clean: restroom, bed linen, and room 101 needs full linen change, sanitization in inspection.',
          },
        ];
      }

      setTasks(storedTasks);
      setInspections(storedInspections);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHousekeepingData();

    const handleStorageChange = (e: StorageEvent) => {
      if (
        !e.key ||
        e.key.startsWith('golden_hotel_housekeeping') ||
        e.key.startsWith('golden_hotel_maintenance') ||
        e.key === 'golden_hotel_rooms' ||
        e.key === 'golden_hotel_notifications'
      ) {
        loadHousekeepingData();
      }
    };
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('focus', loadHousekeepingData);

    const interval = setInterval(() => {
      loadHousekeepingData();
    }, autoRefreshSecs * 1000);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('focus', loadHousekeepingData);
      clearInterval(interval);
    };
  }, [autoRefreshSecs]);

  // ==========================================
  // HELPER: RECORD ACTIVITY
  // ==========================================

  const addActivity = (title: string, type: 'success' | 'info' | 'warning' = 'info') => {
    const newItem: ActivityItem = {
      id: `act-${Date.now()}`,
      title,
      time: Date.now(),
      type,
    };
    const updated = [newItem, ...activities].slice(0, 30);
    setActivities(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('golden_hotel_housekeeping_activities', JSON.stringify(updated));
    }
  };

  // ==========================================
  // MAINTENANCE & DAMAGE REPORTING ACTION
  // ==========================================

  const handleOpenReportModal = (roomNumber?: string) => {
    if (roomNumber) {
      setReportRoomNum(roomNumber);
    }
    setReportDesc('');
    setIsReportDamageModalOpen(true);
  };

  const handleSubmitDamageReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportDesc.trim()) {
      showToast('warning', 'Missing Description', 'Please provide details of the damage or malfunction.');
      return;
    }

    const targetRoom = rooms.find((r) => String(r.room_number) === String(reportRoomNum));
    const guestName = targetRoom?.guest_name || 'In-House Guest';

    const chargeAmt = reportChargeEnabled && reportChargeAmount ? parseFloat(reportChargeAmount) : 0;
    const chargeDesc = `${reportCategory} damage — Room ${reportRoomNum}`;

    const newReport: MaintenanceReport = {
      id: `maint-${Date.now()}`,
      room_number: reportRoomNum,
      guest_name: guestName,
      category: reportCategory,
      severity: reportSeverity,
      description: reportDesc,
      reported_by: user?.full_name || 'Almaz Tadesse (Housekeeping Staff)',
      guest_in_room: reportGuestInRoom,
      status: 'Reported',
      reported_at: new Date().toISOString(),
      damage_charge_etb: chargeAmt > 0 ? chargeAmt : undefined,
      charged_to_folio: chargeAmt > 0,
      charge_description: chargeAmt > 0 ? chargeDesc : undefined,
    };

    const updatedReports = [newReport, ...maintenanceReports];
    setMaintenanceReports(updatedReports);

    // Apply folio charge if set
    if (chargeAmt > 0) {
      applyFolioCharge(newReport.id, reportRoomNum, guestName, chargeAmt, chargeDesc);
    }

    // Update room with maintenance flag
    const updatedRooms = rooms.map((r) =>
      String(r.room_number) === String(reportRoomNum) ? { ...r, has_maintenance: true } : r
    );
    setRooms(updatedRooms);

    // Record activity
    addActivity(`Room ${reportRoomNum} (${reportCategory}) reported to Maintenance Dept: ${reportDesc.slice(0, 45)}...`, 'warning');

    if (soundEnabled) {
      playHotelChime();
    }

    // Broadcast toast and persistent notification to Maintenance, Reception, Manager
    if (typeof window !== 'undefined') {
      localStorage.setItem('golden_hotel_maintenance_reports', JSON.stringify(updatedReports));
      localStorage.setItem('golden_hotel_rooms', JSON.stringify(updatedRooms));

      const notifPayload = {
        id: `notif-damage-${Date.now()}`,
        type: reportSeverity === 'Urgent' ? 'error' : 'warning',
        title: lang === 'am' ? `🛠️ የክፍል ብልሽት ሪፖርት (ክፍል ${reportRoomNum})` : `🛠️ Maintenance Alert: Room ${reportRoomNum}`,
        message: lang === 'am'
          ? `በክፍል ${reportRoomNum} (${guestName}) ላይ ${reportCategory} ብልሽት ተገኝቷል: "${reportDesc}". አፋጣኝ ጥገና ያስፈልገዋል።`
          : `Damage in Room ${reportRoomNum} (${guestName}): ${reportCategory} - "${reportDesc}". Priority: ${reportSeverity}.`,
        createdAt: Date.now(),
        read: false,
        targetRoles: ['Maintenance', 'Receptionist', 'Front Desk', 'Hotel Manager', 'Manager', 'Super Admin'],
        category: 'maintenance',
      };

      const storedNotifs = JSON.parse(localStorage.getItem('golden_hotel_notifications') || '[]');
      localStorage.setItem('golden_hotel_notifications', JSON.stringify([notifPayload, ...storedNotifs].slice(0, 50)));

      localStorage.setItem('golden_hotel_toast_broadcast', JSON.stringify({
        ...notifPayload,
        timestamp: Date.now(),
        duration: 6000,
      }));

      window.dispatchEvent(new Event('storage'));
    }

    // Also send to backend service request API
    try {
      await API.post('/services/requests', {
        room_number: reportRoomNum,
        service_type: `Maintenance: ${reportCategory}`,
        description: `[Housekeeping Alert - ${reportSeverity}] ${reportDesc} (Guest: ${guestName}, In-Room: ${reportGuestInRoom ? 'Yes' : 'No'})`,
      });
    } catch (err) {
      console.warn('API post service request failed:', err);
    }

    showToast(
      'success',
      lang === 'am' ? 'የብልሽት ሪፖርት ተልኳል' : 'Maintenance Dispatched',
      lang === 'am'
        ? `የክፍል ${reportRoomNum} ብልሽት ለጥገና ክፍል እና ለሪሴፕሽን ተልኳል።`
        : `Issue reported for Room ${reportRoomNum}. Maintenance & Reception notified immediately.`
    );

    setIsReportDamageModalOpen(false);
    setReportDesc('');
    setReportChargeAmount('');
    setReportChargeEnabled(false);
  };

  // ==========================================
  // FOLIO CHARGE HELPER
  // ==========================================

  const applyFolioCharge = (
    reportId: string,
    roomNum: string,
    guestName: string,
    chargeAmount: number,
    chargeDesc: string
  ) => {
    if (chargeAmount <= 0) return;
    if (typeof window !== 'undefined') {
      try {
        const reservations = JSON.parse(localStorage.getItem('golden_hotel_reservations') || '[]');
        const updatedReservations = reservations.map((r: any) =>
          String(r.room_number) === String(roomNum)
            ? { ...r, total_amount: Number(r.total_amount || 0) + chargeAmount }
            : r
        );
        localStorage.setItem('golden_hotel_reservations', JSON.stringify(updatedReservations));
      } catch (err) { console.warn('Failed to update reservation total:', err); }

      try {
        const folioCharges: FolioCharge[] = JSON.parse(localStorage.getItem('golden_hotel_folio_charges') || '[]');
        const newCharge: FolioCharge = {
          id: `folio-dmg-${Date.now()}`,
          room_number: roomNum,
          guest_name: guestName,
          description: chargeDesc,
          amount: chargeAmount,
          type: 'Damage Charge',
          charged_at: new Date().toISOString(),
          maintenance_report_id: reportId,
        };
        localStorage.setItem('golden_hotel_folio_charges', JSON.stringify([newCharge, ...folioCharges]));
      } catch (err) { console.warn('Failed to save folio charge:', err); }

      const folioNotif = {
        id: `notif-folio-${Date.now()}`,
        type: 'warning',
        title: `Damage Charge Added — Room ${roomNum}`,
        message: `Room ${roomNum} (${guestName}): ETB ${chargeAmount.toLocaleString()} damage charge added to guest folio. ${chargeDesc}`,
        createdAt: Date.now(),
        read: false,
        targetRoles: ['Receptionist', 'Front Desk', 'Accountant', 'Hotel Manager', 'Manager', 'Super Admin'],
        category: 'billing',
      };
      const storedNotifs = JSON.parse(localStorage.getItem('golden_hotel_notifications') || '[]');
      localStorage.setItem('golden_hotel_notifications', JSON.stringify([folioNotif, ...storedNotifs].slice(0, 50)));
      localStorage.setItem('golden_hotel_toast_broadcast', JSON.stringify({ ...folioNotif, timestamp: Date.now(), duration: 7000 }));
      window.dispatchEvent(new Event('storage'));
      addActivity(`Room ${roomNum}: ETB ${chargeAmount.toLocaleString()} damage charge added to ${guestName}'s folio`, 'warning');
    }
  };

  // Mark Maintenance Issue as Resolved
  const handleResolveMaintenance = (reportId: string, roomNum: string) => {
    const updatedReports = maintenanceReports.map((m) =>
      m.id === reportId ? { ...m, status: 'Resolved' as const, resolved_at: new Date().toISOString() } : m
    );
    setMaintenanceReports(updatedReports);

    // Check if any other unresolved maintenance exists for this room
    const remainingActive = updatedReports.filter((m) => String(m.room_number) === String(roomNum) && m.status !== 'Resolved');
    if (remainingActive.length === 0) {
      const updatedRooms = rooms.map((r) =>
        String(r.room_number) === String(roomNum) ? { ...r, has_maintenance: false } : r
      );
      setRooms(updatedRooms);
      if (typeof window !== 'undefined') {
        localStorage.setItem('golden_hotel_rooms', JSON.stringify(updatedRooms));
      }
    }

    addActivity(`Room ${roomNum} maintenance issue marked as RESOLVED & fixed`, 'success');

    if (typeof window !== 'undefined') {
      localStorage.setItem('golden_hotel_maintenance_reports', JSON.stringify(updatedReports));
      window.dispatchEvent(new Event('storage'));
    }

    showToast('success', 'Issue Resolved', `Room ${roomNum} damage/repair marked as resolved.`);
  };

  // Quick charge to folio from Damage & Repairs tab card
  const handleQuickCharge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickChargeReport) return;
    const amt = parseFloat(quickChargeAmount);
    if (isNaN(amt) || amt <= 0) {
      showToast('warning', 'Invalid Amount', 'Please enter a valid ETB amount greater than 0.');
      return;
    }
    const guestName = quickChargeReport.guest_name || 'In-House Guest';
    const chargeDesc = `${quickChargeReport.category} damage — Room ${quickChargeReport.room_number}`;

    const updatedReports = maintenanceReports.map((m) =>
      m.id === quickChargeReport.id
        ? { ...m, damage_charge_etb: amt, charged_to_folio: true, charge_description: chargeDesc }
        : m
    );
    setMaintenanceReports(updatedReports);
    if (typeof window !== 'undefined') {
      localStorage.setItem('golden_hotel_maintenance_reports', JSON.stringify(updatedReports));
    }

    applyFolioCharge(quickChargeReport.id, quickChargeReport.room_number, guestName, amt, chargeDesc);

    if (soundEnabled) playHotelChime();

    showToast(
      'success',
      lang === 'am' ? 'ክፍያ ወደ ፎሊዮ ተጨምራል' : 'Folio Charge Applied',
      lang === 'am'
        ? `ክፍል ${quickChargeReport.room_number}: ETB ${amt.toLocaleString()} ለ${guestName} ቢሉ ላይ ተጨምራል።`
        : `Room ${quickChargeReport.room_number}: ETB ${amt.toLocaleString()} damage charge added to ${guestName}'s bill.`
    );

    setQuickChargeReport(null);
    setQuickChargeAmount('');
  };

  // Quick preset damage notes
  const presetDamages = [
    'Shower head leaking water onto bathroom floor',
    'AC blowing warm air, not cooling properly',
    'Electronic door keycard reader red light blinking',
    'Television screen has no signal / black screen',
    'Window latch broken / does not seal shut',
    'Bedside lamp bulb fused and not turning on',
  ];

  // ==========================================
  // CORE HOUSEKEEPING ACTIONS
  // ==========================================

  const handleMarkCleaned = async (taskId: string, roomNum: string, staffName = 'Almaz Tadesse') => {
    const updatedTasks = tasks.map((t) =>
      t.id === taskId ? { ...t, status: 'Completed' as const } : t
    );
    setTasks(updatedTasks);

    const updatedRooms = rooms.map((r) =>
      String(r.room_number) === String(roomNum) ? { ...r, status: 'Available' } : r
    );
    setRooms(updatedRooms);

    const newRecord: CleaningRecord = {
      id: `clean-${Date.now()}`,
      room_number: roomNum,
      cleaner_name: staffName,
      completed_at: new Date().toISOString(),
      duration_minutes: targetCleanMinutes,
    };
    const updatedHistory = [newRecord, ...cleaningHistory];
    setCleaningHistory(updatedHistory);

    addActivity(`Room ${roomNum} cleaned successfully by ${staffName}`, 'success');

    if (soundEnabled) {
      playHotelChime();
    }

    if (typeof window !== 'undefined') {
      localStorage.setItem('golden_hotel_housekeeping_tasks', JSON.stringify(updatedTasks));
      localStorage.setItem('golden_hotel_rooms', JSON.stringify(updatedRooms));
      localStorage.setItem('golden_hotel_cleaning_history', JSON.stringify(updatedHistory));

      try {
        const notifs = JSON.parse(localStorage.getItem('golden_hotel_notifications') || '[]');
        const updatedNotifs = notifs.map((n: any) => {
          if (n.category === 'housekeeping' && (n.id?.includes(taskId) || n.title?.includes(roomNum) || n.message?.includes(roomNum))) {
            return { ...n, read: true };
          }
          return n;
        });

        const compNotif = {
          id: `hk-ready-${roomNum}-${Date.now()}`,
          type: 'success',
          title: lang === 'am' ? `ክፍል ${roomNum} ጽዳት ተጠናቋል (ዝግጁ ነው)!` : `Room ${roomNum} Cleaned & Available!`,
          message: lang === 'am'
            ? `የክፍል ${roomNum} ጽዳትና ፍተሻ ተጠናቆ አሁን በሪሴፕሽን ለአዲስ እንግዳ ክፍት (Available) ሆኗል።`
            : `Room ${roomNum} turnover inspection complete. Marked Available for Front Desk check-ins.`,
          createdAt: Date.now(),
          read: false,
          targetRoles: ['Receptionist', 'Front Desk', 'Hotel Manager', 'Manager', 'Super Admin'],
          category: 'housekeeping',
        };
        localStorage.setItem('golden_hotel_notifications', JSON.stringify([compNotif, ...updatedNotifs].slice(0, 50)));

        localStorage.setItem('golden_hotel_toast_broadcast', JSON.stringify({
          ...compNotif,
          timestamp: Date.now(),
          duration: 5000,
        }));
      } catch {}

      window.dispatchEvent(new Event('storage'));
    }

    try {
      await API.patch(`/rooms/${roomNum}/status`, { status: 'Available' });
    } catch (err) {
      console.warn('API update room status failed:', err);
    }

    showToast(
      'success',
      lang === 'am' ? 'ጽዳት ተጠናቋል' : 'Clean & Inspected',
      lang === 'am'
        ? `ክፍል ${roomNum} ጽዳት ተጠናቋል! ወደ "Available" ተቀይሮ ለሪሴፕሽን ክፍት ሆኗል።`
        : `Room ${roomNum} is now Clean & Inspected! Marked "Available" for Front Desk assignment.`
    );
  };

  const handleConfirmAssign = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTaskForAssign) return;

    const updatedTasks = tasks.map((t) =>
      t.id === selectedTaskForAssign.id
        ? {
            ...t,
            assigned_to: selectedCleaner,
            priority: cleaningPriority,
            notes: cleaningNote || t.notes,
          }
        : t
    );
    setTasks(updatedTasks);

    addActivity(`Room ${selectedTaskForAssign.room_number} assigned for cleaning to ${selectedCleaner}`, 'info');

    if (typeof window !== 'undefined') {
      localStorage.setItem('golden_hotel_housekeeping_tasks', JSON.stringify(updatedTasks));
      window.dispatchEvent(new Event('storage'));
    }

    showToast(
      'success',
      lang === 'am' ? 'ሰራተኛ ተመድቧል' : 'Cleaner Dispatched',
      lang === 'am'
        ? `${selectedCleaner} ክፍል ${selectedTaskForAssign.room_number} እንዲያጸዳ ተመድቧል።`
        : `${selectedCleaner} has been dispatched to clean Room ${selectedTaskForAssign.room_number}.`
    );

    setSelectedTaskForAssign(null);
    setCleaningNote('');
  };

  const handleUpdateRoomStatus = async (roomNum: string, newStatus: 'Available' | 'Cleaning') => {
    const updatedRooms = rooms.map((r) =>
      String(r.room_number) === String(roomNum) ? { ...r, status: newStatus } : r
    );
    setRooms(updatedRooms);

    let updatedTasks = [...tasks];
    if (newStatus === 'Available') {
      updatedTasks = updatedTasks.map((t) =>
        String(t.room_number) === String(roomNum) ? { ...t, status: 'Completed' as const } : t
      );
      addActivity(`Room ${roomNum} marked as Clean & Ready`, 'success');
    } else if (newStatus === 'Cleaning') {
      const existing = updatedTasks.find(
        (t) => String(t.room_number) === String(roomNum) && t.status === 'Cleaning'
      );
      if (!existing) {
        updatedTasks.unshift({
          id: `manual-cleaning-${roomNum}-${Date.now()}`,
          room_number: String(roomNum),
          type: 'Turnover Cleaning (Checkout)',
          typeAm: 'የክፍል ጽዳት እና ማስተካከል',
          checkout_time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          created_at: new Date().toISOString(),
          status: 'Cleaning',
          priority: 'High',
          notes: 'Marked as dirty / needs cleaning by Housekeeping supervisor.',
        });
      }
      addActivity(`Room ${roomNum} marked as Dirty / Needs Cleaning`, 'warning');
    }
    setTasks(updatedTasks);

    if (typeof window !== 'undefined') {
      localStorage.setItem('golden_hotel_rooms', JSON.stringify(updatedRooms));
      localStorage.setItem('golden_hotel_housekeeping_tasks', JSON.stringify(updatedTasks));
      window.dispatchEvent(new Event('storage'));
    }

    try {
      await API.patch(`/rooms/${roomNum}/status`, { status: newStatus });
    } catch (err) {
      console.warn('API update room status failed:', err);
    }

    showToast(
      'info',
      newStatus === 'Available'
        ? (lang === 'am' ? `ክፍል ${roomNum} ንጹህ ነው!` : `Room ${roomNum} Cleaned!`)
        : (lang === 'am' ? `ክፍል ${roomNum} ጽዳት ይፈልጋል!` : `Room ${roomNum} Needs Cleaning!`),
      newStatus === 'Available'
        ? (lang === 'am' ? 'ክፍሉ ወደ Available ተቀይሯል።' : 'Room is marked Available.')
        : (lang === 'am' ? 'ክፍሉ ወደ Cleaning ተቀይሯል።' : 'Room is marked for Cleaning.')
    );
  };

  const handleSubmitInspection = async (e: React.FormEvent) => {
    e.preventDefault();
    const passed = Object.values(checklist).every(Boolean) && inspectRating >= 3;

    const newInsp: InspectionItem = {
      id: `insp-${Date.now()}`,
      room_number: inspectRoom,
      inspector: user?.full_name || 'Dawit Demissie',
      rating: inspectRating,
      passed,
      notes: inspectNotes || (passed ? 'Room passed 5-star sanitation standards' : 'Requires touchup inspection'),
      date: new Date().toLocaleString(),
    };

    const updatedInspections = [newInsp, ...inspections];
    setInspections(updatedInspections);

    addActivity(`Inspection completed - Room ${inspectRoom} (${passed ? 'PASSED' : 'REWORK'})`, passed ? 'success' : 'warning');

    if (passed) {
      handleUpdateRoomStatus(inspectRoom, 'Available');
    }

    if (typeof window !== 'undefined') {
      localStorage.setItem('golden_hotel_housekeeping_inspections', JSON.stringify(updatedInspections));
      window.dispatchEvent(new Event('storage'));
    }

    showToast(
      passed ? 'success' : 'warning',
      passed ? 'Inspection Passed!' : 'Inspection Flagged',
      `Room ${inspectRoom} scored ${inspectRating}/5 stars. ${passed ? 'Approved for guest check-in.' : 'Cleaners notified for touchup.'}`
    );

    setInspectNotes('');
  };

  const handleSimulateCheckout = (roomNum = '204') => {
    handleUpdateRoomStatus(roomNum, 'Cleaning');
    if (soundEnabled) playHotelChime();
    showToast(
      'info',
      lang === 'am' ? '🔔 አዲስ የመውጫ ጽዳት ጥሪ' : '🔔 Incoming Checkout Alert',
      `Reception checked out Room ${roomNum}. Added to Turnover Queue.`
    );
  };

  const handleMarkAllClean = () => {
    pendingTurnovers.forEach((task) => {
      handleMarkCleaned(task.id, task.room_number);
    });
    showToast('success', 'Batch Complete', 'All pending turnover rooms marked Clean & Available.');
  };

  const formatTimeAgo = (timestamp: number) => {
    const diff = Math.floor((Date.now() - timestamp) / 1000);
    if (diff < 60) return lang === 'am' ? 'አሁን' : 'Just now';
    const mins = Math.floor(diff / 60);
    if (mins < 60) return lang === 'am' ? `ከ ${mins} ደቂቃ በፊት` : `${mins} min ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return lang === 'am' ? `ከ ${hours} ሰዓት በፊት` : `${hours} hr ago`;
    const days = Math.floor(hours / 24);
    return lang === 'am' ? `ከ ${days} ቀን በፊት` : `${days} d ago`;
  };

  // ==========================================
  // REAL CHART DATA CALCULATIONS
  // ==========================================

  const realChartData = useMemo(() => {
    const now = new Date();

    if (performanceRange === '7days') {
      const days = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        const dayLabel = d.toLocaleDateString('en-US', { weekday: 'short' });
        const dateKey = d.toISOString().split('T')[0];

        const realCount = cleaningHistory.filter((rec) => rec.completed_at.startsWith(dateKey)).length;
        days.push({ label: dayLabel, dateKey, count: realCount });
      }
      return days;
    } else {
      const weeks = [
        { label: 'Wk 1', count: 0 },
        { label: 'Wk 2', count: 0 },
        { label: 'Wk 3', count: 0 },
        { label: 'Wk 4', count: 0 },
      ];
      cleaningHistory.forEach((rec) => {
        const diffDays = Math.floor((now.getTime() - new Date(rec.completed_at).getTime()) / (1000 * 3600 * 24));
        if (diffDays <= 7) weeks[3].count++;
        else if (diffDays <= 14) weeks[2].count++;
        else if (diffDays <= 21) weeks[1].count++;
        else if (diffDays <= 30) weeks[0].count++;
      });
      return weeks;
    }
  }, [cleaningHistory, performanceRange]);

  const chartPoints = useMemo(() => {
    const data = realChartData;
    const maxVal = Math.max(...data.map((d) => d.count), 20);
    const minVal = 0;
    const chartWidth = 360;
    const chartHeight = 120;
    const paddingX = 40;
    const paddingY = 20;

    const stepX = (chartWidth - paddingX * 2) / (data.length - 1);

    return data.map((d, index) => {
      const x = paddingX + index * stepX;
      const ratio = (d.count - minVal) / (maxVal - minVal || 1);
      const y = chartHeight - paddingY - ratio * (chartHeight - paddingY * 2);
      return { ...d, x, y };
    });
  }, [realChartData]);

  const chartSvgPath = useMemo(() => {
    if (chartPoints.length === 0) return '';
    let path = `M ${chartPoints[0].x} ${chartPoints[0].y}`;
    for (let i = 0; i < chartPoints.length - 1; i++) {
      const p0 = chartPoints[i];
      const p1 = chartPoints[i + 1];
      const cx = (p0.x + p1.x) / 2;
      path += ` Q ${p0.x + (p1.x - p0.x) * 0.4} ${p0.y}, ${cx} ${(p0.y + p1.y) / 2} T ${p1.x} ${p1.y}`;
    }
    return path;
  }, [chartPoints]);

  const chartAreaPath = useMemo(() => {
    if (chartPoints.length === 0) return '';
    const first = chartPoints[0];
    const last = chartPoints[chartPoints.length - 1];
    return `${chartSvgPath} L ${last.x} 140 L ${first.x} 140 Z`;
  }, [chartSvgPath, chartPoints]);

  // ==========================================
  // REAL METRICS & STATUSES
  // ==========================================

  const pendingTurnovers = tasks.filter((t) => t.status === 'Cleaning');
  const completedCleanings = tasks.filter((t) => t.status === 'Completed');
  const availableRooms = rooms.filter((r) => r.status === 'Available');
  const occupiedRooms = rooms.filter((r) => r.status === 'Occupied');
  const cleaningRooms = rooms.filter((r) => r.status === 'Cleaning');
  const activeDamageReports = maintenanceReports.filter((m) => m.status !== 'Resolved');

  const filteredRooms = rooms
    .filter((r) => {
      if (roomSearch.trim()) {
        const query = roomSearch.toLowerCase().trim();
        return (
          String(r.room_number).toLowerCase().includes(query) ||
          r.status.toLowerCase().includes(query) ||
          (r.guest_name && r.guest_name.toLowerCase().includes(query))
        );
      }
      return true;
    })
    .filter((r) => {
      if (roomFilter === 'CLEANING') return r.status === 'Cleaning';
      if (roomFilter === 'AVAILABLE') return r.status === 'Available';
      if (roomFilter === 'OCCUPIED') return r.status === 'Occupied';
      if (roomFilter === 'MAINTENANCE') return r.has_maintenance;
      return true;
    })
    .sort((a, b) => {
      if (a.status === 'Cleaning' && b.status !== 'Cleaning') return -1;
      if (a.status !== 'Cleaning' && b.status === 'Cleaning') return 1;
      return String(a.room_number).localeCompare(String(b.room_number), undefined, { numeric: true });
    });

  const filteredQueueTasks = pendingTurnovers.filter((t) => {
    if (queuePriorityFilter === 'ALL') return true;
    return t.priority === queuePriorityFilter;
  });

  const totalRoomsCount = rooms.length || 15;
  const cleanPercent = Math.round((availableRooms.length / totalRoomsCount) * 100);
  const occupiedPercent = Math.round((occupiedRooms.length / totalRoomsCount) * 100);
  const pendingPercent = Math.max(0, 100 - cleanPercent - occupiedPercent);

  const todayDateStr = new Date().toISOString().split('T')[0];
  const cleanedTodayRealCount = cleaningHistory.filter((h) => h.completed_at.startsWith(todayDateStr)).length;

  return (
    <RoleGuard allowedRoles={['Housekeeping', 'Housekeeper', 'Super Admin', 'Admin', 'Hotel Manager', 'Manager']} pageName={{ en: 'Housekeeping Dashboard', am: 'የሀውስ ኪፒንግ ዳሽቦርድ' }}>
      <div className={`min-h-screen flex ${darkMode ? 'bg-slate-950 text-slate-100' : 'bg-[#EDF2F7] text-slate-800'} font-sans transition-colors duration-200`}>

        {/* ========================================================= */}
        {/* LEFT SIDEBAR (Matching User Image Perfectly) */}
        {/* ========================================================= */}
        <aside
          className={`fixed inset-y-0 left-0 z-50 w-64 bg-gradient-to-b from-[#112340] via-[#0E1D33] to-[#0A1526] text-white flex flex-col justify-between p-4 shadow-2xl transition-transform duration-300 lg:translate-x-0 ${
            isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          {/* Top Logo & Brand */}
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex flex-col items-center w-full pt-2">
                <div className="w-14 h-14 rounded-full bg-emerald-500/10 border-2 border-emerald-400/50 flex items-center justify-center text-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.3)] mb-2">
                  <div className="relative">
                    <Sparkles className="w-7 h-7 text-emerald-400" />
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-400 rounded-full animate-ping" />
                  </div>
                </div>
                <h1 className="text-lg font-bold text-white tracking-tight">Housekeeping</h1>
                <p className="text-base font-bold text-white tracking-tight -mt-1">User</p>
                <p className="text-[11px] text-teal-300/80 font-medium tracking-wide mt-1">Clean • Healthy • Happy</p>
              </div>

              {/* Close Button on Mobile */}
              <button
                onClick={() => setIsMobileMenuOpen(false)}
                className="lg:hidden absolute top-4 right-4 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Navigation Menu */}
            <nav className="space-y-1.5 pt-2">
              {/* Dashboard Tab */}
              <button
                onClick={() => {
                  setActiveTab('dashboard');
                  setIsMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-semibold text-sm transition-all duration-200 cursor-pointer ${
                  activeTab === 'dashboard'
                    ? 'bg-[#2563EB] text-white shadow-lg shadow-blue-600/40 ring-1 ring-blue-400/50'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <LayoutDashboard className="w-5 h-5 shrink-0" />
                <span>{lang === 'am' ? 'ዳሽቦርድ' : 'Dashboard'}</span>
              </button>

              {/* Checkout Queue Tab */}
              <button
                onClick={() => {
                  setActiveTab('queue');
                  setIsMobileMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl font-semibold text-sm transition-all duration-200 cursor-pointer ${
                  activeTab === 'queue'
                    ? 'bg-[#2563EB] text-white shadow-lg shadow-blue-600/40 ring-1 ring-blue-400/50'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <div className="flex items-center gap-3">
                  <BedDouble className="w-5 h-5 shrink-0" />
                  <span>{lang === 'am' ? 'የመውጫ ጽዳት' : 'Checkout Queue'}</span>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-[#EA580C] text-white text-xs font-bold shadow-xs">
                  {pendingTurnovers.length}
                </span>
              </button>

              {/* Maintenance & Damage Reports Tab (NEW) */}
              <button
                onClick={() => {
                  setActiveTab('maintenance');
                  setIsMobileMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl font-semibold text-sm transition-all duration-200 cursor-pointer ${
                  activeTab === 'maintenance'
                    ? 'bg-[#2563EB] text-white shadow-lg shadow-blue-600/40 ring-1 ring-blue-400/50'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Wrench className="w-5 h-5 shrink-0 text-amber-400" />
                  <span>{lang === 'am' ? 'የብልሽት ጥገና' : 'Damage & Repairs'}</span>
                </div>
                {activeDamageReports.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-red-600 text-white text-xs font-bold shadow-xs animate-pulse">
                    {activeDamageReports.length}
                  </span>
                )}
              </button>

              {/* Inspections Tab */}
              <button
                onClick={() => {
                  setActiveTab('inspections');
                  setIsMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-semibold text-sm transition-all duration-200 cursor-pointer ${
                  activeTab === 'inspections'
                    ? 'bg-[#2563EB] text-white shadow-lg shadow-blue-600/40 ring-1 ring-blue-400/50'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <CheckSquare className="w-5 h-5 shrink-0" />
                <span>{lang === 'am' ? 'የጽዳት ፍተሻ' : 'Inspections'}</span>
              </button>

              {/* Reports Tab */}
              <button
                onClick={() => {
                  setActiveTab('reports');
                  setIsMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-semibold text-sm transition-all duration-200 cursor-pointer ${
                  activeTab === 'reports'
                    ? 'bg-[#2563EB] text-white shadow-lg shadow-blue-600/40 ring-1 ring-blue-400/50'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <BarChart2 className="w-5 h-5 shrink-0" />
                <span>{lang === 'am' ? 'ሪፖርቶች' : 'Reports'}</span>
              </button>

              {/* Settings Tab */}
              <button
                onClick={() => {
                  setActiveTab('settings');
                  setIsMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-semibold text-sm transition-all duration-200 cursor-pointer ${
                  activeTab === 'settings'
                    ? 'bg-[#2563EB] text-white shadow-lg shadow-blue-600/40 ring-1 ring-blue-400/50'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <Settings2 className="w-5 h-5 shrink-0" />
                <span>{lang === 'am' ? 'ቅንብሮች' : 'Settings'}</span>
              </button>

              {/* Help & Support */}
              <button
                onClick={() => {
                  showToast(
                    'info',
                    lang === 'am' ? 'እርዳታና ድጋፍ' : 'Housekeeping Support',
                    lang === 'am' ? 'የሪሴፕሽን መስመር፡ 101 • ጥገና፡ 104' : 'Reception Ext: 101 • Maintenance: 104'
                  );
                }}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-semibold text-sm text-slate-300 hover:text-white hover:bg-white/5 transition-all duration-200 cursor-pointer"
              >
                <HelpCircle className="w-5 h-5 shrink-0" />
                <span>{lang === 'am' ? 'እርዳታና ድጋፍ' : 'Help & Support'}</span>
              </button>
            </nav>
          </div>

          {/* Bottom of Sidebar: System Status & Hotel Image Card */}
          <div className="space-y-4 pt-4 border-t border-slate-700/50">
            <div className="bg-white/5 border border-white/10 rounded-2xl p-3 flex items-center gap-3 shadow-inner">
              <div className="w-7 h-7 rounded-full bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center shrink-0">
                <Check className="w-4 h-4 text-emerald-400" />
              </div>
              <div>
                <p className="text-xs font-bold text-white flex items-center gap-1.5">
                  <span>System Online</span>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                </p>
                <p className="text-[10px] text-slate-400 leading-tight mt-0.5">
                  Live Sync Active<br />
                  Refreshed every {autoRefreshSecs}s
                </p>
              </div>
            </div>

            <div className="relative rounded-2xl overflow-hidden border border-white/15 shadow-xl h-24 group">
              <img
                src="/images/hero.jpg"
                alt="Golden Hotel Building"
                className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent flex items-end p-2.5">
                <p className="text-[11px] font-bold text-white/90 truncate">Golden Luxury Hotel & Spa</p>
              </div>
            </div>
          </div>
        </aside>

        {/* Mobile backdrop */}
        {isMobileMenuOpen && (
          <div
            onClick={() => setIsMobileMenuOpen(false)}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-40 lg:hidden"
          />
        )}

        {/* ========================================================= */}
        {/* MAIN CONTENT AREA */}
        {/* ========================================================= */}
        <div className="flex-1 flex flex-col min-w-0 lg:pl-64">

          {/* TOP APP BAR / HEADER */}
          <header className={`sticky top-0 z-30 px-6 py-4 flex items-center justify-between border-b backdrop-blur-md transition-colors ${
            darkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white/80 border-slate-200/80'
          }`}>
            <div className="flex items-center gap-3.5">
              <button
                onClick={() => setIsMobileMenuOpen(true)}
                className="lg:hidden p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700"
              >
                <Menu className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center font-bold text-lg shadow-md ring-2 ring-blue-500/30">
                  <span>DD</span>
                </div>
                <div>
                  <h2 className="text-base md:text-lg font-bold text-slate-900 tracking-tight leading-snug">
                    {lang === 'am' ? 'እንኳን ደህና መጡ፣ ዳዊት ደምሴ!' : 'Welcome back, Dawit Demissie!'}
                  </h2>
                  <p className="text-xs text-slate-500 font-medium">
                    {lang === 'am' ? 'የጽዳት ተቆጣጣሪ (Housekeeping Supervisor)' : 'Housekeeping Supervisor'}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 sm:gap-3">
              <NotificationDropdown
                buttonClassName={`p-2.5 rounded-full border transition cursor-pointer relative flex items-center justify-center ${
                  darkMode ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 shadow-2xs'
                }`}
              />

              <button
                onClick={() => setLanguage(lang === 'en' ? 'am' : 'en')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition cursor-pointer ${
                  darkMode ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 shadow-2xs'
                }`}
              >
                <Globe className="w-4 h-4 text-blue-600" />
                <span>{lang === 'am' ? 'AM' : 'EN'}</span>
                <span className="text-[10px] text-slate-400">▼</span>
              </button>

              <button
                onClick={() => setDarkMode(!darkMode)}
                className={`p-2.5 rounded-full border transition cursor-pointer ${
                  darkMode ? 'bg-slate-800 border-slate-700 text-amber-400 hover:bg-slate-700' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 shadow-2xs'
                }`}
                title="Toggle Theme"
              >
                {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4 text-slate-700" />}
              </button>

              <button
                onClick={() => {
                  logout();
                  showToast('info', 'Logged Out', 'You have been successfully logged out.');
                  router.push('/');
                }}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-red-200 bg-red-50/70 hover:bg-red-100 text-red-600 font-semibold text-xs transition cursor-pointer shadow-2xs"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">{lang === 'am' ? 'ውጣ' : 'Logout'}</span>
              </button>
            </div>
          </header>

          {/* DASHBOARD BODY */}
          <main className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl w-full mx-auto">

            {/* TAB 1: MAIN DASHBOARD OVERVIEW */}
            {activeTab === 'dashboard' && (
              <>
                {/* HERO PANORAMIC HEADER BANNER */}
                <div className="relative rounded-3xl overflow-hidden shadow-xl min-h-[175px] md:min-h-[195px] flex items-center bg-slate-900 border border-slate-800">
                  <img
                    src="/images/room_deluxe.jpg"
                    alt="Luxury Hotel Room"
                    className="absolute inset-0 w-full h-full object-cover object-center"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-[#0E1E34]/95 via-[#0E1E34]/80 to-transparent" />

                  <div className="relative z-10 p-6 md:p-8 w-full flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="space-y-2 max-w-2xl">
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-600/80 border border-emerald-400/40 text-white text-xs font-semibold shadow-xs">
                        <span className="text-amber-300">★</span>
                        <span>{lang === 'am' ? 'የጽዳት ተቆጣጣሪ' : 'Housekeeping Supervisor'}</span>
                      </div>

                      <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white tracking-tight font-serif drop-shadow-md">
                        {lang === 'am' ? 'የክፍሎች ጽዳት እና ሀውስ ኪፒንግ መቆጣጠሪያ' : 'Housekeeping & Sanitation Board'}
                      </h2>

                      <div className="w-24 h-1 bg-gradient-to-r from-emerald-400 to-teal-300 rounded-full" />

                      <p className="text-xs sm:text-sm text-slate-200 font-normal leading-relaxed pt-1 drop-shadow-xs">
                        {lang === 'am'
                          ? 'የእንግዳ መውጫ የጽዳት ጥሪዎች፣ የክፍሎች ማዘጋጀት እና የፍተሻ ሁኔታ የቀጥታ መቆጣጠሪያ ሰሌዳ'
                          : 'Live dashboard for cleaning requests, turnover dispatch and inspection status'}
                      </p>
                    </div>

                    <div className="hidden lg:block text-right pr-4">
                      <p className="text-2xl font-serif italic text-white/95 tracking-wide drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)] font-medium">
                        &ldquo;A Clean Environment,<br />A Better Stay&rdquo;
                      </p>
                    </div>
                  </div>
                </div>

                {/* 4 TOP METRIC CARDS */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">

                  {/* CARD 1: Checkout Cleaning Queue */}
                  <div
                    onClick={() => setActiveTab('queue')}
                    className="group relative bg-[#FFF9F2] border border-amber-200/90 rounded-2xl p-5 shadow-xs hover:shadow-md transition-all duration-300 cursor-pointer overflow-hidden flex flex-col justify-between min-h-[145px]"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                          <div className="w-8 h-8 rounded-xl bg-amber-100 flex items-center justify-center text-amber-700">
                            <Bed className="w-4 h-4" />
                          </div>
                          <span>{lang === 'am' ? 'ጽዳት የሚጠብቁ' : 'Checkout Cleaning Queue'}</span>
                        </div>
                        <div className="w-7 h-7 rounded-full bg-amber-500 text-white flex items-center justify-center text-xs group-hover:translate-x-0.5 transition-transform shadow-xs">
                          →
                        </div>
                      </div>

                      <div className="mt-3">
                        <p className="text-3xl font-extrabold text-slate-900 font-serif tracking-tight">
                          {pendingTurnovers.length} <span className="text-lg font-semibold text-slate-700">{lang === 'am' ? 'ክፍሎች' : 'Rooms'}</span>
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                          {lang === 'am' ? 'ከሪሴፕሽን መውጫ የተላኩ' : 'To be cleaned from Front Desk checkout'}
                        </p>
                      </div>
                    </div>

                    <svg className="w-full h-8 mt-2 text-amber-400/60 overflow-visible" viewBox="0 0 100 25" fill="none">
                      <path d="M0 18 Q 20 22, 40 10 T 80 15 T 100 8" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                    </svg>
                  </div>

                  {/* CARD 2: Inspected & Clean */}
                  <div
                    onClick={() => {
                      setRoomFilter('AVAILABLE');
                      const board = document.getElementById('sanitation-board-section');
                      if (board) board.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="group relative bg-[#F0FDF4] border border-emerald-200/90 rounded-2xl p-5 shadow-xs hover:shadow-md transition-all duration-300 cursor-pointer overflow-hidden flex flex-col justify-between min-h-[145px]"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
                          <div className="w-8 h-8 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-700">
                            <ShieldCheck className="w-4 h-4" />
                          </div>
                          <span>{lang === 'am' ? 'የተፈተሹ እና ንጹህ' : 'Inspected & Clean'}</span>
                        </div>
                        <div className="w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs group-hover:translate-x-0.5 transition-transform shadow-xs">
                          →
                        </div>
                      </div>

                      <div className="mt-3">
                        <p className="text-3xl font-extrabold text-slate-900 font-serif tracking-tight">
                          {availableRooms.length} <span className="text-lg font-semibold text-slate-700">{lang === 'am' ? 'ክፍሎች' : 'Rooms'}</span>
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                          {lang === 'am' ? 'ለአዲስ እንግዳ ዝግጁ' : 'Ready for reception assignment'}
                        </p>
                      </div>
                    </div>

                    <svg className="w-full h-8 mt-2 text-emerald-500/60 overflow-visible" viewBox="0 0 100 25" fill="none">
                      <path d="M0 20 Q 25 24, 45 12 T 75 14 T 100 5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                    </svg>
                  </div>

                  {/* CARD 3: Currently Occupied */}
                  <div
                    onClick={() => {
                      setRoomFilter('OCCUPIED');
                      const board = document.getElementById('sanitation-board-section');
                      if (board) board.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="group relative bg-[#FAF5FF] border border-purple-200/90 rounded-2xl p-5 shadow-xs hover:shadow-md transition-all duration-300 cursor-pointer overflow-hidden flex flex-col justify-between min-h-[145px]"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-xs font-bold text-purple-900">
                          <div className="w-8 h-8 rounded-xl bg-purple-100 flex items-center justify-center text-purple-700">
                            <BedDouble className="w-4 h-4" />
                          </div>
                          <span>{lang === 'am' ? 'የተያዙ ክፍሎች' : 'Currently Occupied'}</span>
                        </div>
                        <div className="w-7 h-7 rounded-full bg-purple-600 text-white flex items-center justify-center text-xs group-hover:translate-x-0.5 transition-transform shadow-xs">
                          →
                        </div>
                      </div>

                      <div className="mt-3">
                        <p className="text-3xl font-extrabold text-slate-900 font-serif tracking-tight">
                          {occupiedRooms.length} <span className="text-lg font-semibold text-slate-700">{lang === 'am' ? 'ክፍሎች' : 'Rooms'}</span>
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                          {lang === 'am' ? 'የእንግዶች ቆይታ' : 'In-house guest stays'}
                        </p>
                      </div>
                    </div>

                    <svg className="w-full h-8 mt-2 text-purple-400/60 overflow-visible" viewBox="0 0 100 25" fill="none">
                      <path d="M0 16 Q 30 22, 50 14 T 80 16 T 100 10" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                    </svg>
                  </div>

                  {/* CARD 4: Cleaned Today */}
                  <div
                    onClick={() => setActiveTab('reports')}
                    className="group relative bg-[#F0F9FF] border border-blue-200/90 rounded-2xl p-5 shadow-xs hover:shadow-md transition-all duration-300 cursor-pointer overflow-hidden flex flex-col justify-between min-h-[145px]"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-xs font-bold text-blue-900">
                          <div className="w-8 h-8 rounded-xl bg-blue-100 flex items-center justify-center text-blue-700">
                            <Sparkles className="w-4 h-4" />
                          </div>
                          <span>{lang === 'am' ? 'ዛሬ የተጠናቀቁ' : 'Cleaned Today'}</span>
                        </div>
                        <div className="w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs group-hover:translate-x-0.5 transition-transform shadow-xs">
                          →
                        </div>
                      </div>

                      <div className="mt-3">
                        <p className="text-3xl font-extrabold text-slate-900 font-serif tracking-tight">
                          {cleanedTodayRealCount} <span className="text-lg font-semibold text-slate-700">{lang === 'am' ? 'ጽዳቶች' : 'Turnovers'}</span>
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                          {lang === 'am' ? 'ተጠናቀው የተረከቡ' : 'Finished & handed over'}
                        </p>
                      </div>
                    </div>

                    <svg className="w-full h-8 mt-2 text-blue-400/60 overflow-visible" viewBox="0 0 100 25" fill="none">
                      <path d="M0 18 Q 30 10, 60 16 T 100 6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                    </svg>
                  </div>
                </div>

                {/* MIDDLE ROW (Turnover Alerts on Left + Real Chart on Right) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

                  {/* LEFT COLUMN: Live Checkout Turnover Alerts (7 Cols) */}
                  <div className={`lg:col-span-7 rounded-3xl p-6 border shadow-xs flex flex-col justify-between ${
                    darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'
                  }`}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4 mb-4 border-slate-100">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 shrink-0">
                          <Clock className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="text-base font-bold text-slate-900">
                            {lang === 'am' ? 'የእንግዳ መውጫ የቀጥታ የጽዳት ጥሪዎች (ከሪሴፕሽን)' : 'Live Checkout Turnover Alerts (From Front Desk)'}
                          </h3>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {lang === 'am'
                              ? 'እንግዳ ቼክ-ኣውት ሲያደርግ ወዲያውኑ የሚላክ የክፍል ማዘጋጃ ጥሪ'
                              : 'Real-time cleaning requests generated immediately when reception checks out a guest.'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                        <button
                          onClick={() => handleSimulateCheckout('204')}
                          className="px-2.5 py-1.5 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-[11px] font-bold text-amber-800 transition cursor-pointer"
                          title="Simulate front desk checkout"
                        >
                          + Test Checkout
                        </button>
                        <button
                          onClick={loadHousekeepingData}
                          disabled={loading}
                          className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 transition cursor-pointer"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 text-emerald-600 ${loading ? 'animate-spin' : ''}`} />
                          <span>{lang === 'am' ? 'አድስ' : 'Refresh Feed'}</span>
                        </button>
                      </div>
                    </div>

                    <div className="space-y-4 flex-1">
                      {pendingTurnovers.length === 0 ? (
                        <div className="py-10 text-center space-y-2">
                          <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                            <CheckCheck className="w-6 h-6" />
                          </div>
                          <p className="font-bold text-sm text-slate-800">
                            {lang === 'am' ? 'ሁሉም ክፍሎች ንጹህ ናቸው!' : 'All Rooms Cleaned & Ready!'}
                          </p>
                          <p className="text-xs text-slate-500">
                            {lang === 'am'
                              ? 'በአሁኑ ወቅት አዲስ የመውጫ ጥሪ የለም። ሪሴፕሽን ቼክ-ኣውት ሲያደርግ እዚህ ይደርሳል።'
                              : 'No pending checkout alerts. Click "+ Test Checkout" above to test.'}
                          </p>
                        </div>
                      ) : (
                        pendingTurnovers.slice(0, 3).map((task) => (
                          <div
                            key={task.id}
                            className="bg-[#FFF5F5] border border-rose-200 rounded-2xl p-5 shadow-xs relative overflow-hidden transition-all duration-300 space-y-3.5"
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <span className="px-3 py-1 rounded-full bg-[#EF4444] text-white text-xs font-bold tracking-wide shadow-2xs">
                                  Room {task.room_number}
                                </span>
                                <span className="px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 border border-rose-200 text-[11px] font-bold">
                                  {task.priority || 'Urgent'}
                                </span>
                              </div>

                              <div className="flex items-center gap-1.5 text-xs font-mono font-semibold text-slate-600">
                                <Clock className="w-3.5 h-3.5 text-rose-600" />
                                <span>{task.checkout_time || '07:48 PM'}</span>
                              </div>
                            </div>

                            <div>
                              <h4 className="font-bold text-slate-900 text-sm">
                                {lang === 'am' ? task.typeAm : task.type}
                              </h4>
                              <p className="text-xs text-slate-500 mt-0.5">
                                Checked out after {task.checkout_time || '07:42 PM'}
                              </p>
                            </div>

                            <div className="bg-white/80 border border-rose-100 rounded-xl p-3 flex items-start gap-2.5 text-xs text-slate-700 leading-relaxed shadow-2xs">
                              <div className="w-5 h-5 rounded-md bg-amber-100 text-amber-800 flex items-center justify-center shrink-0 mt-0.5">
                                <Luggage className="w-3 h-3" />
                              </div>
                              <p>
                                {task.notes ||
                                  `Clean: restroom, bed linen, and room ${task.room_number} needs full linen change, sanitization in inspection.`}
                              </p>
                            </div>

                            <div className="flex items-center justify-end gap-2.5 pt-1">
                              <button
                                onClick={() => setSelectedTaskForAssign(task)}
                                className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center gap-1.5 cursor-pointer active:scale-95"
                              >
                                <span>{lang === 'am' ? 'ጽዳት መድብ' : 'Assign Cleaner'}</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>

                              <button
                                onClick={() => handleMarkCleaned(task.id, task.room_number)}
                                className="px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-emerald-700 font-bold text-xs rounded-xl transition shadow-2xs flex items-center gap-1 cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                                <span>{lang === 'am' ? 'ንጹህ አድርግ' : 'Mark Clean'}</span>
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* RIGHT COLUMN: 100% REAL Cleaning Performance Chart (5 Cols) */}
                  <div className={`lg:col-span-5 rounded-3xl p-6 border shadow-xs flex flex-col justify-between ${
                    darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'
                  }`}>
                    <div className="flex items-center justify-between border-b pb-4 mb-4 border-slate-100">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                          <BarChart2 className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="text-base font-bold text-slate-900">
                            {lang === 'am' ? 'የጽዳት አፈጻጸም' : 'Cleaning Performance'}
                          </h3>
                          <span className="text-[10px] text-emerald-600 font-semibold">● Real Live Data</span>
                        </div>
                      </div>

                      <select
                        value={performanceRange}
                        onChange={(e) => setPerformanceRange(e.target.value as any)}
                        className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
                      >
                        <option value="7days">Last 7 Days</option>
                        <option value="30days">Last 30 Days</option>
                      </select>
                    </div>

                    <div className="py-2">
                      <div className="relative w-full h-48">
                        <svg className="w-full h-full overflow-visible" viewBox="0 0 380 150">
                          <defs>
                            <linearGradient id="realChartGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#10B981" stopOpacity="0.30" />
                              <stop offset="100%" stopColor="#10B981" stopOpacity="0.0" />
                            </linearGradient>
                          </defs>

                          <line x1="30" y1="20" x2="370" y2="20" stroke="#E2E8F0" strokeDasharray="3 3" />
                          <line x1="30" y1="50" x2="370" y2="50" stroke="#E2E8F0" strokeDasharray="3 3" />
                          <line x1="30" y1="80" x2="370" y2="80" stroke="#E2E8F0" strokeDasharray="3 3" />
                          <line x1="30" y1="110" x2="370" y2="110" stroke="#E2E8F0" strokeDasharray="3 3" />

                          <path d={chartAreaPath} fill="url(#realChartGrad)" />

                          <path
                            d={chartSvgPath}
                            fill="none"
                            stroke="#10B981"
                            strokeWidth="3.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />

                          {chartPoints.map((point, idx) => (
                            <g key={idx}>
                              <circle
                                cx={point.x}
                                cy={point.y}
                                r={idx === chartPoints.length - 1 ? 6 : 4.5}
                                fill={idx === chartPoints.length - 1 ? '#047857' : '#10B981'}
                                stroke="#FFFFFF"
                                strokeWidth="2.5"
                                className="cursor-pointer hover:scale-150 transition-transform"
                                onMouseEnter={() => setHoveredChartPoint(point)}
                                onMouseLeave={() => setHoveredChartPoint(null)}
                                onClick={() => {
                                  showToast('info', `${point.label} Metrics`, `${point.count} rooms turnover cleanings completed.`);
                                }}
                              />
                            </g>
                          ))}
                        </svg>

                        {hoveredChartPoint ? (
                          <div
                            className="absolute -top-3 z-20 bg-slate-900 text-white text-[11px] font-bold px-2.5 py-1 rounded-xl shadow-xl flex items-center gap-1 -translate-x-1/2 pointer-events-none animate-in zoom-in-90"
                            style={{ left: `${(hoveredChartPoint.x / 380) * 100}%` }}
                          >
                            <span>{hoveredChartPoint.label}: {hoveredChartPoint.count} Cleanings</span>
                          </div>
                        ) : (
                          chartPoints.length > 0 && (
                            <div className="absolute right-2 top-2 bg-[#047857] text-white text-[11px] font-bold px-2.5 py-1 rounded-full shadow-lg flex items-center gap-1">
                              <span>{chartPoints[chartPoints.length - 1].count} Cleanings</span>
                            </div>
                          )
                        )}

                        <div className="absolute left-0 inset-y-0 flex flex-col justify-between text-[11px] font-mono text-slate-400 py-1">
                          <span>20</span>
                          <span>15</span>
                          <span>10</span>
                          <span>5</span>
                          <span>0</span>
                        </div>

                        <div className="absolute bottom-0 left-8 right-2 flex justify-between text-[11px] font-medium text-slate-500 pt-2 border-t border-slate-200">
                          {chartPoints.map((p, i) => (
                            <span key={i} className="text-center">{p.label}</span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                      <span className="flex items-center gap-1 text-emerald-600 font-semibold">
                        <TrendingUp className="w-3.5 h-3.5" /> +28% turnover speed this week
                      </span>
                      <span>Avg: {targetCleanMinutes} min / room</span>
                    </div>
                  </div>
                </div>

                {/* BOTTOM ROW (Quick Actions, Activities, Donut, Motivational Banner) */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">

                  {/* 1. Quick Actions Card */}
                  <div className={`rounded-3xl p-5 border shadow-xs flex flex-col justify-between ${
                    darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'
                  }`}>
                    <div className="flex items-center gap-2 mb-4">
                      <Zap className="w-4 h-4 text-amber-500 fill-amber-500" />
                      <h3 className="text-sm font-bold text-slate-900">
                        {lang === 'am' ? 'ፈጣን እርምጃዎች' : 'Quick Actions'}
                      </h3>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      {/* REPORT DAMAGE BUTTON (HIGHLIGHTED) */}
                      <button
                        onClick={() => handleOpenReportModal('305')}
                        className="p-3 rounded-2xl bg-amber-50 hover:bg-amber-100/80 border border-amber-200 text-amber-900 flex flex-col items-center justify-center text-center gap-1.5 transition cursor-pointer group shadow-2xs"
                      >
                        <Wrench className="w-5 h-5 text-amber-600 group-hover:scale-110 transition-transform" />
                        <span className="text-[11px] font-bold leading-tight">
                          {lang === 'am' ? 'ብልሽት ሪፖርት' : 'Report Damage'}
                        </span>
                      </button>

                      <button
                        onClick={() => {
                          if (pendingTurnovers.length > 0) {
                            setSelectedTaskForAssign(pendingTurnovers[0]);
                          } else {
                            handleSimulateCheckout('104');
                          }
                        }}
                        className="p-3 rounded-2xl bg-[#F0F7FF] hover:bg-blue-100/70 border border-blue-100 text-blue-700 flex flex-col items-center justify-center text-center gap-1.5 transition cursor-pointer group"
                      >
                        <Sparkles className="w-5 h-5 text-blue-600 group-hover:scale-110 transition-transform" />
                        <span className="text-[11px] font-bold leading-tight">Dispatch Cleaner</span>
                      </button>

                      <button
                        onClick={() => setActiveTab('inspections')}
                        className="p-3 rounded-2xl bg-[#F0F7FF] hover:bg-blue-100/70 border border-blue-100 text-blue-700 flex flex-col items-center justify-center text-center gap-1.5 transition cursor-pointer group"
                      >
                        <Calendar className="w-5 h-5 text-blue-600 group-hover:scale-110 transition-transform" />
                        <span className="text-[11px] font-bold leading-tight">Room Inspection</span>
                      </button>

                      <button
                        onClick={() => setActiveTab('maintenance')}
                        className="p-3 rounded-2xl bg-[#F0F7FF] hover:bg-blue-100/70 border border-blue-100 text-blue-700 flex flex-col items-center justify-center text-center gap-1.5 transition cursor-pointer group"
                      >
                        <AlertTriangle className="w-5 h-5 text-rose-600 group-hover:scale-110 transition-transform" />
                        <span className="text-[11px] font-bold leading-tight">Damage List ({activeDamageReports.length})</span>
                      </button>
                    </div>
                  </div>

                  {/* 2. Real Recent Activities Card */}
                  <div className={`rounded-3xl p-5 border shadow-xs flex flex-col justify-between ${
                    darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'
                  }`}>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-blue-600" />
                        <h3 className="text-sm font-bold text-slate-900">
                          {lang === 'am' ? 'የቅርብ እንቅስቃሴዎች' : 'Recent Activities'}
                        </h3>
                      </div>
                      <button
                        onClick={() => setShowAllActivitiesModal(true)}
                        className="text-xs text-blue-600 hover:text-blue-800 font-semibold flex items-center gap-0.5 cursor-pointer"
                      >
                        <span>View All</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>

                    <div className="space-y-3">
                      {activities.slice(0, 3).map((act) => (
                        <div key={act.id} className="flex items-start gap-2.5">
                          <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                            act.type === 'success'
                              ? 'bg-emerald-100 text-emerald-700'
                              : act.type === 'warning'
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-blue-100 text-blue-700'
                          }`}>
                            {act.type === 'warning' ? <AlertTriangle className="w-3 h-3" /> : <Check className="w-3 h-3" />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-slate-800 truncate">{act.title}</p>
                            <p className="text-[10px] text-slate-400">{formatTimeAgo(act.time)}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 3. Room Status Donut Card */}
                  <div className={`rounded-3xl p-5 border shadow-xs flex flex-col justify-between ${
                    darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'
                  }`}>
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-4 h-4 rounded-full border-2 border-teal-500 border-t-transparent animate-spin-slow" />
                      <h3 className="text-sm font-bold text-slate-900">
                        {lang === 'am' ? 'የክፍሎች ሁኔታ' : 'Room Status Overview'}
                      </h3>
                    </div>

                    <div className="flex items-center justify-between gap-3 my-auto">
                      <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
                        <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                          <path
                            className="text-slate-100"
                            strokeWidth="3.8"
                            stroke="currentColor"
                            fill="none"
                            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                          />
                          <path
                            className="text-amber-500 transition-all duration-500"
                            strokeDasharray={`${pendingPercent}, 100`}
                            strokeDashoffset={0}
                            strokeWidth="4"
                            stroke="currentColor"
                            fill="none"
                            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                          />
                          <path
                            className="text-emerald-500 transition-all duration-500"
                            strokeDasharray={`${cleanPercent}, 100`}
                            strokeDashoffset={-pendingPercent}
                            strokeWidth="4.2"
                            strokeLinecap="round"
                            stroke="currentColor"
                            fill="none"
                            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                          />
                        </svg>
                        <div className="absolute text-center">
                          <span className="text-xl font-extrabold text-slate-900">{cleanPercent}%</span>
                        </div>
                      </div>

                      <div className="space-y-1.5 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                          <span className="text-slate-600">Clean</span>
                          <span className="font-bold text-slate-900 ml-auto">{cleanPercent}%</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                          <span className="text-slate-600">Occupied</span>
                          <span className="font-bold text-slate-900 ml-auto">{occupiedPercent}%</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                          <span className="text-slate-600">Pending</span>
                          <span className="font-bold text-slate-900 ml-auto">{pendingPercent}%</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 4. Motivational Card */}
                  <div className="rounded-3xl p-5 bg-gradient-to-br from-[#E2F7EB] via-[#D1F3E0] to-[#BCEDD3] border border-emerald-200/80 shadow-xs flex flex-col justify-between relative overflow-hidden">
                    <div className="absolute -right-4 -bottom-4 text-emerald-600/15 pointer-events-none">
                      <Leaf className="w-28 h-28 transform rotate-12" />
                    </div>

                    <div className="flex items-center gap-2.5 relative z-10">
                      <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-md">
                        <ShieldCheck className="w-6 h-6" />
                      </div>
                      <div>
                        <h4 className="text-sm font-extrabold text-emerald-950 leading-snug">
                          Keep Our Hotel Spotless & Healthy
                        </h4>
                      </div>
                    </div>

                    <div className="mt-4 relative z-10">
                      <button
                        onClick={() => {
                          if (soundEnabled) playHotelChime();
                          showToast('success', 'Housekeeping Pride 🎉', 'Golden Hotel has achieved a 99.4% sanitation compliance score today!');
                        }}
                        className="w-full py-2 px-4 rounded-full bg-[#047857] hover:bg-[#065F46] text-white font-bold text-xs shadow-md transition flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                      >
                        <span>You're Doing Great! 🎉</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* FULL HOTEL ROOMS SANITATION & CLEANLINESS BOARD */}
                <div
                  id="sanitation-board-section"
                  className={`rounded-3xl p-6 border shadow-xs space-y-5 ${
                    darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'
                  }`}
                >
                  <div className="flex flex-col md:flex-row justify-between md:items-center gap-4 border-b pb-4 border-slate-100">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-bold shadow-md">
                        <Layers className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-slate-900">
                          {lang === 'am' ? 'የሆቴሉ ክፍሎች የቀጥታ የጽዳት ሁኔታ ሰሌዳ' : 'Hotel Rooms Cleanliness & Sanitation Board'}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {lang === 'am'
                            ? 'የትኞቹ ክፍሎች እንደቆሸሹ፣ እንደተጸዱ ወይም ብልሽት እንዳለባቸው ይመልከቱ'
                            : 'Live room cleanliness board: inspect dirty vs cleaned rooms and report damages directly'}
                        </p>
                      </div>
                    </div>

                    <div className="relative w-full sm:w-64">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={roomSearch}
                        onChange={(e) => setRoomSearch(e.target.value)}
                        placeholder={lang === 'am' ? 'የክፍል ቁጥር ወይም እንግዳ ይፈልጉ...' : 'Search room # or guest...'}
                        className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-600 transition"
                      />
                      {roomSearch && (
                        <button
                          onClick={() => setRoomSearch('')}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Filter Pills with Maintenance count */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => setRoomFilter('ALL')}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                        roomFilter === 'ALL'
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      <span>{lang === 'am' ? 'ሁሉም ክፍሎች' : 'All Rooms'}</span>
                      <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${roomFilter === 'ALL' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'}`}>
                        {rooms.length}
                      </span>
                    </button>

                    <button
                      onClick={() => setRoomFilter('CLEANING')}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                        roomFilter === 'CLEANING'
                          ? 'bg-amber-600 text-white shadow-sm'
                          : 'bg-amber-50 text-amber-900 hover:bg-amber-100 border border-amber-200'
                      }`}
                    >
                      <span>🧹 {lang === 'am' ? 'የቆሸሹ / ጽዳት ላይ' : 'Dirty / Needs Cleaning'}</span>
                      <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${roomFilter === 'CLEANING' ? 'bg-white/20 text-white' : 'bg-amber-200 text-amber-900'}`}>
                        {cleaningRooms.length}
                      </span>
                    </button>

                    <button
                      onClick={() => setRoomFilter('AVAILABLE')}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                        roomFilter === 'AVAILABLE'
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'bg-emerald-50 text-emerald-900 hover:bg-emerald-100 border border-emerald-200'
                      }`}
                    >
                      <span>✓ {lang === 'am' ? 'የጸዱ እና ዝግጁ' : 'Clean & Ready'}</span>
                      <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${roomFilter === 'AVAILABLE' ? 'bg-white/20 text-white' : 'bg-emerald-200 text-emerald-900'}`}>
                        {availableRooms.length}
                      </span>
                    </button>

                    <button
                      onClick={() => setRoomFilter('OCCUPIED')}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                        roomFilter === 'OCCUPIED'
                          ? 'bg-purple-600 text-white shadow-sm'
                          : 'bg-purple-50 text-purple-900 hover:bg-purple-100 border border-purple-200'
                      }`}
                    >
                      <span>👤 {lang === 'am' ? 'የተያዙ ክፍሎች' : 'Occupied'}</span>
                      <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${roomFilter === 'OCCUPIED' ? 'bg-white/20 text-white' : 'bg-purple-200 text-purple-900'}`}>
                        {occupiedRooms.length}
                      </span>
                    </button>

                    {/* Filter for Maintenance */}
                    <button
                      onClick={() => setRoomFilter('MAINTENANCE')}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                        roomFilter === 'MAINTENANCE'
                          ? 'bg-rose-600 text-white shadow-sm'
                          : 'bg-rose-50 text-rose-900 hover:bg-rose-100 border border-rose-200'
                      }`}
                    >
                      <span>🛠️ {lang === 'am' ? 'ብልሽት ያለባቸው' : 'Damage / Maintenance'}</span>
                      <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${roomFilter === 'MAINTENANCE' ? 'bg-white/20 text-white' : 'bg-rose-200 text-rose-900'}`}>
                        {activeDamageReports.length}
                      </span>
                    </button>
                  </div>

                  {/* Rooms Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3.5">
                    {filteredRooms.map((rm) => {
                      const isCleaning = rm.status === 'Cleaning';
                      const isAvailable = rm.status === 'Available';
                      const isOccupied = rm.status === 'Occupied';
                      const hasMaint = rm.has_maintenance;

                      return (
                        <div
                          key={rm.room_number}
                          className={`p-4 rounded-2xl border transition-all duration-200 flex flex-col justify-between space-y-3 relative overflow-hidden ${
                            hasMaint
                              ? 'bg-rose-50/70 border-2 border-rose-400 shadow-sm ring-2 ring-rose-400/20'
                              : isCleaning
                              ? 'bg-amber-50/80 border-2 border-amber-400 shadow-xs ring-2 ring-amber-400/20'
                              : isAvailable
                              ? 'bg-white border-slate-200 hover:border-emerald-300 shadow-2xs'
                              : 'bg-purple-50/60 border-purple-200'
                          }`}
                        >
                          {/* Maintenance Flag Ribbon if issue exists */}
                          {hasMaint && (
                            <div className="bg-rose-600 text-white text-[9px] font-bold px-2 py-0.5 rounded-b-md text-center tracking-wide -mt-4 -mx-4 mb-2 flex items-center justify-center gap-1">
                              <Wrench className="w-2.5 h-2.5" />
                              <span>MAINTENANCE REPORTED</span>
                            </div>
                          )}

                          <div className="flex items-center justify-between">
                            <span
                              className={`font-mono font-bold text-sm px-2.5 py-0.5 rounded-lg ${
                                isCleaning
                                  ? 'bg-amber-500 text-white'
                                  : isAvailable
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-purple-600 text-white'
                              }`}
                            >
                              Room {rm.room_number}
                            </span>

                            <span className="text-[11px] font-semibold text-slate-500">
                              Fl. {rm.floor_number || rm.room_number[0]}
                            </span>
                          </div>

                          <div>
                            <p className={`text-xs font-bold flex items-center gap-1 ${
                              isCleaning ? 'text-amber-700' : isAvailable ? 'text-emerald-700' : 'text-purple-700'
                            }`}>
                              {isCleaning ? '🧹 Needs Cleaning' : isAvailable ? '✓ Clean & Available' : '👤 Occupied'}
                            </p>
                            {rm.guest_name && (
                              <p className="text-[11px] text-slate-500 truncate mt-0.5">
                                Guest: <span className="font-semibold text-slate-700">{rm.guest_name}</span>
                              </p>
                            )}
                          </div>

                          {/* Action Buttons */}
                          <div className="pt-2 border-t border-slate-100 flex flex-col gap-1.5">
                            {isCleaning && (
                              <button
                                onClick={() => handleUpdateRoomStatus(rm.room_number, 'Available')}
                                className="w-full py-1.5 px-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs transition flex items-center justify-center gap-1 cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Mark Clean</span>
                              </button>
                            )}

                            {isAvailable && (
                              <button
                                onClick={() => handleUpdateRoomStatus(rm.room_number, 'Cleaning')}
                                className="w-full py-1.5 px-2 bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 rounded-xl text-[11px] font-bold transition flex items-center justify-center gap-1 cursor-pointer"
                              >
                                <span>Mark Dirty</span>
                              </button>
                            )}

                            {/* REPORT ISSUE / DAMAGE BUTTON FOR ALL ROOMS */}
                            <button
                              onClick={() => handleOpenReportModal(rm.room_number)}
                              className="w-full py-1 px-2 bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 border border-slate-200 hover:border-rose-300 rounded-xl text-[10px] font-bold transition flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <Wrench className="w-3 h-3 text-amber-600" />
                              <span>{lang === 'am' ? 'የብልሽት ሪፖርት' : 'Report Damage'}</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {/* TAB 2: CHECKOUT QUEUE VIEW */}
            {activeTab === 'queue' && (
              <div className="space-y-6">
                <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs flex flex-col md:flex-row justify-between md:items-center gap-4">
                  <div>
                    <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                      <BedDouble className="w-6 h-6 text-amber-600" />
                      <span>Checkout Turnover Cleaning Queue</span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Manage and dispatch immediate turnover cleanings triggered from Reception desk checkouts.
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      onClick={() => handleSimulateCheckout('302')}
                      className="px-3.5 py-2 bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 rounded-xl text-xs font-bold transition cursor-pointer"
                    >
                      + Simulate New Checkout
                    </button>
                    {pendingTurnovers.length > 0 && (
                      <button
                        onClick={handleMarkAllClean}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
                      >
                        ✓ Mark All Cleaned
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {(['ALL', 'Urgent', 'High', 'Normal'] as const).map((p) => (
                    <button
                      key={p}
                      onClick={() => setQueuePriorityFilter(p)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                        queuePriorityFilter === p
                          ? 'bg-slate-900 text-white shadow-xs'
                          : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {p === 'ALL' ? 'All Priorities' : p}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {filteredQueueTasks.length === 0 ? (
                    <div className="col-span-full py-16 text-center bg-white rounded-3xl border border-slate-200">
                      <CheckCheck className="w-12 h-12 text-emerald-500 mx-auto mb-2" />
                      <h4 className="font-bold text-slate-800">No Pending Turnover Cleanings!</h4>
                      <p className="text-xs text-slate-500 mt-1">All hotel rooms have been turnover cleaned and inspected.</p>
                    </div>
                  ) : (
                    filteredQueueTasks.map((t) => (
                      <div key={t.id} className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs space-y-4 flex flex-col justify-between">
                        <div className="flex items-center justify-between">
                          <span className="px-3 py-1 rounded-full bg-red-500 text-white font-bold text-xs">
                            Room {t.room_number}
                          </span>
                          <span className="text-xs text-slate-500 flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-amber-600" />
                            {t.checkout_time || '07:48 PM'}
                          </span>
                        </div>

                        <div>
                          <h4 className="font-bold text-slate-900 text-sm">{t.type}</h4>
                          <p className="text-xs text-slate-500 mt-0.5">Guest: {t.guest_name || 'Checked-out Guest'}</p>
                        </div>

                        <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 text-xs text-slate-600">
                          {t.notes || 'Full turnover, sanitization, linen swap.'}
                        </div>

                        {t.assigned_to && (
                          <div className="flex items-center gap-1.5 text-xs text-emerald-700 font-semibold bg-emerald-50 p-2 rounded-xl">
                            <UserCheck className="w-4 h-4 text-emerald-600" />
                            <span>Assigned to: {t.assigned_to}</span>
                          </div>
                        )}

                        <div className="pt-2 border-t flex items-center justify-end gap-2">
                          <button
                            onClick={() => setSelectedTaskForAssign(t)}
                            className="px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-xl text-xs font-bold transition"
                          >
                            Assign Staff
                          </button>
                          <button
                            onClick={() => handleMarkCleaned(t.id, t.room_number, t.assigned_to)}
                            className="px-4 py-1.5 bg-emerald-600 text-white hover:bg-emerald-700 rounded-xl text-xs font-bold shadow-xs transition"
                          >
                            Mark Clean
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: DAMAGE & MAINTENANCE MANAGEMENT (NEW TAB) */}
            {activeTab === 'maintenance' && (
              <div className="space-y-6">
                <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs flex flex-col md:flex-row justify-between md:items-center gap-4">
                  <div>
                    <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                      <Wrench className="w-6 h-6 text-amber-600" />
                      <span>In-Room Damage & Maintenance Management</span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Report breakdowns, malfunctions, and repair needs found in occupied guest rooms to Engineering & Front Desk.
                    </p>
                  </div>

                  <button
                    onClick={() => handleOpenReportModal()}
                    className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-amber-600 to-rose-600 hover:from-amber-700 hover:to-rose-700 text-white rounded-xl text-xs font-bold shadow-md cursor-pointer active:scale-95 transition"
                  >
                    <Wrench className="w-4 h-4" />
                    <span>+ Report New Damage / Malfunction</span>
                  </button>
                </div>

                {/* Maintenance Tickets Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {maintenanceReports.length === 0 ? (
                    <div className="col-span-full py-16 text-center bg-white rounded-3xl border border-slate-200">
                      <ShieldCheck className="w-12 h-12 text-emerald-500 mx-auto mb-2" />
                      <h4 className="font-bold text-slate-800">No Damage or Repair Reports!</h4>
                      <p className="text-xs text-slate-500 mt-1">All in-room appliances, plumbing, and electronics are operating perfectly.</p>
                    </div>
                  ) : (
                    maintenanceReports.map((m) => {
                      const isResolved = m.status === 'Resolved';

                      return (
                        <div
                          key={m.id}
                          className={`rounded-3xl p-5 border shadow-xs space-y-4 flex flex-col justify-between transition ${
                            isResolved
                              ? 'bg-slate-50/70 border-slate-200 opacity-75'
                              : m.severity === 'Urgent'
                              ? 'bg-rose-50/50 border-rose-300 ring-2 ring-rose-400/20'
                              : 'bg-amber-50/40 border-amber-300'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between mb-2">
                              <span className="px-3 py-1 rounded-full bg-slate-900 text-white font-mono font-bold text-xs">
                                Room {m.room_number}
                              </span>
                              <div className="flex items-center gap-1.5">
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  m.severity === 'Urgent'
                                    ? 'bg-red-100 text-red-800 border border-red-300 animate-pulse'
                                    : 'bg-amber-100 text-amber-800 border border-amber-300'
                                }`}>
                                  {m.severity}
                                </span>
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  isResolved ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'
                                }`}>
                                  {m.status}
                                </span>
                              </div>
                            </div>

                            <h4 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                              {m.category === 'AC / HVAC' && <Wind className="w-4 h-4 text-blue-600" />}
                              {m.category === 'Plumbing & Water' && <Droplets className="w-4 h-4 text-cyan-600" />}
                              {m.category === 'Electrical & Lights' && <Zap className="w-4 h-4 text-amber-600" />}
                              {m.category === 'TV & Electronics' && <Tv className="w-4 h-4 text-purple-600" />}
                              {m.category === 'Door Lock & Keycard' && <Key className="w-4 h-4 text-emerald-600" />}
                              <span>{m.category}</span>
                            </h4>

                            <p className="text-xs text-slate-500 mt-0.5">
                              Guest: <span className="font-semibold text-slate-700">{m.guest_name || 'In-House Guest'}</span>
                              {m.guest_in_room && <span className="ml-1.5 text-rose-600 font-bold">(Guest In Room)</span>}
                            </p>
                          </div>

                          <div className="bg-white/90 p-3 rounded-2xl border border-slate-200 text-xs text-slate-700 leading-relaxed">
                            {m.description}
                          </div>

                          {/* Folio Charge Badge or Button */}
                          {m.charged_to_folio && m.damage_charge_etb ? (
                            <div className="px-3 py-2 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-1.5 text-[11px] font-bold text-emerald-800">
                              <span>💳</span>
                              <span>ETB {m.damage_charge_etb.toLocaleString()} — Charged to Folio</span>
                            </div>
                          ) : !isResolved && (
                            <button
                              type="button"
                              onClick={() => { setQuickChargeReport(m); setQuickChargeAmount(''); }}
                              className="w-full px-3 py-1.5 bg-amber-50 border border-amber-300 hover:bg-amber-100 text-amber-800 rounded-xl text-[11px] font-bold flex items-center gap-1.5 justify-center cursor-pointer transition"
                            >
                              <span>⚠️</span>
                              <span>{lang === 'am' ? 'እንግዳን ቻርጀ ያድርጉ?' : 'Charge Guest?'} (Add to Folio)</span>
                            </button>
                          )}

                          <div className="pt-2 border-t flex items-center justify-between text-[11px] text-slate-500">
                            <span>By: {m.reported_by}</span>
                            {!isResolved ? (
                              <button
                                onClick={() => handleResolveMaintenance(m.id, m.room_number)}
                                className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold shadow-xs transition flex items-center gap-1 cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Mark Resolved</span>
                              </button>
                            ) : (
                              <span className="text-emerald-600 font-bold flex items-center gap-1">
                                <CheckCheck className="w-4 h-4" /> Fixed
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* TAB 4: QUALITY INSPECTIONS VIEW */}
            {activeTab === 'inspections' && (
              <div className="space-y-6">
                <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs">
                  <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                    <CheckSquare className="w-6 h-6 text-emerald-600" />
                    <span>Room Sanitation & Quality Audit Inspection</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Conduct standard 5-point room cleanliness inspections before releasing room keys to Front Desk.
                  </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-6 bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-5">
                    <h4 className="font-bold text-slate-900 text-base">New Room Inspection Audit</h4>

                    <form onSubmit={handleSubmitInspection} className="space-y-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Select Room to Inspect</label>
                        <select
                          value={inspectRoom}
                          onChange={(e) => setInspectRoom(e.target.value)}
                          className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                        >
                          {rooms.map((r) => (
                            <option key={r.room_number} value={r.room_number}>
                              Room {r.room_number} ({r.status})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-2.5 pt-2">
                        <label className="block text-xs font-bold text-slate-700">Sanitation Checklist</label>
                        {[
                          { key: 'linen', label: '1. Fresh Linen & Spotless Pillows' },
                          { key: 'bathroom', label: '2. Bathroom Deep Sanitized & Towels Replaced' },
                          { key: 'amenities', label: '3. Complimentary Amenities & Minibar Restocked' },
                          { key: 'surfaces', label: '4. Vacuumed Floor & Dusted Furniture' },
                          { key: 'electronics', label: '5. AC, Lighting & TV Electronics Functional' },
                        ].map((chk) => (
                          <label key={chk.key} className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-slate-50 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={(checklist as any)[chk.key]}
                              onChange={(e) => setChecklist({ ...checklist, [chk.key]: e.target.checked })}
                              className="rounded text-emerald-600 w-4 h-4"
                            />
                            <span className="text-xs text-slate-800 font-medium">{chk.label}</span>
                          </label>
                        ))}
                      </div>

                      <div className="pt-2">
                        <label className="block text-xs font-bold text-slate-700 mb-1">Cleanliness Rating</label>
                        <div className="flex items-center gap-2">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <button
                              type="button"
                              key={s}
                              onClick={() => setInspectRating(s)}
                              className={`p-1.5 rounded-lg text-lg transition ${
                                s <= inspectRating ? 'text-amber-400' : 'text-slate-300'
                              }`}
                            >
                              ★
                            </button>
                          ))}
                          <span className="text-xs font-bold text-slate-600 ml-2">{inspectRating} / 5 Stars</span>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Supervisor Audit Comments</label>
                        <textarea
                          rows={2}
                          value={inspectNotes}
                          onChange={(e) => setInspectNotes(e.target.value)}
                          placeholder="Passed pristine standards, approved for VIP arrival..."
                          className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                        />
                      </div>

                      <button
                        type="submit"
                        className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md transition"
                      >
                        Submit Inspection & Approve Room
                      </button>
                    </form>
                  </div>

                  <div className="lg:col-span-6 bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-4">
                    <h4 className="font-bold text-slate-900 text-base">Recent Inspection Audits</h4>
                    <div className="space-y-3">
                      {inspections.length === 0 ? (
                        <p className="text-xs text-slate-400 py-8 text-center">No inspections recorded yet. Submit one using the form.</p>
                      ) : (
                        inspections.slice(0, 5).map((ins) => (
                          <div key={ins.id} className="p-3 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between">
                            <div>
                              <p className="text-xs font-bold text-slate-900">Room {ins.room_number}</p>
                              <p className="text-[11px] text-slate-500">Auditor: {ins.inspector} • {ins.date}</p>
                              <p className="text-[11px] text-slate-600 italic mt-0.5">&ldquo;{ins.notes}&rdquo;</p>
                            </div>
                            <div className="text-right">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                ins.passed ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                              }`}>
                                {ins.passed ? 'PASSED' : 'REWORK'}
                              </span>
                              <p className="text-xs font-bold text-amber-500 mt-1">★ {ins.rating}/5</p>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 5: REPORTS & ANALYTICS VIEW */}
            {activeTab === 'reports' && (
              <div className="space-y-6">
                <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs flex flex-col md:flex-row justify-between md:items-center gap-4">
                  <div>
                    <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                      <BarChart2 className="w-6 h-6 text-blue-600" />
                      <span>Housekeeping Performance & Analytics Report</span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Turnover speeds, staff cleanings leaderboards, and cleanliness compliance logs.
                    </p>
                  </div>

                  <button
                    onClick={() => {
                      showToast('success', 'Report Exported', 'Cleanliness audit exported to CSV format.');
                    }}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Export CSV</span>
                  </button>
                </div>

                <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-4">
                  <h4 className="font-bold text-slate-900 text-base">Housekeeping Staff Leaderboard</h4>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                        <tr>
                          <th className="p-3">Staff Name</th>
                          <th className="p-3">Role</th>
                          <th className="p-3">Shift</th>
                          <th className="p-3">Rooms Cleaned (Today / Month)</th>
                          <th className="p-3">Inspection Pass Rate</th>
                          <th className="p-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {cleaners.map((c, i) => (
                          <tr key={c.name} className="hover:bg-slate-50">
                            <td className="p-3 font-bold text-slate-900 flex items-center gap-2">
                              <span className="w-5 h-5 rounded-full bg-slate-200 flex items-center justify-center text-[10px]">{i + 1}</span>
                              <span>{c.name}</span>
                            </td>
                            <td className="p-3 text-slate-600">{c.role}</td>
                            <td className="p-3 text-slate-600">{c.shift}</td>
                            <td className="p-3 font-bold text-slate-900">{c.roomsActive} today / {c.totalCleaned} total</td>
                            <td className="p-3 text-emerald-600 font-bold">98.5%</td>
                            <td className="p-3">
                              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                                Active On Floor
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 6: SETTINGS VIEW */}
            {activeTab === 'settings' && (
              <div className="space-y-6 max-w-2xl">
                <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs">
                  <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                    <Settings2 className="w-6 h-6 text-slate-700" />
                    <span>Housekeeping Board Preferences</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">Configure audio alerts, auto-sync intervals, and cleaning parameters.</p>
                </div>

                <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-slate-900">Audio Chime on Checkout Alerts</p>
                      <p className="text-[11px] text-slate-500">Play pleasant hotel bell chime when reception checks out a guest</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={playHotelChime}
                        className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 flex items-center gap-1"
                      >
                        <Play className="w-3 h-3 text-emerald-600" />
                        <span>Test Sound</span>
                      </button>
                      <button
                        onClick={() => setSoundEnabled(!soundEnabled)}
                        className={`p-2 rounded-xl border text-xs font-bold ${
                          soundEnabled ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {soundEnabled ? 'Enabled' : 'Muted'}
                      </button>
                    </div>
                  </div>

                  <div className="pt-3 border-t">
                    <label className="block text-xs font-bold text-slate-900 mb-1">Auto-Refresh Interval (Seconds)</label>
                    <select
                      value={autoRefreshSecs}
                      onChange={(e) => setAutoRefreshSecs(Number(e.target.value))}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                    >
                      <option value={5}>Every 5 Seconds (Ultra Live)</option>
                      <option value={10}>Every 10 Seconds (Recommended)</option>
                      <option value={30}>Every 30 Seconds</option>
                      <option value={60}>Every 60 Seconds</option>
                    </select>
                  </div>

                  <div className="pt-3 border-t">
                    <label className="block text-xs font-bold text-slate-900 mb-1">Target Turnover Cleaning Time (Minutes / Room)</label>
                    <input
                      type="number"
                      value={targetCleanMinutes}
                      onChange={(e) => setTargetCleanMinutes(Number(e.target.value))}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                    />
                  </div>

                  <div className="pt-3 border-t">
                    <button
                      onClick={() => {
                        localStorage.removeItem('golden_hotel_housekeeping_tasks');
                        localStorage.removeItem('golden_hotel_cleaning_history');
                        localStorage.removeItem('golden_hotel_housekeeping_activities');
                        localStorage.removeItem('golden_hotel_maintenance_reports');
                        loadHousekeepingData();
                        showToast('info', 'Demo Data Reset', 'Housekeeping records and baseline metrics re-initialized.');
                      }}
                      className="px-4 py-2 border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl text-xs font-bold"
                    >
                      Reset / Re-seed Demo Data
                    </button>
                  </div>
                </div>
              </div>
            )}

          </main>
        </div>

        {/* ========================================================= */}
        {/* REPORT ROOM DAMAGE & MAINTENANCE MODAL (NEW) */}
        {/* ========================================================= */}
        {isReportDamageModalOpen && (
          <div className="fixed inset-0 z-[9999] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
                    <Wrench className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      {lang === 'am' ? 'የክፍል ብልሽት / ጥገና ሪፖርት ማድረጊያ' : 'Report Room Damage & Malfunction'}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Send instant repair dispatch to Maintenance & notify Reception
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setIsReportDamageModalOpen(false)}
                  className="p-1 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmitDamageReport} className="space-y-4">
                {/* Room Selector */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {lang === 'am' ? 'ብልሽት ያለበት ክፍል ይምረጡ' : 'Select Room'}
                  </label>
                  <select
                    value={reportRoomNum}
                    onChange={(e) => setReportRoomNum(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                  >
                    {rooms.map((r) => (
                      <option key={r.room_number} value={r.room_number}>
                        Room {r.room_number} ({r.status}) {r.guest_name ? `• Guest: ${r.guest_name}` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Category & Severity Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {lang === 'am' ? 'የብልሽት አይነት' : 'Damage Category'}
                    </label>
                    <select
                      value={reportCategory}
                      onChange={(e) => setReportCategory(e.target.value as any)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                    >
                      <option value="AC / HVAC">❄️ AC / HVAC / Temperature</option>
                      <option value="Plumbing & Water">🚿 Plumbing & Water Leak</option>
                      <option value="Electrical & Lights">💡 Electrical & Lighting</option>
                      <option value="TV & Electronics">📺 TV & Electronics / Wi-Fi</option>
                      <option value="Door Lock & Keycard">🚪 Door Lock / Keycard</option>
                      <option value="Furniture & Glass">🪟 Furniture / Window / Bed</option>
                      <option value="Other Damage">⚠️ Other / Sanitation Hazard</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {lang === 'am' ? 'አስቸኳይነት (Severity)' : 'Severity Level'}
                    </label>
                    <select
                      value={reportSeverity}
                      onChange={(e) => setReportSeverity(e.target.value as any)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                    >
                      <option value="Urgent">🚨 Urgent (Immediate Technician)</option>
                      <option value="High">⚠️ High Priority</option>
                      <option value="Medium">🟡 Medium (Normal Daytime Repair)</option>
                      <option value="Low">🟢 Low (Cosmetic Touchup)</option>
                    </select>
                  </div>
                </div>

                {/* Guest In-Room Toggle */}
                <div className="bg-amber-50/70 border border-amber-200 p-3 rounded-2xl flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-amber-900">
                      {lang === 'am' ? 'እንግዳው በክፍሉ ውስጥ አለ?' : 'Is Guest Currently Inside Room?'}
                    </p>
                    <p className="text-[10px] text-amber-700">
                      Technician will knock politely or wait for guest clearance
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReportGuestInRoom(!reportGuestInRoom)}
                    className={`px-3 py-1 rounded-full text-xs font-bold transition ${
                      reportGuestInRoom ? 'bg-amber-600 text-white shadow-xs' : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {reportGuestInRoom ? 'Yes, Inside' : 'No, Outside'}
                  </button>
                </div>

                {/* Description with Presets */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-bold text-slate-700">
                      {lang === 'am' ? 'የብልሽቱ ዝርዝር ማብራሪያ' : 'Damage Details & Specifics'}
                    </label>
                    <span className="text-[10px] text-slate-400">Click a preset below or type</span>
                  </div>

                  {/* Preset chips */}
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {presetDamages.map((preset, idx) => (
                      <button
                        type="button"
                        key={idx}
                        onClick={() => setReportDesc(preset)}
                        className="px-2 py-0.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-medium transition cursor-pointer"
                      >
                        + {preset.slice(0, 24)}...
                      </button>
                    ))}
                  </div>

                  <textarea
                    rows={3}
                    value={reportDesc}
                    onChange={(e) => setReportDesc(e.target.value)}
                    placeholder="Describe exact breakdown, location in room, and necessary tools..."
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-600"
                    required
                  />
                </div>

                {/* Charge to Guest Folio Section */}
                <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-base">💳</span>
                      <div>
                        <p className="text-xs font-bold text-emerald-900">
                          {lang === 'am' ? 'ግዳቱን ወደ እንግዳ ፎሊዮ (ቢሉ) ቻርጀ ያድርጉ' : 'Charge Damage Cost to Guest Folio?'}
                        </p>
                        <p className="text-[10px] text-emerald-700">
                          {lang === 'am' ? 'መጠኑ ወደ በተሰብ ደረሰኝ ዝርዘተር ይጨምራል' : 'Amount will be added to guest checkout invoice automatically'}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setReportChargeEnabled(!reportChargeEnabled)}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        reportChargeEnabled ? 'bg-emerald-600' : 'bg-slate-300'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-lg ring-0 transition-transform duration-200 ease-in-out ${
                          reportChargeEnabled ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  {reportChargeEnabled && (
                    <div className="space-y-2.5 pt-1 border-t border-emerald-200">
                      <div>
                        <label className="block text-xs font-bold text-emerald-900 mb-1">
                          {lang === 'am' ? 'የግዳት ክፍያ መጠን (ETB)' : 'Damage Charge Amount (ETB)'}
                        </label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-emerald-700">ETB</span>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={reportChargeAmount}
                            onChange={(e) => setReportChargeAmount(e.target.value)}
                            placeholder="e.g. 1500"
                            className="w-full pl-12 pr-3 py-2.5 bg-white border border-emerald-300 rounded-xl text-sm font-bold text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-600"
                          />
                        </div>
                      </div>
                      <div className="p-2.5 bg-emerald-100 rounded-xl text-[11px] text-emerald-800 flex items-center gap-2">
                        <span>✅</span>
                        <span>
                          {lang === 'am'
                            ? `ክፍያ ለ${rooms.find(r => String(r.room_number) === String(reportRoomNum))?.guest_name || 'እንግዳ'} ቢሉ ላይ ሲቀር ሪሰፍሽን ያሳዘዛተሾል።`
                            : `Charge will post to ${rooms.find(r => String(r.room_number) === String(reportRoomNum))?.guest_name || 'Guest'}'s folio & Reception notified instantly.`}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Department Notification Notice */}
                <div className="p-2.5 bg-blue-50 border border-blue-200 rounded-xl text-[11px] text-blue-800 flex items-center gap-2">
                  <Info className="w-4 h-4 shrink-0 text-blue-600" />
                  <span>Submitting will instantly notify Maintenance Technicians, Front Desk, and General Manager.</span>
                </div>

                {/* Submit Actions */}
                <div className="flex items-center justify-end gap-2.5 pt-2 border-t">
                  <button
                    type="button"
                    onClick={() => setIsReportDamageModalOpen(false)}
                    className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-gradient-to-r from-amber-600 to-rose-600 hover:from-amber-700 hover:to-rose-700 text-white rounded-xl text-xs font-bold shadow-md cursor-pointer flex items-center gap-1.5"
                  >
                    <Wrench className="w-3.5 h-3.5" />
                    <span>Send Repair Dispatch</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* ASSIGN CLEANER MODAL */}
        {/* ========================================================= */}
        {selectedTaskForAssign && (
          <div className="fixed inset-0 z-[9999] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-in zoom-in-95 duration-200">
              <div className="flex items-center justify-between border-b pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                    <UserCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      {lang === 'am' ? 'የጽዳት ሰራተኛ መመደቢያ' : 'Assign Cleaner'}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Room {selectedTaskForAssign.room_number} • Turnover Cleaning
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setSelectedTaskForAssign(null)}
                  className="p-1 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleConfirmAssign} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    {lang === 'am' ? 'ሰራተኛ ይምረጡ' : 'Select Housekeeping Staff'}
                  </label>
                  <div className="space-y-2">
                    {cleaners.map((cleaner) => (
                      <label
                        key={cleaner.name}
                        className={`flex items-center justify-between p-3 rounded-2xl border cursor-pointer transition ${
                          selectedCleaner === cleaner.name
                            ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-500/20'
                            : 'bg-slate-50 border-slate-200 hover:bg-slate-100/70'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="radio"
                            name="cleaner"
                            value={cleaner.name}
                            checked={selectedCleaner === cleaner.name}
                            onChange={(e) => setSelectedCleaner(e.target.value)}
                            className="text-emerald-600 focus:ring-emerald-500"
                          />
                          <div>
                            <p className="text-xs font-bold text-slate-900">{cleaner.name}</p>
                            <p className="text-[10px] text-slate-500">{cleaner.role} • {cleaner.shift}</p>
                          </div>
                        </div>

                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                          {cleaner.roomsActive} active
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Priority</label>
                  <div className="flex gap-2">
                    {(['Urgent', 'High', 'Normal'] as const).map((pr) => (
                      <button
                        type="button"
                        key={pr}
                        onClick={() => setCleaningPriority(pr)}
                        className={`flex-1 py-1.5 rounded-xl text-xs font-bold border transition ${
                          cleaningPriority === pr
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-slate-50 text-slate-600 border-slate-200'
                        }`}
                      >
                        {pr}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    {lang === 'am' ? 'ልዩ ማስታወሻ ወይም መመሪያ' : 'Special Instructions / Notes'}
                  </label>
                  <textarea
                    rows={2}
                    value={cleaningNote}
                    onChange={(e) => setCleaningNote(e.target.value)}
                    placeholder="Full linen renewal, restroom deep sanitize..."
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-600"
                  />
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedTaskForAssign(null)}
                    className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md cursor-pointer"
                  >
                    Dispatch Now
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* VIEW ALL ACTIVITIES MODAL */}
        {/* ========================================================= */}
        {showAllActivitiesModal && (
          <div className="fixed inset-0 z-[9999] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[85vh] flex flex-col">
              <div className="flex items-center justify-between border-b pb-3">
                <div className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-blue-600" />
                  <h3 className="text-base font-bold text-slate-900">Housekeeping Activity Logs</h3>
                </div>
                <button
                  onClick={() => setShowAllActivitiesModal(false)}
                  className="p-1 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                {activities.map((a) => (
                  <div key={a.id} className="p-3 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                        a.type === 'success'
                          ? 'bg-emerald-100 text-emerald-700'
                          : a.type === 'warning'
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-blue-100 text-blue-700'
                      }`}>
                        {a.type === 'warning' ? <AlertTriangle className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5" />}
                      </div>
                      <span className="text-xs font-bold text-slate-800">{a.title}</span>
                    </div>
                    <span className="text-[10px] text-slate-400 font-medium shrink-0">{formatTimeAgo(a.time)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

      </div>

        {/* ========================================================= */}
        {/* QUICK CHARGE TO FOLIO MODAL (from Damage & Repairs tab)   */}
        {/* ========================================================= */}
        {quickChargeReport && (
          <div className="fixed inset-0 z-[9999] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-in zoom-in-95 duration-200">
              <div className="flex items-center justify-between border-b pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-lg">
                    💳
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      {lang === 'am' ? 'ወደ እንግዳ ፎሊዮ ቻርጀ ያድርጉ' : 'Charge Damage to Guest Folio'}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Room {quickChargeReport.room_number} &bull; {quickChargeReport.guest_name || 'In-House Guest'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setQuickChargeReport(null)}
                  className="p-1 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleQuickCharge} className="space-y-4">
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-900">
                  <p className="font-bold mb-1">{quickChargeReport.category}</p>
                  <p className="text-amber-800 leading-relaxed">{quickChargeReport.description}</p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    {lang === 'am' ? 'የግዳት ክፍያ መጠን (ETB)' : 'Damage Charge Amount (ETB)'}
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-emerald-700">ETB</span>
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      value={quickChargeAmount}
                      onChange={(e) => setQuickChargeAmount(e.target.value)}
                      placeholder="Enter amount..."
                      autoFocus
                      className="w-full pl-14 pr-3 py-3 bg-slate-50 border border-slate-200 rounded-xl text-base font-bold text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-600"
                      required
                    />
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1">
                    {lang === 'am' ? 'መጠኑ ሪሰፍሽን ደረሰኝ ዝርዘተር ላይ ይጨምራል' : 'Amount posts directly to guest checkout invoice'}
                  </p>
                </div>

                <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-[11px] text-emerald-800 flex items-center gap-2">
                  <span>✅</span>
                  <span>
                    {lang === 'am'
                      ? 'ሪሰፍሽን፣ አካወንታንት እና ማናጀር ወዲያው ያሳዘዛት፣ ክፍያ በመወታካት ደረሰኝ ላይ ይታያላል።'
                      : 'Receptionist, Accountant & Manager notified instantly. Charge appears on checkout invoice.'}
                  </span>
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-1 border-t">
                  <button
                    type="button"
                    onClick={() => setQuickChargeReport(null)}
                    className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl text-xs font-bold shadow-md cursor-pointer flex items-center gap-2"
                  >
                    <span>💳</span>
                    <span>{lang === 'am' ? 'ወደ ቢሉ ጀምር' : 'Add to Guest Folio'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

    </RoleGuard>
  );
}
