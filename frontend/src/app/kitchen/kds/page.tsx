'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ChefHat,
  CheckCircle2,
  Flame,
  AlertTriangle,
  Bell,
  Volume2,
  VolumeX,
  RefreshCw,
  Utensils,
  Coffee,
  Star,
  CheckCheck,
  Timer,
  Clock,
  Sun,
  User,
  LayoutGrid,
  Search,
  SlidersHorizontal,
  Settings,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Wifi,
  WifiOff,
  Palette,
  Globe,
  Menu,
  X,
  LogIn,
  LogOut,
} from 'lucide-react';
import API from '@/services/api';
import { useLanguage } from '@/context/LanguageContext';
import { useAuth } from '@/context/AuthContext';

// ─── Types ──────────────────────────────────────────────────────────────────
interface KdsOrder {
  order_id: string | number;
  item_name: string;
  quantity: number;
  unit_price: number;
  order_status: string;
  kds_status: 'Pending' | 'In Progress' | 'Ready' | 'Served';
  kds_category: string;
  ticket_number: string;
  special_notes?: string;
  prep_time_minutes: number;
  ordered_at: string;
  guest_name?: string;
  room_number?: string;
  table_number?: string;
  waiter_name?: string;
  waiter_id?: string;
}

// ─── Dish & Drink Image Resolver ─────────────────────────────────────────────
const getItemImage = (name: string, category?: string): string => {
  const n = (name || '').toLowerCase();
  const c = (category || '').toLowerCase();

  // Steaks & Meats (Wagyu, Ribeye, Tibs)
  if (
    n.includes('wagyu') ||
    n.includes('steak') ||
    n.includes('ribeye') ||
    n.includes('tibs') ||
    n.includes('ጥብስ') ||
    n.includes('ስጋ') ||
    n.includes('meat')
  ) {
    return '/images/food_steak.jpg';
  }

  // Caviar & High Gourmet
  if (n.includes('caviar') || n.includes('brioche') || n.includes('sovereign')) {
    return 'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&w=600&q=80';
  }

  // Juices & Smoothies
  if (n.includes('juice') || n.includes('ጭማቂ') || n.includes('smoothie') || n.includes('ፍራፍሬ')) {
    return 'https://images.unsplash.com/photo-1613478223719-2ab802602423?auto=format&fit=crop&w=600&q=80';
  }

  // Wines & Champagne
  if (
    n.includes('margaux') ||
    n.includes('château') ||
    n.includes('chateau') ||
    n.includes('wine') ||
    n.includes('ወይን') ||
    n.includes('champagne') ||
    n.includes('vintage')
  ) {
    return 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=600&q=80';
  }

  // Cocktails & Bar drinks
  if (n.includes('cocktail') || n.includes('ኮክቴል') || c === 'drinks' || c.includes('መጠጥ')) {
    return '/images/drink_cocktail.jpg';
  }

  // Coffee & Hot Drinks
  if (n.includes('coffee') || n.includes('ቡና') || n.includes('espresso') || n.includes('macchiato')) {
    return 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=600&q=80';
  }

  // Ethiopian Traditional (Doro, Kitfo, Injera)
  if (
    n.includes('doro') ||
    n.includes('ዶሮ') ||
    n.includes('kitfo') ||
    n.includes('ክትፎ') ||
    n.includes('injera') ||
    n.includes('እንጀራ') ||
    c.includes('traditional') ||
    c.includes('heritage')
  ) {
    return '/images/food_ethiopian.jpg';
  }

  // Burgers
  if (n.includes('burger') || n.includes('በርገር')) {
    return 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80';
  }

  // Fish & Salmon
  if (n.includes('salmon') || n.includes('fish') || n.includes('ዓሳ')) {
    return 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=600&q=80';
  }

  // Pizza
  if (n.includes('pizza') || n.includes('ፒዛ')) {
    return 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=600&q=80';
  }

  // Pasta
  if (n.includes('pasta') || n.includes('ፓስታ')) {
    return 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=600&q=80';
  }

  return '/images/food_ethiopian.jpg';
};

const CATEGORY_ICON: Record<string, React.ReactNode> = {
  Food: <Utensils className="w-3.5 h-3.5" />,
  Drinks: <Coffee className="w-3.5 h-3.5" />,
  Breakfast: <Star className="w-3.5 h-3.5" />,
  Desserts: <Star className="w-3.5 h-3.5" />,
};

// ─── Multilingual Dictionary ─────────────────────────────────────────────────
const TX = {
  kdsTitle: { am: 'የኩሽና ሰሌዳ', en: 'Kitchen Display' },
  kdsSubtitle: { am: 'የጎልደን ሆቴል የቀጥታ ማዘዣ ሰሌዳ', en: 'Golden Hotel Live Kitchen Display' },
  tabAll: { am: 'ሁሉም ትዕዛዞች', en: 'All Orders' },
  tabNew: { am: 'አዲስ ትዕዛዞች', en: 'New Orders' },
  tabCooking: { am: 'በማብሰል ላይ', en: 'In Progress' },
  tabReady: { am: 'ዝግጁ የሆኑ', en: 'Ready' },
  tabServed: { am: 'ቀርቧል', en: 'Served' },
  tabCompleted: { am: 'የተጠናቀቁ', en: 'Completed' },
  menu: { am: 'የምግብ ምናሌ', en: 'Menu' },
  settings: { am: 'ቅንብሮች', en: 'Settings' },
  reports: { am: 'ሪፖርቶች', en: 'Reports' },
  collapse: { am: 'አሳንስ', en: 'Collapse' },
  expand: { am: 'አስፋ', en: 'Expand' },
  clearAllBtn: { am: 'ሁሉንም አፅዳ', en: 'Clear All' },
  clearConfirm: {
    am: 'ሁሉንም ነባር ትዕዛዞች "Served" (ቀርቧል) አድርገው ማፅዳት ይፈልጋሉ?',
    en: 'Are you sure you want to mark all active orders as Served?',
  },
  room: { am: 'ክፍል', en: 'Room' },
  restaurant: { am: 'ሬስቶራንት', en: 'Restaurant' },
  qty: { am: 'ብዛት:', en: 'Qty:' },
  startBtn: { am: 'ማብሰል ጀምር', en: 'Start Cooking' },
  readyBtn: { am: 'ዝግጁ አድርግ', en: 'Mark Ready' },
  servedBtn: { am: 'ቀረበ (አጠናቅ)', en: 'Mark Served' },
  overdue: { am: 'ዘግይቷል!', en: 'OVERDUE!' },
  orderedAt: { am: 'የታዘዘበት ሰዓት:', en: 'Ordered at:' },
  connected: { am: 'ተያይዟል', en: 'Connected' },
  disconnected: { am: 'ተቋርጧል', en: 'Disconnected' },
  noOrdersTitle: { am: 'ምንም የሚሰራ ትዕዛዝ የለም', en: 'No Active Orders' },
  noOrdersSub: {
    am: 'እንግዳው ከክፍሉ ምግብ ሲያዝዝ ወዲያውኑ እዚህ ይደርሳል',
    en: 'Guest and restaurant orders will appear here live.',
  },
  footerTag: { am: 'Golden Hotel KDS · የኩሽና ሰሌዳ', en: 'Golden Hotel KDS · Kitchen Display System' },
  footerAuto: { am: 'ራስ-ሰር የቀጥታ ዝማኔ: በየ 8 ሰከንድ', en: 'Live Auto-Sync: Every 8s' },
  soundOn: { am: 'ድምፅ አብራ', en: 'Enable Sound' },
  soundOff: { am: 'ድምፅ አጥፋ', en: 'Mute Sound' },
  refresh: { am: 'አድስ', en: 'Refresh' },
  loading: { am: 'ኩሽና ሰሌዳን በማዘጋጀት ላይ...', en: 'Loading Kitchen Display System...' },
};

