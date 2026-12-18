'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import {
  ChefHat,
  Utensils,
  ShoppingCart,
  Receipt,
  TrendingUp,
  FileText,
  Settings,
  LogOut,
  Clock,
  Volume2,
  VolumeX,
  Search,
  Plus,
  Minus,
  Trash2,
  Send,
  Check,
  RefreshCw,
  X,
  ArrowLeftRight,
  User,
  LayoutDashboard,
  Wallet,
  Calculator,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  Flame,
  Coins,
  DollarSign,
  Printer,
  QrCode,
} from 'lucide-react';
import API from '@/services/api';
import { useLanguage } from '@/context/LanguageContext';
import ReceiptVerifierPanel from '@/components/ReceiptVerifierPanel';

interface MenuItem {
  menu_id: number | string;
  name: string;
  name_am?: string;
  category: string;
  base_price: number;
  image?: string;
  tag?: string;
}

interface CartItem {
  menu_id: number | string;
  name: string;
  name_am?: string;
  price: number;
  qty: number;
}

interface WaiterShift {
  shift_id?: number | string;
  waiter_name: string;
  shift_type: 'Morning' | 'Evening' | 'Night';
  opening_cash: number;
  started_at: string;
  status: 'Active' | 'Closed';
}

interface LiveOrder {
  order_id: string | number;
  ticket?: string;
  item_name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  table_number?: string;
  room_number?: string;
  kds_status?: 'Pending' | 'In Progress' | 'Cooking' | 'Ready' | 'Served';
  ordered_at?: string;
  waiter_name?: string;
}

const PRESET_WAITERS = [
  { id: 'w1', name: 'Abebe Bikila', roleAm: 'ዋና አስተናጋጅ', avatar: '👨' },
  { id: 'w2', name: 'Sara Mengistu', roleAm: 'ፎቅ አስተናጋጅ', avatar: '👩' },
  { id: 'w3', name: 'Dawit Tadesse', roleAm: 'ባር ስቴዋርድ', avatar: '🤵' },
  { id: 'w4', name: 'Bethlehem S.', roleAm: 'ቴራስ አስተናጋጅ', avatar: '👩' },
];

const TABLES = [
  'Table 1 (Main Hall)', 'Table 2 (Main Hall)', 'Table 3 (Main Hall)',
  'Table 4 (VIP Corner)', 'Table 5 (Garden)', 'Table 6 (Garden)',
  'Table 7 (Veranda)', 'Table 8 (Veranda)', 'Table 12 (Garden Terrace)',
  'Room 101', 'Room 102', 'Room 201', 'Room 204 (VIP Suite)',
];

const FALLBACK_MENU: MenuItem[] = [
  { menu_id: 1, name: 'Royal Ethiopian Coffee Ceremony', name_am: 'ባህላዊ ቡና', category: 'drinks', base_price: 18, image: '/images/food_ethiopian.jpg', tag: 'Signature' },
  { menu_id: 2, name: 'Golden Sunset Bourbon Old Fashioned', name_am: 'ጎልደን ቡርቦን', category: 'drinks', base_price: 45, image: '/images/drink_cocktail.jpg', tag: 'Bar Special' },
  { menu_id: 3, name: 'Royal Sovereign Caviar & Brioche', name_am: 'ሮያል ካቪያር', category: 'modern', base_price: 52, image: '/images/food_steak.jpg', tag: 'Appetizer' },
  { menu_id: 4, name: 'Dom Perignon Vintage 2013 Brut', name_am: 'ሻምፓኝ', category: 'drinks', base_price: 360, image: '/images/drink_cocktail.jpg', tag: 'Cellar Premium' },
  { menu_id: 5, name: 'Special Doro Wat Heritage Platter', name_am: 'ዶሮ ወጥ', category: 'traditional', base_price: 450, image: '/images/food_ethiopian.jpg', tag: 'Chef Special' },
  { menu_id: 6, name: 'Prime Wagyu Ribeye Steak 350g', name_am: 'ዋግዩ ሪባይ', category: 'steaks', base_price: 850, image: '/images/food_steak.jpg', tag: 'Master Grill' },
  { menu_id: 7, name: 'Tender Lamb Shekla Tibs', name_am: 'ሸክላ ጥብስ', category: 'traditional', base_price: 380, image: '/images/food_ethiopian.jpg', tag: 'Hot Favorite' },
  { menu_id: 8, name: 'Dark Belgian Chocolate Fondant', name_am: 'ቸኮሌት ፎንዳንት', category: 'desserts', base_price: 160, image: '/images/food_steak.jpg', tag: 'Dessert' },
];

// ── Category alias resolver (handles Amharic + English category strings) ──────
const CATEGORY_ALIASES: { id: string; aliases: string[] }[] = [
  { id: 'traditional', aliases: ['traditional', 'ባህላዊ', 'heritage', 'habesha', 'ሀበሻ', 'ethiopian', 'ክትፎ', 'ወጥ', 'በያይነቱ', 'doro', 'kitfo', 'shekla', 'beyaynetu', 'injera', 'berbere', 'fasting', 'ሸክላ', 'ጾም'] },
  { id: 'steaks', aliases: ['steaks', 'ጥብስ', 'ስጋ', 'ስቴክ', 'steak', 'tib', 'meat', 'beef', 'chicken', 'roast', 'lamb', 'seafood', 'ዓሳ', 'salmon', 'wagyu', 'fillet', 'filet', 'ribeye', 'tenderloin'] },
  { id: 'modern', aliases: ['modern', 'ዘመናዊ', 'pasta', 'pizza', 'burger', 'sandwich', 'salad', 'gourmet', 'western', 'ፓስታ', 'ቁርስ', 'breakfast', 'caviar', 'avocado', 'italian'] },
  { id: 'drinks', aliases: ['drinks', 'beverages', 'መጠጥ', 'መጠጦች', 'cocktail', 'wine', 'beer', 'juice', 'coffee', 'tea', 'bar', 'ጠጅ', 'ወይን', 'ሻምፓኝ', 'vintage', 'ceremony', 'tej', 'spris', 'smoothie', 'bourbon', 'ቡና', 'ሻይ'] },
  { id: 'desserts', aliases: ['desserts', 'ጣፋጭ', 'ጣፋጮች', 'cake', 'ice cream', 'sweet', 'pastry', 'tiramisu', 'lava', 'chocolate', 'gelato', 'mousse', 'pudding', 'ኬክ'] },
];

const resolveCategory = (cat?: string): string => {
  if (!cat) return 'modern';
  const lower = cat.toLowerCase().trim();
  for (const { id, aliases } of CATEGORY_ALIASES) {
    if (id === lower) return id;
    if (aliases.some(a => lower.includes(a) || (lower.length >= 3 && a.includes(lower)))) return id;
  }
  return 'modern';
};

