'use client';

import { useState, useEffect } from 'react';
import API from '@/services/api';
import {
  CheckCircle,
  Clock,
  AlertCircle,
  Plus,
  DoorOpen,
  Layers,
  Search,
  Trash2,
  Sparkles,
  BedDouble,
  Users,
  Building,
  Upload,
  Image as ImageIcon,
  RotateCcw,
  Star,
  Pencil,
  X,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import RoleGuard from '@/components/RoleGuard';

interface RoomType {
  room_type_id: number;
  name: string;
  description?: string;
  base_price: number;
  capacity: number;
}

interface Room {
  room_id: number;
  room_number: string;
  room_type_name: string;
  base_price: number;
  status: 'Available' | 'Occupied' | 'Cleaning' | 'Maintenance';
  floor_number?: number;
  capacity?: number;
  image?: string;
}

const DEFAULT_ROOM_TYPES: RoomType[] = [
  { room_type_id: 1, name: 'Single', description: 'Cozy single room with luxury amenities', base_price: 1500, capacity: 1 },
  { room_type_id: 2, name: 'Double', description: 'Spacious double room with panoramic view', base_price: 2500, capacity: 2 },
  { room_type_id: 3, name: 'VIP Suite', description: 'Royal presidential suite with private lounge & jacuzzi', base_price: 5000, capacity: 4 },
  { room_type_id: 4, name: 'Royal Penthouse', description: 'Top floor penthouse with 360 private terrace & butler service', base_price: 9500, capacity: 6 },
];

const DEFAULT_ROOMS: Room[] = [
  { room_id: 1, room_number: '101', room_type_name: 'Single', base_price: 1500, status: 'Available', floor_number: 1, capacity: 1, image: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=600&q=80' },
  { room_id: 2, room_number: '102', room_type_name: 'Single', base_price: 1500, status: 'Cleaning', floor_number: 1, capacity: 1, image: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=600&q=80' },
  { room_id: 3, room_number: '201', room_type_name: 'Double', base_price: 2500, status: 'Available', floor_number: 2, capacity: 2, image: '/images/room_deluxe.jpg' },
  { room_id: 4, room_number: '204', room_type_name: 'Double', base_price: 2500, status: 'Occupied', floor_number: 2, capacity: 2, image: '/images/room_deluxe.jpg' },
  { room_id: 5, room_number: '302', room_type_name: 'Double', base_price: 2500, status: 'Available', floor_number: 3, capacity: 2, image: '/images/room_deluxe.jpg' },
  { room_id: 6, room_number: '501', room_type_name: 'VIP Suite', base_price: 5000, status: 'Available', floor_number: 5, capacity: 4, image: '/images/room_presidential.jpg' },
  { room_id: 7, room_number: 'PH-1', room_type_name: 'VIP Suite', base_price: 9500, status: 'Occupied', floor_number: 6, capacity: 6, image: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=600&q=80' },
];

const PRESET_ROOM_IMAGES = [
  { label: 'Presidential VIP Suite', url: '/images/room_presidential.jpg' },
  { label: 'Executive Deluxe Double', url: '/images/room_deluxe.jpg' },
  { label: 'Classic Single Room', url: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=600&q=80' },
  { label: 'Royal Penthouse Ocean View', url: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=600&q=80' },
  { label: 'Luxury King Bed Suite', url: 'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=600&q=80' },
];

const getRoomImage = (roomType?: string, customImage?: string) => {
  if (customImage && customImage.trim()) return customImage;
  const t = (roomType || '').toLowerCase();
  if (t.includes('vip') || t.includes('suite') || t.includes('president')) return '/images/room_presidential.jpg';
  if (t.includes('double') || t.includes('deluxe')) return '/images/room_deluxe.jpg';
  if (t.includes('penthouse')) return 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=600&q=80';
  return 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=600&q=80';
};

const STATUS_CONFIG = {
  Available:   { label: 'Available',    dot: 'bg-emerald-500', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',   icon: CheckCircle },
  Occupied:    { label: 'Occupied',     dot: 'bg-rose-500',    badge: 'bg-rose-50 text-rose-700 border-rose-200',           icon: AlertCircle },
  Cleaning:    { label: 'Cleaning',     dot: 'bg-amber-400',   badge: 'bg-amber-50 text-amber-700 border-amber-200',        icon: Clock },
  Maintenance: { label: 'Maintenance',  dot: 'bg-slate-400',   badge: 'bg-slate-50 text-slate-600 border-slate-200',        icon: Clock },
};

export default function RoomsPage() {
  const { lang } = useLanguage();
  const [rooms, setRooms] = useState<Room[]>(DEFAULT_ROOMS);
  const [roomTypes, setRoomTypes] = useState<RoomType[]>(DEFAULT_ROOM_TYPES);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchTerm, setSearchTerm] = useState<string>('');

  const [showAddRoomModal, setShowAddRoomModal] = useState(false);
  const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);

  const [newRoom, setNewRoom] = useState({
    room_number: '',
    room_type_name: 'Double',
    base_price: 2500,
    floor_number: 2,
    capacity: 2,
    status: 'Available' as const,
    image: '/images/room_deluxe.jpg',
  });

  const handleRoomImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (reader.result) setNewRoom((prev) => ({ ...prev, image: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const [newCategory, setNewCategory] = useState({ name: '', base_price: 3500, capacity: 2, description: '' });
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);

  const loadData = () => {
    API.get('/rooms/types')
      .then((res) => {
        const apiTypes: RoomType[] = res.data.data || [];
        const localTypes: RoomType[] = typeof window !== 'undefined'
          ? JSON.parse(localStorage.getItem('golden_hotel_room_types') || '[]') : [];
        const mergedTypes = [...apiTypes, ...localTypes];
        const uniqueTypesMap = new Map<string, RoomType>();
        mergedTypes.forEach((t) => { if (t?.name) uniqueTypesMap.set(t.name.trim(), t); });
        DEFAULT_ROOM_TYPES.forEach((t) => { if (!uniqueTypesMap.has(t.name)) uniqueTypesMap.set(t.name, t); });
        setRoomTypes(Array.from(uniqueTypesMap.values()));
      })
      .catch(() => setRoomTypes(DEFAULT_ROOM_TYPES));

    API.get('/rooms')
      .then((res) => {
        const apiRooms: any[] = res.data.data || [];
        const localRooms: any[] = typeof window !== 'undefined'
          ? JSON.parse(localStorage.getItem('golden_hotel_rooms') || '[]') : [];

        const mappedApiRooms: Room[] = apiRooms.map((r) => ({
          room_id: r.room_id || Date.now(),
          room_number: String(r.room_number ?? ''),
          room_type_name: r.room_type_name ?? 'Single',
          base_price: Number(r.base_price) || 2500,
          status: r.status || 'Available',
          floor_number: Number(r.floor_number) || 1,
          capacity: Number(r.capacity) || 2,
          image: getRoomImage(r.room_type_name ?? '', r.image),
        }));

        const roomMap = new Map<string, Room>();
        DEFAULT_ROOMS.forEach((r) => roomMap.set(r.room_number, r));
        mappedApiRooms.forEach((r) => roomMap.set(r.room_number, r));
        localRooms.forEach((r) => {
          if (r?.room_number) {
            const numPrice = Number(r.base_price);
            roomMap.set(r.room_number, {
              ...r,
              base_price: !isNaN(numPrice) && numPrice > 0 ? numPrice : 2500,
              room_type_name: r.room_type_name || 'Single',
              image: getRoomImage(r.room_type_name, r.image),
            });
          }
        });

        const finalRooms = Array.from(roomMap.values());
        setRooms(finalRooms.length > 0 ? finalRooms : DEFAULT_ROOMS);
      })
      .catch(() => {
        const localRooms = typeof window !== 'undefined'
          ? JSON.parse(localStorage.getItem('golden_hotel_rooms') || '[]') : [];
        const sanitized = localRooms.map((r: any) => ({
          ...r,
          base_price: Number(r.base_price) > 0 ? Number(r.base_price) : 2500,
          room_type_name: r.room_type_name || 'Single',
          image: getRoomImage(r.room_type_name, r.image),
        }));
        setRooms(sanitized.length > 0 ? sanitized : DEFAULT_ROOMS);
      });
  };

  useEffect(() => { loadData(); }, []);

  const showNotification = (msg: string) => {
    setFeedbackNotice(msg);
    setTimeout(() => setFeedbackNotice(null), 4000);
  };

  const handleAddRoomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoom.room_number) return;
    const matchedType = roomTypes.find((t) => t.name === newRoom.room_type_name);
    const roomPayload: Room = {
      room_id: Date.now(),
      room_number: newRoom.room_number.trim(),
      room_type_name: newRoom.room_type_name,
      base_price: Number(newRoom.base_price) || (matchedType?.base_price || 2500),
      floor_number: Number(newRoom.floor_number) || 1,
      capacity: Number(newRoom.capacity) || (matchedType?.capacity || 2),
      status: newRoom.status,
      image: newRoom.image || getRoomImage(newRoom.room_type_name),
    };
    try { await API.post('/rooms', { room_number: newRoom.room_number.trim(), room_type_id: matchedType?.room_type_id || 1, floor_number: newRoom.floor_number, status: newRoom.status }).catch(() => {}); } catch {}
    if (typeof window !== 'undefined') {
      const existing = JSON.parse(localStorage.getItem('golden_hotel_rooms') || '[]');
      localStorage.setItem('golden_hotel_rooms', JSON.stringify([roomPayload, ...existing]));
    }
    setRooms((prev) => [roomPayload, ...prev.filter((r) => r.room_number !== roomPayload.room_number)]);
    setShowAddRoomModal(false);
    setNewRoom({ room_number: '', room_type_name: roomTypes[0]?.name || 'Double', base_price: 2500, floor_number: 2, capacity: 2, status: 'Available', image: '/images/room_deluxe.jpg' });
    showNotification(lang === 'am' ? 'አዲስ ክፍል በተሳካ ሁኔታ ተመዝግቧል!' : 'New room added successfully!');
  };

  const handleEditRoomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRoom) return;

    const matchedType = roomTypes.find((t) => t.name === editingRoom.room_type_name);
    try {
      await API.put(`/rooms/${editingRoom.room_id}`, {
        room_number: editingRoom.room_number.trim(),
        room_type_id: matchedType?.room_type_id || 1,
        floor_number: editingRoom.floor_number,
        status: editingRoom.status,
      }).catch(() => {});
    } catch {}

    setRooms((prev) =>
      prev.map((r) => (r.room_id === editingRoom.room_id ? { ...editingRoom } : r))
    );

    if (typeof window !== 'undefined') {
      const existing = JSON.parse(localStorage.getItem('golden_hotel_rooms') || '[]');
      localStorage.setItem(
        'golden_hotel_rooms',
        JSON.stringify(
          existing.map((r: any) =>
            r.room_id === editingRoom.room_id ? { ...editingRoom } : r
          )
        )
      );
      window.dispatchEvent(new Event('storage'));
    }

    setEditingRoom(null);
    showNotification(lang === 'am' ? 'የክፍል መረጃ በተሳካ ሁኔታ ተሻሽሏል!' : 'Room details updated successfully!');
  };

  const handleAddCategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategory.name.trim()) return;
    const catPayload: RoomType = { room_type_id: Date.now(), name: newCategory.name.trim(), base_price: Number(newCategory.base_price) || 3500, capacity: Number(newCategory.capacity) || 2, description: newCategory.description };
    try { await API.post('/rooms/types', catPayload).catch(() => {}); } catch {}
    if (typeof window !== 'undefined') {
      const existing = JSON.parse(localStorage.getItem('golden_hotel_room_types') || '[]');
      localStorage.setItem('golden_hotel_room_types', JSON.stringify([catPayload, ...existing]));
    }
    setRoomTypes((prev) => [...prev, catPayload]);
    setShowAddCategoryModal(false);
    setNewCategory({ name: '', base_price: 3500, capacity: 2, description: '' });
    showNotification(lang === 'am' ? 'አዲስ የክፍል ምድብ ተፈጥሯል!' : 'New room category created!');
  };

  const handleUpdateStatus = async (roomId: number, newStatus: Room['status']) => {
    setRooms((prev) => prev.map((r) => (r.room_id === roomId ? { ...r, status: newStatus } : r)));
    const targetRoom = rooms.find((r) => r.room_id === roomId);
    try { await API.patch(`/rooms/${roomId}/status`, { status: newStatus }).catch(() => {}); } catch {}
    if (typeof window !== 'undefined') {
      const existing = JSON.parse(localStorage.getItem('golden_hotel_rooms') || '[]');
      localStorage.setItem('golden_hotel_rooms', JSON.stringify(existing.map((r: any) => r.room_id === roomId ? { ...r, status: newStatus } : r)));

      if (newStatus === 'Cleaning' && targetRoom?.room_number) {
        const housekeepingTasks = JSON.parse(localStorage.getItem('golden_hotel_housekeeping_tasks') || '[]');
        const activeExisting = housekeepingTasks.find((t: any) => t.room_number === targetRoom.room_number && t.status === 'Cleaning');
        if (!activeExisting) {
          const newTask = {
            id: `clean-${Date.now()}`,
            room_number: targetRoom.room_number,
            type: 'Scheduled Cleaning',
            typeAm: 'የክፍል ጽዳት ጥሪ',
            guest_name: 'Room Maintenance/Staff',
            checkout_time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            created_at: new Date().toISOString(),
            status: 'Cleaning',
            priority: 'Urgent',
            notes: `Room #${targetRoom.room_number} status changed to Cleaning. Sanitation required.`,
          };
          localStorage.setItem('golden_hotel_housekeeping_tasks', JSON.stringify([newTask, ...housekeepingTasks]));
        }
      } else if (newStatus === 'Available' && targetRoom?.room_number) {
        const housekeepingTasks = JSON.parse(localStorage.getItem('golden_hotel_housekeeping_tasks') || '[]');
        const updatedTasks = housekeepingTasks.map((t: any) =>
          t.room_number === targetRoom.room_number && t.status === 'Cleaning' ? { ...t, status: 'Completed' } : t
        );
        localStorage.setItem('golden_hotel_housekeeping_tasks', JSON.stringify(updatedTasks));
      }

      window.dispatchEvent(new Event('storage'));
    }
  };

  const handleDeleteRoom = async (roomId: number) => {
    if (!confirm(lang === 'am' ? 'ይህ ክፍል ይወገድ?' : 'Delete this room?')) return;
    setRooms((prev) => prev.filter((r) => r.room_id !== roomId));
    try { await API.delete(`/rooms/${roomId}`).catch(() => {}); } catch {}
    if (typeof window !== 'undefined') {
      const existing = JSON.parse(localStorage.getItem('golden_hotel_rooms') || '[]');
      localStorage.setItem('golden_hotel_rooms', JSON.stringify(existing.filter((r: any) => r.room_id !== roomId)));
    }
  };

  // Build list of all unique categories (null-safe)
  const allCategories = [
    'All',
    ...Array.from(new Set([
      ...roomTypes.map((t) => (t?.name ?? '').trim()),
      ...rooms.map((r) => (r?.room_type_name ?? '').trim()),
    ])).filter(Boolean),
  ];

  // Filtered rooms (null-safe)
  const filteredRooms = rooms.filter((r) => {
    const search = searchTerm.trim().toLowerCase();
    const roomNum = (r?.room_number ?? '').toLowerCase();
    const roomType = (r?.room_type_name ?? '').toLowerCase();
    const matchesSearch = !search || roomNum.includes(search) || roomType.includes(search);
    if (selectedCategory === 'All') return matchesSearch;
    const cat = selectedCategory.trim().toLowerCase();
    return matchesSearch && (roomType === cat || roomType.includes(cat) || cat.includes(roomType) ||
      (cat.includes('single') && roomType.includes('single')) ||
      (cat.includes('double') && roomType.includes('double')) ||
      ((cat.includes('vip') || cat.includes('suite')) && (roomType.includes('vip') || roomType.includes('suite'))) ||
      (cat.includes('penthouse') && roomType.includes('penthouse')));
  });

  const stats = {
    total: rooms.length,
    available: rooms.filter((r) => r.status === 'Available').length,
    occupied: rooms.filter((r) => r.status === 'Occupied').length,
    cleaning: rooms.filter((r) => r.status === 'Cleaning' || r.status === 'Maintenance').length,
  };

  // ── Input style helpers ───────────────────────────────────────────────────
  const inputCls = 'w-full px-3.5 py-2.5 bg-[#FAF8F5] border border-[#E5DDD5] rounded-xl text-xs text-[#1A1512] focus:outline-none focus:border-[#8B7355] placeholder-[#B5A899]';
  const labelCls = 'block text-xs font-semibold text-[#6B5E55] mb-1';

  return (
    <RoleGuard
      allowedRoles={['Admin', 'Super Admin', 'Hotel Manager', 'Manager', 'Receptionist', 'Housekeeper', 'Housekeeping']}
      pageName={{ en: 'Rooms & Housekeeping', am: 'የክፍሎች እና የጽዳት አስተዳደር' }}
    >
      <div className="space-y-8 pb-24 max-w-7xl mx-auto">

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#D4AF37]/10 text-[#8B6914] rounded-full text-xs font-semibold border border-[#D4AF37]/30 mb-2">
            <Sparkles className="w-3 h-3" />
            {lang === 'am' ? 'ወርቃማው ሆቴል' : 'Golden Hotel'}
          </div>
          <h1 className="text-3xl md:text-4xl font-serif font-bold text-[#1A1512]">
            {lang === 'am' ? 'የክፍሎች አስተዳደር' : 'Rooms & Suites'}
          </h1>
          <p className="text-sm text-[#8B7355] mt-1">
            {lang === 'am' ? 'ሁሉንም ክፍሎች ያስተዳድሩ' : 'Manage all rooms, categories, prices & occupancy'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowAddCategoryModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-[#F5F0E8] text-[#5C7A54] border border-[#D5E0D2] text-xs font-bold rounded-full shadow-sm transition hover:scale-105"
          >
            <Layers className="h-4 w-4" />
            {lang === 'am' ? '+ ምድብ ጨምር' : '+ Add Category'}
          </button>
          <button
            onClick={() => setShowAddRoomModal(true)}
            className="flex items-center gap-2 px-5 py-2.5 bg-[#1A1512] hover:bg-[#2C221E] text-white text-xs font-extrabold rounded-full shadow-md transition hover:scale-105"
          >
            <Plus className="h-4 w-4 stroke-[3]" />
            {lang === 'am' ? '+ አዲስ ክፍል' : '+ Add New Room'}
          </button>
        </div>
      </div>

      {/* ── Notification ───────────────────────────────────────────────────── */}
      {feedbackNotice && (
        <div className="mb-6 p-4 bg-white border border-emerald-200 text-emerald-700 text-sm font-semibold rounded-2xl text-center shadow-sm animate-in fade-in">
          ✓ {feedbackNotice}
        </div>
      )}

      {/* ── Stats Row ──────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {[
          { label: lang === 'am' ? 'ጠቅላላ ክፍሎች' : 'Total Rooms',    value: stats.total,     color: 'text-[#1A1512]', bg: 'bg-white' },
          { label: lang === 'am' ? 'ክፍት ክፍሎች' : 'Available',       value: stats.available,  color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: lang === 'am' ? 'የተያዙ' : 'Occupied',             value: stats.occupied,   color: 'text-rose-600',    bg: 'bg-rose-50' },
          { label: lang === 'am' ? 'ሌሎች' : 'Cleaning / Maint.',     value: stats.cleaning,   color: 'text-amber-600',   bg: 'bg-amber-50' },
        ].map((s) => (
          <div key={s.label} className={`${s.bg} rounded-2xl p-4 border border-[#E5DDD5] shadow-sm`}>
            <p className="text-xs text-[#8B7355] font-medium">{s.label}</p>
            <p className={`text-3xl font-bold font-serif mt-1 ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* ── Search & Filter ────────────────────────────────────────────────── */}
      <div className="bg-white border border-[#E5DDD5] rounded-3xl shadow-sm p-4 mb-8 space-y-4">
        <div className="relative">
          <Search className="absolute left-4 top-3 h-4 w-4 text-[#B5A899]" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={lang === 'am' ? 'የክፍል ቁጥር ወይም ዓይነት ይፈልጉ...' : 'Search by room number or category…'}
            className="w-full pl-11 pr-4 py-2.5 bg-[#FAF8F5] border border-[#E5DDD5] rounded-2xl text-sm text-[#1A1512] placeholder-[#B5A899] focus:outline-none focus:border-[#8B7355] transition"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[#F0EAE2]">
          <span className="text-xs font-semibold text-[#B5A899] mr-1">{lang === 'am' ? 'ምድብ:' : 'Category:'}</span>
          {allCategories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition border ${
                selectedCategory === cat
                  ? 'bg-[#1A1512] text-white border-[#1A1512] shadow-sm'
                  : 'bg-white text-[#6B5E55] border-[#E5DDD5] hover:border-[#8B7355] hover:text-[#1A1512]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* ── Rooms Grid ─────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredRooms.map((room) => {
          const status = STATUS_CONFIG[room.status] ?? STATUS_CONFIG['Available'];
          const StatusIcon = status.icon;

          return (
            <div
              key={room.room_id}
              className="bg-white border border-[#E5DDD5] rounded-3xl shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col group"
            >
              {/* Room Image */}
              <div className="relative h-52 w-full overflow-hidden bg-[#F5F0E8]">
                <img
                  src={room.image || getRoomImage(room.room_type_name)}
                  alt={`Room ${room.room_number}`}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  onError={(e) => { (e.target as HTMLImageElement).src = '/images/room_deluxe.jpg'; }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />

                {/* Room Number */}
                <span className="absolute top-3 left-3 bg-white/90 backdrop-blur-md text-[#1A1512] text-xs font-bold px-3 py-1 rounded-full shadow-sm">
                  {lang === 'am' ? 'ክፍል' : 'Room'} #{room.room_number}
                </span>

                {/* Status Badge */}
                <span className={`absolute top-3 right-3 flex items-center gap-1.5 px-3 py-1 text-[11px] font-semibold rounded-full border shadow-sm bg-white/90 backdrop-blur-md ${status.badge}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
                  {room.status}
                </span>

                {/* Rating Chip */}
                <div className="absolute bottom-3 right-3 flex items-center gap-1 bg-[#1A1512]/90 backdrop-blur-md text-[#D4AF37] px-2.5 py-1 rounded-full text-[11px] font-bold shadow">
                  <Star className="w-3 h-3 fill-[#D4AF37]" />
                  4.9
                </div>

                {/* Delete Button */}
                <button
                  onClick={() => handleDeleteRoom(room.room_id)}
                  title="Delete room"
                  className="absolute bottom-3 left-3 p-1.5 bg-white/80 hover:bg-rose-100 text-rose-400 hover:text-rose-600 rounded-full transition shadow"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Card Body */}
              <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  {/* Category label & price row */}
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#A05C3B]">
                        {room.room_type_name}
                      </p>
                      <h3 className="font-serif font-bold text-2xl text-[#183B36] leading-tight group-hover:text-[#A05C3B] transition mt-0.5">
                        {room.room_type_name} #{room.room_number}
                      </h3>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-2xl font-serif font-bold text-[#183B36]">
                        {lang === 'am' ? `${Number(room.base_price).toLocaleString()} ብር` : `ETB ${Number(room.base_price).toLocaleString()}`}
                      </p>
                      <p className="text-[11px] text-[#8B7355] font-sans -mt-1">{lang === 'am' ? 'በቀን' : 'per night'}</p>
                    </div>
                  </div>

                  <p className="text-xs text-[#6B5E55] leading-relaxed line-clamp-2">
                    {roomTypes.find(t => t.name === room.room_type_name)?.description || (lang === 'am' ? 'ምቹና ዘመናዊ የሆቴል ክፍል ከሁሉም መገልገያዎች ጋር' : 'Luxurious room with scenic views, premium bedding and modern amenities.')}
                  </p>

                  {/* Specs row */}
                  <div className="flex items-center gap-4 py-2 border-y border-[#EDE8DF] text-xs text-[#6B5E55]">
                    <span className="flex items-center gap-1.5 font-medium">
                      <Building className="w-3.5 h-3.5 text-[#A05C3B]" />
                      {lang === 'am' ? `${room.floor_number || 1}ኛ ፎቅ` : `Floor ${room.floor_number || 1}`}
                    </span>
                    <span className="flex items-center gap-1.5 font-medium">
                      <BedDouble className="w-3.5 h-3.5 text-[#A05C3B]" />
                      {room.capacity || 2} {lang === 'am' ? 'አልጋ' : 'king bed'}
                    </span>
                    <span className="flex items-center gap-1.5 font-medium">
                      <Users className="w-3.5 h-3.5 text-[#A05C3B]" />
                      {lang === 'am' ? `እስከ ${room.capacity || 2}` : `Up to ${room.capacity || 2}`}
                    </span>
                  </div>

                  {/* Feature pills */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <span className="px-2.5 py-1 bg-[#F4EFEA] text-[#6B5E55] rounded-full text-[11px] font-medium">
                      {lang === 'am' ? 'ቁርስ ተካቷል' : 'Breakfast included'}
                    </span>
                    <span className="px-2.5 py-1 bg-[#F4EFEA] text-[#6B5E55] rounded-full text-[11px] font-medium">
                      {lang === 'am' ? 'ፈጣን ዋይፋይ' : 'High-speed Wi-Fi'}
                    </span>
                  </div>
                </div>

                {/* Status Selector & Management */}
                <div className="pt-3 border-t border-[#EDE8DF] flex items-center justify-between gap-2">
                  <div className="flex-1">
                    <select
                      value={room.status}
                      onChange={(e) => handleUpdateStatus(room.room_id, e.target.value as any)}
                      className="w-full bg-[#FAF8F5] border border-[#E5DDD5] text-xs font-semibold text-[#183B36] rounded-full px-3 py-2 focus:outline-none focus:border-[#A05C3B] transition cursor-pointer"
                    >
                      <option value="Available">🟢 Available</option>
                      <option value="Occupied">🔴 Occupied</option>
                      <option value="Cleaning">🟡 Cleaning</option>
                      <option value="Maintenance">⚪ Maintenance</option>
                    </select>
                  </div>
                  <button
                    onClick={() => setEditingRoom({ ...room })}
                    title={lang === 'am' ? 'ክፍል አርትዕ' : 'Edit Room Details'}
                    className="p-2 rounded-full border border-[#E5DDD5] hover:border-[#8B7355] bg-white hover:bg-[#FAF8F5] text-[#6B5E55] hover:text-[#1A1512] transition shadow-xs cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDeleteRoom(room.room_id)}
                    title={lang === 'am' ? 'ክፍል አስወግድ' : 'Delete Room'}
                    className="p-2 rounded-full border border-rose-200 hover:border-rose-400 bg-white hover:bg-rose-50 text-rose-500 hover:text-rose-700 transition shadow-xs cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Empty State ─────────────────────────────────────────────────────── */}
      {filteredRooms.length === 0 && (
        <div className="mt-6 p-14 text-center bg-white border border-[#E5DDD5] rounded-3xl shadow-sm space-y-3">
          <DoorOpen className="w-10 h-10 text-[#D5C9BC] mx-auto" />
          <h3 className="text-base font-serif font-bold text-[#1A1512]">
            {lang === 'am' ? `ምንም ክፍል አልተገኘም` : `No rooms match '${selectedCategory}'`}
          </h3>
          <p className="text-xs text-[#8B7355]">
            {lang === 'am' ? 'ሌላ ምድብ ይምረጡ' : 'Try selecting a different category or clear the search.'}
          </p>
          <button
            onClick={() => { setSelectedCategory('All'); setSearchTerm(''); }}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#1A1512] hover:bg-[#2C221E] text-white text-xs font-bold rounded-full transition shadow"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {lang === 'am' ? 'ሁሉንም ክፍሎች አሳይ' : 'Show All Rooms'}
          </button>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          MODAL — Add New Room
      ══════════════════════════════════════════════════════════════════════ */}
      {showAddRoomModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 w-full max-w-lg shadow-2xl space-y-5 animate-in zoom-in-95 duration-200 border border-[#E5DDD5]">
            <h2 className="text-xl font-serif font-bold text-[#1A1512] flex items-center gap-2 border-b border-[#F0EAE2] pb-3">
              <Plus className="w-5 h-5 text-[#D4AF37]" />
              {lang === 'am' ? 'አዲስ የሆቴል ክፍል መመዝገብ' : 'Add New Hotel Room'}
            </h2>

            <form onSubmit={handleAddRoomSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>{lang === 'am' ? 'የክፍል ቁጥር *' : 'Room Number *'}</label>
                  <input required placeholder="e.g. 502, PH-2" value={newRoom.room_number}
                    onChange={(e) => setNewRoom({ ...newRoom, room_number: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>{lang === 'am' ? 'ፎቅ ቁጥር' : 'Floor Number'}</label>
                  <input type="number" value={newRoom.floor_number}
                    onChange={(e) => setNewRoom({ ...newRoom, floor_number: Number(e.target.value) })} className={inputCls} />
                </div>
              </div>

              <div>
                <label className={labelCls}>{lang === 'am' ? 'የክፍል ዓይነት / ምድብ' : 'Room Category / Type'}</label>
                <select value={newRoom.room_type_name}
                  onChange={(e) => {
                    const sel = roomTypes.find((t) => t.name === e.target.value);
                    setNewRoom({ ...newRoom, room_type_name: e.target.value, base_price: sel ? sel.base_price : newRoom.base_price, capacity: sel ? sel.capacity : newRoom.capacity });
                  }}
                  className={inputCls}
                >
                  {roomTypes.map((t) => (
                    <option key={t.name} value={t.name}>{t.name} (ETB {Number(t.base_price).toLocaleString()}/night, {t.capacity} guests)</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>{lang === 'am' ? 'የአንድ ቀን ዋጋ (ETB)' : 'Price per Night (ETB)'}</label>
                  <input type="number" value={newRoom.base_price}
                    onChange={(e) => setNewRoom({ ...newRoom, base_price: Number(e.target.value) })} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>{lang === 'am' ? 'ሁኔታ' : 'Initial Status'}</label>
                  <select value={newRoom.status} onChange={(e) => setNewRoom({ ...newRoom, status: e.target.value as any })} className={inputCls}>
                    <option value="Available">🟢 Available</option>
                    <option value="Occupied">🔴 Occupied</option>
                    <option value="Cleaning">🟡 Cleaning</option>
                    <option value="Maintenance">⚪ Maintenance</option>
                  </select>
                </div>
              </div>

              {/* Image Input */}
              <div className="space-y-2 p-3.5 bg-[#FAF8F5] rounded-2xl border border-[#E5DDD5]">
                <label className={labelCls + ' flex items-center gap-1.5'}>
                  <ImageIcon className="w-3.5 h-3.5 text-[#D4AF37]" />
                  {lang === 'am' ? 'የክፍል ፎቶ' : 'Room Image'}
                </label>
                <input type="url" placeholder="https://... or /images/..." value={newRoom.image}
                  onChange={(e) => setNewRoom({ ...newRoom, image: e.target.value })}
                  className={inputCls + ' font-mono text-[11px]'} />
                <div className="flex items-center gap-2">
                  <label className="flex-1 cursor-pointer flex items-center justify-center gap-2 px-3 py-2 border border-dashed border-[#D4AF37]/60 hover:border-[#D4AF37] rounded-xl text-xs text-[#8B7355] hover:text-[#1A1512] transition">
                    <Upload className="w-3.5 h-3.5 text-[#D4AF37]" />
                    {lang === 'am' ? 'ፎቶ ስቀል' : 'Upload from device'}
                    <input type="file" accept="image/*" onChange={handleRoomImageUpload} className="hidden" />
                  </label>
                  <select value="" onChange={(e) => { if (e.target.value) setNewRoom({ ...newRoom, image: e.target.value }); }}
                    className="flex-1 px-3 py-2 bg-white border border-[#E5DDD5] rounded-xl text-xs text-[#6B5E55] focus:outline-none focus:border-[#8B7355]">
                    <option value="">{lang === 'am' ? 'ከተዘጋጁ ምረጥ...' : 'Choose preset…'}</option>
                    {PRESET_ROOM_IMAGES.map((p) => <option key={p.url} value={p.url}>{p.label}</option>)}
                  </select>
                </div>
                {newRoom.image && (
                  <div className="flex items-center gap-3 p-2 bg-white border border-[#E5DDD5] rounded-xl">
                    <img src={newRoom.image} alt="Preview" className="w-16 h-12 object-cover rounded-lg border border-[#E5DDD5]"
                      onError={(e) => { (e.target as HTMLImageElement).src = '/images/room_deluxe.jpg'; }} />
                    <p className="text-[10px] text-emerald-600 font-semibold">✓ {lang === 'am' ? 'ፎቶ ተዘጋጅቷል' : 'Image ready'}</p>
                  </div>
                )}
              </div>

              <div className="flex gap-3 pt-1">
                <button type="button" onClick={() => setShowAddRoomModal(false)}
                  className="flex-1 py-2.5 bg-[#FAF8F5] hover:bg-[#F0EAE2] text-[#6B5E55] font-bold rounded-xl text-xs transition border border-[#E5DDD5]">
                  {lang === 'am' ? 'ይቅር' : 'Cancel'}
                </button>
                <button type="submit"
                  className="flex-1 py-2.5 bg-[#1A1512] hover:bg-[#2C221E] text-white font-extrabold rounded-xl text-xs transition shadow-md">
                  {lang === 'am' ? 'ክፍል መዝግብ' : 'Add Room'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          MODAL — Add Room Category
      ══════════════════════════════════════════════════════════════════════ */}
      {showAddCategoryModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 w-full max-w-md shadow-2xl space-y-5 animate-in zoom-in-95 duration-200 border border-[#E5DDD5]">
            <h2 className="text-xl font-serif font-bold text-[#1A1512] flex items-center gap-2 border-b border-[#F0EAE2] pb-3">
              <Layers className="w-5 h-5 text-[#D4AF37]" />
              {lang === 'am' ? 'አዲስ የክፍል ምድብ' : 'Add Room Category'}
            </h2>

            <form onSubmit={handleAddCategorySubmit} className="space-y-4">
              <div>
                <label className={labelCls}>{lang === 'am' ? 'የምድብ ስም *' : 'Category Name *'}</label>
                <input required placeholder="e.g. Honeymoon Suite, Executive Penthouse" value={newCategory.name}
                  onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })} className={inputCls} autoFocus />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>{lang === 'am' ? 'መነሻ ዋጋ (ETB) *' : 'Base Price (ETB) *'}</label>
                  <input type="number" required value={newCategory.base_price}
                    onChange={(e) => setNewCategory({ ...newCategory, base_price: Number(e.target.value) })} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>{lang === 'am' ? 'የእንግዳ አቅም' : 'Capacity'}</label>
                  <input type="number" value={newCategory.capacity}
                    onChange={(e) => setNewCategory({ ...newCategory, capacity: Number(e.target.value) })} className={inputCls} />
                </div>
              </div>
              <div>
                <label className={labelCls}>{lang === 'am' ? 'መግለጫ' : 'Description'}</label>
                <textarea rows={3} placeholder="Luxury amenities, king size bed, scenic balcony…" value={newCategory.description}
                  onChange={(e) => setNewCategory({ ...newCategory, description: e.target.value })} className={inputCls} />
              </div>
              <div className="flex gap-3 pt-1">
                <button type="button" onClick={() => setShowAddCategoryModal(false)}
                  className="flex-1 py-2.5 bg-[#FAF8F5] hover:bg-[#F0EAE2] text-[#6B5E55] font-bold rounded-xl text-xs transition border border-[#E5DDD5]">
                  {lang === 'am' ? 'ይቅር' : 'Cancel'}
                </button>
                <button type="submit"
                  className="flex-1 py-2.5 bg-[#1A1512] hover:bg-[#2C221E] text-white font-extrabold rounded-xl text-xs transition shadow-md">
                  {lang === 'am' ? 'ምድብ ፍጠር' : 'Create Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          MODAL — Edit Hotel Room
      ══════════════════════════════════════════════════════════════════════ */}
      {editingRoom && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 w-full max-w-lg shadow-2xl space-y-5 animate-in zoom-in-95 duration-200 border border-[#E5DDD5]">
            <div className="flex items-center justify-between border-b border-[#F0EAE2] pb-3">
              <h2 className="text-xl font-serif font-bold text-[#1A1512] flex items-center gap-2">
                <Pencil className="w-5 h-5 text-[#D4AF37]" />
                {lang === 'am' ? `ክፍል #${editingRoom.room_number} አርትዕ` : `Edit Room #${editingRoom.room_number}`}
              </h2>
              <button
                onClick={() => setEditingRoom(null)}
                className="p-1 rounded-lg text-[#8B7355] hover:text-[#1A1512] hover:bg-[#FAF8F5]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditRoomSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>{lang === 'am' ? 'የክፍል ቁጥር *' : 'Room Number *'}</label>
                  <input
                    required
                    value={editingRoom.room_number}
                    onChange={(e) => setEditingRoom({ ...editingRoom, room_number: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>{lang === 'am' ? 'ምድብ / አይነት *' : 'Room Type / Category *'}</label>
                  <select
                    value={editingRoom.room_type_name}
                    onChange={(e) => {
                      const selected = roomTypes.find((t) => t.name === e.target.value);
                      setEditingRoom({
                        ...editingRoom,
                        room_type_name: e.target.value,
                        base_price: selected ? selected.base_price : editingRoom.base_price,
                        capacity: selected ? selected.capacity : editingRoom.capacity,
                      });
                    }}
                    className={inputCls}
                  >
                    {roomTypes.map((t) => (
                      <option key={t.room_type_id} value={t.name}>
                        {t.name} (ETB {Number(t.base_price).toLocaleString()})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>{lang === 'am' ? 'የአዳር ዋጋ (ETB) *' : 'Nightly Price (ETB) *'}</label>
                  <input
                    type="number"
                    required
                    value={editingRoom.base_price}
                    onChange={(e) => setEditingRoom({ ...editingRoom, base_price: Number(e.target.value) })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>{lang === 'am' ? 'ፎቅ *' : 'Floor Number *'}</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={editingRoom.floor_number || 1}
                    onChange={(e) => setEditingRoom({ ...editingRoom, floor_number: Number(e.target.value) })}
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>{lang === 'am' ? 'የእንግዳ አቅም' : 'Guest Capacity'}</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={editingRoom.capacity || 2}
                    onChange={(e) => setEditingRoom({ ...editingRoom, capacity: Number(e.target.value) })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>{lang === 'am' ? 'የክፍል ሁኔታ *' : 'Initial Status *'}</label>
                  <select
                    value={editingRoom.status}
                    onChange={(e) => setEditingRoom({ ...editingRoom, status: e.target.value as any })}
                    className={inputCls}
                  >
                    <option value="Available">Available (ክፍት)</option>
                    <option value="Occupied">Occupied (የተያዘ)</option>
                    <option value="Cleaning">Cleaning (በጽዳት ላይ)</option>
                    <option value="Maintenance">Maintenance (ጥገና)</option>
                  </select>
                </div>
              </div>

              {/* Photo URL */}
              <div className="space-y-2">
                <label className={labelCls}>
                  {lang === 'am' ? 'የክፍሉ ፎቶ' : 'Room Photo URL'}
                </label>
                <input
                  type="url"
                  placeholder="https://... or /images/..."
                  value={editingRoom.image || ''}
                  onChange={(e) => setEditingRoom({ ...editingRoom, image: e.target.value })}
                  className={inputCls + ' font-mono text-[11px]'}
                />
                <select
                  value=""
                  onChange={(e) => {
                    if (e.target.value) setEditingRoom({ ...editingRoom, image: e.target.value });
                  }}
                  className="w-full px-3 py-2 bg-white border border-[#E5DDD5] rounded-xl text-xs text-[#6B5E55] focus:outline-none focus:border-[#8B7355]"
                >
                  <option value="">{lang === 'am' ? 'ከተዘጋጁ ፎቶዎች ምረጥ...' : 'Choose preset image…'}</option>
                  {PRESET_ROOM_IMAGES.map((p) => (
                    <option key={p.url} value={p.url}>
                      {p.label}
                    </option>
                  ))}
                </select>
                {editingRoom.image && (
                  <div className="flex items-center gap-3 p-2 bg-white border border-[#E5DDD5] rounded-xl">
                    <img
                      src={editingRoom.image}
                      alt="Preview"
                      className="w-16 h-12 object-cover rounded-lg border border-[#E5DDD5]"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = '/images/room_deluxe.jpg';
                      }}
                    />
                    <p className="text-[10px] text-emerald-600 font-semibold">✓ {lang === 'am' ? 'ፎቶ ተዘጋጅቷል' : 'Image preview active'}</p>
                  </div>
                )}
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingRoom(null)}
                  className="flex-1 py-2.5 bg-[#FAF8F5] hover:bg-[#F0EAE2] text-[#6B5E55] font-bold rounded-xl text-xs transition border border-[#E5DDD5]"
                >
                  {lang === 'am' ? 'ይቅር' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-[#1A1512] hover:bg-[#2C221E] text-white font-extrabold rounded-xl text-xs transition shadow-md"
                >
                  {lang === 'am' ? 'ለውጦችን መዝግብ' : 'Save Changes'}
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