// ─── Sound Helpers (With Instant Mute & Zero Overdue Spam) ────────────────────
let activeAudioCtx: AudioContext | null = null;
let activeOscillators: OscillatorNode[] = [];

function stopAllSound() {
  if (typeof window === 'undefined') return;
  try {
    for (const osc of activeOscillators) {
      try {
        osc.stop();
        osc.disconnect();
      } catch {}
    }
    activeOscillators = [];
    if (activeAudioCtx && activeAudioCtx.state !== 'closed') {
      activeAudioCtx.close().catch(() => {});
      activeAudioCtx = null;
    }
  } catch {}
}

function playBeep(type: 'new' | 'ready' | 'urgent', enabled: boolean = true) {
  if (typeof window === 'undefined' || !enabled) {
    stopAllSound();
    return;
  }
  try {
    stopAllSound();
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    activeAudioCtx = ctx;

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const patterns: Record<string, { freq: number; dur: number; count: number }> = {
      new: { freq: 880, dur: 0.18, count: 3 },
      ready: { freq: 660, dur: 0.25, count: 2 },
      urgent: { freq: 1100, dur: 0.12, count: 3 },
    };
    const p = patterns[type];
    for (let i = 0; i < p.count; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = p.freq;
      osc.type = 'sine';
      gain.gain.setValueAtTime(0.18, ctx.currentTime + i * (p.dur + 0.06));
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * (p.dur + 0.06) + p.dur);
      osc.start(ctx.currentTime + i * (p.dur + 0.06));
      osc.stop(ctx.currentTime + i * (p.dur + 0.06) + p.dur);
      activeOscillators.push(osc);
    }
  } catch (_) {
    // Silently ignore if AudioContext blocked
  }
}

// ─── Countdown Component ─────────────────────────────────────────────────────

// ─── Safe Order Date/Time Parser ───
const parseOrderDate = (raw: any): Date => {
  if (!raw) return new Date();
  if (raw instanceof Date) return isNaN(raw.getTime()) ? new Date() : raw;
  let s = String(raw).trim();
  // Check if it's a pure time like "08:15 PM" or "20:15"
  const timeMatch = s.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?$/i);
  if (timeMatch) {
    const now = new Date();
    let hours = parseInt(timeMatch[1], 10);
    const mins = parseInt(timeMatch[2], 10);
    const ampm = timeMatch[4];
    if (ampm) {
      if (ampm.toUpperCase() === 'PM' && hours < 12) hours += 12;
      if (ampm.toUpperCase() === 'AM' && hours === 12) hours = 0;
    }
    now.setHours(hours, mins, 0, 0);
    return now;
  }
  // If timestamp lacks timezone indicator (like PostgreSQL UTC string e.g. "2026-11-14 06:24:55"), treat as UTC
  if (/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(s) && !s.endsWith('Z') && !/[+-]\d{2}(?::?\d{2})?$/.test(s)) {
    s = s.replace(' ', 'T') + 'Z';
  }
  const parsed = new Date(s);
  return isNaN(parsed.getTime()) ? new Date() : parsed;
};

