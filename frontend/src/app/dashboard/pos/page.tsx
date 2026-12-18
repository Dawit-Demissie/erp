'use client';

import { useState, useEffect } from 'react';
import API from '@/services/api';
import {
  Search,
  Sparkles,
  Plus,
  UtensilsCrossed,
  Wine,
  Tag,
  Trash2,
  Layers,
  CheckCircle,
  X,
  Receipt,
  Clock,
  Upload,
  Image as ImageIcon,
  Edit3,
  DollarSign,
  Check,
  Coffee,
  AlertCircle,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import RoleGuard from '@/components/RoleGuard';

interface MenuItem {
  menu_id: number;
  name: string;
  category: string;
  base_price: number;
  description: string;
  image?: string;
  tag?: string;
}

interface CategoryDef {
  id: string;
  am: string;
  en: string;
}

const STANDARD_CATEGORIES: CategoryDef[] = [
  { id: 'all', am: 'ሁሉም', en: 'All Items' },
  { id: 'traditional', am: 'የሀበሻ ባህላዊ', en: 'Ethiopian Heritage' },
  { id: 'drinks', am: 'መጠጦች', en: 'Beverages & Drinks' },
  { id: 'steaks', am: 'ስቴክ እና ጥብስ', en: 'Steaks & Tibs' },
  { id: 'modern', am: 'ዘመናዊ ምግቦች', en: 'Modern Gourmet' },
  { id: 'desserts', am: 'ጣፋጭ ምግቦች', en: 'Desserts & Sweets' },
  { id: 'breakfast', am: 'ቁርስ', en: 'Breakfast' },
];

const normalizeCategory = (cat: string): string => {
  const c = (cat || '').toLowerCase().trim();
  if (c === 'ባህላዊ' || c === 'የሀበሻ ባህላዊ' || c === 'traditional' || c === 'ethiopian' || c === 'heritage') return 'traditional';
  if (c === 'መጠጥ' || c === 'መጠጦች' || c === 'drinks' || c === 'beverage' || c === 'beverages' || c === 'craft drinks') return 'drinks';
  if (c === 'ጥብስ' || c === 'ስፔሻል ጥብስ' || c === 'ስቴክ' || c === 'tibs' || c === 'steaks' || c === 'steak') return 'steaks';
  if (c === 'ዘመናዊ' || c === 'ዘመናዊ ምግቦች' || c === 'modern' || c === 'gourmet' || c === 'finedining' || c === 'fine dining') return 'modern';
  if (c === 'ጣፋጭ' || c === 'ጣፋጭ ምግቦች' || c === 'dessert' || c === 'desserts' || c === 'sweets') return 'desserts';
  if (c === 'ቁርስ' || c === 'breakfast') return 'breakfast';
  return cat;
};

const getCategoryLabel = (cat: string, lang: 'am' | 'en'): string => {
  const norm = normalizeCategory(cat);
  const found = STANDARD_CATEGORIES.find((sc) => sc.id === norm);
  if (found) return found[lang];
  return cat;
};

const DEFAULT_MENU_ITEMS: MenuItem[] = [
  {
    menu_id: 1,
    name: 'የፍራፍሬ ጭማቂ (Fresh Juice)',
    category: 'መጠጥ',
    base_price: 150,
    description: 'Avocado, Mango and Papaya mixed fresh tropical juice with lime',
    image: 'https://images.unsplash.com/photo-1613478223719-2ab802602423?auto=format&fit=crop&w=600&q=80',
    tag: 'Fresh Drink',
  },
  {
    menu_id: 2,
    name: 'ልዩ የክትፎ ፍላጎት (Special Kitfo)',
    category: 'ባህላዊ',
    base_price: 450,
    description: 'በንጹህ ቅቤ፣ ሚጥሚጣ እና አይብ የተዘጋጀ የሀበሻ ክትፎ',
    image: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80',
    tag: 'AI Pick',
  },
  {
    menu_id: 3,
    name: 'ዶሮ ወጥ ከእንቁላል ጋር (Doro Wat)',
    category: 'ባህላዊ',
    base_price: 500,
    description: 'ባህላዊ የሀበሻ ዶሮ ወጥ ከቤት ውስጥ ቅቤና እንቁላል ጋር',
    image: '/images/food_ethiopian.jpg',
    tag: 'ተወዳጅ',
  },
  {
    menu_id: 4,
    name: 'ጣሊያናዊ ፓስታ (Italian Pasta)',
    category: 'ዘመናዊ',
    base_price: 350,
    description: 'በቲማቲም ስስ፣ ፓርሜሳን ቺዝ እና ባሲል የተሰራ',
    image: 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=600&q=80',
    tag: 'ፈጣን',
  },
  {
    menu_id: 5,
    name: 'ስፔሻል ጥብስ (Special Tibs)',
    category: 'ጥብስ',
    base_price: 480,
    description: 'በጥሩ ስጋ፣ ፔፐር እና ሮዝመሪ የተጠበሰ የበሬ ጥብስ',
    image: '/images/food_steak.jpg',
    tag: 'ትኩስ',
  },
  {
    menu_id: 6,
    name: 'ወርቃማው ኤሊክሲር ኮክቴል (Golden Cocktail)',
    category: 'መጠጥ',
    base_price: 280,
    description: 'በ24 ካራት ወርቅ ቅጠልና በተመረጡ ፍራፍሬዎች የተዘጋጀ የሆቴሉ መለያ መጠጥ',
    image: '/images/drink_cocktail.jpg',
    tag: '24k Gold',
  },
];

const PRESET_IMAGES = [
  { label: 'Fresh Juice / Smoothie', url: 'https://images.unsplash.com/photo-1613478223719-2ab802602423?auto=format&fit=crop&w=600&q=80' },
  { label: 'Signature Cocktail', url: '/images/drink_cocktail.jpg' },
  { label: 'Ethiopian Doro Wat', url: '/images/food_ethiopian.jpg' },
  { label: 'Steak / Beef Tibs', url: '/images/food_steak.jpg' },
  { label: 'Italian Pasta', url: 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=600&q=80' },
  { label: 'Chocolate Dessert', url: 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=600&q=80' },
  { label: 'Ethiopian Coffee', url: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=600&q=80' },
];

export default function RestaurantAdminPage() {
  const { lang } = useLanguage();
  const { role } = useAuth();
  const router = useRouter();

  // If active user is Restaurant Manager, seamlessly route to the dedicated unified workspace
  useEffect(() => {
    if (role === 'Restaurant Manager' || role === 'Restaurant') {
      router.replace('/restaurant/dashboard?tab=menu');
    }
  }, [role, router]);

  const [menu, setMenu] = useState<MenuItem[]>(DEFAULT_MENU_ITEMS);
  const [customCategories, setCustomCategories] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [orderNotification, setOrderNotification] = useState<string | null>(null);

  // Admin Modals State
  const [showAddItemModal, setShowAddItemModal] = useState(false);
  const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);

  // Orders History state
  const [showOrdersModal, setShowOrdersModal] = useState(false);
  const [recentOrders, setRecentOrders] = useState<any[]>([]);

  // New Item Form
  const [newItem, setNewItem] = useState({
    name: '',
    category: 'መጠጥ',
    base_price: 200,
    description: '',
    image: PRESET_IMAGES[0].url,
    tag: '',
  });

  // Edit Item Form
  const [editForm, setEditForm] = useState({
    menu_id: 0,
    name: '',
    category: 'መጠጥ',
    base_price: 200,
    description: '',
    image: PRESET_IMAGES[0].url,
    tag: '',
  });

  // New Category Form
  const [newCatName, setNewCatName] = useState('');

  const handleItemImageUpload = (e: React.ChangeEvent<HTMLInputElement>, isEdit = false) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (reader.result) {
          if (isEdit) {
            setEditForm((prev) => ({ ...prev, image: reader.result as string }));
          } else {
            setNewItem((prev) => ({ ...prev, image: reader.result as string }));
          }
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Load Menu from API + Local Storage
  const loadMenuData = () => {
    API.get('/pos/menu')
      .then((res) => {
        const apiData = res.data.data || [];
        const localData =
          typeof window !== 'undefined'
            ? JSON.parse(localStorage.getItem('golden_hotel_menu') || '[]')
            : [];
        const combined = [...localData, ...apiData];
        if (combined.length > 0) {
          setMenu(combined);
        } else {
          setMenu(DEFAULT_MENU_ITEMS);
        }
      })
      .catch(() => {
        const localData =
          typeof window !== 'undefined'
            ? JSON.parse(localStorage.getItem('golden_hotel_menu') || '[]')
            : [];
        setMenu(localData.length > 0 ? [...localData, ...DEFAULT_MENU_ITEMS] : DEFAULT_MENU_ITEMS);
      });

    if (typeof window !== 'undefined') {
      const storedCats = JSON.parse(localStorage.getItem('golden_hotel_menu_categories') || '[]');
      if (storedCats.length > 0) {
        setCustomCategories(Array.from(new Set(storedCats)));
      }
    }
  };

  useEffect(() => {
    loadMenuData();
  }, []);

  const getMenuItemImage = (item: MenuItem) => {
    if (item.image) return item.image;
    const name = item.name.toLowerCase();
    if (name.includes('juice') || name.includes('ጭማቂ') || name.includes('drink') || name.includes('መጠጥ')) {
      return 'https://images.unsplash.com/photo-1613478223719-2ab802602423?auto=format&fit=crop&w=600&q=80';
    }
    if (name.includes('kitfo') || name.includes('ክትፎ')) {
      return 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80';
    }
    if (name.includes('doro') || name.includes('ዶሮ')) return '/images/food_ethiopian.jpg';
    if (name.includes('pasta') || name.includes('ፓስታ')) {
      return 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=600&q=80';
    }
    if (name.includes('tibs') || name.includes('ጥብስ') || name.includes('ቲብስ') || name.includes('steak')) {
      return '/images/food_steak.jpg';
    }
    if (name.includes('cocktail') || name.includes('ኮክቴል') || item.category === 'መጠጥ') {
      return '/images/drink_cocktail.jpg';
    }
    return '/images/food_ethiopian.jpg';
  };

  // ── Admin: Add Menu Item ────────────────────────────────────────────────────
  const handleAddItemSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem.name) return;

    const itemPayload: MenuItem = {
      menu_id: Date.now(),
      name: newItem.name,
      category: newItem.category,
      base_price: Number(newItem.base_price) || 100,
      description: newItem.description,
      image: newItem.image,
      tag: newItem.tag,
    };

    try {
      await API.post('/pos/menu', itemPayload).catch(() => {});
    } catch (err) {
      console.warn('API save offline, saving to state/localStorage:', err);
    }

    if (typeof window !== 'undefined') {
      const existing = JSON.parse(localStorage.getItem('golden_hotel_menu') || '[]');
      localStorage.setItem('golden_hotel_menu', JSON.stringify([itemPayload, ...existing]));
      window.dispatchEvent(new Event('storage'));
    }

    setShowAddItemModal(false);
    setNewItem({ name: '', category: 'መጠጥ', base_price: 200, description: '', image: PRESET_IMAGES[0].url, tag: '' });
    setOrderNotification(lang === 'am' ? `"${itemPayload.name}" በተሳካ ሁኔታ ተጨምሯል!` : `"${itemPayload.name}" added to menu!`);
    setTimeout(() => setOrderNotification(null), 4000);
    loadMenuData();
  };

  // ── Admin: Edit Menu Item ───────────────────────────────────────────────────
  const openEditModal = (item: MenuItem) => {
    setEditingItem(item);
    setEditForm({
      menu_id: item.menu_id,
      name: item.name,
      category: item.category,
      base_price: item.base_price,
      description: item.description || '',
      image: item.image || PRESET_IMAGES[0].url,
      tag: item.tag || '',
    });
  };

  const handleEditItemSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;

    const updatedItem: MenuItem = {
      menu_id: editingItem.menu_id,
      name: editForm.name,
      category: editForm.category,
      base_price: Number(editForm.base_price) || 100,
      description: editForm.description,
      image: editForm.image,
      tag: editForm.tag,
    };

    setMenu((prev) => prev.map((m) => (m.menu_id === editingItem.menu_id ? updatedItem : m)));

    if (typeof window !== 'undefined') {
      const existing = JSON.parse(localStorage.getItem('golden_hotel_menu') || '[]');
      const updated = existing.map((m: any) => (m.menu_id === editingItem.menu_id ? updatedItem : m));
      localStorage.setItem('golden_hotel_menu', JSON.stringify(updated));
      window.dispatchEvent(new Event('storage'));
    }

    setEditingItem(null);
    setOrderNotification(lang === 'am' ? `"${updatedItem.name}" በተሳካ ሁኔታ ተስተካክሏል!` : `"${updatedItem.name}" updated successfully!`);
    setTimeout(() => setOrderNotification(null), 4000);
  };

  // ── Admin: Add Custom Category ──────────────────────────────────────────────
  const handleAddCategorySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    const trimmed = newCatName.trim();
    setCustomCategories((prev) => {
      const updated = Array.from(new Set([...prev, trimmed]));
      if (typeof window !== 'undefined') {
        localStorage.setItem('golden_hotel_menu_categories', JSON.stringify(updated));
        window.dispatchEvent(new Event('storage'));
      }
      return updated;
    });
    setSelectedCategory(trimmed);
    setShowAddCategoryModal(false);
    setNewCatName('');
    setOrderNotification(lang === 'am' ? `አዲስ ምድብ "${trimmed}" ተፈጥሯል!` : `New category "${trimmed}" created!`);
    setTimeout(() => setOrderNotification(null), 4000);
  };

  // ── Admin: Delete Menu Item ─────────────────────────────────────────────────
  const handleDeleteItem = async (id: number) => {
    if (!confirm(lang === 'am' ? 'ይህ ምግብ/መጠጥ ከምናሌው ይወገድ?' : 'Delete this item from menu?')) return;
    setMenu((prev) => prev.filter((m) => m.menu_id !== id));
    try {
      await API.delete(`/pos/menu/${id}`).catch(() => {});
    } catch {}
    if (typeof window !== 'undefined') {
      const existing = JSON.parse(localStorage.getItem('golden_hotel_menu') || '[]');
      localStorage.setItem('golden_hotel_menu', JSON.stringify(existing.filter((m: any) => m.menu_id !== id)));
      window.dispatchEvent(new Event('storage'));
    }
  };

  // Build Category Tab List (Ensuring completely synchronized bilingual labels)
  const categoryTabList: { id: string; label: string }[] = [
    { id: 'all', label: lang === 'am' ? 'ሁሉም' : 'All Items' },
    { id: 'traditional', label: lang === 'am' ? 'የሀበሻ ባህላዊ' : 'Ethiopian Heritage' },
    { id: 'drinks', label: lang === 'am' ? 'መጠጦች' : 'Beverages & Drinks' },
    { id: 'steaks', label: lang === 'am' ? 'ስቴክ እና ጥብስ' : 'Steaks & Tibs' },
    { id: 'modern', label: lang === 'am' ? 'ዘመናዊ ምግቦች' : 'Modern Gourmet' },
    { id: 'desserts', label: lang === 'am' ? 'ጣፋጭ ምግቦች' : 'Desserts & Sweets' },
    { id: 'breakfast', label: lang === 'am' ? 'ቁርስ' : 'Breakfast' },
    ...customCategories.map((c) => ({
      id: c,
      label: getCategoryLabel(c, lang),
    })),
  ];

  // Filtering Logic: robust matching across Amharic & English category values
  const filteredItems = menu.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.description && item.description.toLowerCase().includes(searchTerm.toLowerCase()));

    if (!matchesSearch) return false;
    if (selectedCategory === 'all') return true;

    const normItemCat = normalizeCategory(item.category);
    return normItemCat === selectedCategory || item.category === selectedCategory;
  });

  const loadRecentOrders = () => {
    API.get('/pos/orders')
      .then((res) => {
        const apiOrders = res.data.data || [];
        const local =
          typeof window !== 'undefined'
            ? JSON.parse(localStorage.getItem('golden_hotel_pos_orders') || '[]')
            : [];
        setRecentOrders([...local, ...apiOrders]);
      })
      .catch(() => {
        const local =
          typeof window !== 'undefined'
            ? JSON.parse(localStorage.getItem('golden_hotel_pos_orders') || '[]')
            : [];
        setRecentOrders(local);
      });
  };

  return (
    <RoleGuard
      allowedRoles={['Admin', 'Super Admin', 'Hotel Manager', 'Manager', 'Receptionist', 'Accountant', 'Restaurant', 'Restaurant Manager']}
      pageName={{ en: 'Restaurant & POS', am: 'ሬስቶራንት እና ባር' }}
    >
      <div className="min-h-screen bg-[#FDFBF7] text-[#2C221E] p-6 md:p-12 pb-24">
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between md:items-center gap-4 border-b border-[#EFECE6] pb-6">
          <div>
            <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-[#D4AF37]/10 text-[#D4AF37] rounded-full text-xs font-semibold border border-[#D4AF37]/30 mb-2">
              <Sparkles className="h-3.5 w-3.5" />
              {lang === 'am' ? 'ወርቃማው ሆቴል ሬስቶራንት & ባር' : 'Golden Hotel Restaurant & Bar Management'}
            </div>
            <h1 className="text-3xl md:text-4xl font-serif font-bold text-[#1A1512]">
              {lang === 'am' ? 'የምግብና መጠጥ ምናሌ አስተዳደር' : 'Food, Drinks & Menu Admin'}
            </h1>
            <p className="text-xs text-[#6B5E55] mt-1">
              {lang === 'am'
                ? 'የሆቴሉን የምግብ እና የመጠጥ ዝርዝር፣ ዋጋዎችን እና ምድቦችን ያስተካክሉ'
                : 'Manage restaurant dishes, craft beverages, prices, and bilingual menu categories'}
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => {
                loadRecentOrders();
                setShowOrdersModal(true);
              }}
              className="flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-gray-100 text-[#1A1512] border border-[#EFECE6] text-xs md:text-sm font-bold rounded-xl shadow-xs transition hover:scale-105 cursor-pointer"
            >
              <Receipt className="h-4 w-4 text-[#D4AF37]" />
              {lang === 'am' ? 'የትዕዛዝ ታሪክ (Orders)' : 'Room Orders History'}
            </button>

            <button
              onClick={() => setShowAddCategoryModal(true)}
              className="flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-gray-100 text-[#183B36] border border-[#E5DDD5] text-xs md:text-sm font-bold rounded-xl shadow-xs transition hover:scale-105 cursor-pointer"
            >
              <Layers className="h-4 w-4 text-[#A05C3B]" />
              {lang === 'am' ? '+ አዲስ ምድብ (Category)' : '+ Add Category'}
            </button>

            <button
              onClick={() => setShowAddItemModal(true)}
              className="flex items-center gap-2 px-5 py-2.5 bg-[#183B36] hover:bg-[#122B28] text-white text-xs md:text-sm font-extrabold rounded-xl shadow-md transition hover:scale-105 cursor-pointer"
            >
              <Plus className="h-4 w-4 text-[#D4AF37]" />
              {lang === 'am' ? ' አዲስ ምግብ / መጠጥ ማከል' : ' Add Food / Drink Item'}
            </button>
          </div>
        </div>

        {/* Order Notification */}
        {orderNotification && (
          <div className="p-4 bg-emerald-50 border border-emerald-300 text-emerald-800 text-sm font-semibold rounded-2xl text-center shadow-md animate-in fade-in duration-300">
            ✓ {orderNotification}
          </div>
        )}

        {/* Search & Bilingual Category Filter Bar */}
        <div className="bg-white border border-[#EFECE6] p-5 rounded-3xl shadow-sm space-y-4">
          <div className="relative">
            <Search className="absolute left-4 top-3.5 h-5 w-5 text-[#A05C3B]" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={lang === 'am' ? 'ምግብ ወይም መጠጥ በስም ወይም በግብአት ይፈልጉ...' : 'Search dishes or craft beverages by name, ingredients...'}
              className="w-full pl-12 pr-4 py-3 bg-[#FDFBF7] border border-[#EFECE6] rounded-2xl focus:ring-2 focus:ring-[#183B36] focus:outline-none text-sm font-medium"
            />
          </div>

          {/* Bilingual Filter Tabs with perfectly matched languages */}
          <div className="flex flex-wrap gap-2 pt-2 border-t border-[#EFECE6]">
            {categoryTabList.map((tab) => {
              const isActive = selectedCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setSelectedCategory(tab.id)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                    isActive
                      ? 'bg-[#183B36] text-white shadow-sm'
                      : 'bg-[#FDFBF7] text-[#6B5E55] hover:bg-gray-100 hover:text-[#183B36] border border-[#EFECE6]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Menu Cards Grid (Clean Admin Layout WITHOUT the unwanted Add to Cart button) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredItems.map((item) => {
            const imageUrl = getMenuItemImage(item);
            const normCat = normalizeCategory(item.category);
            const isDrink = normCat === 'drinks' || item.name.toLowerCase().includes('juice') || item.name.toLowerCase().includes('cocktail');
            const localizedCatName = getCategoryLabel(item.category, lang);

            return (
              <div
                key={item.menu_id}
                className="bg-white border border-[#E5DDD5] rounded-3xl shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col justify-between group relative"
              >
                {/* Food/Drink Image Banner */}
                <div className="relative h-52 w-full overflow-hidden bg-slate-100">
                  <img
                    src={imageUrl}
                    alt={item.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src =
                        'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=600&q=80';
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

                  {/* Fully localized category badge */}
                  <span className="absolute top-3 left-3 bg-[#183B36]/90 backdrop-blur-md text-[#D4AF37] text-[11px] font-bold px-3 py-1 rounded-full border border-[#D4AF37]/30 flex items-center gap-1.5 shadow-xs">
                    {isDrink ? <Wine className="w-3.5 h-3.5" /> : <UtensilsCrossed className="w-3.5 h-3.5" />}
                    {localizedCatName}
                  </span>

                  {/* Quick Admin Actions on Image */}
                  <div className="absolute top-3 right-3 flex items-center gap-1.5">
                    <button
                      onClick={() => openEditModal(item)}
                      className="p-2 bg-white/90 hover:bg-white text-[#183B36] rounded-full transition shadow-xs cursor-pointer"
                      title={lang === 'am' ? 'አስተካክል' : 'Edit item'}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteItem(item.menu_id)}
                      className="p-2 bg-rose-600/90 hover:bg-rose-600 text-white rounded-full transition shadow-xs cursor-pointer"
                      title={lang === 'am' ? 'አስወግድ' : 'Delete item'}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {item.tag && (
                    <span className="absolute bottom-3 left-3 bg-[#D4AF37] text-[#183B36] text-[10px] font-extrabold px-2.5 py-0.5 rounded-full shadow flex items-center gap-1">
                      <Tag className="w-2.5 h-2.5" />
                      {item.tag}
                    </span>
                  )}

                  {/* Unit price badge */}
                  <div className="absolute bottom-3 right-3 bg-white/95 backdrop-blur-sm text-[#183B36] font-serif font-bold px-3.5 py-1 rounded-xl text-xs shadow-md">
                    {item.base_price} {lang === 'am' ? 'ብር' : 'ETB'}
                  </div>
                </div>

                {/* Card Body with Clean Admin Controls */}
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-serif font-bold text-lg text-[#183B36] group-hover:text-[#A05C3B] transition-colors">
                        {item.name}
                      </h3>
                    </div>
                    <p className="text-xs text-[#6B5E55] mt-1.5 line-clamp-2 leading-relaxed">
                      {item.description}
                    </p>
                  </div>

                  {/* Admin Management Bar (Clean replacement for unwanted add-to-cart button) */}
                  <div className="pt-3 border-t border-[#EDE8DF] flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#A05C3B]">
                      {localizedCatName}
                    </span>

                    <button
                      onClick={() => openEditModal(item)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#F7F4EE] hover:bg-[#183B36] hover:text-white text-[#183B36] rounded-xl text-xs font-bold border border-[#E5DDD5] transition shadow-2xs cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>{lang === 'am' ? 'ዋጋ / ዝርዝር አስተካክል' : 'Edit Dish Details'}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {filteredItems.length === 0 && (
          <div className="bg-white border border-[#EFECE6] rounded-3xl p-12 text-center text-[#8B7355] space-y-2">
            <UtensilsCrossed className="w-12 h-12 mx-auto text-gray-300" />
            <h3 className="font-serif font-bold text-base text-[#183B36]">
              {lang === 'am' ? 'ምንም ምግብ ወይም መጠጥ አልተገኘም' : 'No menu items found'}
            </h3>
            <p className="text-xs">
              {lang === 'am' ? 'የተለየ ምድብ ይምረጡ ወይም አዲስ ምግብ ያክሉ' : 'Try selecting another category or add a new food/drink item'}
            </p>
          </div>
        )}

      </div>

      {/* ========================================================================= */}
      {/* MODAL: EDIT MENU ITEM */}
      {/* ========================================================================= */}
      {editingItem && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 sm:p-8 w-full max-w-lg shadow-2xl space-y-6 animate-in zoom-in-95 duration-200 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#EFECE6] pb-3">
              <h2 className="text-xl font-serif font-bold text-[#183B36] flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-[#D4AF37]" />
                {lang === 'am' ? 'የምግብ/መጠጥ ዝርዝር ማስተካከያ' : 'Edit Menu Item'}
              </h2>
              <button
                onClick={() => setEditingItem(null)}
                className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-[#6B5E55] transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditItemSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#6B5E55] mb-1">
                  {lang === 'am' ? 'የምግብ/መጠጥ ስም *' : 'Item Name *'}
                </label>
                <input
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-[#FDFBF7] border border-[#EFECE6] rounded-xl text-xs text-[#1A1512] focus:ring-2 focus:ring-[#183B36] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#6B5E55] mb-1">
                    {lang === 'am' ? 'ምድብ (Category)' : 'Category'}
                  </label>
                  <select
                    value={editForm.category}
                    onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#FDFBF7] border border-[#EFECE6] rounded-xl text-xs text-[#1A1512] focus:ring-2 focus:ring-[#183B36] focus:outline-none cursor-pointer"
                  >
                    <option value="ባህላዊ">{lang === 'am' ? 'የሀበሻ ባህላዊ' : 'Ethiopian Heritage'}</option>
                    <option value="መጠጥ">{lang === 'am' ? 'መጠጦች' : 'Beverages & Drinks'}</option>
                    <option value="ጥብስ">{lang === 'am' ? 'ስቴክ እና ጥብስ' : 'Steaks & Tibs'}</option>
                    <option value="ዘመናዊ">{lang === 'am' ? 'ዘመናዊ ምግቦች' : 'Modern Gourmet'}</option>
                    <option value="ጣፋጭ">{lang === 'am' ? 'ጣፋጭ ምግቦች' : 'Desserts & Sweets'}</option>
                    <option value="ቁርስ">{lang === 'am' ? 'ቁርስ' : 'Breakfast'}</option>
                    {customCategories.map((c) => (
                      <option key={c} value={c}>
                        {getCategoryLabel(c, lang)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#6B5E55] mb-1">
                    {lang === 'am' ? 'ዋጋ (ETB) *' : 'Price (ETB) *'}
                  </label>
                  <input
                    type="number"
                    required
                    value={editForm.base_price}
                    onChange={(e) => setEditForm({ ...editForm, base_price: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 bg-[#FDFBF7] border border-[#EFECE6] rounded-xl text-xs text-[#1A1512] focus:ring-2 focus:ring-[#183B36] focus:outline-none"
                  />
                </div>
              </div>

              {/* Image Input for Edit */}
              <div className="space-y-3 bg-[#FDFBF7] p-3.5 rounded-2xl border border-[#EFECE6]">
                <label className="text-xs font-bold text-[#6B5E55] flex items-center gap-1.5">
                  <ImageIcon className="w-4 h-4 text-[#D4AF37]" />
                  {lang === 'am' ? 'የምግብ/መጠጥ ፎቶ (Image Input)' : 'Item Photo'}
                </label>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-500 mb-1">
                    {lang === 'am' ? 'የፎቶ ድረ-ገጽ አድራሻ (Image URL)' : 'Image URL'}
                  </label>
                  <input
                    type="text"
                    value={editForm.image}
                    onChange={(e) => setEditForm({ ...editForm, image: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-[#EFECE6] rounded-xl text-xs text-[#1A1512] focus:ring-2 focus:ring-[#183B36] focus:outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-500 mb-1">
                    {lang === 'am' ? 'ወይም ከኮምፒውተር / ስልክ ፎቶ ስቀል' : 'Or Upload from Device'}
                  </label>
                  <label className="flex items-center justify-center gap-2 px-3 py-2.5 bg-white hover:bg-amber-50/50 border border-dashed border-[#D4AF37] rounded-xl cursor-pointer transition text-xs font-semibold text-[#183B36]">
                    <Upload className="w-4 h-4 text-[#D4AF37]" />
                    <span>{lang === 'am' ? 'አዲስ ፎቶ ምረጥ / ስቀል' : 'Choose New Image'}</span>
                    <input type="file" accept="image/*" onChange={(e) => handleItemImageUpload(e, true)} className="hidden" />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#6B5E55] mb-1">
                    {lang === 'am' ? 'መለያ / ታግ' : 'Badge / Tag (Optional)'}
                  </label>
                  <input
                    placeholder="e.g. AI Pick, Chef Special, Fresh"
                    value={editForm.tag}
                    onChange={(e) => setEditForm({ ...editForm, tag: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#FDFBF7] border border-[#EFECE6] rounded-xl text-xs text-[#1A1512] focus:ring-2 focus:ring-[#183B36] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#6B5E55] mb-1">
                    {lang === 'am' ? 'መግለጫ' : 'Description'}
                  </label>
                  <input
                    placeholder="e.g. Made with fresh ingredients..."
                    value={editForm.description}
                    onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#FDFBF7] border border-[#EFECE6] rounded-xl text-xs text-[#1A1512] focus:ring-2 focus:ring-[#183B36] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex gap-4 pt-3">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-[#6B5E55] font-bold rounded-xl text-xs transition cursor-pointer"
                >
                  {lang === 'am' ? 'ይቅር' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 bg-[#183B36] hover:bg-[#122B28] text-white font-extrabold rounded-xl text-xs transition shadow-md cursor-pointer"
                >
                  {lang === 'am' ? 'አስቀምጥ' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: ADD MENU ITEM */}
      {/* ========================================================================= */}
      {showAddItemModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 sm:p-8 w-full max-w-lg shadow-2xl space-y-6 animate-in zoom-in-95 duration-200 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#EFECE6] pb-3">
              <h2 className="text-xl font-serif font-bold text-[#183B36] flex items-center gap-2">
                <Plus className="w-5 h-5 text-[#D4AF37]" />
                {lang === 'am' ? 'አዲስ ምግብ / መጠጥ ማከል' : 'Add Food / Drink Item'}
              </h2>
              <button
                onClick={() => setShowAddItemModal(false)}
                className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-[#6B5E55] transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddItemSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#6B5E55] mb-1">
                  {lang === 'am' ? 'የምግብ/መጠጥ ስም *' : 'Item Name *'}
                </label>
                <input
                  required
                  placeholder="e.g. Avocado Mango Juice, Kitfo Special"
                  value={newItem.name}
                  onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-[#FDFBF7] border border-[#EFECE6] rounded-xl text-xs text-[#1A1512] focus:ring-2 focus:ring-[#183B36] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#6B5E55] mb-1">
                    {lang === 'am' ? 'ምድብ (Category)' : 'Category'}
                  </label>
                  <select
                    value={newItem.category}
                    onChange={(e) => setNewItem({ ...newItem, category: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#FDFBF7] border border-[#EFECE6] rounded-xl text-xs text-[#1A1512] focus:ring-2 focus:ring-[#183B36] focus:outline-none cursor-pointer"
                  >
                    <option value="ባህላዊ">{lang === 'am' ? 'የሀበሻ ባህላዊ' : 'Ethiopian Heritage'}</option>
                    <option value="መጠጥ">{lang === 'am' ? 'መጠጦች' : 'Beverages & Drinks'}</option>
                    <option value="ጥብስ">{lang === 'am' ? 'ስቴክ እና ጥብስ' : 'Steaks & Tibs'}</option>
                    <option value="ዘመናዊ">{lang === 'am' ? 'ዘመናዊ ምግቦች' : 'Modern Gourmet'}</option>
                    <option value="ጣፋጭ">{lang === 'am' ? 'ጣፋጭ ምግቦች' : 'Desserts & Sweets'}</option>
                    <option value="ቁርስ">{lang === 'am' ? 'ቁርስ' : 'Breakfast'}</option>
                    {customCategories.map((c) => (
                      <option key={c} value={c}>
                        {getCategoryLabel(c, lang)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#6B5E55] mb-1">
                    {lang === 'am' ? 'ዋጋ (ETB) *' : 'Price (ETB) *'}
                  </label>
                  <input
                    type="number"
                    required
                    value={newItem.base_price}
                    onChange={(e) => setNewItem({ ...newItem, base_price: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 bg-[#FDFBF7] border border-[#EFECE6] rounded-xl text-xs text-[#1A1512] focus:ring-2 focus:ring-[#183B36] focus:outline-none"
                  />
                </div>
              </div>

              {/* Image Input */}
              <div className="space-y-3 bg-[#FDFBF7] p-3.5 rounded-2xl border border-[#EFECE6]">
                <label className="text-xs font-bold text-[#6B5E55] flex items-center gap-1.5">
                  <ImageIcon className="w-4 h-4 text-[#D4AF37]" />
                  {lang === 'am' ? 'የምግብ/መጠጥ ፎቶ (Image Input)' : 'Item Photo'}
                </label>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-500 mb-1">
                    {lang === 'am' ? 'የፎቶ ድረ-ገጽ አድራሻ (Image URL)' : 'Image URL'}
                  </label>
                  <input
                    type="text"
                    placeholder="https://images.unsplash.com/... or /images/..."
                    value={newItem.image}
                    onChange={(e) => setNewItem({ ...newItem, image: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-[#EFECE6] rounded-xl text-xs text-[#1A1512] focus:ring-2 focus:ring-[#183B36] focus:outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-500 mb-1">
                    {lang === 'am' ? 'ወይም ከኮምፒውተር / ስልክ ፎቶ ስቀል' : 'Or Upload from Device'}
                  </label>
                  <label className="flex items-center justify-center gap-2 px-3 py-2.5 bg-white hover:bg-amber-50/50 border border-dashed border-[#D4AF37] rounded-xl cursor-pointer transition text-xs font-semibold text-[#183B36]">
                    <Upload className="w-4 h-4 text-[#D4AF37]" />
                    <span>{lang === 'am' ? 'ፎቶ ምረጥ / ስቀል' : 'Choose Image File'}</span>
                    <input type="file" accept="image/*" onChange={(e) => handleItemImageUpload(e, false)} className="hidden" />
                  </label>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-500 mb-1">
                    {lang === 'am' ? 'ወይም ከተዘጋጁ ፎቶዎች ምረጥ' : 'Or Pick from Presets'}
                  </label>
                  <select
                    value={newItem.image}
                    onChange={(e) => setNewItem({ ...newItem, image: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-[#EFECE6] rounded-xl text-xs text-[#1A1512] focus:ring-2 focus:ring-[#183B36] focus:outline-none cursor-pointer"
                  >
                    <option value="">{lang === 'am' ? '-- የተዘጋጀ ፎቶ ምረጥ --' : '-- Select Preset --'}</option>
                    {PRESET_IMAGES.map((p) => (
                      <option key={p.url} value={p.url}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#6B5E55] mb-1">
                    {lang === 'am' ? 'መለያ / ታግ' : 'Badge / Tag (Optional)'}
                  </label>
                  <input
                    placeholder="e.g. AI Pick, Chef Special, Fresh"
                    value={newItem.tag}
                    onChange={(e) => setNewItem({ ...newItem, tag: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#FDFBF7] border border-[#EFECE6] rounded-xl text-xs text-[#1A1512] focus:ring-2 focus:ring-[#183B36] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#6B5E55] mb-1">
                    {lang === 'am' ? 'መግለጫ' : 'Description'}
                  </label>
                  <input
                    placeholder="e.g. Made with fresh ingredients..."
                    value={newItem.description}
                    onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#FDFBF7] border border-[#EFECE6] rounded-xl text-xs text-[#1A1512] focus:ring-2 focus:ring-[#183B36] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex gap-4 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddItemModal(false)}
                  className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-[#6B5E55] font-bold rounded-xl text-xs transition cursor-pointer"
                >
                  {lang === 'am' ? 'ይቅር' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 bg-[#183B36] hover:bg-[#122B28] text-white font-extrabold rounded-xl text-xs transition shadow-md cursor-pointer"
                >
                  {lang === 'am' ? 'ወደ ምናሌ ጨምር' : 'Add to Menu'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: ADD CATEGORY */}
      {/* ========================================================================= */}
      {showAddCategoryModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 w-full max-w-md shadow-2xl space-y-6 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-[#EFECE6] pb-3">
              <h2 className="text-xl font-serif font-bold text-[#183B36] flex items-center gap-2">
                <Layers className="w-5 h-5 text-[#D4AF37]" />
                {lang === 'am' ? 'አዲስ የምግብ/መጠጥ ምድብ ማከል' : 'Add Food/Drink Category'}
              </h2>
              <button
                onClick={() => setShowAddCategoryModal(false)}
                className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-[#6B5E55] transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddCategorySubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#6B5E55] mb-1">
                  {lang === 'am' ? 'የምድብ ስም *' : 'Category Name *'}
                </label>
                <input
                  required
                  placeholder="e.g. Seafood, Fresh Salads, Cocktails"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FDFBF7] border border-[#EFECE6] rounded-xl text-xs text-[#1A1512] focus:ring-2 focus:ring-[#183B36] focus:outline-none"
                  autoFocus
                />
              </div>

              <div className="flex gap-4 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddCategoryModal(false)}
                  className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-[#6B5E55] font-bold rounded-xl text-xs transition cursor-pointer"
                >
                  {lang === 'am' ? 'ይቅር' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 bg-[#183B36] hover:bg-[#122B28] text-white font-extrabold rounded-xl text-xs transition shadow-md cursor-pointer"
                >
                  {lang === 'am' ? 'ምድብ ፍጠር' : 'Create Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: ORDERS HISTORY */}
      {/* ========================================================================= */}
      {showOrdersModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 w-full max-w-2xl shadow-2xl space-y-6 animate-in zoom-in-95 duration-200 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-[#EFECE6] pb-3">
              <h2 className="text-xl font-serif font-bold text-[#183B36] flex items-center gap-2">
                <Receipt className="w-5 h-5 text-[#D4AF37]" />
                {lang === 'am' ? 'የትዕዛዝ ታሪክ (Recent Room & Dining Orders)' : 'Room Orders History'}
              </h2>
              <button
                onClick={() => setShowOrdersModal(false)}
                className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-[#6B5E55] transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3">
              {recentOrders.length === 0 ? (
                <div className="text-center py-12 text-gray-400 space-y-2">
                  <Receipt className="w-10 h-10 mx-auto text-gray-200" />
                  <p className="text-sm font-medium">
                    {lang === 'am' ? 'ምንም የትዕዛዝ ታሪክ አልተገኘም' : 'No order records found'}
                  </p>
                </div>
              ) : (
                recentOrders.map((ord: any, idx: number) => (
                  <div
                    key={ord.order_id || idx}
                    className="p-4 bg-[#FDFBF7] border border-[#EFECE6] rounded-2xl flex items-center justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-[#183B36]">
                          {ord.item_name || 'Restaurant Order'}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-[#183B36]/10 text-[#183B36] font-bold text-[10px]">
                          x{ord.quantity || 1}
                        </span>
                      </div>
                      <p className="text-xs text-[#8B7355] mt-0.5">
                        {lang === 'am' ? 'ክፍል' : 'Room'} #{ord.room_number || '101'} • {ord.ordered_at || 'Recently'}
                      </p>
                    </div>

                    <div className="text-right">
                      <span className="font-serif font-bold text-sm text-[#183B36] block">
                        {ord.total_price || ord.unit_price || 0} {lang === 'am' ? 'ብር' : 'ETB'}
                      </span>
                      <span className="text-[10px] text-emerald-700 font-bold">
                        {ord.order_status || 'Charged to Room'}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="pt-2 border-t border-[#EFECE6] flex justify-end">
              <button
                onClick={() => setShowOrdersModal(false)}
                className="px-6 py-2.5 rounded-full bg-[#183B36] text-white font-bold text-xs hover:bg-[#122B28] transition cursor-pointer"
              >
                {lang === 'am' ? 'ዝጋ' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
    </RoleGuard>
  );
}
