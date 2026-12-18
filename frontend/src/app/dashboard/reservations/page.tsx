'use client';

import { useState, useEffect } from 'react';
import API from '@/services/api';
import {
  User,
  Plus,
  CheckCircle,
  Clock,
  CalendarCheck,
  Phone,
  DollarSign,
  LogOut,
  Eye,
  FileText,
  Image as ImageIcon,
  Download,
  ExternalLink,
  ShieldCheck,
  Copy,
  Check,
  X,
  Printer,
  Mail,
  BedDouble,
  Maximize2,
  Calendar,
  AlertCircle,
  Users,
  Upload,
  Pencil,
  Trash2,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import PhoneInput, { COUNTRY_CODES, CountryFlag } from '@/components/PhoneInput';
import RoleGuard from '@/components/RoleGuard';

const renderPhoneWithFlag = (phone?: string) => {
  if (!phone) return <span className="text-gray-400">—</span>;
  const clean = phone.trim();
  const match = COUNTRY_CODES.find((c) => clean.startsWith(c.code));

  if (match) {
    const numberOnly = clean.replace(match.code, '').trim();
    return (
      <div className="inline-flex items-center gap-1.5">
        <CountryFlag iso={match.iso} country={match.country} className="w-4 h-3 shadow-xs shrink-0" />
        <span>{match.code} {numberOnly}</span>
      </div>
    );
  }

  // Default to Ethiopia flag if begins with +251 or local numbers
  return (
    <div className="inline-flex items-center gap-1.5">
      <CountryFlag iso="et" country="Ethiopia" className="w-4 h-3 shadow-xs shrink-0" />
      <span>{clean}</span>
    </div>
  );
};

interface Reservation {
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
  created_by_user?: string;
}

const DEFAULT_SAMPLE_RESERVATIONS: Reservation[] = [
  {
    reservation_id: 101,
    guest_name: 'አበበ ደምሴ (Abebe Demissie)',
    guest_phone: '+251 0911234567',
    guest_email: 'abebe.demissie@gmail.com',
    guest_id_number: 'ET-FAYDA-982144',
    identification_type: 'National ID (Fayda / ፋይዳ)',
    id_front_image: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=800&q=80',
    id_back_image: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=800&q=80',
    room_number: '501',
    check_in_date: '2026-10-01',
    check_out_date: '2026-10-05',
    status: 'Confirmed',
    total_amount: 1800,
    guests_count: 2,
    notes: 'Airport transfer requested at 3:00 PM, VIP high floor preferred',
    created_at: '2026-10-01T08:30:00.000Z',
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
    total_amount: 840,
    guests_count: 1,
    notes: 'Late arrival expected around 10:30 PM',
    created_at: '2026-10-02T14:15:00.000Z',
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
    total_amount: 4080,
    guests_count: 2,
    notes: 'Skyline Penthouse luxury dining setup',
    created_at: '2026-10-04T09:00:00.000Z',
  },
];

export default function ReservationsPage() {
  const { lang } = useLanguage();
  const [reservations, setReservations] = useState<Reservation[]>(DEFAULT_SAMPLE_RESERVATIONS);
  const [showModal, setShowModal] = useState(false);
  const [countryCode, setCountryCode] = useState('+251');
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [idUploadError, setIdUploadError] = useState<string | null>(null);

  // Guest Information Modal state
  const [selectedGuest, setSelectedGuest] = useState<Reservation | null>(null);

  // Fullscreen Image Lightbox state
  const [lightboxImage, setLightboxImage] = useState<{ url: string; title: string } | null>(null);
  const [copiedId, setCopiedId] = useState(false);

  // Form State for creating reservation
  const [formData, setFormData] = useState({
    guest_name: '',
    guest_phone: '',
    guest_email: '',
    guest_id_number: '',
    identification_type: 'National ID (Fayda / ፋይዳ)',
    id_front_image: null as string | null,
    id_back_image: null as string | null,
    id_front_name: '',
    id_back_name: '',
    room_number: '101',
    check_in_date: new Date().toISOString().slice(0, 10),
    check_out_date: new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10),
    total_amount: '450',
    guests_count: '1',
    notes: '',
  });

  // Edit & Delete modal states
  const [editingGuest, setEditingGuest] = useState<Reservation | null>(null);
  const [editFormData, setEditFormData] = useState({
    guest_name: '',
    guest_phone: '',
    guest_email: '',
    guest_id_number: '',
    identification_type: 'National ID (Fayda / ፋይዳ)',
    room_number: '101',
    check_in_date: '',
    check_out_date: '',
    total_amount: '',
    guests_count: '1',
    notes: '',
    status: 'Confirmed',
  });
  const [deletingGuest, setDeletingGuest] = useState<Reservation | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const loadReservations = () => {
    API.get('/reservations')
      .then((res) => {
        const apiData: Reservation[] = res.data.data || [];
        const localData: Reservation[] =
          typeof window !== 'undefined'
            ? JSON.parse(localStorage.getItem('golden_hotel_reservations') || '[]')
            : [];

        // Merge de-duplicated: Local data takes precedence for fresh images & details
        const idMap = new Map<number | string, Reservation>();

        // 1. Add sample reservations as base
        DEFAULT_SAMPLE_RESERVATIONS.forEach((r) => idMap.set(r.reservation_id, r));

        // 2. Add API data
        apiData.forEach((r) => {
          idMap.set(r.reservation_id, {
            ...r,
            identification_type: r.identification_type || 'National ID / Fayda',
          });
        });

        // 3. Add LocalStorage data (has highest fidelity for rich front/back images)
        localData.forEach((r) => {
          const existing = idMap.get(r.reservation_id);
          idMap.set(r.reservation_id, {
            ...existing,
            ...r,
            // Preserve images if local has them
            id_front_image: r.id_front_image || existing?.id_front_image,
            id_back_image: r.id_back_image || existing?.id_back_image,
            guest_id_number: r.guest_id_number || existing?.guest_id_number,
          });
        });

        const merged = Array.from(idMap.values()).sort(
          (a, b) => Number(b.reservation_id) - Number(a.reservation_id)
        );

        setReservations(merged);
      })
      .catch(() => {
        const localData: Reservation[] =
          typeof window !== 'undefined'
            ? JSON.parse(localStorage.getItem('golden_hotel_reservations') || '[]')
            : [];

        const idMap = new Map<number | string, Reservation>();
        DEFAULT_SAMPLE_RESERVATIONS.forEach((r) => idMap.set(r.reservation_id, r));
        localData.forEach((r) => idMap.set(r.reservation_id, { ...idMap.get(r.reservation_id), ...r }));

        setReservations(Array.from(idMap.values()));
      });
  };

  useEffect(() => {
    loadReservations();
  }, []);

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
        setFormData((prev) => ({
          ...prev,
          id_front_image: compressedDataUrl,
          id_front_name: file.name,
        }));
      } else {
        setFormData((prev) => ({
          ...prev,
          id_back_image: compressedDataUrl,
          id_back_name: file.name,
        }));
      }
    } catch {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          if (side === 'front') {
            setFormData((prev) => ({
              ...prev,
              id_front_image: reader.result as string,
              id_front_name: file.name,
            }));
          } else {
            setFormData((prev) => ({
              ...prev,
              id_back_image: reader.result as string,
              id_back_name: file.name,
            }));
          }
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddReservation = async (e: React.FormEvent) => {
    e.preventDefault();
    setPhoneError(null);

    // Strict 10-digit validation
    if (!formData.guest_phone || formData.guest_phone.length !== 10) {
      setPhoneError(
        lang === 'am'
          ? 'እባክዎ ትክክለኛ ባለ 10 ዲጂት ስልክ ቁጥር ያስገቡ (ምሳሌ: 0911234567)'
          : 'Please enter a valid 10-digit phone number (e.g. 0911234567)'
      );
      return;
    }

    const fullPhoneNumber = `${countryCode} ${formData.guest_phone}`;

    let assignedId = Date.now();
    try {
      const apiRes = await API.post('/reservations', {
        guest_name: formData.guest_name,
        email: formData.guest_email,
        phone_number: fullPhoneNumber,
        id_number: formData.guest_id_number,
        id_front_image: formData.id_front_image,
        id_back_image: formData.id_back_image,
        room_number: formData.room_number,
        check_in_date: formData.check_in_date,
        check_out_date: formData.check_out_date,
        total_amount: formData.total_amount,
      });
      if (apiRes.data?.data?.reservation_id) {
        assignedId = apiRes.data.data.reservation_id;
      }
    } catch (err) {
      console.warn('API save offline, saving to state/localStorage:', err);
    }

    const newRes: Reservation = {
      reservation_id: assignedId,
      guest_name: formData.guest_name,
      guest_phone: fullPhoneNumber,
      guest_email: formData.guest_email || undefined,
      guest_id_number: formData.guest_id_number || undefined,
      identification_type: formData.identification_type,
      id_front_image: formData.id_front_image,
      id_back_image: formData.id_back_image,
      room_number: formData.room_number,
      check_in_date: formData.check_in_date,
      check_out_date: formData.check_out_date,
      status: 'Confirmed',
      total_amount: Number(formData.total_amount),
      guests_count: formData.guests_count,
      notes: formData.notes,
      created_at: new Date().toISOString(),
    };

    if (typeof window !== 'undefined') {
      const existing = JSON.parse(localStorage.getItem('golden_hotel_reservations') || '[]');
      localStorage.setItem('golden_hotel_reservations', JSON.stringify([newRes, ...existing]));

      const storedRooms = JSON.parse(localStorage.getItem('golden_hotel_rooms') || '[]');
      const updatedRooms = storedRooms.map((rm: { room_number: string; status: string }) =>
        rm.room_number === formData.room_number ? { ...rm, status: 'Occupied' } : rm
      );
      localStorage.setItem('golden_hotel_rooms', JSON.stringify(updatedRooms));
    }

    setShowModal(false);
    setFormData({
      guest_name: '',
      guest_phone: '',
      guest_email: '',
      guest_id_number: '',
      identification_type: 'National ID (Fayda / ፋይዳ)',
      id_front_image: null,
      id_back_image: null,
      id_front_name: '',
      id_back_name: '',
      room_number: '101',
      check_in_date: new Date().toISOString().slice(0, 10),
      check_out_date: new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10),
      total_amount: '450',
      guests_count: '1',
      notes: '',
    });
    loadReservations();
  };

  const updateStatus = async (id: number, newStatus: string, roomNum?: string) => {
    setReservations((prev) =>
      prev.map((r) => (r.reservation_id === id ? { ...r, status: newStatus } : r))
    );

    if (selectedGuest && selectedGuest.reservation_id === id) {
      setSelectedGuest((prev) => (prev ? { ...prev, status: newStatus } : null));
    }

    try {
      if (newStatus === 'Checked-Out') {
        await API.post(`/reservations/${id}/checkout`);
      } else {
        await API.patch(`/reservations/${id}`, { status: newStatus });
      }
    } catch (err) {
      console.warn('API updateStatus failed, updating local store:', err);
    }

    if (typeof window !== 'undefined') {
      const existing = JSON.parse(localStorage.getItem('golden_hotel_reservations') || '[]');
      const updated = existing.map((r: any) =>
        r.reservation_id === id ? { ...r, status: newStatus } : r
      );
      localStorage.setItem('golden_hotel_reservations', JSON.stringify(updated));

      if (roomNum) {
        const localRooms = JSON.parse(localStorage.getItem('golden_hotel_rooms') || '[]');
        const updatedStatus =
          newStatus === 'Checked-Out'
            ? 'Cleaning'
            : newStatus === 'Cancelled'
            ? 'Available'
            : 'Occupied';

        const updatedRooms = localRooms.map((rm: any) =>
          rm.room_number === roomNum ? { ...rm, status: updatedStatus } : rm
        );
        localStorage.setItem('golden_hotel_rooms', JSON.stringify(updatedRooms));

        if (newStatus === 'Checked-Out') {
          const housekeepingTasks = JSON.parse(localStorage.getItem('golden_hotel_housekeeping_tasks') || '[]');
          const newCleaningTask = {
            id: `clean-${Date.now()}`,
            room_number: roomNum,
            type: 'Turnover Cleaning (Checkout)',
            typeAm: 'የመውጫ ጽዳት እና ዝግጅት',
            guest_name: selectedGuest?.guest_name || 'Checked-out Guest',
            checkout_time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            created_at: new Date().toISOString(),
            status: 'Cleaning',
            priority: 'Urgent',
            notes: `Guest checked out from Room ${roomNum}. Room requires full turnover sanitization.`,
          };
          localStorage.setItem('golden_hotel_housekeeping_tasks', JSON.stringify([newCleaningTask, ...housekeepingTasks]));
        }

        window.dispatchEvent(new Event('storage'));
      }
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  const openEditModal = (res: Reservation) => {
    setEditingGuest(res);
    setEditFormData({
      guest_name: res.guest_name || '',
      guest_phone: res.guest_phone || '',
      guest_email: res.guest_email || '',
      guest_id_number: res.guest_id_number || '',
      identification_type: res.identification_type || 'National ID (Fayda / ፋይዳ)',
      room_number: res.room_number || '101',
      check_in_date: res.check_in_date ? res.check_in_date.slice(0, 10) : '',
      check_out_date: res.check_out_date ? res.check_out_date.slice(0, 10) : '',
      total_amount: String(res.total_amount || '450'),
      guests_count: String(res.guests_count || '1'),
      notes: res.notes || '',
      status: res.status || 'Confirmed',
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingGuest) return;
    setSavingEdit(true);

    const payload = {
      guest_name: editFormData.guest_name,
      full_name: editFormData.guest_name,
      phone_number: editFormData.guest_phone,
      guest_phone: editFormData.guest_phone,
      email: editFormData.guest_email,
      guest_email: editFormData.guest_email,
      identification_number: editFormData.guest_id_number,
      guest_id_number: editFormData.guest_id_number,
      identification_type: editFormData.identification_type,
      room_number: editFormData.room_number,
      check_in_date: editFormData.check_in_date,
      check_out_date: editFormData.check_out_date,
      total_amount: Number(editFormData.total_amount),
      guests_count: Number(editFormData.guests_count),
      notes: editFormData.notes,
      status: editFormData.status,
    };

    try {
      await API.patch(`/reservations/${editingGuest.reservation_id}`, payload);
    } catch (err) {
      console.warn('API edit failed, updating local store:', err);
    }

    setReservations((prev) =>
      prev.map((r) =>
        r.reservation_id === editingGuest.reservation_id
          ? {
              ...r,
              ...payload,
              reservation_id: editingGuest.reservation_id,
            }
          : r
      )
    );

    if (selectedGuest && selectedGuest.reservation_id === editingGuest.reservation_id) {
      setSelectedGuest((prev) => (prev ? { ...prev, ...payload } : null));
    }

    if (typeof window !== 'undefined') {
      const existing = JSON.parse(localStorage.getItem('golden_hotel_reservations') || '[]');
      const updated = existing.map((r: any) =>
        r.reservation_id === editingGuest.reservation_id ? { ...r, ...payload } : r
      );
      localStorage.setItem('golden_hotel_reservations', JSON.stringify(updated));
    }

    setSavingEdit(false);
    setEditingGuest(null);
  };

  const handleDelete = async (res: Reservation) => {
    try {
      await API.delete(`/reservations/${res.reservation_id}`);
    } catch (err) {
      console.warn('API delete failed, updating local store:', err);
    }

    setReservations((prev) => prev.filter((r) => r.reservation_id !== res.reservation_id));

    if (selectedGuest && selectedGuest.reservation_id === res.reservation_id) {
      setSelectedGuest(null);
    }

    if (typeof window !== 'undefined') {
      const existing = JSON.parse(localStorage.getItem('golden_hotel_reservations') || '[]');
      const updated = existing.filter((r: any) => r.reservation_id !== res.reservation_id);
      localStorage.setItem('golden_hotel_reservations', JSON.stringify(updated));

      if (res.room_number) {
        const localRooms = JSON.parse(localStorage.getItem('golden_hotel_rooms') || '[]');
        const updatedRooms = localRooms.map((rm: any) =>
          rm.room_number === res.room_number ? { ...rm, status: 'Available' } : rm
        );
        localStorage.setItem('golden_hotel_rooms', JSON.stringify(updatedRooms));
      }
    }

    setDeletingGuest(null);
  };

  return (
    <RoleGuard
      allowedRoles={['Admin', 'Super Admin', 'Hotel Manager', 'Manager', 'Receptionist']}
      pageName={{ en: 'Reservations & Guest KYC', am: 'ሬዘርቬሽን እና የእንግዳ መታወቂያ' }}
    >
      <div className="space-y-6 text-[#2C221E] pb-20">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-serif font-bold text-[#1A1512] flex items-center gap-2">
            <CalendarCheck className="w-7 h-7 text-[#D4AF37]" />
            {lang === 'am' ? 'የሬዘርቬሽን እና የእንግዳ መታወቂያ አስተዳደር' : 'Reservations & Guest ID Verification'}
          </h1>
          <p className="text-xs md:text-sm text-[#6B5E55] mt-1">
            {lang === 'am'
              ? 'የሆቴሉን የቀጥታ እንግዶች፣ የተያዙ ክፍሎችን እና የተጫኑ የመታወቂያ ሰነዶችን (Front & Back) ይቆጣጠሩ'
              : 'Monitor online & walk-in reservations, inspect guest identity cards (Front & Back), and manage room stays'}
          </p>
        </div>

        <button
          onClick={() => {
            setPhoneError(null);
            setShowModal(true);
          }}
          className="flex items-center justify-center gap-2 px-5 py-2.5 bg-[#D4AF37] hover:bg-[#C5A028] text-white font-bold rounded-xl shadow-md transition hover:scale-105 cursor-pointer"
        >
          <Plus className="h-5 w-5" /> {lang === 'am' ? 'አዲስ ሬዘርቬሽን መመዝገብ' : 'New Reservation'}
        </button>
      </div>

      {/* Stats Quick Ribbon */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-[#EFECE6] p-4 rounded-2xl shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs text-[#6B5E55] font-semibold">{lang === 'am' ? 'ጠቅላላ ሬዘርቬሽኖች' : 'Total Bookings'}</p>
            <h3 className="text-2xl font-bold text-[#1A1512] mt-1">{reservations.length}</h3>
          </div>
          <div className="p-3 bg-[#D4AF37]/10 rounded-xl text-[#D4AF37]">
            <CalendarCheck className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white border border-[#EFECE6] p-4 rounded-2xl shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs text-[#6B5E55] font-semibold">{lang === 'am' ? 'የተረጋገጡ (Confirmed)' : 'Confirmed Bookings'}</p>
            <h3 className="text-2xl font-bold text-emerald-600 mt-1">
              {reservations.filter((r) => r.status === 'Confirmed' || r.status === 'Checked-In').length}
            </h3>
          </div>
          <div className="p-3 bg-emerald-50 rounded-xl text-emerald-600">
            <CheckCircle className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white border border-[#EFECE6] p-4 rounded-2xl shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs text-[#6B5E55] font-semibold">{lang === 'am' ? 'የተያያዙ መታወቂያዎች' : 'Verified Guest IDs'}</p>
            <h3 className="text-2xl font-bold text-[#183B36] mt-1">
              {reservations.filter((r) => r.id_front_image || r.guest_id_number).length}
            </h3>
          </div>
          <div className="p-3 bg-[#183B36]/10 rounded-xl text-[#183B36]">
            <ShieldCheck className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white border border-[#EFECE6] p-4 rounded-2xl shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs text-[#6B5E55] font-semibold">{lang === 'am' ? 'በመጠባበቅ ላይ (Pending)' : 'Pending Review'}</p>
            <h3 className="text-2xl font-bold text-amber-600 mt-1">
              {reservations.filter((r) => r.status === 'Pending').length}
            </h3>
          </div>
          <div className="p-3 bg-amber-50 rounded-xl text-amber-600">
            <Clock className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Reservations Table */}
      <div className="bg-white border border-[#EFECE6] rounded-3xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-[#EFECE6] bg-[#FAF8F5] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#D4AF37]" />
            <span className="font-serif font-bold text-sm text-[#183B36]">
              {lang === 'am' ? 'የእንግዶች ዝርዝር እና መታወቂያ ሰነዶች (Guest ID Records)' : 'Guest Reservations & Identity Documents'}
            </span>
          </div>
          <span className="text-xs text-[#6B5E55] font-medium">
            {lang === 'am' ? 'እንግዳውን ጠቅ በማድረግ ሙሉውን መረጃ እና የመታወቂያ ምስል ይመልከቱ' : 'Click on any guest row to inspect ID documents & stay details'}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#FDFBF7] border-b border-[#EFECE6] text-xs font-semibold text-[#6B5E55] uppercase tracking-wider">
                <th className="p-4">{lang === 'am' ? 'የእንግዳ ስም' : 'Guest Name'}</th>
                <th className="p-4">{lang === 'am' ? 'ስልክ ቁጥር' : 'Phone'}</th>
                <th className="p-4">{lang === 'am' ? 'የእንግዳ መታወቂያ (ID Document)' : 'Guest ID / KYC'}</th>
                <th className="p-4">{lang === 'am' ? 'ክፍል ቁጥር' : 'Room #'}</th>
                <th className="p-4">{lang === 'am' ? 'የመግቢያ ቀን' : 'Check-In'}</th>
                <th className="p-4">{lang === 'am' ? 'የመውጫ ቀን' : 'Check-Out'}</th>
                <th className="p-4">{lang === 'am' ? 'ዋጋ' : 'Amount'}</th>
                <th className="p-4">{lang === 'am' ? 'ሁኔታ' : 'Status'}</th>
                <th className="p-4 text-right">{lang === 'am' ? 'ድርጊት' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE6] text-sm">
              {reservations.map((res) => {
                const hasFront = !!res.id_front_image;
                const hasBack = !!res.id_back_image;
                const hasIdNum = !!res.guest_id_number;

                return (
                  <tr
                    key={res.reservation_id}
                    className="hover:bg-[#FAF8F5] transition cursor-pointer group"
                    onClick={() => setSelectedGuest(res)}
                  >
                    {/* Guest name */}
                    <td className="p-4 font-bold text-[#1A1512]">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-[#D4AF37]/15 flex items-center justify-center text-[#D4AF37] font-bold text-xs shrink-0">
                          <User className="h-4 w-4" />
                        </div>
                        <div>
                          <span className="group-hover:text-[#A05C3B] transition">{res.guest_name}</span>
                          {res.guest_email && (
                            <p className="text-[11px] text-[#8B7355] font-normal leading-none mt-0.5">
                              {res.guest_email}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Phone */}
                    <td className="p-4 text-xs text-[#6B5E55] font-mono font-bold whitespace-nowrap">
                      {renderPhoneWithFlag(res.guest_phone)}
                    </td>

                    {/* Guest ID / Documents Badge */}
                    <td
                      className="p-4"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedGuest(res);
                      }}
                    >
                      {hasFront || hasBack || hasIdNum ? (
                        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FAF3EA] border border-[#E5DDD5] hover:border-[#D4AF37] rounded-xl text-xs transition">
                          <ShieldCheck className="w-3.5 h-3.5 text-[#A05C3B] shrink-0" />
                          <div className="flex flex-col">
                            <span className="font-mono font-bold text-[11px] text-[#183B36]">
                              {res.guest_id_number || 'ID Uploaded'}
                            </span>
                            <div className="flex items-center gap-1 text-[10px] text-[#8B7355]">
                              {hasFront && hasBack ? (
                                <span className="text-emerald-700 font-semibold flex items-center gap-0.5">
                                  <ImageIcon className="w-2.5 h-2.5" /> 2 ገጽ (Front & Back)
                                </span>
                              ) : hasFront ? (
                                <span className="text-blue-700 font-semibold flex items-center gap-0.5">
                                  <ImageIcon className="w-2.5 h-2.5" /> 1 ገጽ (Front)
                                </span>
                              ) : (
                                <span>{lang === 'am' ? 'ቁጥር ብቻ' : 'Number only'}</span>
                              )}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-gray-50 border border-gray-200 text-gray-400 rounded-lg text-xs">
                          <AlertCircle className="w-3 h-3" />
                          <span>{lang === 'am' ? 'ያለ መታወቂያ' : 'No ID Attached'}</span>
                        </span>
                      )}
                    </td>

                    {/* Room number */}
                    <td className="p-4 font-bold text-[#D4AF37]">
                      #{res.room_number}
                    </td>

                    {/* Check-in */}
                    <td className="p-4 text-xs text-[#6B5E55] font-medium">
                      {res.check_in_date ? res.check_in_date.slice(0, 10) : '—'}
                    </td>

                    {/* Check-out */}
                    <td className="p-4 text-xs text-[#6B5E55] font-medium">
                      {res.check_out_date ? res.check_out_date.slice(0, 10) : '—'}
                    </td>

                    {/* Total Amount */}
                    <td className="p-4 font-bold text-[#1A1512]">
                      ${res.total_amount || 450}
                    </td>

                    {/* Status */}
                    <td className="p-4">
                      <span
                        className={`px-3 py-1 text-xs font-bold rounded-full border ${
                          res.status === 'Confirmed' || res.status === 'Checked-In'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                            : 'bg-amber-50 text-amber-700 border-amber-300'
                        }`}
                      >
                        {res.status}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="p-4 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1.5 flex-wrap">
                        <button
                          onClick={() => setSelectedGuest(res)}
                          className="px-2.5 py-1 text-xs bg-[#183B36] hover:bg-[#122B28] text-white rounded-lg font-bold transition flex items-center gap-1 shadow-xs cursor-pointer"
                          title="View Guest Details & ID"
                        >
                          <Eye className="w-3 h-3 text-[#D4AF37]" />
                          <span>{lang === 'am' ? 'እይ' : 'View'}</span>
                        </button>

                        <button
                          onClick={() => openEditModal(res)}
                          className="px-2.5 py-1 text-xs bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg font-bold transition flex items-center gap-1 cursor-pointer"
                          title="Edit Guest & Reservation"
                        >
                          <Pencil className="w-3 h-3 text-amber-600" />
                          <span>{lang === 'am' ? 'አርም' : 'Edit'}</span>
                        </button>

                        <button
                          onClick={() => setDeletingGuest(res)}
                          className="px-2 py-1 text-xs bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg font-bold transition flex items-center gap-1 cursor-pointer"
                          title="Delete Reservation"
                        >
                          <Trash2 className="w-3 h-3 text-rose-600" />
                          <span>{lang === 'am' ? 'ሰርዝ' : 'Delete'}</span>
                        </button>

                        {res.status === 'Pending' ? (
                          <button
                            onClick={() => updateStatus(res.reservation_id, 'Confirmed')}
                            className="px-3 py-1 text-xs bg-[#D4AF37] text-white rounded-lg font-bold hover:bg-[#C5A028] transition cursor-pointer"
                          >
                            {lang === 'am' ? 'አረጋግጥ' : 'Confirm'}
                          </button>
                        ) : res.status === 'Confirmed' || res.status === 'Checked-In' ? (
                          <button
                            onClick={() => updateStatus(res.reservation_id, 'Checked-Out', res.room_number)}
                            className="px-2.5 py-1 text-xs bg-rose-600 text-white rounded-lg font-bold hover:bg-rose-700 transition flex items-center gap-1 cursor-pointer"
                          >
                            <LogOut className="w-3 h-3" />
                            <span>{lang === 'am' ? 'ወጣ' : 'Out'}</span>
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 1. COMPREHENSIVE GUEST INFORMATION & ID DOCUMENTS MODAL */}
      {/* ========================================================================= */}
      {selectedGuest && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl w-full max-w-4xl shadow-2xl overflow-hidden my-8 animate-in zoom-in-95 duration-200 border border-[#E5DDD5]">
            
            {/* Modal Header */}
            <div className="bg-[#183B36] text-white p-6 sm:p-8 flex items-start justify-between relative overflow-hidden">
              <div className="relative z-10 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-3 py-0.5 rounded-full bg-white/20 backdrop-blur-md text-[11px] font-bold text-[#D4AF37]">
                    #{selectedGuest.reservation_id}
                  </span>
                  <span
                    className={`px-3 py-0.5 rounded-full text-[11px] font-bold ${
                      selectedGuest.status === 'Confirmed' || selectedGuest.status === 'Checked-In'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                        : 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                    }`}
                  >
                    {selectedGuest.status}
                  </span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-serif font-bold text-white mt-1">
                  {selectedGuest.guest_name}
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
                  onClick={() => setSelectedGuest(null)}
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
                        {selectedGuest.identification_type || 'National ID / Fayda / Passport'}
                      </p>
                    </div>
                  </div>

                  {selectedGuest.guest_id_number && (
                    <div className="flex items-center gap-2 bg-[#F7F4EE] px-3.5 py-1.5 rounded-xl border border-[#E5DDD5]">
                      <span className="text-[11px] text-[#8B7355] font-semibold">{lang === 'am' ? 'መታወቂያ ቁጥር:' : 'ID Number:'}</span>
                      <span className="font-mono font-bold text-xs text-[#183B36]">{selectedGuest.guest_id_number}</span>
                      <button
                        onClick={() => copyToClipboard(selectedGuest.guest_id_number!)}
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
                      {selectedGuest.id_front_image && (
                        <button
                          onClick={() => setLightboxImage({ url: selectedGuest.id_front_image!, title: `${selectedGuest.guest_name} - Front ID` })}
                          className="text-[11px] text-[#A05C3B] hover:text-[#183B36] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Maximize2 className="w-3 h-3" />
                          <span>{lang === 'am' ? 'አጉላ' : 'Zoom'}</span>
                        </button>
                      )}
                    </div>

                    <div className="border-2 border-dashed border-[#E5DDD5] rounded-2xl overflow-hidden bg-[#FAF8F5] relative group min-h-[220px] flex items-center justify-center">
                      {selectedGuest.id_front_image ? (
                        <>
                          <img
                            src={selectedGuest.id_front_image}
                            alt="Guest ID Front"
                            className="w-full h-56 object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          <div
                            onClick={() => setLightboxImage({ url: selectedGuest.id_front_image!, title: `${selectedGuest.guest_name} - Front ID` })}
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
                      {selectedGuest.id_back_image && (
                        <button
                          onClick={() => setLightboxImage({ url: selectedGuest.id_back_image!, title: `${selectedGuest.guest_name} - Back ID` })}
                          className="text-[11px] text-[#A05C3B] hover:text-[#183B36] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Maximize2 className="w-3 h-3" />
                          <span>{lang === 'am' ? 'አጉላ' : 'Zoom'}</span>
                        </button>
                      )}
                    </div>

                    <div className="border-2 border-dashed border-[#E5DDD5] rounded-2xl overflow-hidden bg-[#FAF8F5] relative group min-h-[220px] flex items-center justify-center">
                      {selectedGuest.id_back_image ? (
                        <>
                          <img
                            src={selectedGuest.id_back_image}
                            alt="Guest ID Back"
                            className="w-full h-56 object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          <div
                            onClick={() => setLightboxImage({ url: selectedGuest.id_back_image!, title: `${selectedGuest.guest_name} - Back ID` })}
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
                      <span className="font-bold text-[#183B36]">{selectedGuest.guest_name}</span>
                    </div>

                    <div className="flex justify-between items-center py-1 border-t border-[#EDE8DF]">
                      <span className="text-[#8B7355] font-medium">{lang === 'am' ? 'ስልክ ቁጥር:' : 'Phone Number:'}</span>
                      <span className="font-mono font-bold text-[#183B36]">
                        {renderPhoneWithFlag(selectedGuest.guest_phone)}
                      </span>
                    </div>

                    <div className="flex justify-between items-center py-1 border-t border-[#EDE8DF]">
                      <span className="text-[#8B7355] font-medium">{lang === 'am' ? 'ኢሜይል:' : 'Email Address:'}</span>
                      <span className="font-medium text-[#183B36]">
                        {selectedGuest.guest_email ? (
                          <a href={`mailto:${selectedGuest.guest_email}`} className="text-[#A05C3B] hover:underline font-bold">
                            {selectedGuest.guest_email}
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
                        {selectedGuest.guests_count || 1} {lang === 'am' ? 'ሰው' : 'Guest(s)'}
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
                      <span className="font-bold text-lg text-[#A05C3B]">Room #{selectedGuest.room_number}</span>
                    </div>

                    <div className="flex justify-between items-center py-1 border-t border-[#EDE8DF]">
                      <span className="text-[#8B7355] font-medium">{lang === 'am' ? 'የመግቢያ ቀን (Check-In):' : 'Check-In Date:'}</span>
                      <span className="font-mono font-bold text-[#183B36]">{selectedGuest.check_in_date?.slice(0, 10)}</span>
                    </div>

                    <div className="flex justify-between items-center py-1 border-t border-[#EDE8DF]">
                      <span className="text-[#8B7355] font-medium">{lang === 'am' ? 'የመውጫ ቀን (Check-Out):' : 'Check-Out Date:'}</span>
                      <span className="font-mono font-bold text-[#183B36]">{selectedGuest.check_out_date?.slice(0, 10)}</span>
                    </div>

                    <div className="flex justify-between items-center py-1 border-t border-[#EDE8DF]">
                      <span className="text-[#8B7355] font-medium">{lang === 'am' ? 'ጠቅላላ ክፍያ (Total Bill):' : 'Total Amount:'}</span>
                      <span className="font-serif font-bold text-base text-[#183B36]">
                        ${selectedGuest.total_amount || 450}
                      </span>
                    </div>
                  </div>
                </div>

              </div>

              {/* Special Notes / Requests if present */}
              {selectedGuest.notes && (
                <div className="bg-[#FAF8F5] border border-[#E5DDD5] rounded-2xl p-4 space-y-1 text-xs">
                  <span className="font-bold text-[#A05C3B] uppercase tracking-wider text-[10px]">
                    {lang === 'am' ? 'የእንግዳው ልዩ ማስታወሻ / ጥያቄዎች' : 'Special Guest Instructions & Requests'}
                  </span>
                  <p className="text-[#6B5E55] leading-relaxed italic">
                    "{selectedGuest.notes}"
                  </p>
                </div>
              )}

              {/* SECTION 3: ADMIN ACTION CONTROLS */}
              <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-[#EDE8DF]">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[#8B7355]">
                    {lang === 'am' ? 'ሁኔታ ቀይር:' : 'Change Stay Status:'}
                  </span>
                  {['Confirmed', 'Checked-In', 'Checked-Out', 'Cancelled'].map((st) => (
                    <button
                      key={st}
                      onClick={() => updateStatus(selectedGuest.reservation_id, st, selectedGuest.room_number)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold transition border cursor-pointer ${
                        selectedGuest.status === st
                          ? 'bg-[#183B36] text-white border-[#183B36]'
                          : 'bg-white text-[#6B5E55] border-[#E5DDD5] hover:border-[#183B36]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      const resToEdit = selectedGuest;
                      setSelectedGuest(null);
                      openEditModal(resToEdit);
                    }}
                    className="px-4 py-2 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5 text-amber-600" />
                    <span>{lang === 'am' ? 'መረጃ አርም' : 'Edit Information'}</span>
                  </button>

                  <button
                    onClick={() => {
                      const resToDelete = selectedGuest;
                      setSelectedGuest(null);
                      setDeletingGuest(resToDelete);
                    }}
                    className="px-4 py-2 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                    <span>{lang === 'am' ? 'ሰርዝ' : 'Delete'}</span>
                  </button>

                  <button
                    onClick={() => setSelectedGuest(null)}
                    className="px-6 py-2.5 rounded-full bg-gray-100 hover:bg-gray-200 text-[#183B36] text-xs font-bold transition cursor-pointer"
                  >
                    {lang === 'am' ? 'ዝጋ' : 'Close Dossier'}
                  </button>
                </div>
              </div>

            </div>

          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. FULLSCREEN ID IMAGE LIGHTBOX MODAL */}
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

      {/* ========================================================================= */}
      {/* 3. NEW RESERVATION MODAL (WITH FRONT & BACK ID UPLOAD) */}
      {/* ========================================================================= */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 sm:p-8 w-full max-w-xl shadow-2xl space-y-6 animate-in zoom-in-95 duration-200 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#EFECE6]">
              <h2 className="text-xl font-serif font-bold text-[#1A1512] flex items-center gap-2">
                <CalendarCheck className="w-6 h-6 text-[#D4AF37]" />
                {lang === 'am' ? 'አዲስ ሬዘርቬሽን እና መታወቂያ መመዝገቢያ' : 'New Guest Reservation & ID Dossier'}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-[#6B5E55] transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddReservation} className="space-y-4">
              {/* Guest Full Name */}
              <div>
                <label className="block text-xs font-bold text-[#6B5E55] mb-1">
                  {lang === 'am' ? 'የእንግዳ ሙሉ ስም' : 'Guest Full Name'} *
                </label>
                <input
                  required
                  placeholder="e.g. Dawit Demissie"
                  value={formData.guest_name}
                  onChange={(e) => setFormData({ ...formData, guest_name: e.target.value })}
                  className="w-full px-4 py-2.5 bg-[#FDFBF7] border border-[#EFECE6] rounded-xl focus:ring-2 focus:ring-[#D4AF37] focus:outline-none text-sm font-medium"
                />
              </div>

              {/* Phone Input with Country Code and 10-Digit Validation */}
              <div className="space-y-1">
                <PhoneInput
                  countryCode={countryCode}
                  onCountryCodeChange={setCountryCode}
                  phoneNumber={formData.guest_phone}
                  onPhoneNumberChange={(phone) => {
                    setFormData({ ...formData, guest_phone: phone });
                    if (phoneError) setPhoneError(null);
                  }}
                  errorMessage={phoneError || undefined}
                  isDark={false}
                />
              </div>

              {/* Email */}
              <div>
                <label className="block text-xs font-bold text-[#6B5E55] mb-1">
                  {lang === 'am' ? 'ኢሜይል አድራሻ (አማራጭ)' : 'Guest Email Address (Optional)'}
                </label>
                <input
                  type="email"
                  placeholder="e.g. dawit@example.com"
                  value={formData.guest_email}
                  onChange={(e) => setFormData({ ...formData, guest_email: e.target.value })}
                  className="w-full px-4 py-2.5 bg-[#FDFBF7] border border-[#EFECE6] rounded-xl focus:ring-2 focus:ring-[#D4AF37] focus:outline-none text-sm font-medium"
                />
              </div>

              {/* ID Section: Type and Number */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-xs font-bold text-[#6B5E55] mb-1">
                    {lang === 'am' ? 'የመታወቂያ ዓይነት' : 'Identification Type'}
                  </label>
                  <select
                    value={formData.identification_type}
                    onChange={(e) => setFormData({ ...formData, identification_type: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#FDFBF7] border border-[#EFECE6] rounded-xl focus:ring-2 focus:ring-[#D4AF37] focus:outline-none text-xs font-medium cursor-pointer"
                  >
                    <option value="National ID (Fayda / ፋይዳ)">National ID (Fayda / ፋይዳ)</option>
                    <option value="Passport (ፓስፖርት)">Passport (ፓስፖርት)</option>
                    <option value="Driver's License (መንጃ ፈቃድ)">Driver's License (መንጃ ፈቃድ)</option>
                    <option value="Kebele ID (የቀበሌ መታወቂያ)">Kebele ID (የቀበሌ መታወቂያ)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#6B5E55] mb-1">
                    {lang === 'am' ? 'የመታወቂያ ቁጥር' : 'ID / Passport Number'}
                  </label>
                  <input
                    placeholder="e.g. ET-982144"
                    value={formData.guest_id_number}
                    onChange={(e) => setFormData({ ...formData, guest_id_number: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#FDFBF7] border border-[#EFECE6] rounded-xl focus:ring-2 focus:ring-[#D4AF37] focus:outline-none text-xs font-medium font-mono"
                  />
                </div>
              </div>

              {/* Front and Back ID Upload Fields */}
              <div className="p-4 bg-[#FAF8F5] border border-[#E5DDD5] rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#183B36] flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#A05C3B]" />
                    {lang === 'am' ? 'የመታወቂያ ምስሎች ስቀል (Front & Back)' : 'Upload ID Document Photos (Front & Back)'}
                  </span>
                  <span className="text-[10px] text-[#8B7355] font-medium">
                    {lang === 'am' ? 'JPG, PNG, WEBP (ምስል ብቻ)' : 'JPG, PNG, WEBP (Image only)'}
                  </span>
                </div>

                {idUploadError && (
                  <div className="flex items-center gap-2 p-2.5 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs animate-in fade-in">
                    <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                    <span>{idUploadError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Front Upload */}
                  <div>
                    <label className="block text-[11px] font-bold text-[#8B7355] mb-1">
                      {lang === 'am' ? 'የፊት ገጽ (Front)' : 'Front Side'}
                    </label>
                    <div className="border border-dashed border-[#D4AF37]/50 rounded-xl p-3 text-center bg-white hover:bg-[#FDFBF7] transition relative">
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/jpg"
                        onChange={(e) => handleIdFileUpload('front', e)}
                        className="absolute inset-0 opacity-0 cursor-pointer"
                      />
                      <Upload className="w-5 h-5 mx-auto text-[#D4AF37] mb-1" />
                      <span className="text-[11px] font-bold text-[#183B36] block truncate">
                        {formData.id_front_name || (lang === 'am' ? 'የፊት ገጽ ምረጥ' : 'Choose Front Image')}
                      </span>
                    </div>
                  </div>

                  {/* Back Upload */}
                  <div>
                    <label className="block text-[11px] font-bold text-[#8B7355] mb-1">
                      {lang === 'am' ? 'የጀርባ ገጽ (Back)' : 'Back Side'}
                    </label>
                    <div className="border border-dashed border-[#D4AF37]/50 rounded-xl p-3 text-center bg-white hover:bg-[#FDFBF7] transition relative">
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/jpg"
                        onChange={(e) => handleIdFileUpload('back', e)}
                        className="absolute inset-0 opacity-0 cursor-pointer"
                      />
                      <Upload className="w-5 h-5 mx-auto text-[#D4AF37] mb-1" />
                      <span className="text-[11px] font-bold text-[#183B36] block truncate">
                        {formData.id_back_name || (lang === 'am' ? 'የጀርባ ገጽ ምረጥ' : 'Choose Back Image')}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Room Number & Capacity */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#6B5E55] mb-1">{lang === 'am' ? 'ክፍል ቁጥር' : 'Room Number'}</label>
                  <select
                    value={formData.room_number}
                    onChange={(e) => setFormData({ ...formData, room_number: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#FDFBF7] border border-[#EFECE6] rounded-xl focus:ring-2 focus:ring-[#D4AF37] focus:outline-none text-xs font-medium cursor-pointer"
                  >
                    <option value="501">Suite #501 (Presidential)</option>
                    <option value="204">Room #204 (Deluxe)</option>
                    <option value="PH-1">Penthouse #PH-1</option>
                    <option value="201">Room #201 (VIP Suite)</option>
                    <option value="101">Room #101 (Classic)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#6B5E55] mb-1">{lang === 'am' ? 'የእንግዶች ብዛት' : 'Guests Count'}</label>
                  <select
                    value={formData.guests_count}
                    onChange={(e) => setFormData({ ...formData, guests_count: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#FDFBF7] border border-[#EFECE6] rounded-xl focus:ring-2 focus:ring-[#D4AF37] focus:outline-none text-xs font-medium cursor-pointer"
                  >
                    <option value="1">1 Guest / እንግዳ</option>
                    <option value="2">2 Guests / እንግዶች</option>
                    <option value="3">3 Guests / እንግዶች</option>
                    <option value="4">4+ Guests / እንግዶች</option>
                  </select>
                </div>
              </div>

              {/* Dates */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#6B5E55] mb-1">{lang === 'am' ? 'የመግቢያ ቀን' : 'Check-In'}</label>
                  <input
                    required
                    type="date"
                    value={formData.check_in_date}
                    onChange={(e) => setFormData({ ...formData, check_in_date: e.target.value })}
                    className="w-full px-3.5 py-2 bg-[#FDFBF7] border border-[#EFECE6] rounded-xl focus:ring-2 focus:ring-[#D4AF37] focus:outline-none text-xs font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#6B5E55] mb-1">{lang === 'am' ? 'የመውጫ ቀን' : 'Check-Out'}</label>
                  <input
                    required
                    type="date"
                    value={formData.check_out_date}
                    onChange={(e) => setFormData({ ...formData, check_out_date: e.target.value })}
                    className="w-full px-3.5 py-2 bg-[#FDFBF7] border border-[#EFECE6] rounded-xl focus:ring-2 focus:ring-[#D4AF37] focus:outline-none text-xs font-medium"
                  />
                </div>
              </div>

              {/* Amount */}
              <div>
                <label className="block text-xs font-bold text-[#6B5E55] mb-1">{lang === 'am' ? 'ጠቅላላ ክፍያ ($)' : 'Total Amount ($)'}</label>
                <input
                  required
                  type="number"
                  value={formData.total_amount}
                  onChange={(e) => setFormData({ ...formData, total_amount: e.target.value })}
                  className="w-full px-4 py-2.5 bg-[#FDFBF7] border border-[#EFECE6] rounded-xl focus:ring-2 focus:ring-[#D4AF37] focus:outline-none text-sm font-medium"
                />
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-bold text-[#6B5E55] mb-1">{lang === 'am' ? 'ልዩ ማስታወሻ / ጥያቄ' : 'Notes / Requests'}</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Early breakfast, airport pick up..."
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full px-4 py-2 bg-[#FDFBF7] border border-[#EFECE6] rounded-xl focus:ring-2 focus:ring-[#D4AF37] focus:outline-none text-xs font-medium"
                />
              </div>

              <div className="flex gap-4 pt-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-[#6B5E55] font-bold rounded-xl transition cursor-pointer"
                >
                  {lang === 'am' ? 'ይቅር' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 bg-[#D4AF37] hover:bg-[#C5A028] text-white font-bold rounded-xl shadow-md transition hover:scale-105 cursor-pointer"
                >
                  {lang === 'am' ? 'መዝግብ' : 'Save Reservation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. EDIT GUEST INFORMATION & RESERVATION MODAL */}
      {/* ========================================================================= */}
      {editingGuest && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden my-8 border border-[#E5DDD5] max-h-[90vh] flex flex-col">
            <div className="bg-[#183B36] text-white p-5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Pencil className="w-5 h-5 text-[#D4AF37]" />
                <h3 className="font-serif font-bold text-lg text-white">
                  {lang === 'am' ? 'የእንግዳ እና ሬዘርቬሽን መረጃ አርም' : 'Edit Guest & Reservation'}
                </h3>
              </div>
              <button
                onClick={() => setEditingGuest(null)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-6 space-y-4 overflow-y-auto bg-[#FDFBF7] text-xs">
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs font-medium">
                {lang === 'am'
                  ? `ሬዘርቬሽን #${editingGuest.reservation_id} — ለውጦች ወዲያውኑ ወደ ሱፐርቤዝ ዳታቤዝ ይቀመጣሉ።`
                  : `Reservation #${editingGuest.reservation_id} — Changes will save directly to Supabase.`}
              </div>

              {/* Guest Details */}
              <div className="space-y-3">
                <h4 className="font-bold text-[#183B36] text-sm border-b border-[#EFECE6] pb-1">
                  {lang === 'am' ? '① የእንግዳ መረጃ' : '① Guest Information'}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-[#6B5E55] block mb-1">{lang === 'am' ? 'ሙሉ ስም' : 'Full Name *'}</label>
                    <input
                      type="text"
                      required
                      value={editFormData.guest_name}
                      onChange={(e) => setEditFormData({ ...editFormData, guest_name: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-[#EFECE6] rounded-xl focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-[#6B5E55] block mb-1">{lang === 'am' ? 'ስልክ ቁጥር' : 'Phone Number'}</label>
                    <input
                      type="text"
                      value={editFormData.guest_phone}
                      onChange={(e) => setEditFormData({ ...editFormData, guest_phone: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-[#EFECE6] rounded-xl font-mono focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-[#6B5E55] block mb-1">{lang === 'am' ? 'ኢሜይል' : 'Email Address'}</label>
                    <input
                      type="email"
                      value={editFormData.guest_email}
                      onChange={(e) => setEditFormData({ ...editFormData, guest_email: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-[#EFECE6] rounded-xl focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-[#6B5E55] block mb-1">{lang === 'am' ? 'የመታወቂያ/ፋይዳ ቁጥር' : 'KYC ID / Fayda Number'}</label>
                    <input
                      type="text"
                      value={editFormData.guest_id_number}
                      onChange={(e) => setEditFormData({ ...editFormData, guest_id_number: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-[#EFECE6] rounded-xl font-mono focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="font-bold text-[#6B5E55] block mb-1">{lang === 'am' ? 'የመታወቂያ አይነት' : 'ID Document Type'}</label>
                    <select
                      value={editFormData.identification_type}
                      onChange={(e) => setEditFormData({ ...editFormData, identification_type: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-[#EFECE6] rounded-xl focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                    >
                      <option value="National ID (Fayda / ፋይዳ)">National ID (Fayda / ፋይዳ)</option>
                      <option value="Passport (ፓስፖርት)">Passport (ፓስፖርት)</option>
                      <option value="Driver's License (መንጃ ፈቃድ)">Driver's License (መንጃ ፈቃድ)</option>
                      <option value="Diplomatic Passport">Diplomatic Passport</option>
                      <option value="Kebele ID">Kebele ID</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Reservation Schedule */}
              <div className="space-y-3">
                <h4 className="font-bold text-[#183B36] text-sm border-b border-[#EFECE6] pb-1">
                  {lang === 'am' ? '② የክፍል እና የቆይታ ዝርዝር' : '② Stay & Room Assignment'}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-[#6B5E55] block mb-1">{lang === 'am' ? 'ክፍል ቁጥር' : 'Room Number'}</label>
                    <input
                      type="text"
                      value={editFormData.room_number}
                      onChange={(e) => setEditFormData({ ...editFormData, room_number: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-[#EFECE6] rounded-xl font-mono focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-[#6B5E55] block mb-1">{lang === 'am' ? 'ሁኔታ' : 'Status'}</label>
                    <select
                      value={editFormData.status}
                      onChange={(e) => setEditFormData({ ...editFormData, status: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-[#EFECE6] rounded-xl focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                    >
                      <option value="Confirmed">Confirmed</option>
                      <option value="Checked-In">Checked-In</option>
                      <option value="Checked-Out">Checked-Out</option>
                      <option value="Cancelled">Cancelled</option>
                      <option value="Pending">Pending</option>
                    </select>
                  </div>

                  <div>
                    <label className="font-bold text-[#6B5E55] block mb-1">{lang === 'am' ? 'የመግቢያ ቀን' : 'Check-In Date'}</label>
                    <input
                      type="date"
                      value={editFormData.check_in_date}
                      onChange={(e) => setEditFormData({ ...editFormData, check_in_date: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-[#EFECE6] rounded-xl focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-[#6B5E55] block mb-1">{lang === 'am' ? 'የመውጫ ቀን' : 'Check-Out Date'}</label>
                    <input
                      type="date"
                      value={editFormData.check_out_date}
                      onChange={(e) => setEditFormData({ ...editFormData, check_out_date: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-[#EFECE6] rounded-xl focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-[#6B5E55] block mb-1">{lang === 'am' ? 'ዋጋ (Amount)' : 'Total Amount'}</label>
                    <input
                      type="number"
                      value={editFormData.total_amount}
                      onChange={(e) => setEditFormData({ ...editFormData, total_amount: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-[#EFECE6] rounded-xl font-mono focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-[#6B5E55] block mb-1">{lang === 'am' ? 'የእንግዶች ብዛት' : 'Guests Count'}</label>
                    <input
                      type="number"
                      min={1}
                      value={editFormData.guests_count}
                      onChange={(e) => setEditFormData({ ...editFormData, guests_count: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-[#EFECE6] rounded-xl font-mono focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="font-bold text-[#6B5E55] block mb-1">{lang === 'am' ? 'ልዩ ማስታወሻ' : 'Notes / Requests'}</label>
                    <textarea
                      rows={2}
                      value={editFormData.notes}
                      onChange={(e) => setEditFormData({ ...editFormData, notes: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-[#EFECE6] rounded-xl focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-3 border-t border-[#EFECE6]">
                <button
                  type="button"
                  onClick={() => setEditingGuest(null)}
                  className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl transition cursor-pointer"
                >
                  {lang === 'am' ? 'ይቅር' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="flex-1 py-2.5 bg-[#183B36] hover:bg-[#122e2a] text-[#D4AF37] font-bold rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {savingEdit ? (
                    <span>{lang === 'am' ? 'እየቀመጠ ነው...' : 'Saving...'}</span>
                  ) : (
                    <span>{lang === 'am' ? 'ለውጦቹን አስቀምጥ' : 'Save Changes'}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 5. DELETE RESERVATION CONFIRMATION MODAL */}
      {/* ========================================================================= */}
      {deletingGuest && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden border border-rose-200 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-rose-100 pb-3">
              <div className="flex items-center gap-2">
                <Trash2 className="w-6 h-6 text-rose-600" />
                <h3 className="font-serif font-bold text-lg text-rose-800">
                  {lang === 'am' ? 'ሬዘርቬሽን ሰርዝ' : 'Delete Reservation'}
                </h3>
              </div>
              <button
                onClick={() => setDeletingGuest(null)}
                className="w-8 h-8 rounded-full bg-rose-50 hover:bg-rose-100 flex items-center justify-center text-gray-500 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 text-xs space-y-2">
              <p className="font-bold text-rose-900 text-sm">
                {lang === 'am' ? 'ይህን ሬዘርቬሽን በእርግጥ መሰረዝ ይፈልጋሉ?' : 'Are you sure you want to delete this reservation?'}
              </p>
              <p className="text-rose-700">
                {lang === 'am'
                  ? `የ${deletingGuest.guest_name} ሬዘርቬሽን ከዳታቤዝ ይሰረዛል እንዲሁም ክፍል #${deletingGuest.room_number} ክፍት ይሆናል።`
                  : `Reservation for ${deletingGuest.guest_name} will be permanently removed, and Room #${deletingGuest.room_number} will become Available.`}
              </p>
              <div className="mt-2 p-2 bg-white rounded-xl border border-rose-100 font-mono text-[11px] space-y-1 text-rose-800">
                <div className="flex justify-between"><span>Guest:</span><span className="font-bold">{deletingGuest.guest_name}</span></div>
                <div className="flex justify-between"><span>Room:</span><span className="font-bold">#{deletingGuest.room_number}</span></div>
                <div className="flex justify-between"><span>Dates:</span><span>{deletingGuest.check_in_date?.slice(0, 10)} → {deletingGuest.check_out_date?.slice(0, 10)}</span></div>
              </div>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setDeletingGuest(null)}
                className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-xs cursor-pointer"
              >
                {lang === 'am' ? 'ተመለስ' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => handleDelete(deletingGuest)}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>{lang === 'am' ? 'አዎ፣ ሰርዝ' : 'Yes, Delete'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
    </RoleGuard>
  );
}