function CountdownTimer({
  orderedAt,
  prepMinutes,
  status,
  isDark,
  lang,
}: {
  orderedAt: string;
  prepMinutes: number;
  status: string;
  isDark: boolean;
  lang: 'am' | 'en';
}) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const start = parseOrderDate(orderedAt).getTime();
    const tick = () => setElapsed(Math.floor((Date.now() - start) / 1000));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [orderedAt]);

  const totalSecs = prepMinutes * 60;
  const remaining = totalSecs - elapsed;
  const overdue = remaining < 0;
  const pct = Math.min(100, Math.max(0, (elapsed / totalSecs) * 100));

  const fmt = (s: number) => {
    const abs = Math.abs(s);
    const hrs = Math.floor(abs / 3600);
    const m = Math.floor((abs % 3600) / 60).toString().padStart(2, '0');
    const sec = (abs % 60).toString().padStart(2, '0');

    if (hrs > 24) {
      const days = Math.floor(hrs / 24);
      return `${overdue ? '+' : ''}${days}d ${hrs % 24}h`;
    }
    if (hrs > 0) {
      return `${overdue ? '+' : ''}${hrs}h:${m}:${sec}`;
    }
    return `${overdue ? '+' : ''}${m}:${sec}`;
  };

  const color = overdue
    ? isDark ? 'text-red-400' : 'text-red-600'
    : remaining < 120
    ? isDark ? 'text-amber-400' : 'text-amber-600'
    : isDark ? 'text-green-400' : 'text-emerald-700';

  const barColor = overdue
    ? 'bg-red-500'
    : remaining < 120
    ? 'bg-amber-500'
    : 'bg-emerald-500';

  if (status === 'Ready' || status === 'Served') {
    const isServed = status === 'Served';
    return (
      <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-extrabold border ${
        isServed
          ? isDark
            ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-300'
            : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          : isDark
          ? 'bg-green-500/15 border-green-400/30 text-green-300'
          : 'bg-emerald-50 border-emerald-200 text-emerald-700'
      }`}>
        {isServed ? <CheckCheck className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
        <span>{isServed ? (lang === 'am' ? 'ተጠናቋል' : 'Completed') : (lang === 'am' ? 'ዝግጁ' : 'Ready')}</span>
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <div className={`flex items-center gap-1.5 font-mono font-bold text-lg ${color}`} suppressHydrationWarning>
        <Timer className="w-4 h-4" />
        <span>{fmt(remaining)}</span>
        {overdue && (
          <span className={`text-xs font-bold ${isDark ? 'text-red-400' : 'text-red-600'} animate-pulse`}>
            {TX.overdue[lang]}
          </span>
        )}
      </div>
      <div className={`w-full h-2 ${isDark ? 'bg-white/10' : 'bg-gray-200'} rounded-full overflow-hidden`}>
        <div
          className={`h-full rounded-full transition-all duration-1000 ${barColor}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

// ─── Theme Configurations ────────────────────────────────────────────────────
type KdsTheme = 'ivory' | 'emerald' | 'midnight';

interface ThemeConfig {
  id: KdsTheme;
  name: string;
  nameAm: string;
  isDark: boolean;
  pageBg: string;
  headerBg: string;
  headerBorder: string;
  tabsBg: string;
  tabsBorder: string;
  footerBg: string;
  footerBorder: string;
  cardBase: string;
  tabActive: string;
  tabInactive: string;
}

const THEMES: Record<KdsTheme, ThemeConfig> = {
  ivory: {
    id: 'ivory',
    name: 'Ivory Light',
    nameAm: 'ክሬም ነጭ',
    isDark: false,
    pageBg: 'bg-[#FAF9F6]',
    headerBg: 'bg-white',
    headerBorder: 'border-[#EDE8DF]',
    tabsBg: 'bg-[#F4EFE6]',
    tabsBorder: 'border-[#EDE8DF]',
    footerBg: 'bg-white',
    footerBorder: 'border-[#EDE8DF]',
    cardBase: 'bg-white shadow-md hover:shadow-lg',
    tabActive: 'bg-[#183B36] text-[#D4AF37]',
    tabInactive: 'bg-white text-[#183B36] hover:bg-[#EDE8DF] border border-[#EDE8DF]',
  },
  emerald: {
    id: 'emerald',
    name: 'Hotel Emerald',
    nameAm: 'ሆቴል ኤመራልድ',
    isDark: true,
    pageBg: 'bg-[#0A1A17]',
    headerBg: 'bg-[#0F2622]',
    headerBorder: 'border-[#D4AF37]/25',
    tabsBg: 'bg-[#0D211D]',
    tabsBorder: 'border-[#D4AF37]/15',
    footerBg: 'bg-[#0D211D]',
    footerBorder: 'border-[#D4AF37]/10',
    cardBase: 'bg-[#112E29] shadow-lg shadow-black/40',
    tabActive: 'bg-[#D4AF37] text-[#0A1A17]',
    tabInactive: 'bg-white/5 text-emerald-100/70 hover:bg-white/10 hover:text-white',
  },
  midnight: {
    id: 'midnight',
    name: 'Midnight Dark',
    nameAm: 'ጥቁር ስሌት',
    isDark: true,
    pageBg: 'bg-[#0B0F19]',
    headerBg: 'bg-[#111827]',
    headerBorder: 'border-slate-800',
    tabsBg: 'bg-[#0F172A]',
    tabsBorder: 'border-slate-800',
    footerBg: 'bg-[#0F172A]',
    footerBorder: 'border-slate-800',
    cardBase: 'bg-[#1E293B] shadow-lg shadow-black/40',
    tabActive: 'bg-blue-600 text-white',
    tabInactive: 'bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white',
  },
};

// ─── Order Card Component ────────────────────────────────────────────────────
function KdsCard({
  order,
  onStatusChange,
  isDark,
  cardBase,
  lang,
}: {
  order: KdsOrder;
  onStatusChange: (id: string | number, status: KdsOrder['kds_status']) => void;
  isDark: boolean;
  cardBase: string;
  lang: 'am' | 'en';
}) {
  const orderDate = parseOrderDate(order.ordered_at);
  const elapsed = Math.floor((Date.now() - orderDate.getTime()) / 1000);
  const isOverdue = elapsed > order.prep_time_minutes * 60;

  const nextStatus: Record<string, KdsOrder['kds_status']> = {
    Pending: 'In Progress',
    'In Progress': 'Ready',
    Ready: 'Served',
  };

  const nextLabel: Record<string, string> = {
    Pending: TX.startBtn[lang],
    'In Progress': TX.readyBtn[lang],
    Ready: TX.servedBtn[lang],
  };

  const statusStyles = {
    Pending: {
      border: isDark ? 'border-red-500/60' : 'border-red-300',
      ribbon: 'from-red-500 via-rose-500 to-red-600',
      badge: 'bg-gradient-to-r from-red-600 to-rose-600 text-white',
      icon: <Bell className="w-3.5 h-3.5" />,
      label: lang === 'am' ? 'አዲስ ትዕዛዝ' : 'NEW ORDER',
      actionBtn: 'bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white',
    },
    'In Progress': {
      border: isDark ? 'border-amber-500/60' : 'border-amber-300',
      ribbon: 'from-orange-500 via-amber-400 to-orange-500',
      badge: 'bg-gradient-to-r from-amber-500 to-orange-500 text-white',
      icon: <Flame className="w-3.5 h-3.5" />,
      label: lang === 'am' ? 'በማብሰል ላይ' : 'COOKING',
      actionBtn: 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white',
    },
    Ready: {
      border: isDark ? 'border-emerald-500/60' : 'border-emerald-300',
      ribbon: 'from-emerald-500 via-teal-400 to-emerald-600',
      badge: 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white',
      icon: <CheckCircle2 className="w-3.5 h-3.5" />,
      label: lang === 'am' ? 'ዝግጁ ነው' : 'READY',
      actionBtn: 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white',
    },
    Served: {
      border: isDark ? 'border-[#D4AF37]/30' : 'border-[#EDE8DF]',
      ribbon: 'from-[#0B1528] via-[#E5A93B] to-[#0B1528]',
      badge: isDark ? 'bg-[#0B1528] text-[#E5A93B] border border-[#E5A93B]/40' : 'bg-[#0B1528] text-[#E5A93B]',
      icon: <CheckCheck className="w-3.5 h-3.5" />,
      label: lang === 'am' ? 'ቀርቧል' : 'SERVED',
      actionBtn: 'bg-gray-500 hover:bg-gray-600 text-white',
    },
  }[order.kds_status] || {
    border: 'border-red-300',
    ribbon: 'from-red-500 via-rose-500 to-red-600',
    badge: 'bg-gradient-to-r from-red-600 to-rose-600 text-white',
    icon: <Bell className="w-3.5 h-3.5" />,
    label: lang === 'am' ? 'አዲስ ትዕዛዝ' : 'NEW ORDER',
    actionBtn: 'bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white',
  };

  const formattedTime = (() => {
    try {
      const d = parseOrderDate(order.ordered_at);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  })();

  const rawDest = (order.table_number || order.room_number || '').trim();
  const isTable = Boolean(
    order.table_number ||
    rawDest.toLowerCase().includes('table') ||
    rawDest.toLowerCase().startsWith('t-') ||
    rawDest.includes('ጠረጴዛ') ||
    rawDest.toLowerCase().includes('sommelier') ||
    rawDest.toLowerCase().includes('bar')
  );

  const displayDest = rawDest;

  const roomLabel = (() => {
    if (!displayDest || displayDest === 'Bar/Restaurant') {
      return TX.restaurant[lang];
    }
    if (isTable) {
      // Clean up Table destination (e.g., "VIP Table 1 (Sommelier Room)" -> "VIP Table 1")
      const cleaned = displayDest.replace(/^t-/i, 'Table ').replace(/\(.*\)/, '').trim();
      return lang === 'am' ? cleaned.replace(/table/i, 'ጠረጴዛ') : cleaned;
    }
    return `${TX.room[lang]} ${displayDest}`;
  })();

  return (
    <div
      className={`
        relative rounded-2xl sm:rounded-3xl border overflow-hidden flex flex-col
        ${cardBase} ${statusStyles.border}
        transition-all duration-300
        ${isOverdue && order.kds_status !== 'Ready' && order.kds_status !== 'Served' ? 'ring-2 ring-red-400/50' : ''}
      `}
    >
      {/* Top Gradient Accent Ribbon */}
      <div className={`h-1.5 w-full bg-gradient-to-r ${statusStyles.ribbon}`} />

      <div className="p-4 flex flex-col gap-3.5 flex-1 justify-between">
        {/* Top Row: Status Pill + Ticket & Room / Table */}
        <div className="flex items-start justify-between gap-2 pb-3 border-b border-black/5 dark:border-white/10">
          <div className="flex flex-col gap-1.5 min-w-0">
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold w-fit ${statusStyles.badge} shadow-xs tracking-wide`}>
              {statusStyles.icon}
              {statusStyles.label}
            </span>
            <span className={`text-[11px] font-mono font-semibold truncate max-w-[165px] sm:max-w-[185px] ${isDark ? 'text-white/55' : 'text-[#8B7355]'}`}>
              #{order.ticket_number || `ORD-${order.order_id}`}
            </span>
          </div>

          <div className="text-right shrink-0 flex flex-col items-end gap-1">
            <span className={`inline-flex items-center px-2.5 py-1 rounded-xl font-extrabold text-xs sm:text-sm border ${
              isDark
                ? 'bg-[#E5A93B]/15 border-[#E5A93B]/40 text-[#E5A93B]'
                : 'bg-[#FFFDF7] border-[#E5A93B]/50 text-[#0B1528] shadow-2xs'
            }`}>
              {roomLabel}
            </span>
            {order.waiter_name ? (
              <div className={`text-[11px] font-bold ${isDark ? 'text-amber-300' : 'text-[#8C6D2B]'} flex items-center justify-end gap-1`}>
                <span>👩‍🍳</span>
                <span className="truncate max-w-[120px]">{order.waiter_name}</span>
              </div>
            ) : order.guest_name && !isTable && order.guest_name !== 'Walk-In Guest' ? (
              <div className={`text-xs ${isDark ? 'text-white/60' : 'text-[#8B7355]'} truncate max-w-[120px]`}>{order.guest_name}</div>
            ) : null}
          </div>
        </div>

        {/* Item Info with Dish Image & Gold Qty Badge */}
        <div className="flex items-center gap-3.5">
          <div className={`relative w-20 h-20 rounded-2xl overflow-hidden border-2 ${isDark ? 'border-[#E5A93B]/40 bg-black/40' : 'border-[#E5A93B]/50 bg-[#F7F4EE]'} shrink-0 shadow-md group`}>
            <img
              src={getItemImage(order.item_name, order.kds_category)}
              alt={order.item_name}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/images/food_ethiopian.jpg';
              }}
            />
            <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded-md bg-[#0B1528]/95 text-[#E5A93B] border border-[#E5A93B]/60 font-mono font-black text-xs leading-none shadow-sm">
              ×{order.quantity}
            </span>
          </div>

          <div className="min-w-0 flex-1 space-y-2">
            <p className={`font-black text-base sm:text-lg leading-snug ${isDark ? 'text-white' : 'text-[#183B36]'}`}>
              {order.item_name}
            </p>
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-bold ${isDark ? 'bg-white/10 text-white/80' : 'bg-[#F4EFE6] text-[#183B36]'}`}>
                {CATEGORY_ICON[order.kds_category] || <Utensils className="w-3 h-3" />}
                <span>{order.kds_category || 'Food'}</span>
              </span>
              {order.unit_price > 0 && (
                <span className={`px-2.5 py-0.5 rounded-lg font-mono font-black text-xs sm:text-sm ${
                  isDark ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30' : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                }`}>
                  {(order.quantity * order.unit_price).toLocaleString()} ETB
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Special Notes */}
        {order.special_notes && (
          <div className={`flex items-start gap-1.5 rounded-xl px-3 py-2 ${isDark ? 'bg-amber-500/15 border border-amber-500/30 text-amber-200' : 'bg-amber-50 border border-amber-200 text-amber-900'} text-xs font-medium`}>
            <AlertTriangle className="w-3.5 h-3.5 text-amber-500 mt-0.5 shrink-0" />
            <p>{order.special_notes}</p>
          </div>
        )}

        {/* Footer: Timer/Status + Ordered Timestamp */}
        <div className={`pt-2.5 border-t ${isDark ? 'border-white/10' : 'border-black/5'} space-y-2.5`}>
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <CountdownTimer
              orderedAt={order.ordered_at}
              prepMinutes={order.prep_time_minutes || 15}
              status={order.kds_status}
              isDark={isDark}
              lang={lang}
            />
            <span className={`inline-flex items-center gap-1 text-xs font-mono font-semibold ${isDark ? 'text-white/50' : 'text-[#8B7355]'}`} suppressHydrationWarning>
              <Clock className="w-3.5 h-3.5 opacity-75" />
              <span>{formattedTime}</span>
            </span>
          </div>

          {/* Action Button */}
          {order.kds_status !== 'Served' && (
            <button
              onClick={() => onStatusChange(order.order_id, nextStatus[order.kds_status])}
              className={`
                w-full py-2.5 rounded-xl font-extrabold text-sm shadow-sm
                transition-all duration-200 active:scale-98 cursor-pointer
                ${statusStyles.actionBtn}
              `}
            >
              {nextLabel[order.kds_status]}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Main KDS Page ───────────────────────────────────────────────────────────
export default function KitchenDisplayPage() {
  const router = useRouter();
  const { lang, toggleLanguage } = useLanguage();
  const { user, logout } = useAuth();
  const [theme, setTheme] = useState<KdsTheme>('ivory'); // Default: Clean Luxury Ivory
  const [isMounted, setIsMounted] = useState(false);
  const [orders, setOrders] = useState<KdsOrder[]>([]);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const soundEnabledRef = useRef(true);
  const alertedOverdueRef = useRef<Set<string | number>>(new Set());
  const [isConnected, setIsConnected] = useState(true);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<'All' | KdsOrder['kds_status']>('All');
  const [isLoading, setIsLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState<Date | null>(null);
  const prevOrderIds = useRef<Set<string | number>>(new Set());
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    setIsMounted(true);
    try {
      const saved = localStorage.getItem('kds_sound_enabled');
      if (saved !== null) {
        const isEnabled = saved === 'true';
        setSoundEnabled(isEnabled);
        soundEnabledRef.current = isEnabled;
        if (!isEnabled) stopAllSound();
      }
      const savedNotifs = localStorage.getItem('kds_notifications_enabled');
      if (savedNotifs !== null) {
        setNotificationsEnabled(savedNotifs === 'true');
      }
    } catch {}
    setLastRefresh(new Date());
    setCurrentTime(new Date());
    const clockInterval = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(clockInterval);
  }, []);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      soundEnabledRef.current = next;
      if (!next) {
        stopAllSound();
      }
      try {
        localStorage.setItem('kds_sound_enabled', String(next));
      } catch {}
      return next;
    });
  }, []);

  const toggleNotifications = useCallback(() => {
    setNotificationsEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('kds_notifications_enabled', String(next));
      } catch {}
      return next;
    });
  }, []);

  const isLoggedIn = Boolean(user);

  const handleAuthAction = useCallback(() => {
    if (isLoggedIn) {
      logout();
      if (typeof window !== 'undefined') {
        try {
          localStorage.removeItem('user');
          localStorage.removeItem('token');
          localStorage.removeItem('golden_hotel_auth_token');
          localStorage.removeItem('golden_hotel_active_user');
        } catch {}
      }
    }
    setIsSettingsOpen(false);
    setIsMobileSidebarOpen(false);
    router.push('/login');
  }, [isLoggedIn, logout, router]);

  const fetchOrders = useCallback(async () => {
    try {
      // 1. Fetch real orders from both /pos/kds and /pos/orders simultaneously
      const [kdsRes, ordersRes] = await Promise.allSettled([
        API.get('/pos/kds'),
        API.get('/pos/orders'),
      ]);

      const rawKds: any[] = kdsRes.status === 'fulfilled' ? (kdsRes.value.data?.data || []) : [];
      const rawOrders: any[] = ordersRes.status === 'fulfilled' ? (ordersRes.value.data?.data || []) : [];

      const ordersMap = new Map<string, KdsOrder>();
      const nowMs = Date.now();
      const oneDayMs = 24 * 60 * 60 * 1000;

      // Ingest full database orders
      rawOrders.forEach((o: any) => {
        const id = String(o.order_id);
        const orderTime = parseOrderDate(o.ordered_at).getTime();
        const rawStatus = (o.kds_status || (o.order_status?.toLowerCase().includes('served') ? 'Served' : 'Pending'));
        const kdsStatus: KdsOrder['kds_status'] =
          rawStatus === 'In Progress' || rawStatus === 'Ready' || rawStatus === 'Served' ? rawStatus : 'Pending';

        if (kdsStatus === 'Served' && nowMs - orderTime > oneDayMs) {
          return;
        }

        ordersMap.set(id, {
          order_id: o.order_id,
          item_name: o.item_name || 'Food Order',
          quantity: Number(o.quantity) || 1,
          unit_price: Number(o.unit_price) || 0,
          order_status: o.order_status || 'Pending',
          kds_status: kdsStatus,
          kds_category: o.kds_category || o.category || 'Food',
          ticket_number: o.ticket_number || `KDS-${o.order_id}`,
          special_notes: o.special_notes,
          prep_time_minutes: Number(o.prep_time_minutes) || 15,
          ordered_at: o.ordered_at || new Date().toISOString(),
          room_number: o.room_number || 'Bar/Restaurant',
          table_number: o.table_number,
          guest_name: o.guest_name,
          waiter_name: o.waiter_name,
          waiter_id: o.waiter_id,
        });
      });

      // Authoritative overlay with /pos/kds for active KDS state
      rawKds.forEach((k: any) => {
        const id = String(k.order_id);
        const rawStatus = (k.kds_status || 'Pending');
        const kdsStatus: KdsOrder['kds_status'] =
          rawStatus === 'In Progress' || rawStatus === 'Ready' || rawStatus === 'Served' ? rawStatus : 'Pending';

        ordersMap.set(id, {
          order_id: k.order_id,
          item_name: k.item_name || 'Food Order',
          quantity: Number(k.quantity) || 1,
          unit_price: Number(k.unit_price) || 0,
          order_status: k.order_status || 'Pending',
          kds_status: kdsStatus,
          kds_category: k.kds_category || 'Food',
          ticket_number: k.ticket_number || `KDS-${k.order_id}`,
          special_notes: k.special_notes,
          prep_time_minutes: Number(k.prep_time_minutes) || 15,
          ordered_at: k.ordered_at || new Date().toISOString(),
          room_number: k.room_number || 'Bar/Restaurant',
          table_number: k.table_number,
          guest_name: k.guest_name,
          waiter_name: k.waiter_name,
          waiter_id: k.waiter_id,
        });
      });

      // Also merge any local orders from POS frontend (`golden_hotel_pos_orders`)
      if (typeof window !== 'undefined') {
        try {
          let local = JSON.parse(localStorage.getItem('golden_hotel_pos_orders') || '[]');
          const mockLegacyTickets = new Set(['KOT-764281', 'KOT-764280', 'KOT-764279', 'KOT-764278', 'KOT-764277']);
          local = Array.isArray(local) ? local.filter((l: any) => !mockLegacyTickets.has(String(l.order_id)) && !mockLegacyTickets.has(String(l.ticket))) : [];
          if (Array.isArray(local) && local.length > 0) {
            local.forEach((l: any, idx: number) => {
              const id = String(l.order_id || l.ticket || `loc-${idx}`);
              let existingKey: string | null = null;
              for (const [key, val] of ordersMap.entries()) {
                if (key === id || (l.ticket && val.ticket_number === l.ticket)) {
                  existingKey = key;
                  break;
                }
                // Check if this local order matches an API order by table, item name, and proximity
                const valTableStr = String(val.table_number || val.room_number || '').trim().toLowerCase();
                const locTableStr = String(l.table_number || l.room_number || '').trim().toLowerCase();
                const sameTable = !valTableStr || !locTableStr || valTableStr === locTableStr || valTableStr.includes(locTableStr) || locTableStr.includes(valTableStr);
                const sameItem =
                  val.item_name.trim().toLowerCase() === String(l.item_name || '').trim().toLowerCase();
                const timeDiff = Math.abs(parseOrderDate(val.ordered_at).getTime() - parseOrderDate(l.ordered_at).getTime());
                // Recognize match within 15 min or across 3-hour UTC shift
                const isProximity = timeDiff < 15 * 60 * 1000 || Math.abs(timeDiff - 3 * 3600 * 1000) < 15 * 60 * 1000;
                if (sameTable && sameItem && isProximity) {
                  existingKey = key;
                  break;
                }
              }

              if (existingKey) {
                if (l.kds_status) {
                  const existing = ordersMap.get(existingKey)!;
                  ordersMap.set(existingKey, {
                    ...existing,
                    kds_status: l.kds_status,
                  });
                }
              } else {
                const rawStatus = (l.kds_status || (l.order_status?.toLowerCase().includes('served') ? 'Served' : 'Pending'));
                const kdsStatus: KdsOrder['kds_status'] =
                  rawStatus === 'In Progress' || rawStatus === 'Ready' || rawStatus === 'Served' ? rawStatus : 'Pending';
                const orderTime = parseOrderDate(l.ordered_at).getTime();
                if (kdsStatus === 'Served' && nowMs - orderTime > oneDayMs) {
                  return;
                }
                ordersMap.set(id, {
                  order_id: l.order_id || id,
                  item_name: l.item_name || 'Food Order',
                  quantity: Number(l.quantity) || 1,
                  unit_price: Number(l.unit_price) || 0,
                  order_status: l.order_status || 'Pending',
                  kds_status: kdsStatus,
                  kds_category: l.category || 'Food',
                  ticket_number: l.ticket || `KOT-${l.order_id || idx}`,
                  special_notes: l.special_notes,
                  prep_time_minutes: 15,
                  ordered_at: l.ordered_at || new Date().toISOString(),
                  room_number: l.room_number || 'Bar/Restaurant',
                  table_number: l.table_number,
                  guest_name: l.guest_name,
                  waiter_name: l.waiter_name,
                  waiter_id: l.waiter_id,
                });
              }
            });
          }
        } catch {}
      }

      const combinedOrders = Array.from(ordersMap.values()).sort((a, b) => {
        const orderPriority: Record<string, number> = {
          Pending: 1,
          'In Progress': 2,
          Ready: 3,
          Served: 4,
        };
        const pA = orderPriority[a.kds_status] || 5;
        const pB = orderPriority[b.kds_status] || 5;
        if (pA !== pB) return pA - pB;
        return parseOrderDate(a.ordered_at).getTime() - parseOrderDate(b.ordered_at).getTime();
      });

      // Detect new orders for sound alert
      const newIds = new Set(combinedOrders.map((o) => o.order_id));
      const brandNew = combinedOrders.filter((o) => !prevOrderIds.current.has(o.order_id));
      if (brandNew.length > 0 && prevOrderIds.current.size > 0) {
        if (soundEnabledRef.current) playBeep('new', true);
        document.title = lang === 'am' ? `🔔 ${brandNew.length} አዲስ ትዕዛዝ! - KDS` : `🔔 ${brandNew.length} New Orders! - KDS`;
        setTimeout(() => {
          document.title = lang === 'am' ? '🍳 የኩሽና ሰሌዳ - KDS' : '🍳 Kitchen Display - KDS';
        }, 3000);
      }

      // Detect overdue orders
      const hasInitialLoaded = prevOrderIds.current.size > 0;
      prevOrderIds.current = newIds;

      const overdue = combinedOrders.filter((o) => {
        const elapsedMin = (Date.now() - parseOrderDate(o.ordered_at).getTime()) / 60000;
        return elapsedMin > o.prep_time_minutes && o.kds_status === 'Pending';
      });
      const newlyOverdue = overdue.filter((o) => !alertedOverdueRef.current.has(o.order_id));
      if (newlyOverdue.length > 0 && soundEnabledRef.current && hasInitialLoaded) {
        playBeep('urgent', true);
        newlyOverdue.forEach((o) => alertedOverdueRef.current.add(o.order_id));
      }

      setOrders(combinedOrders);
      setIsConnected(true);
      setLastRefresh(new Date());
    } catch {
      let fallbackOrders: KdsOrder[] = [];
      if (typeof window !== 'undefined') {
        try {
          const local = JSON.parse(localStorage.getItem('golden_hotel_pos_orders') || '[]');
          if (Array.isArray(local)) {
            fallbackOrders = local.map((l: any, idx: number) => ({
              order_id: l.order_id || `loc-${idx}`,
              item_name: l.item_name || 'Food Order',
              quantity: Number(l.quantity) || 1,
              unit_price: Number(l.unit_price) || 0,
              order_status: l.order_status || 'Pending',
              kds_status: (l.kds_status || (l.order_status?.toLowerCase().includes('served') ? 'Served' : 'Pending')) as any,
              kds_category: l.category || 'Food',
              ticket_number: l.ticket || `KOT-${l.order_id || idx}`,
              special_notes: l.special_notes,
              prep_time_minutes: 15,
              ordered_at: l.ordered_at || new Date().toISOString(),
              room_number: l.room_number || 'Bar/Restaurant',
              table_number: l.table_number,
              guest_name: l.guest_name,
            }));
          }
        } catch {}
      }
      setOrders(fallbackOrders);
      setIsConnected(fallbackOrders.length > 0);
    } finally {
      setIsLoading(false);
    }
  }, [lang]);

  // Poll every 8 seconds
  useEffect(() => {
    if (!isMounted) return;
    fetchOrders();
    pollRef.current = setInterval(fetchOrders, 4000);
    const handleStorageChange = () => {
      fetchOrders();
    };
    window.addEventListener('storage', handleStorageChange);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [isMounted, fetchOrders]);

  // Set page title
  useEffect(() => {
    document.title = lang === 'am' ? '🍳 የኩሽና ሰሌዳ - KDS' : '🍳 Kitchen Display - KDS';
  }, [lang]);

  const handleStatusChange = async (orderId: string | number, newStatus: KdsOrder['kds_status']) => {
    setOrders((prev) =>
      prev.map((o) => (o.order_id === orderId ? { ...o, kds_status: newStatus } : o))
    );
    if (newStatus === 'Ready') {
      if (soundEnabledRef.current) playBeep('ready', true);
      const targetWaiter = orders.find((o) => o.order_id === orderId)?.waiter_name;
      if (typeof window !== 'undefined') {
        try {
          const readyNotif = {
            id: `ready-${Date.now()}`,
            type: 'success',
            title: lang === 'am' ? '🍽️ ምግብ ተጠናቋል (Ready for Pickup)' : '🍽️ Order Ready for Pickup',
            message: `Order #${orderId} is ready! ${targetWaiter ? `(Waiter: ${targetWaiter})` : ''}`,
            targetRoles: ['Waiter', 'Restaurant', 'Restaurant Manager'],
            category: 'kitchen',
            timestamp: Date.now(),
          };
          localStorage.setItem('golden_hotel_toast_broadcast', JSON.stringify(readyNotif));
        } catch {}
      }
    }

    try {
      await API.patch(`/pos/${orderId}/kds-status`, { kds_status: newStatus });
    } catch {
      fetchOrders();
    }

    // Sync with localStorage so Restaurant Manager gets instant update
    if (typeof window !== 'undefined') {
      try {
        const local = JSON.parse(localStorage.getItem('golden_hotel_pos_orders') || '[]');
        const updatedLocal = local.map((l: any) =>
          String(l.order_id) === String(orderId) || l.ticket === orderId
            ? { ...l, kds_status: newStatus, order_status: newStatus === 'Served' ? 'Served' : l.order_status }
            : l
        );
        localStorage.setItem('golden_hotel_pos_orders', JSON.stringify(updatedLocal));
        window.dispatchEvent(new Event('storage'));
      } catch {}
    }
  };

  const handleClearAll = async () => {
    if (!window.confirm(TX.clearConfirm[lang])) return;
    const currentOrders = [...orders];
    setOrders([]);
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem('golden_hotel_pos_orders');
        window.dispatchEvent(new Event('storage'));
      } catch {}
    }
    for (const o of currentOrders) {
      await API.patch(`/pos/${o.order_id}/kds-status`, { kds_status: 'Served' }).catch(() => {});
    }
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem('golden_hotel_pos_orders');
      } catch {}
    }
    fetchOrders();
  };

  if (!isMounted) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] text-[#183B36] flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-2 border-[#183B36] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-[#8B7355] text-sm font-bold">{TX.loading[lang]}</p>
        </div>
      </div>
    );
  }

  const currentTheme = THEMES[theme];
  const filtered = orders.filter((o) => {
    const matchesFilter =
      filter === 'All' ? o.kds_status !== 'Served' :
      filter === 'Served' ? o.kds_status === 'Served' :
      o.kds_status === filter;

    const query = searchQuery.trim().toLowerCase();
    if (!query) return matchesFilter;

    return (
      matchesFilter &&
      (o.item_name.toLowerCase().includes(query) ||
        (o.ticket_number && o.ticket_number.toLowerCase().includes(query)) ||
        (o.room_number && o.room_number.toLowerCase().includes(query)) ||
        (o.guest_name && o.guest_name.toLowerCase().includes(query)))
    );
  });

  const counts = {
    Pending: orders.filter((o) => o.kds_status === 'Pending').length,
    'In Progress': orders.filter((o) => o.kds_status === 'In Progress').length,
    Ready: orders.filter((o) => o.kds_status === 'Ready').length,
    Served: orders.filter((o) => o.kds_status === 'Served').length,
  };

  return (
    <div className={`h-[100dvh] sm:h-screen overflow-hidden ${currentTheme.pageBg} transition-colors duration-300 flex flex-col font-sans select-none`}>
      {/* ── Top Navbar (Responsive for Mobile & Desktop) ── */}
      <header className="bg-white/95 backdrop-blur-md border-b border-[#EDE8DF] px-2 sm:px-4 py-2 flex items-center justify-between gap-1.5 sm:gap-3 shrink-0 z-30 shadow-xs">
        {/* Left: Mobile Drawer Button + Dark Crest Badge */}
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setIsMobileSidebarOpen(true)}
            className="md:hidden w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#0B1528] text-[#E5A93B] flex items-center justify-center shrink-0 shadow-xs cursor-pointer"
            aria-label="Open Kitchen Menu"
          >
            <Menu className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>

          <div
            className="hidden sm:flex bg-[#0B1528] text-white py-2 px-6 rounded-l-2xl items-center gap-3 relative shadow-md shrink-0 [clip-path:polygon(0_0,100%_0,88%_100%,0_100%)] pr-10"
          >
            <div className="w-6 h-6 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-gradient-to-br from-[#E5A93B] to-[#B45309] p-0.5 shadow-sm shrink-0">
              <div className="w-full h-full rounded-[6px] sm:rounded-[10px] bg-[#0B1528] flex items-center justify-center">
                <ChefHat className="w-3.5 h-3.5 sm:w-5 sm:h-5 text-[#E5A93B]" />
              </div>
            </div>
            <div className="leading-tight pr-0.5 sm:pr-1">
              <div className="flex items-center gap-1 font-bold text-xs sm:text-base tracking-tight whitespace-nowrap">
                <span className="hidden sm:inline">Golden Hotel</span>
                <span className="text-[#E5A93B] font-extrabold">KDS</span>
              </div>
              <p className="hidden sm:block text-[10px] text-gray-400 font-medium tracking-wide">
                Kitchen Display System
              </p>
            </div>
          </div>
        </div>

        {/* Center: Slogan */}
        <div className="hidden lg:flex items-center justify-center">
          <span className="italic font-serif text-[#B45309] text-xs sm:text-sm font-semibold tracking-wide">
            Good Food &nbsp;•&nbsp; Happy Guests &nbsp;•&nbsp; Great Service
          </span>
        </div>

        {/* Right: Live Clock + Chef Avatar + Refresh + Settings + Login/Logout */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {/* Live Date/Time Pill */}
          <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-[#FAF9F6] border border-[#EDE8DF] rounded-2xl shadow-2xs text-xs text-gray-700">
            <Clock className="w-3.5 h-3.5 text-gray-400 shrink-0" />
            <div className="flex items-center gap-1.5 font-mono">
              <span className="font-bold text-[#183B36]" suppressHydrationWarning>
                {currentTime ? currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '12:00:00 PM'}
              </span>
              <span className="text-gray-300">|</span>
              <span className="text-gray-500 text-[11px]" suppressHydrationWarning>
                {currentTime ? currentTime.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Oct 26, 2026'}
              </span>
            </div>
            <Sun className="w-3.5 h-3.5 text-amber-500 shrink-0" />
          </div>

          {/* Live Real Data Sync Badge */}
          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 border border-emerald-200/80 rounded-xl text-emerald-800 text-[11px] font-bold shadow-2xs">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0"></span>
            <span>{lang === 'am' ? 'የቀጥታ ዳታ' : 'Live Real Data'}</span>
          </div>

          {/* Chef Profile Pill */}
          <div className="hidden md:flex items-center gap-2 pl-1.5 pr-3 py-1 bg-[#FAF9F6] border border-[#EDE8DF] rounded-2xl shadow-2xs">
            <div className="w-7 h-7 rounded-full bg-slate-700 text-white flex items-center justify-center font-bold text-xs shadow-xs">
              <ChefHat className="w-4 h-4 text-white" />
            </div>
            <div className="leading-tight text-left">
              <p className="text-xs font-bold text-[#183B36] leading-none">{user?.full_name || 'Kitchen'}</p>
              <p className="text-[10px] text-gray-500 font-medium leading-none mt-0.5">{user?.role || 'Chef'}</p>
            </div>
          </div>

          {/* Quick Refresh */}
          <button
            onClick={fetchOrders}
            className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center shrink-0 rounded-xl border border-[#EDE8DF] bg-white text-[#183B36] hover:bg-[#F4EFE6] transition-colors cursor-pointer shadow-2xs"
            title={TX.refresh[lang]}
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          {orders.length > 0 && (
            <button
              onClick={handleClearAll}
              className="hidden sm:inline-flex px-2.5 py-1.5 rounded-xl border border-red-200 bg-red-50 text-red-700 hover:bg-red-600 hover:text-white transition-colors text-xs font-bold cursor-pointer shadow-2xs"
              title={TX.clearAllBtn[lang]}
            >
              {TX.clearAllBtn[lang]}
            </button>
          )}
        </div>
      </header>

      {/* Mobile Backdrop Overlay */}
      {isMobileSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 md:hidden"
          onClick={() => setIsMobileSidebarOpen(false)}
        />
      )}

      {/* ── Body: Responsive Sidebar Drawer + Main Orders Grid ── */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Left Vertical Sidebar (Drawer on mobile, Fixed on md+) */}
        <aside
          className={`
            fixed inset-y-0 left-0 z-50 w-64 md:static md:w-56 lg:w-60
            bg-[#0B1528] text-white flex flex-col justify-between shrink-0 p-3 sm:p-4 border-r border-[#0B1528] select-none h-full overflow-y-auto transition-transform duration-300
            ${isMobileSidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full md:translate-x-0'}
          `}
        >
          {/* Top: Mobile Close + Vertical Filter Tabs */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between pb-2.5 mb-2 border-b border-white/10 md:hidden">
              <div className="flex items-center gap-2">
                <ChefHat className="w-5 h-5 text-[#E5A93B]" />
                <span className="font-bold text-sm text-white">Golden Hotel KDS</span>
              </div>
              <button
                type="button"
                onClick={() => setIsMobileSidebarOpen(false)}
                className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 cursor-pointer"
                aria-label="Close Menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 1. All Orders (Selected with Gold Gradient) */}
            <button
              onClick={() => { setFilter('All'); setIsMobileSidebarOpen(false); }}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold cursor-pointer ${
                filter === 'All'
                  ? 'bg-gradient-to-r from-[#B47C1C] via-[#C99738] to-[#E5A93B] text-white shadow-md'
                  : 'text-gray-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <LayoutGrid className="w-4 h-4 shrink-0" />
                <span>{TX.tabAll[lang]}</span>
              </span>
              <span className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${filter === 'All' ? 'bg-white text-[#B47C1C]' : 'bg-white/15 text-white'}`}>
                {orders.filter((o) => o.kds_status !== 'Served').length}
              </span>
            </button>

            {/* 2. In Progress / Cooking */}
            <button
              onClick={() => { setFilter('In Progress'); setIsMobileSidebarOpen(false); }}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold cursor-pointer ${
                filter === 'In Progress'
                  ? 'bg-amber-500 text-white shadow-md'
                  : 'text-gray-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <ChefHat className="w-4 h-4 shrink-0 text-amber-400" />
                <span>{TX.tabCooking[lang]}</span>
              </span>
              <span className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${filter === 'In Progress' ? 'bg-white text-amber-800' : 'bg-white/15 text-white'}`}>
                {counts['In Progress']}
              </span>
            </button>

            {/* 3. Ready */}
            <button
              onClick={() => { setFilter('Ready'); setIsMobileSidebarOpen(false); }}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold cursor-pointer ${
                filter === 'Ready'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'text-gray-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                <span>{TX.tabReady[lang]}</span>
              </span>
              <span className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${filter === 'Ready' ? 'bg-white text-emerald-900' : 'bg-white/15 text-white'}`}>
                {counts.Ready}
              </span>
            </button>

            {/* 4. Completed / Served */}
            <button
              onClick={() => { setFilter('Served'); setIsMobileSidebarOpen(false); }}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold cursor-pointer ${
                filter === 'Served'
                  ? 'bg-emerald-800 text-white shadow-md'
                  : 'text-gray-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <CheckCheck className="w-4 h-4 shrink-0 text-emerald-400" />
                <span>{TX.tabCompleted[lang]}</span>
              </span>
              <span className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${filter === 'Served' ? 'bg-white text-emerald-900' : 'bg-white/15 text-white'}`}>
                {counts.Served}
              </span>
            </button>

            {/* Subtle Divider */}
            <div className="border-t border-white/10 my-3" />

            {/* Menu */}
            <Link
              href="/restaurant/dashboard"
              className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-medium text-gray-300 hover:bg-white/10 hover:text-white"
            >
              <Utensils className="w-4 h-4 shrink-0 text-amber-400" />
              <span>{TX.menu[lang]}</span>
            </Link>

            {/* Reports */}
            <Link
              href="/restaurant/dashboard"
              className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-medium text-gray-300 hover:bg-white/10 hover:text-white"
            >
              <BarChart3 className="w-4 h-4 shrink-0 text-emerald-400" />
              <span>{TX.reports[lang]}</span>
            </Link>

            {orders.length > 0 && (
              <button
                type="button"
                onClick={() => { setIsMobileSidebarOpen(false); handleClearAll(); }}
                className="md:hidden w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-bold text-rose-300 hover:bg-rose-500/20 cursor-pointer mt-2"
              >
                <CheckCheck className="w-4 h-4 shrink-0" />
                <span>{TX.clearAllBtn[lang]}</span>
              </button>
            )}
          </div>

          {/* Bottom Left Section: Quality Service + Settings at Very Bottom */}
          <div className="pt-3 border-t border-white/10 space-y-3">
            <div className="text-center space-y-1.5">
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#E5A93B]/20 to-[#B45309]/20 border border-[#E5A93B]/40 flex items-center justify-center mx-auto shadow-sm">
                <ChefHat className="w-4 h-4 text-[#E5A93B]" />
              </div>
              <p className="italic font-serif text-[#E5A93B] text-xs font-semibold tracking-wide">
                Quality Service
              </p>
              <p className="italic font-serif text-gray-300 text-[11px]">
                Starts Here
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setIsMobileSidebarOpen(false);
                setIsSettingsOpen(true);
              }}
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold bg-white/5 hover:bg-white/15 text-white border border-white/10 cursor-pointer transition"
            >
              <span className="flex items-center gap-2.5">
                <Settings className="w-4 h-4 shrink-0 text-[#E5A93B]" />
                <span>{TX.settings[lang]}</span>
              </span>
              {notificationsEnabled && counts.Pending > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-extrabold">
                  {counts.Pending}
                </span>
              )}
            </button>
          </div>
        </aside>

        {/* Right: Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 overflow-y-auto overflow-x-hidden">
          {/* Top Search & Mobile Filter Strip */}
          <div className="bg-white/95 border-b border-[#EDE8DF] px-3 sm:px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sticky top-0 z-20 backdrop-blur-xs">
            {/* Search Input */}
            <div className="relative flex-1 sm:max-w-md">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={lang === 'am' ? 'ትዕዛዝ፣ ክፍል ወይም ምግብ ፈልግ...' : 'Search orders, table, or dish...'}
                className="w-full pl-9 pr-3 sm:pr-14 py-2.5 sm:py-2 bg-[#FAF9F6] border border-[#EDE8DF] rounded-xl text-sm sm:text-xs text-[#183B36] focus:outline-none focus:ring-2 focus:ring-[#183B36]/20 transition-all placeholder:text-gray-400"
              />
              <span className="hidden sm:inline-block absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded bg-gray-200 text-gray-500 text-[10px] font-mono">
                Ctrl + K
              </span>
            </div>

            {/* Desktop Tables & Filter controls */}
            <div className="hidden sm:flex items-center gap-2">
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#EDE8DF] bg-white text-[#183B36] text-xs font-bold shadow-2xs">
                <span>{lang === 'am' ? 'ሁሉም ክፍሎች' : 'All Tables'}</span>
              </div>
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#EDE8DF] bg-white text-[#183B36] text-xs font-bold shadow-2xs">
                <SlidersHorizontal className="w-3.5 h-3.5 text-gray-500" />
                <span>{lang === 'am' ? 'አጣራ' : 'Filter'}</span>
              </div>
              <button
                type="button"
                className="p-2 rounded-xl bg-[#C99738] text-white shadow-sm"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Main Grid */}
          <main className="flex-1 p-3 sm:p-4">
            {isLoading ? (
              <div className="flex items-center justify-center h-64">
                <div className="text-center space-y-3">
                  <div className="w-10 h-10 border-2 border-[#183B36] border-t-transparent rounded-full animate-spin mx-auto" />
                  <p className="text-[#8B7355] text-sm">{TX.loading[lang]}</p>
                </div>
              </div>
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-72 space-y-3">
                <ChefHat className="w-16 h-16 text-[#EDE8DF]" />
                <p className="text-[#183B36] text-lg font-bold">{TX.noOrdersTitle[lang]}</p>
                <p className="text-[#8B7355] text-sm">{TX.noOrdersSub[lang]}</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {filtered.map((order) => (
                  <KdsCard
                    key={order.order_id}
                    order={order}
                    onStatusChange={handleStatusChange}
                    isDark={currentTheme.isDark}
                    cardBase={currentTheme.cardBase}
                    lang={lang}
                  />
                ))}
              </div>
            )}
          </main>

          {/* Footer Banner (Matching Screenshot) */}
          <footer className="border-t border-[#EDE8DF] bg-white/95 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[#8B7355]">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-[#E5A93B]/20 border border-[#E5A93B]/40 flex items-center justify-center">
                <ChefHat className="w-3.5 h-3.5 text-[#B47C1C]" />
              </div>
              <span className="font-bold text-[#183B36]">Golden Hotel Restaurant</span>
              <span className="text-gray-400">·</span>
              <span className="text-gray-500">Wachemo University</span>
            </div>

            <div className="hidden lg:flex items-center gap-4 text-[11px] text-gray-600">
              <span className="flex items-center gap-1">👨‍🍳 Fresh Ingredients</span>
              <span className="text-gray-300">|</span>
              <span className="flex items-center gap-1">🛡️ Quality Cooking</span>
              <span className="text-gray-300">|</span>
              <span className="flex items-center gap-1">👥 Happy Guests</span>
              <span className="text-gray-300">|</span>
              <span className="flex items-center gap-1">⭐ Great Service</span>
            </div>

            <p className="italic font-serif text-[#B47C1C] font-semibold">
              — Excellence in Every Dish —
            </p>
          </footer>
        </div>
      </div>

      {/* ── KDS Settings Modal (Notification, Language, Sound & Login/Logout) ── */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
          <div className="bg-white text-[#183B36] rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border border-[#EDE8DF]">
            {/* Modal Header */}
            <div className="bg-[#0B1528] text-white px-5 py-4 flex items-center justify-between border-b border-[#E5A93B]/25">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#E5A93B]/15 border border-[#E5A93B]/40 text-[#E5A93B] flex items-center justify-center">
                  <Settings className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-base text-white leading-tight">
                    {lang === 'am' ? 'የኩሽና (KDS) ቅንብሮች' : 'Kitchen KDS Settings'}
                  </h3>
                  <p className="text-[11px] text-gray-400">
                    {lang === 'am' ? 'ማሳወቂያ፣ ቋንቋ፣ ድምፅ እና መለያ' : 'Notifications, Language, Sound & Account'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsSettingsOpen(false)}
                className="p-1.5 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
                aria-label="Close Settings"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Settings Items */}
            <div className="p-4 sm:p-5 space-y-3">
              {/* 1. Notifications */}
              <div className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#EDE8DF] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                    <Bell className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-[#183B36]">
                      {lang === 'am' ? 'የትዕዛዝ ማሳወቂያዎች' : 'Order Notifications'}
                    </p>
                    <p className="text-[11px] text-[#8B7355] truncate">
                      {counts.Pending > 0
                        ? (lang === 'am' ? `${counts.Pending} አዲስ ትዕዛዞች በመጠባበቅ ላይ` : `${counts.Pending} pending orders waiting`)
                        : (lang === 'am' ? 'አዲስ ትዕዛዝ ሲገባ ማሳወቂያ አሳይ' : 'Show alerts when new orders arrive')}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={toggleNotifications}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer shrink-0 ${
                    notificationsEnabled
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-gray-200 text-gray-600'
                  }`}
                >
                  {notificationsEnabled ? (lang === 'am' ? 'በርቷል' : 'ON') : (lang === 'am' ? 'ጠፍቷል' : 'OFF')}
                </button>
              </div>

              {/* 2. Language */}
              <div className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#EDE8DF] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                    <Globe className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-[#183B36]">
                      {lang === 'am' ? 'የስክሪን ቋንቋ' : 'Display Language'}
                    </p>
                    <p className="text-[11px] text-[#8B7355]">
                      {lang === 'am' ? 'አማርኛ / English' : 'English / አማርኛ'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={toggleLanguage}
                  className="px-3.5 py-1.5 rounded-xl border border-[#EDE8DF] bg-white hover:bg-[#F4EFE6] text-[#183B36] text-xs font-extrabold shadow-2xs transition cursor-pointer shrink-0"
                >
                  {lang === 'am' ? 'አማርኛ (AM)' : 'English (EN)'}
                </button>
              </div>

              {/* 3. Sound */}
              <div className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#EDE8DF] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    soundEnabled ? 'bg-[#183B36] text-[#E5A93B]' : 'bg-red-100 text-red-600'
                  }`}>
                    {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-[#183B36]">
                      {lang === 'am' ? 'የኩሽና ደውል ድምፅ' : 'Kitchen Alert Sound'}
                    </p>
                    <p className="text-[11px] text-[#8B7355]">
                      {soundEnabled ? TX.soundOff[lang] : TX.soundOn[lang]}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => playBeep('new', true)}
                    className="px-2.5 py-1.5 rounded-xl bg-white border border-[#EDE8DF] hover:bg-[#F4EFE6] text-xs font-bold text-[#183B36] cursor-pointer transition"
                  >
                    {lang === 'am' ? 'ሞክር' : 'Test'}
                  </button>
                  <button
                    type="button"
                    onClick={toggleSound}
                    className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                      soundEnabled
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {soundEnabled ? (lang === 'am' ? 'በርቷል' : 'ON') : (lang === 'am' ? 'ጠፍቷል' : 'OFF')}
                  </button>
                </div>
              </div>

              {/* 4. Account / Login & Log Out */}
              <div className="pt-2 border-t border-[#EDE8DF] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[#0B1528] text-[#E5A93B] flex items-center justify-center shrink-0">
                    <User className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#183B36] truncate">
                      {user?.full_name || (lang === 'am' ? 'የኩሽና ሼፍ' : 'Kitchen Chef')}
                    </p>
                    <p className="text-[11px] text-[#8B7355] truncate">
                      {isLoggedIn ? (user?.role || 'Signed In') : (lang === 'am' ? 'አልገቡም' : 'Not signed in')}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleAuthAction}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer shrink-0 ${
                    isLoggedIn
                      ? 'bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200'
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm'
                  }`}
                >
                  {isLoggedIn ? <LogOut className="w-3.5 h-3.5" /> : <LogIn className="w-3.5 h-3.5" />}
                  <span>{isLoggedIn ? (lang === 'am' ? 'ውጣ (Log Out)' : 'Log Out') : (lang === 'am' ? 'ግባ (Log In)' : 'Log In')}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