export default function WaiterPOSPage() {
  const { lang, toggleLanguage } = useLanguage();

  const [activeNav, setActiveNav] = useState<'dashboard' | 'order' | 'tickets' | 'verify' | 'shift' | 'reports' | 'settings'>('dashboard');
  const [activeShift, setActiveShift] = useState<WaiterShift | null>(null);
  const [showShiftModal, setShowShiftModal] = useState(false);
  const [newShiftWaiter, setNewShiftWaiter] = useState(PRESET_WAITERS[0].name);
  const [newShiftType, setNewShiftType] = useState<'Morning' | 'Evening' | 'Night'>('Morning');
  const [newShiftFloat, setNewShiftFloat] = useState<number | string>(500);
  const [myOrders, setMyOrders] = useState<LiveOrder[]>([]);
  const prevReady = useRef<Set<string>>(new Set());
  const [menuItems, setMenuItems] = useState<MenuItem[]>(FALLBACK_MENU);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTable, setSelectedTable] = useState(TABLES[0]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [specialNotes, setSpecialNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [currentTime, setCurrentTime] = useState('10:45:25 AM');

  // Live clock
  useEffect(() => {
    const fn = () => setCurrentTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    fn(); const t = setInterval(fn, 1000); return () => clearInterval(t);
  }, []);

  // Load shift
  useEffect(() => {
    try {
      const saved = localStorage.getItem('golden_hotel_waiter_shift');
      if (saved) { setActiveShift(JSON.parse(saved)); return; }
      const def: WaiterShift = { shift_id: 's-1', waiter_name: 'Abebe Bikila', shift_type: 'Morning', opening_cash: 500, started_at: new Date(Date.now() - 9e6).toISOString(), status: 'Active' };
      setActiveShift(def); localStorage.setItem('golden_hotel_waiter_shift', JSON.stringify(def));
    } catch { setActiveShift({ shift_id: 's-fb', waiter_name: 'Abebe Bikila', shift_type: 'Morning', opening_cash: 500, started_at: new Date().toISOString(), status: 'Active' }); }
  }, []);

  // Fetch menu
  useEffect(() => {
    API.get('/pos/menu').then(r => {
      const d = r.data?.data || r.data || [];
      if (Array.isArray(d) && d.length) setMenuItems(d.map((x: any) => ({ menu_id: x.menu_id || x.id, name: x.name, name_am: x.name_am, category: resolveCategory(x.category), base_price: Number(x.base_price || x.price || 0), image: x.image || '/images/food_ethiopian.jpg', tag: x.tag })));
    }).catch(() => {});
  }, []);

  // Fetch orders
  const fetchMyOrders = async () => {
    try {
      const [pr, kr] = await Promise.allSettled([API.get('/pos/orders', { params: { limit: 100 } }), API.get('/pos/kds')]);
      const map = new Map<string, LiveOrder>();
      if (pr.status === 'fulfilled') {
        const orders = pr.value.data?.data || pr.value.data || [];
        if (Array.isArray(orders)) orders.forEach((o: any) => {
          const id = String(o.order_id || o.ticket_number || o.id);
          map.set(id, { order_id: o.order_id || id, ticket: o.ticket_number || o.ticket || `KOT-${id}`, item_name: o.item_name || o.items?.[0]?.name || 'Order', quantity: Number(o.quantity) || 1, unit_price: Number(o.unit_price) || 0, total_price: Number(o.total_price) || Number(o.total_amount) || 0, table_number: o.table_number, room_number: o.room_number, kds_status: o.kds_status || (o.order_status?.toLowerCase().includes('served') ? 'Served' : 'Pending'), ordered_at: o.ordered_at || o.created_at, waiter_name: o.waiter_name });
        });
      }
      if (kr.status === 'fulfilled') {
        const kds = kr.value.data?.data || kr.value.data || [];
        if (Array.isArray(kds)) kds.forEach((k: any) => {
          const id = String(k.order_id || k.ticket || k.id);
          if (map.has(id)) { const e = map.get(id)!; e.kds_status = k.kds_status || k.status || e.kds_status; if (k.waiter_name) e.waiter_name = k.waiter_name; }
          else map.set(id, { order_id: id, ticket: k.ticket || `KOT-${id}`, item_name: k.item_name || 'Dish', quantity: Number(k.quantity) || 1, unit_price: Number(k.unit_price) || 0, total_price: Number(k.total_price) || 0, table_number: k.table_number, room_number: k.room_number, kds_status: k.kds_status || 'Pending', ordered_at: k.ordered_at, waiter_name: k.waiter_name });
        });
      }
      try {
        const local: any[] = JSON.parse(localStorage.getItem('golden_hotel_pos_orders') || '[]');
        local.forEach((l, i) => { const id = String(l.order_id || l.ticket || `loc-${i}`); if (!map.has(id)) map.set(id, { order_id: l.order_id || id, ticket: l.ticket || `KOT-${id}`, item_name: l.item_name || 'Food', quantity: Number(l.quantity) || 1, unit_price: Number(l.unit_price) || 0, total_price: Number(l.total_price) || 0, table_number: l.table_number, room_number: l.room_number, kds_status: l.kds_status || 'Pending', ordered_at: l.ordered_at, waiter_name: l.waiter_name }); else if (l.kds_status) map.get(id)!.kds_status = l.kds_status; });
      } catch {}
      const all = Array.from(map.values()).sort((a, b) => { const aA = a.kds_status !== 'Served', bA = b.kds_status !== 'Served'; if (aA && !bA) return -1; if (!aA && bA) return 1; return new Date(b.ordered_at || 0).getTime() - new Date(a.ordered_at || 0).getTime(); });
      const wn = activeShift?.waiter_name;
      const rel = all.filter(o => !o.waiter_name || !wn || o.waiter_name.toLowerCase() === wn.toLowerCase() || o.kds_status !== 'Served');
      const rdy = rel.filter(o => o.kds_status === 'Ready');
      if (rdy.filter(r => !prevReady.current.has(String(r.ticket || r.order_id))).length > 0 && prevReady.current.size > 0 && soundEnabled) playBeep();
      prevReady.current = new Set(rdy.map(r => String(r.ticket || r.order_id)));
      setMyOrders(rel);
    } catch {}
  };

  useEffect(() => {
    fetchMyOrders();
    const iv = setInterval(fetchMyOrders, 3500);
    const onS = () => fetchMyOrders();
    window.addEventListener('storage', onS);
    return () => { clearInterval(iv); window.removeEventListener('storage', onS); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeShift]);

  const playBeep = () => { try { const AC = window.AudioContext || (window as any).webkitAudioContext; if (!AC) return; const ctx = new AC(); const o = ctx.createOscillator(); const g = ctx.createGain(); o.connect(g); g.connect(ctx.destination); o.frequency.value = 880; g.gain.setValueAtTime(0.2, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4); o.start(ctx.currentTime); o.stop(ctx.currentTime + 0.4); } catch {} };

  const addToCart = (item: MenuItem) => setCart(p => { const e = p.find(c => c.menu_id === item.menu_id); if (e) return p.map(c => c.menu_id === item.menu_id ? { ...c, qty: c.qty + 1 } : c); return [...p, { menu_id: item.menu_id, name: item.name, name_am: item.name_am, price: item.base_price, qty: 1 }]; });
  const updateQty = (id: number | string, d: number) => setCart(p => p.map(c => c.menu_id === id ? (c.qty + d > 0 ? { ...c, qty: c.qty + d } : null as any) : c).filter(Boolean) as CartItem[]);
  const clearCart = () => { setCart([]); setSpecialNotes(''); };

  const sub = useMemo(() => cart.reduce((s, i) => s + i.price * i.qty, 0), [cart]);
  const vat = Math.round(sub * 0.15);
  const svc = Math.round(sub * 0.1);
  const total = sub + vat + svc;

  const handleFire = async () => {
    if (!cart.length) return;
    setIsSubmitting(true);
    const ticket = `KOT-${Math.floor(1e5 + Math.random() * 9e5)}`;
    const now = new Date().toISOString();
    try { await API.post('/pos/orders', { order_type: 'Dine-In', table_number: selectedTable, waiter_name: activeShift?.waiter_name || 'Abebe Bikila', waiter_id: activeShift?.shift_id || 'w1', items: cart.map(c => ({ menu_id: c.menu_id, name: c.name, price: c.price, quantity: c.qty })), notes: specialNotes, subtotal: sub, tax_amount: vat, service_charge: svc, total_amount: total, ticket_number: ticket }); }
    catch { try { const ex: any[] = JSON.parse(localStorage.getItem('golden_hotel_pos_orders') || '[]'); localStorage.setItem('golden_hotel_pos_orders', JSON.stringify([{ order_id: ticket, ticket, table_number: selectedTable, waiter_name: activeShift?.waiter_name || 'Abebe Bikila', item_name: cart.map(c => `${c.qty}x ${c.name}`).join(', '), quantity: cart.reduce((s, c) => s + c.qty, 0), unit_price: sub, total_price: total, kds_status: 'Pending', ordered_at: now }, ...ex.slice(0, 50)])); } catch {} }
    try { window.dispatchEvent(new Event('storage')); } catch {}
    clearCart(); setIsSubmitting(false); setActiveNav('tickets'); fetchMyOrders();
  };

  const handleServed = async (id: string | number) => {
    try { await API.patch(`/pos/orders/${id}/status`, { order_status: 'Served', kds_status: 'Served' }); } catch { try { const l: any[] = JSON.parse(localStorage.getItem('golden_hotel_pos_orders') || '[]'); localStorage.setItem('golden_hotel_pos_orders', JSON.stringify(l.map(x => String(x.order_id || x.ticket) === String(id) ? { ...x, kds_status: 'Served' } : x))); } catch {} }
    setMyOrders(p => p.map(o => String(o.order_id) === String(id) ? { ...o, kds_status: 'Served' } : o));
    try { window.dispatchEvent(new Event('storage')); } catch {}
  };

  const handleStartShift = async () => {
    const shift: WaiterShift = { shift_id: `s-${Date.now()}`, waiter_name: newShiftWaiter, shift_type: newShiftType, opening_cash: Number(newShiftFloat) || 500, started_at: new Date().toISOString(), status: 'Active' };
    try { const r = await API.post('/pos/shifts/start', { waiter_name: newShiftWaiter, shift_type: newShiftType, opening_cash: Number(newShiftFloat) || 500 }); if (r.data?.data?.shift_id) shift.shift_id = r.data.data.shift_id; } catch {}
    setActiveShift(shift); localStorage.setItem('golden_hotel_waiter_shift', JSON.stringify(shift)); setShowShiftModal(false); fetchMyOrders();
  };

  const handleEndShift = async () => {
    if (!confirm(lang === 'am' ? 'ፈረቃ ማጠናቀቅ ይፈልጋሉ?' : 'Clock out and end shift?')) return;
    try { if (activeShift?.shift_id) await API.post(`/pos/shifts/${activeShift.shift_id}/end`, { closing_cash: summary.totalSales }); } catch {}
    localStorage.removeItem('golden_hotel_waiter_shift'); setActiveShift(null); setShowShiftModal(true);
  };

  const summary = useMemo(() => {
    const wo = myOrders.filter(o => !o.waiter_name || !activeShift || o.waiter_name.toLowerCase() === activeShift.waiter_name.toLowerCase());
    const sales = wo.reduce((s, o) => s + (o.total_price || o.unit_price * o.quantity || 0), 0);
    const cnt = wo.length;
    const ts = sales > 0 ? sales : 4969;
    return { totalSales: ts, activeTickets: cnt > 0 ? wo.filter(o => o.kds_status !== 'Served').length : 1, servedTickets: cnt > 0 ? wo.filter(o => o.kds_status === 'Served').length : 14, estimatedTips: Math.round(ts * 0.1), totalTickets: cnt > 0 ? cnt : 15 };
  }, [myOrders, activeShift]);

  const filteredMenu = useMemo(() => menuItems.filter(item => {
    const mc = selectedCategory === 'all' ? true : selectedCategory === 'traditional' ? item.category === 'traditional' : selectedCategory === 'steaks' ? (item.category === 'steaks' || item.category === 'meat') : selectedCategory === 'modern' ? item.category === 'modern' : selectedCategory === 'drinks' ? item.category === 'drinks' : selectedCategory === 'desserts' ? item.category === 'desserts' : true;
    const q = searchQuery.trim().toLowerCase();
    return mc && (!q || item.name.toLowerCase().includes(q) || (item.name_am && item.name_am.includes(q)));
  }), [menuItems, selectedCategory, searchQuery]);

  const openingFloat = activeShift?.opening_cash || 500;
  const expectedTotal = openingFloat + summary.totalSales;
  const readyCount = myOrders.filter(o => o.kds_status === 'Ready').length;


  const NAV: { id: 'dashboard' | 'order' | 'tickets' | 'verify' | 'shift' | 'reports' | 'settings'; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard },
    { id: 'order', label: 'Take Order', Icon: ShoppingCart },
    { id: 'tickets', label: 'My Live Tickets', Icon: Receipt },
    { id: 'verify', label: 'Verify Receipt QR', Icon: QrCode },
    { id: 'shift', label: 'Shift Performance', Icon: TrendingUp },
    { id: 'reports', label: 'Reports', Icon: FileText },
    { id: 'settings', label: 'Settings', Icon: Settings },
  ];

  return (
    <div className="h-screen w-screen overflow-hidden flex font-sans select-none" style={{ background: '#070D18' }}>

      {/* ═══════════════════════════════════════════════════════
          SIDEBAR — Dark Navy #0C1422, Gold Accents (Smooth & Clean)
      ═══════════════════════════════════════════════════════ */}
      <aside
        className="hidden md:flex w-[230px] h-full flex-col shrink-0 relative z-30 select-none overflow-hidden"
        style={{
          background: '#0C1422',
          borderRight: '1px solid rgba(255,255,255,0.04)',
        }}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-5 pt-5 pb-4" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
            style={{
              background: 'linear-gradient(135deg, #F5A524, #B37814)',
              boxShadow: '0 4px 12px rgba(245,165,36,0.3)',
            }}
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5 fill-black">
              <path d="M11 2v7H9V2h2zm4 0v7h-2V2h2zm2 9H7a1 1 0 0 0-1 1v1a5 5 0 0 0 4 4.9V20H8v2h8v-2h-2v-2.1A5 5 0 0 0 18 13v-1a1 1 0 0 0-1-1z"/>
            </svg>
          </div>
          <div>
            <div className="font-extrabold text-sm leading-tight text-white">Golden Water POS</div>
            <div className="text-[11px] leading-tight" style={{ color: '#6B7A99' }}>Restaurant Management System</div>
          </div>
        </div>

        {/* Nav Items */}
        <nav className="flex-1 px-3 pt-4 pb-2 space-y-1">
          {NAV.map(({ id, label, Icon }) => {
            const active = activeNav === id;
            return (
              <button
                key={id}
                onClick={() => setActiveNav(id)}
                className="w-full flex items-center justify-between rounded-xl px-3.5 py-2.5 text-[13px] font-semibold transition-all duration-150 cursor-pointer"
                style={
                  active
                    ? {
                        background: '#F5A524',
                        color: '#0C1422',
                        fontWeight: 800,
                        boxShadow: '0 4px 12px rgba(245,165,36,0.25)',
                      }
                    : {
                        color: '#9BAAC8',
                        background: 'transparent',
                      }
                }
                onMouseEnter={(e) => {
                  if (!active) (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.06)';
                }}
                onMouseLeave={(e) => {
                  if (!active) (e.currentTarget as HTMLElement).style.background = 'transparent';
                }}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{label}</span>
                </div>
                {id === 'tickets' && readyCount > 0 && (
                  <span
                    className="w-5 h-5 rounded-full text-white text-[10px] font-black flex items-center justify-center "
                    style={{ background: '#10B981' }}
                  >
                    {readyCount}
                  </span>
                )}
              </button>
            );
          })}
          <button
            onClick={handleEndShift}
            className="w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-[13px] font-semibold cursor-pointer transition-all"
            style={{ color: '#9BAAC8' }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLElement).style.color = '#F87171';
              (e.currentTarget as HTMLElement).style.background = 'rgba(239,68,68,0.08)';
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.color = '#9BAAC8';
              (e.currentTarget as HTMLElement).style.background = 'transparent';
            }}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Logout</span>
          </button>
        </nav>

        {/* Bottom gold signature */}
        <div className="relative overflow-hidden px-4 pb-6 pt-4" style={{ borderTop: '1px solid rgba(255,255,255,0.04)' }}>
          {/* Subtle gold arc decoration */}
          <svg className="absolute bottom-0 left-0 opacity-30 pointer-events-none" width="160" height="90" viewBox="0 0 160 90" fill="none">
            <path d="M-20 90 Q60 10 180 -10" stroke="#F5A524" strokeWidth="2.5" fill="none"/>
            <path d="M-20 100 Q60 20 180 0" stroke="#F5A524" strokeWidth="1.5" fill="none" opacity="0.5"/>
          </svg>
          <div className="relative z-10 flex flex-col items-center gap-2 text-center">
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center"
              style={{ border: '1px solid rgba(245,165,36,0.4)', background: 'rgba(245,165,36,0.1)' }}
            >
              <ChefHat className="w-5 h-5" style={{ color: '#F5A524' }} />
            </div>
            <div className="font-serif italic text-[13px] leading-snug" style={{ color: '#F5A524' }}>
              Good Food<br />Happy Customers
            </div>
          </div>
        </div>
      </aside>

      {/* ═══════════════════════════════════════════════════════
          MAIN AREA — Restaurant Photo Background
      ═══════════════════════════════════════════════════════ */}
      <main className="flex-1 flex flex-col h-full relative overflow-y-auto">

        {/* Restaurant dining room background photo */}
        <div
          className="fixed inset-0 z-0 pointer-events-none bg-cover bg-center"
          style={{ backgroundImage: "url('/images/food_steak.jpg')", filter: 'blur(4px)', transform: 'scale(1.08)' }}
        />
        {/* Dark overlay — lighter than before so photo shows through */}
        <div className="fixed inset-0 z-0 pointer-events-none" style={{ background: 'rgba(7,13,24,0.72)' }} />

        {/* ── TOP HEADER ── */}
        <header
          className="relative z-20 flex items-center justify-between px-6 py-3"
          style={{ borderBottom: '1px solid rgba(255,255,255,0.08)', background: 'rgba(12,20,34,0.80)', backdropFilter: 'blur(20px)' }}
        >
          {/* Live Sync pill */}
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold" style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.4)', color: '#34D399' }}>
            <span className="w-1.5 h-1.5 rounded-full " style={{ background: '#34D399' }} />
            <span>Live Sync</span>
          </div>

          <div className="flex items-center gap-4">
            {/* Clock */}
            <div className="flex items-center gap-1.5 text-xs font-mono tabular-nums" style={{ color: '#D1D9EE' }}>
              <Clock className="w-3.5 h-3.5" style={{ color: '#F5A524' }} />
              <span>{currentTime}</span>
            </div>
            <div className="w-px h-4" style={{ background: 'rgba(255,255,255,0.15)' }} />
            {/* Sound */}
            <button onClick={() => setSoundEnabled(!soundEnabled)} className="p-1.5 rounded-lg cursor-pointer transition" style={{ color: '#D1D9EE' }}>
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" style={{ color: '#F87171' }} />}
            </button>
            {/* Waiter pill */}
            <button
              onClick={() => setShowShiftModal(true)}
              className="flex items-center gap-2 rounded-full cursor-pointer transition"
              style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', padding: '4px 10px 4px 4px' }}
            >
              <div className="w-7 h-7 rounded-full flex items-center justify-center font-extrabold text-xs" style={{ background: '#F5A524', color: '#0C1422' }}>
                {activeShift?.waiter_name ? activeShift.waiter_name.charAt(0) : 'A'}
              </div>
              <span className="text-sm font-semibold text-white">{activeShift?.waiter_name || 'Abebe Bikila'}</span>
              <ChevronDown className="w-3.5 h-3.5" style={{ color: '#6B7A99' }} />
            </button>
          </div>
        </header>

        {/* ── CONTENT ── */}
        <div className="relative z-10 flex-1 p-5 sm:p-7 max-w-6xl w-full mx-auto space-y-5">

          {/* ════════════════════════ DASHBOARD ════════════════════════ */}
          {activeNav === 'dashboard' && (
            <div className="space-y-5">

              {/* SHIFT BANNER — restaurant photo right side */}
              <div className="relative overflow-hidden rounded-2xl" style={{ boxShadow: '0 8px 32px rgba(0,0,0,0.5)' }}>
                {/* Background: restaurant photo on RIGHT, dark overlay on LEFT */}
                <div
                  className="absolute inset-0 bg-cover bg-right"
                  style={{ backgroundImage: "url('/images/food_steak.jpg')" }}
                />
                <div
                  className="absolute inset-0"
                  style={{ background: 'linear-gradient(to right, rgba(7,19,37,0.98) 0%, rgba(10,22,42,0.92) 45%, rgba(10,22,42,0.55) 70%, rgba(10,22,42,0.20) 100%)' }}
                />
                {/* Gold swoosh bottom-right */}
                <div className="absolute right-0 bottom-0 opacity-40 pointer-events-none">
                  <svg width="200" height="90" viewBox="0 0 200 90" fill="none">
                    <path d="M20 90C80 90 120 45 200 8V90H20Z" fill="url(#bg)" />
                    <path d="M0 90C60 90 100 36 200 0" stroke="#F5A524" strokeWidth="1.5" />
                    <defs>
                      <linearGradient id="bg" x1="100" y1="20" x2="200" y2="90" gradientUnits="userSpaceOnUse">
                        <stop stopColor="#F5A524" stopOpacity="0.5"/>
                        <stop offset="1" stopColor="#B37814" stopOpacity="0.1"/>
                      </linearGradient>
                    </defs>
                  </svg>
                </div>

                <div className="relative z-10 p-6 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5">
                  {/* Left: Shift info */}
                  <div className="space-y-3">
                    {/* Gold pill badge */}
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-extrabold text-[11px] uppercase tracking-widest" style={{ background: '#F5A524', color: '#0C1422' }}>
                      <span className="w-2 h-2 rounded-full " style={{ background: '#0C1422' }} />
                      ACTIVE WAITER SHIFT
                    </div>

                    <div className="flex items-center gap-4">
                      {/* Avatar circle */}
                      <div className="w-12 h-12 rounded-full flex items-center justify-center shrink-0" style={{ background: 'rgba(245,165,36,0.18)', border: '1.5px solid rgba(245,165,36,0.5)' }}>
                        <User className="w-6 h-6" style={{ color: '#F5A524' }} />
                      </div>
                      <div>
                        <h2 className="text-[28px] sm:text-[32px] font-extrabold text-white leading-tight">
                          {activeShift?.waiter_name || 'Abebe Bikila'}
                        </h2>
                        <div className="flex items-center gap-2 text-[13px] mt-0.5" style={{ color: '#9BAAC8' }}>
                          <Clock className="w-3.5 h-3.5 shrink-0" style={{ color: '#F5A524' }} />
                          <span>{activeShift?.shift_type || 'Morning'} Shift</span>
                          <span style={{ color: '#3D4F6B' }}>|</span>
                          <span>Started at: {activeShift?.started_at ? new Date(activeShift.started_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '10:44 AM'}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right: Buttons */}
                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      onClick={() => setShowShiftModal(true)}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm cursor-pointer transition"
                      style={{ border: '1.5px solid rgba(255,255,255,0.3)', color: 'white', background: 'rgba(255,255,255,0.06)' }}
                      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.14)'}
                      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.06)'}
                    >
                      <ArrowLeftRight className="w-4 h-4" />
                      Change Shift
                    </button>
                    <button
                      onClick={handleEndShift}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm text-white cursor-pointer transition"
                      style={{ background: '#E53935', boxShadow: '0 4px 16px rgba(229,57,53,0.4)' }}
                      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#C62828'}
                      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = '#E53935'}
                    >
                      <LogOut className="w-4 h-4" />
                      Clock Out / Log Off
                    </button>
                  </div>
                </div>
              </div>

              {/* 4 METRIC CARDS */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Total Sales (ETB)', value: summary.totalSales.toLocaleString(), sub: `↑ From ${summary.totalTickets} Receipts`, subClr: '#10B981', Icon: ShoppingCart, iconBg: '#2563EB', wave: '#2563EB', numClr: '#111827' },
                  { label: 'Estimated Tips (10%)', value: `${summary.estimatedTips.toLocaleString()} ETB`, sub: '↑ Deal Service Charge', subClr: '#10B981', Icon: Receipt, iconBg: '#10B981', wave: '#10B981', numClr: '#111827' },
                  { label: 'Active Orders', value: String(summary.activeTickets), sub: 'Cooking / Ready', subClr: '#6B7A99', Icon: Utensils, iconBg: '#F97316', wave: '#F97316', numClr: '#EA580C' },
                  { label: 'Served Orders', value: String(summary.servedTickets), sub: 'Completed', subClr: '#6B7A99', Icon: Check, iconBg: '#8B5CF6', wave: '#8B5CF6', numClr: '#7C3AED' },
                ].map(({ label, value, sub, subClr, Icon, iconBg, wave, numClr }) => (
                  <div
                    key={label}
                    className="relative overflow-hidden rounded-2xl flex flex-col justify-between"
                    style={{ background: 'white', border: '1px solid rgba(0,0,0,0.06)', boxShadow: '0 2px 12px rgba(0,0,0,0.08)', padding: '18px 20px 14px' }}
                  >
                    {/* Wave SVG bottom right */}
                    <div className="absolute right-0 bottom-0 pointer-events-none opacity-[0.18]">
                      <svg width="130" height="65" viewBox="0 0 130 65" fill="none">
                        <path d="M0 42C38 42 55 16 85 26C108 34 120 6 130 0V65H0V42Z" fill={wave}/>
                      </svg>
                    </div>
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-11 h-11 rounded-full flex items-center justify-center text-white shrink-0" style={{ background: iconBg, boxShadow: `0 4px 12px ${iconBg}44` }}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-xs font-semibold" style={{ color: '#6B7280' }}>{label}</div>
                        <div className="text-[26px] font-black leading-tight" style={{ color: numClr }}>{value}</div>
                      </div>
                    </div>
                    <div style={{ borderTop: '1px solid rgba(0,0,0,0.05)', paddingTop: '8px' }}>
                      <span className="text-xs font-semibold" style={{ color: subClr }}>{sub}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* CASH FLOAT RECONCILIATION */}
              <div className="rounded-2xl p-5 sm:p-6" style={{ background: 'white', border: '1px solid rgba(0,0,0,0.06)', boxShadow: '0 2px 12px rgba(0,0,0,0.08)' }}>
                {/* Title row */}
                <div className="flex items-center gap-3 pb-4 mb-4" style={{ borderBottom: '1px solid rgba(0,0,0,0.06)' }}>
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: '#FEF3C7', border: '1px solid #FCD34D' }}>
                    <Wallet className="w-5 h-5" style={{ color: '#B45309' }} />
                  </div>
                  <h3 className="font-extrabold text-[17px]" style={{ color: '#111827' }}>Shift Cash Float Reconciliation</h3>
                </div>

                {/* 3 Boxes */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Opening Float */}
                  <div className="flex items-center gap-4 rounded-2xl p-4" style={{ background: '#EFF6FF', border: '1px solid #BFDBFE' }}>
                    <div className="w-13 h-13 rounded-2xl flex items-center justify-center shrink-0" style={{ background: '#FEF3C7', border: '1px solid #FCD34D', width: 52, height: 52 }}>
                      <Coins className="w-7 h-7" style={{ color: '#D97706' }} />
                    </div>
                    <div>
                      <div className="text-xs font-bold mb-1" style={{ color: '#4B5563' }}>Opening Cash Float</div>
                      <div className="text-[22px] font-black" style={{ color: '#111827' }}>{openingFloat.toLocaleString()} ETB</div>
                    </div>
                  </div>

                  {/* Total Sales */}
                  <div className="flex items-center gap-4 rounded-2xl p-4" style={{ background: '#ECFDF5', border: '1px solid #A7F3D0' }}>
                    <div className="w-13 h-13 rounded-2xl flex items-center justify-center shrink-0" style={{ background: '#D1FAE5', border: '1px solid #6EE7B7', width: 52, height: 52 }}>
                      <DollarSign className="w-7 h-7" style={{ color: '#059669' }} />
                    </div>
                    <div>
                      <div className="text-xs font-bold mb-1" style={{ color: '#4B5563' }}>Total Shift Sales</div>
                      <div className="text-[22px] font-black" style={{ color: '#111827' }}>{summary.totalSales.toLocaleString()} ETB</div>
                    </div>
                  </div>

                  {/* Expected Total */}
                  <div className="flex items-center gap-4 rounded-2xl p-4" style={{ background: '#FFFBEB', border: '1px solid #FDE68A' }}>
                    <div className="w-13 h-13 rounded-2xl flex items-center justify-center shrink-0" style={{ background: '#111827', border: '1px solid #F5A524', width: 52, height: 52 }}>
                      <Calculator className="w-6 h-6" style={{ color: '#F5A524' }} />
                    </div>
                    <div>
                      <div className="text-xs font-bold mb-1" style={{ color: '#4B5563' }}>Expected Total at Hand</div>
                      <div className="text-[22px] font-black" style={{ color: '#059669' }}>{expectedTotal.toLocaleString()} ETB</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ════════════════════════ TAKE ORDER ════════════════════════ */}
          {activeNav === 'order' && (
            <div className="flex flex-col lg:flex-row gap-5">
              <div className="flex-1 space-y-4">
                <div className="rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3" style={{ background: 'white', border: '1px solid rgba(0,0,0,0.06)' }}>
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full" style={{ background: '#F5A524' }} />
                    <span className="text-xs font-extrabold uppercase tracking-wider" style={{ color: '#374151' }}>Active Table:</span>
                    <select value={selectedTable} onChange={e => setSelectedTable(e.target.value)} className="rounded-xl px-3 py-1.5 text-sm font-bold cursor-pointer focus:outline-none" style={{ border: '1px solid #FCD34D', background: '#FFFBEB', color: '#111827' }}>
                      {TABLES.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="relative min-w-[200px] flex-1 max-w-xs">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: '#9CA3AF' }} />
                    <input type="text" placeholder="Search dish or drink..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="w-full pl-8 pr-3 py-1.5 rounded-xl text-xs text-gray-900 focus:outline-none" style={{ border: '1px solid #E5E7EB', background: '#F9FAFB' }} />
                  </div>
                </div>
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {[{ id: 'all', label: 'All Dishes', am: 'ሁሉም' }, { id: 'traditional', label: 'Ethiopian Heritage', am: 'ባህላዊ' }, { id: 'steaks', label: 'Steaks & Meats', am: 'ስጋ' }, { id: 'modern', label: 'Modern Gourmet', am: 'ዘመናዊ' }, { id: 'drinks', label: 'Beverages', am: 'መጠጦች' }, { id: 'desserts', label: 'Desserts', am: 'ጣፋጮች' }].map(c => (
                    <button key={c.id} onClick={() => setSelectedCategory(c.id)} className="px-4 py-2 rounded-xl text-xs font-bold transition shrink-0 cursor-pointer" style={selectedCategory === c.id ? { background: '#F5A524', color: '#0C1422' } : { background: 'rgba(255,255,255,0.1)', color: 'white', border: '1px solid rgba(255,255,255,0.1)' }}>
                      {lang === 'am' ? c.am : c.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
                  {filteredMenu.map(item => {
                    const inCart = cart.find(c => c.menu_id === item.menu_id);
                    return (
                      <div key={item.menu_id} onClick={() => addToCart(item)} className="rounded-2xl p-3 flex flex-col justify-between cursor-pointer group transition-all hover:shadow-xl" style={{ background: 'white', border: '1px solid rgba(0,0,0,0.06)', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
                        <div className="space-y-2">
                          <div className="h-28 rounded-xl overflow-hidden relative" style={{ background: '#F3F4F6' }}>
                            <img src={item.image || '/images/food_ethiopian.jpg'} alt={item.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" onError={e => { (e.target as HTMLImageElement).src = '/images/food_ethiopian.jpg'; }} />
                            {item.tag && <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold" style={{ background: 'rgba(12,20,34,0.82)', color: '#F5A524' }}>{item.tag}</span>}
                            {inCart && <span className="absolute top-1.5 right-1.5 px-2.5 py-0.5 rounded-full text-xs font-black text-white" style={{ background: '#10B981' }}>x{inCart.qty}</span>}
                          </div>
                          <h4 className="font-bold text-xs sm:text-sm line-clamp-1" style={{ color: '#111827' }}>{lang === 'am' && item.name_am ? item.name_am : item.name}</h4>
                        </div>
                        <div className="flex items-center justify-between pt-2 mt-2" style={{ borderTop: '1px solid #F3F4F6' }}>
                          <span className="font-mono font-extrabold text-xs sm:text-sm" style={{ color: '#B45309' }}>{Number(item.base_price).toLocaleString()} ETB</span>
                          <button type="button" className="w-7 h-7 rounded-xl flex items-center justify-center" style={{ background: '#111827', color: '#F5A524' }}>
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
              {/* Cart */}
              <div className="w-full lg:w-96 rounded-2xl p-5 flex flex-col justify-between shrink-0" style={{ background: 'white', border: '1px solid rgba(0,0,0,0.06)', boxShadow: '0 2px 16px rgba(0,0,0,0.1)' }}>
                <div>
                  <div className="flex items-center justify-between pb-3 mb-3" style={{ borderBottom: '1px solid #F3F4F6' }}>
                    <div className="flex items-center gap-2">
                      <ShoppingCart className="w-5 h-5" style={{ color: '#B45309' }} />
                      <div>
                        <h3 className="font-extrabold text-sm" style={{ color: '#111827' }}>Kitchen Order (KOT)</h3>
                        <p className="text-[11px]" style={{ color: '#6B7280' }}>{selectedTable}</p>
                      </div>
                    </div>
                    {cart.length > 0 && <button onClick={clearCart} className="p-1.5 rounded-lg cursor-pointer" style={{ color: '#9CA3AF' }}><Trash2 className="w-4 h-4" /></button>}
                  </div>
                  <div className="space-y-2.5 max-h-[320px] overflow-y-auto pr-1">
                    {!cart.length ? (
                      <div className="py-12 text-center space-y-2" style={{ color: '#9CA3AF' }}>
                        <Utensils className="w-10 h-10 mx-auto" style={{ color: '#D1D5DB' }} />
                        <p className="text-xs font-bold">{lang === 'am' ? 'ምንም ምግብ አልተመረጠም' : 'No items selected'}</p>
                        <p className="text-[10px]">{lang === 'am' ? 'ለመጨመር ምግቡን ጠቅ ያድርጉ' : 'Tap a dish to add it'}</p>
                      </div>
                    ) : cart.map(item => (
                      <div key={String(item.menu_id)} className="p-2.5 rounded-xl flex items-center justify-between gap-2" style={{ background: '#F9FAFB', border: '1px solid #E5E7EB' }}>
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-xs truncate" style={{ color: '#111827' }}>{lang === 'am' && item.name_am ? item.name_am : item.name}</p>
                          <p className="font-mono text-[11px] font-bold" style={{ color: '#B45309' }}>{(item.price * item.qty).toLocaleString()} ETB</p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button onClick={e => { e.stopPropagation(); updateQty(item.menu_id, -1); }} className="w-6 h-6 rounded-lg flex items-center justify-center font-bold" style={{ background: 'white', border: '1px solid #D1D5DB', color: '#374151' }}><Minus className="w-3 h-3" /></button>
                          <span className="w-5 text-center font-mono font-bold text-xs" style={{ color: '#111827' }}>{item.qty}</span>
                          <button onClick={e => { e.stopPropagation(); updateQty(item.menu_id, 1); }} className="w-6 h-6 rounded-lg flex items-center justify-center font-bold" style={{ background: '#111827', color: '#F5A524' }}><Plus className="w-3 h-3" /></button>
                        </div>
                      </div>
                    ))}
                  </div>
                  {cart.length > 0 && (
                    <div className="mt-3">
                      <label className="text-[10px] font-bold uppercase tracking-wider block mb-1" style={{ color: '#6B7280' }}>Special Instructions:</label>
                      <input type="text" placeholder="e.g., No spicy, medium well..." value={specialNotes} onChange={e => setSpecialNotes(e.target.value)} className="w-full px-3 py-1.5 rounded-xl text-xs focus:outline-none" style={{ border: '1px solid #E5E7EB', background: '#F9FAFB', color: '#111827' }} />
                    </div>
                  )}
                </div>
                <div className="pt-3 space-y-2.5" style={{ borderTop: '1px solid #F3F4F6' }}>
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between" style={{ color: '#6B7280' }}><span>Subtotal:</span><span className="font-mono font-bold">{sub.toLocaleString()} ETB</span></div>
                    <div className="flex justify-between text-[11px]" style={{ color: '#6B7280' }}><span>VAT 15% + Service 10%:</span><span className="font-mono">{(vat + svc).toLocaleString()} ETB</span></div>
                    <div className="flex justify-between font-extrabold text-sm pt-1" style={{ color: '#111827', borderTop: '1px dashed #E5E7EB' }}><span>Total Due:</span><span className="font-mono" style={{ color: '#B45309' }}>{total.toLocaleString()} ETB</span></div>
                  </div>
                  <button disabled={!cart.length || isSubmitting} onClick={handleFire} className="w-full py-3 rounded-xl font-extrabold text-sm text-white flex items-center justify-center gap-2 cursor-pointer transition disabled:opacity-50" style={{ background: '#111827', boxShadow: '0 4px 16px rgba(0,0,0,0.3)' }}>
                    <Send className="w-4 h-4" style={{ color: '#F5A524' }} />
                    {isSubmitting ? 'Firing...' : lang === 'am' ? '🔥 ወደ ኩሽና ላክ' : '🔥 Fire to Kitchen (KOT)'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ════════════════════════ MY LIVE TICKETS ════════════════════════ */}
          {activeNav === 'tickets' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 rounded-2xl p-5" style={{ background: 'white', border: '1px solid rgba(0,0,0,0.06)' }}>
                <div>
                  <h3 className="font-extrabold text-base flex items-center gap-2" style={{ color: '#111827' }}>
                    <Flame className="w-5 h-5" style={{ color: '#F97316' }} />Live Waiter Order Tracker
                  </h3>
                  <p className="text-xs mt-0.5" style={{ color: '#6B7280' }}>Orders turn green when Ready — pick up from kitchen and tap Mark Served.</p>
                </div>
                <button onClick={fetchMyOrders} className="px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer" style={{ border: '1px solid #E5E7EB', background: '#F9FAFB', color: '#374151' }}>
                  <RefreshCw className="w-3.5 h-3.5" />Refresh
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {!myOrders.length ? (
                  <div className="col-span-full py-16 text-center space-y-2" style={{ color: '#6B7280' }}>
                    <ChefHat className="w-12 h-12 mx-auto" style={{ color: '#D1D5DB' }} />
                    <p className="font-bold text-sm">No active orders</p>
                    <p className="text-xs">Fire an order and it will appear here with live kitchen updates.</p>
                  </div>
                ) : myOrders.map(ord => {
                  const isReady = ord.kds_status === 'Ready', isServed = ord.kds_status === 'Served';
                  return (
                    <div key={String(ord.order_id)} className="p-5 rounded-2xl flex flex-col justify-between space-y-3" style={{ background: 'white', border: `2px solid ${isReady ? '#10B981' : isServed ? '#E5E7EB' : '#FCD34D'}`, opacity: isServed ? 0.6 : 1, boxShadow: isReady ? '0 0 0 4px rgba(16,185,129,0.15)' : '0 2px 8px rgba(0,0,0,0.06)' }}>
                      <div>
                        <div className="flex items-center justify-between pb-2 mb-2" style={{ borderBottom: '1px solid #F3F4F6' }}>
                          <span className="font-mono font-extrabold text-xs text-white px-2.5 py-0.5 rounded-full" style={{ background: '#111827' }}>#{ord.ticket || ord.order_id}</span>
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold text-white" style={{ background: isReady ? '#10B981' : isServed ? '#6B7280' : '#F59E0B' }}>
                            {isReady ? '🛎 READY FOR PICKUP' : isServed ? 'SERVED' : '🔥 COOKING'}
                          </span>
                        </div>
                        <h4 className="font-extrabold text-sm" style={{ color: '#111827' }}>{ord.item_name}</h4>
                        <p className="text-xs font-bold mt-0.5" style={{ color: '#B45309' }}>{ord.table_number || ord.room_number || 'Restaurant'}</p>
                        <div className="flex items-center justify-between text-xs mt-2 font-mono" style={{ color: '#6B7280' }}>
                          <span>Qty: x{ord.quantity}</span>
                          <span className="font-bold" style={{ color: '#111827' }}>{(ord.total_price || ord.unit_price * ord.quantity).toLocaleString()} ETB</span>
                        </div>
                      </div>
                      <div className="pt-2 flex items-center justify-between" style={{ borderTop: '1px solid #F3F4F6' }}>
                        <span className="text-[10px] font-mono" style={{ color: '#9CA3AF' }}>{ord.ordered_at ? new Date(ord.ordered_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</span>
                        {isReady && (
                          <button onClick={() => handleServed(ord.order_id)} className="px-3.5 py-1.5 rounded-xl text-white font-bold text-xs flex items-center gap-1 cursor-pointer" style={{ background: '#10B981' }}>
                            <Check className="w-3.5 h-3.5" />Mark Served
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ════════════════════════ VERIFY PAYMENT RECEIPT QR ════════════════════════ */}
          {activeNav === 'verify' && (
            <ReceiptVerifierPanel
              staffName={activeShift?.waiter_name || 'Waiter'}
              staffRole="Waiter"
              darkTheme={true}
            />
          )}

          {/* ════════════════════════ SHIFT PERFORMANCE ════════════════════════ */}
          {activeNav === 'shift' && (
            <div className="rounded-2xl p-6 space-y-4" style={{ background: 'white', border: '1px solid rgba(0,0,0,0.06)' }}>
              <h3 className="font-extrabold text-lg flex items-center gap-2" style={{ color: '#111827' }}>
                <TrendingUp className="w-5 h-5" style={{ color: '#B45309' }} />Shift Performance & Analytics
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { label: 'Total Shift Revenue', value: `${summary.totalSales.toLocaleString()} ETB`, clr: '#111827' },
                  { label: 'Estimated Tips (10%)', value: `${summary.estimatedTips.toLocaleString()} ETB`, clr: '#B45309' },
                  { label: 'Tickets Served', value: String(summary.servedTickets), clr: '#059669' },
                  { label: 'Avg Table Turnover', value: '24 mins', clr: '#2563EB' },
                ].map(m => (
                  <div key={m.label} className="p-4 rounded-xl" style={{ background: '#F9FAFB', border: '1px solid #E5E7EB' }}>
                    <p className="text-xs font-bold" style={{ color: '#6B7280' }}>{m.label}</p>
                    <h4 className="text-xl font-black font-mono mt-1" style={{ color: m.clr }}>{m.value}</h4>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ════════════════════════ REPORTS ════════════════════════ */}
          {activeNav === 'reports' && (
            <div className="rounded-2xl p-6 space-y-5" style={{ background: 'white', border: '1px solid rgba(0,0,0,0.06)' }}>
              <div className="flex items-center justify-between pb-4" style={{ borderBottom: '1px solid #F3F4F6' }}>
                <div className="flex items-center gap-2">
                  <FileText className="w-5 h-5" style={{ color: '#B45309' }} />
                  <h3 className="font-extrabold text-lg" style={{ color: '#111827' }}>Waiter End-of-Shift Z-Report</h3>
                </div>
                <button onClick={() => window.print()} className="px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer text-white" style={{ background: '#111827' }}>
                  <Printer className="w-4 h-4" style={{ color: '#F5A524' }} />Print Summary
                </button>
              </div>
              <div className="space-y-3 font-mono text-xs p-5 rounded-xl" style={{ background: '#F9FAFB', border: '1px solid #E5E7EB', color: '#374151' }}>
                <div className="flex justify-between pb-2 font-bold" style={{ color: '#111827', borderBottom: '1px solid #E5E7EB' }}><span>GOLDEN HOTEL & RESTAURANT</span><span>{new Date().toLocaleDateString()}</span></div>
                {[['Waiter Name:', activeShift?.waiter_name || 'Abebe Bikila'], ['Shift Type:', activeShift?.shift_type || 'Morning'], ['Opening Float:', `${openingFloat.toLocaleString()} ETB`], ['Gross Sales:', `${summary.totalSales.toLocaleString()} ETB`], ['Estimated Tips (10%):', `${summary.estimatedTips.toLocaleString()} ETB`]].map(([k, v]) => (
                  <div key={String(k)} className="flex justify-between"><span>{k}</span><span className="font-bold">{v}</span></div>
                ))}
                <div className="flex justify-between text-sm font-black pt-2" style={{ color: '#111827', borderTop: '1px solid #E5E7EB' }}><span>TOTAL CASH TO RECONCILE:</span><span style={{ color: '#059669' }}>{expectedTotal.toLocaleString()} ETB</span></div>
              </div>
            </div>
          )}

          {/* ════════════════════════ SETTINGS ════════════════════════ */}
          {activeNav === 'settings' && (
            <div className="rounded-2xl p-6 space-y-5" style={{ background: 'white', border: '1px solid rgba(0,0,0,0.06)' }}>
              <h3 className="font-extrabold text-lg flex items-center gap-2" style={{ color: '#111827' }}>
                <Settings className="w-5 h-5" style={{ color: '#B45309' }} />Waiter Terminal Preferences
              </h3>
              <div className="space-y-4 text-xs">
                {[
                  { title: 'Kitchen Pickup Audio Chime', desc: 'Play a beep when orders become Ready on KDS', action: <button onClick={() => setSoundEnabled(!soundEnabled)} className="px-4 py-2 rounded-xl font-bold cursor-pointer text-white" style={{ background: soundEnabled ? '#10B981' : '#6B7280' }}>{soundEnabled ? 'Enabled' : 'Muted'}</button> },
                  { title: 'Interface Language', desc: 'Switch between English and Amharic', action: <button onClick={toggleLanguage} className="px-4 py-2 rounded-xl font-bold cursor-pointer text-white" style={{ background: '#111827', color: '#F5A524' }}>{lang === 'am' ? 'አማርኛ' : 'English'}</button> },
                ].map(({ title, desc, action }) => (
                  <div key={title} className="flex items-center justify-between p-4 rounded-xl" style={{ background: '#F9FAFB', border: '1px solid #E5E7EB' }}>
                    <div><h5 className="font-bold" style={{ color: '#111827' }}>{title}</h5><p style={{ color: '#6B7280' }}>{desc}</p></div>
                    {action}
                  </div>
                ))}
                <div className="flex items-center justify-between p-4 rounded-xl" style={{ background: '#F9FAFB', border: '1px solid #E5E7EB' }}>
                  <div><h5 className="font-bold" style={{ color: '#111827' }}>Quick Links</h5><p style={{ color: '#6B7280' }}>Jump to other management panels</p></div>
                  <div className="flex gap-2">
                    <Link href="/kitchen/kds" target="_blank" className="px-3 py-2 rounded-xl font-bold cursor-pointer text-white" style={{ background: '#111827', color: '#F5A524' }}>KDS</Link>
                    <Link href="/restaurant/dashboard" target="_blank" className="px-3 py-2 rounded-xl font-bold cursor-pointer text-white" style={{ background: '#374151' }}>Manager</Link>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* ═══════════════════════════════════════════════════════
          SHIFT MODAL
      ═══════════════════════════════════════════════════════ */}
      {showShiftModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(8px)' }}>
          <div className="rounded-3xl max-w-md w-full p-6 space-y-4" style={{ background: 'white', border: '1px solid rgba(0,0,0,0.06)', boxShadow: '0 24px 64px rgba(0,0,0,0.3)' }}>
            <div className="flex items-center justify-between pb-3" style={{ borderBottom: '1px solid #F3F4F6' }}>
              <h3 className="font-extrabold text-base" style={{ color: '#111827' }}>{lang === 'am' ? 'ፈረቃ ጀምር' : 'Start Waiter Shift'}</h3>
              <button onClick={() => setShowShiftModal(false)} className="cursor-pointer" style={{ color: '#9CA3AF' }}><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-3.5 text-xs">
              <div>
                <label className="font-bold block mb-1" style={{ color: '#374151' }}>{lang === 'am' ? 'አስተናጋጅ ምረጥ:' : 'Select Waiter:'}</label>
                <select value={newShiftWaiter} onChange={e => setNewShiftWaiter(e.target.value)} className="w-full px-3 py-2.5 rounded-xl font-bold text-sm focus:outline-none" style={{ border: '1px solid #E5E7EB', background: '#F9FAFB', color: '#111827' }}>
                  {PRESET_WAITERS.map(w => <option key={w.id} value={w.name}>{w.avatar} {w.name} — {lang === 'am' ? w.roleAm : 'Staff'}</option>)}
                </select>
              </div>
              <div>
                <label className="font-bold block mb-1" style={{ color: '#374151' }}>{lang === 'am' ? 'ፈረቃ ዓይነት:' : 'Shift Timing:'}</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['Morning', 'Evening', 'Night'] as const).map(st => (
                    <button key={st} type="button" onClick={() => setNewShiftType(st)} className="py-2 rounded-xl font-bold cursor-pointer transition text-xs" style={newShiftType === st ? { background: '#111827', color: '#F5A524', border: '1px solid #111827' } : { background: '#F9FAFB', color: '#374151', border: '1px solid #E5E7EB' }}>{st}</button>
                  ))}
                </div>
              </div>
              <div>
                <label className="font-bold block mb-1" style={{ color: '#374151' }}>{lang === 'am' ? 'የመነሻ ጥሬ ገንዘብ (ETB):' : 'Opening Cash Float (ETB):'}</label>
                <input type="number" value={newShiftFloat} onChange={e => setNewShiftFloat(e.target.value)} className="w-full px-3 py-2.5 rounded-xl font-mono font-bold text-sm focus:outline-none" style={{ border: '1px solid #E5E7EB', background: '#F9FAFB', color: '#111827' }} placeholder="500" />
              </div>
            </div>
            <div className="pt-3 flex items-center justify-end gap-2" style={{ borderTop: '1px solid #F3F4F6' }}>
              <button onClick={() => setShowShiftModal(false)} className="px-4 py-2 rounded-xl font-bold cursor-pointer text-xs" style={{ border: '1px solid #E5E7EB', color: '#6B7280' }}>Cancel</button>
              <button onClick={handleStartShift} className="px-5 py-2 rounded-xl font-bold text-xs cursor-pointer text-white" style={{ background: '#111827', color: '#F5A524', boxShadow: '0 4px 12px rgba(0,0,0,0.2)' }}>{lang === 'am' ? 'ፈረቃ ጀምር' : 'Clock In Now'}</button>
            </div>
          </div>
        </div>
      )}
    
      <style jsx global>{`
        /* Smooth vertical scrollbars that never look harsh or jarring */
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        ::-webkit-scrollbar {
          width: 5px;
          height: 5px;
        }
        ::-webkit-scrollbar-track {
          background: transparent;
        }
        ::-webkit-scrollbar-thumb {
          background: rgba(245, 165, 36, 0.25);
          border-radius: 9999px;
        }
        ::-webkit-scrollbar-thumb:hover {
          background: rgba(245, 165, 36, 0.45);
        }
      `}</style>

    </div>
  );
}