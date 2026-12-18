'use client';
import { useState, useEffect } from 'react';
import API from '@/services/api';
import { useLanguage } from '@/context/LanguageContext';
import {
  Search, Plus, Minus, Home, Utensils, User, Sparkles,
  BellRing, CheckCircle2, MapPin, Mic, Compass, Globe,
  BedDouble, ShoppingBag, ShoppingCart, Edit2, Check, X,
} from 'lucide-react';

interface MenuItem {
  menu_id: number;
  name: string;
  category?: string;
  base_price: number;
  description: string;
  image?: string;
  tag?: string;
}

const DEFAULT_MOBILE_MENU: MenuItem[] = [
  {
    menu_id: 1,
    name: 'የፍራፍሬ ጭማቂ (Fresh Juice)',
    category: 'መጠጥ',
    base_price: 150,
    description: 'Avocado, Mango and Papaya mixed juice',
    image: 'https://images.unsplash.com/photo-1613478223719-2ab802602423?auto=format&fit=crop&w=600&q=80',
    tag: 'Fresh',
  },
  {
    menu_id: 2,
    name: 'ልዩ የክትፎ ፍላጎት (Special Kitfo)',
    category: 'ባህላዊ',
    base_price: 450,
    description: 'በንጹህ ቅቤ፣ ሚጥሚጣ እና አይብ የተዘጋጀ',
    image: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80',
    tag: 'AI Pick',
  },
  {
    menu_id: 3,
    name: 'ዶሮ ወጥ ከእንቁላል ጋር (Doro Wat)',
    category: 'ባህላዊ',
    base_price: 500,
    description: 'ባህላዊ የሀበሻ ዶሮ ወጥ ከቤት ውስጥ ቅቤ ጋር',
    image: '/images/food_ethiopian.jpg',
    tag: 'ተወዳጅ',
  },
  {
    menu_id: 4,
    name: 'ጣሊያናዊ ፓስታ (Italian Pasta)',
    category: 'ዘመናዊ',
    base_price: 350,
    description: 'በቲማቲም ስስ እና በቺዝ የተሰራ',
    image: 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=600&q=80',
    tag: 'ፈጣን',
  },
  {
    menu_id: 5,
    name: 'ስፔሻል ጥብስ (Special Tibs)',
    category: 'ጥብስ',
    base_price: 480,
    description: 'በጥሩ ስጋ፣ ፔፐር እና ሮዝመሪ የተጠበሰ',
    image: '/images/food_steak.jpg',
    tag: 'ትኩስ',
  },
];

export default function CustomerMobileApp() {
  const { lang, setLanguage, t } = useLanguage();
  const [activeTab, setActiveTab] = useState<'home' | 'menu' | 'services' | 'map' | 'profile'>('home');
  const [menu, setMenu] = useState<MenuItem[]>(DEFAULT_MOBILE_MENU);
  const [searchTerm, setSearchTerm] = useState('');
  const [quantities, setQuantities] = useState<{ [key: number]: number }>({});
  const [serviceStatus, setServiceStatus] = useState<string | null>(null);
  const [orderStatus, setOrderStatus] = useState<string | null>(null);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [showCart, setShowCart] = useState(false);
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [roomNumber, setRoomNumber] = useState('101');
  const [isEditingRoom, setIsEditingRoom] = useState(false);
  const [tempRoom, setTempRoom] = useState('101');

  useEffect(() => {
    API.get('/pos/menu')
      .then((res) => {
        if (res.data.data && res.data.data.length > 0) {
          setMenu(res.data.data);
        }
      })
      .catch(() => setMenu(DEFAULT_MOBILE_MENU));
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
    if (name.includes('doro') || name.includes('ዶሮ')) {
      return '/images/food_ethiopian.jpg';
    }
    if (name.includes('pasta') || name.includes('ፓስታ')) {
      return 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=600&q=80';
    }
    if (name.includes('tibs') || name.includes('ጥብስ') || name.includes('ቲብስ') || name.includes('steak')) {
      return '/images/food_steak.jpg';
    }
    return '/images/food_ethiopian.jpg';
  };

  const handleQuantityChange = (id: number, delta: number) => {
    setQuantities((prev) => {
      const current = prev[id] || 0;
      const updated = current + delta;
      return { ...prev, [id]: updated > 0 ? updated : 0 };
    });
  };

  const filteredItems = menu.filter((item) => item.name.toLowerCase().includes(searchTerm.toLowerCase()));

  const cartItems = menu.filter((item) => (quantities[item.menu_id] || 0) > 0);

  const cartTotal = cartItems.reduce((sum, item) => {
    const qty = quantities[item.menu_id] || 0;
    return sum + (item.base_price * qty);
  }, 0);

  const cartCount = Object.values(quantities).reduce((a, b) => a + b, 0);

  const handleRoomOrder = async () => {
    if (cartItems.length === 0 || isSubmittingOrder) return;

    setIsSubmittingOrder(true);
    setOrderError(null);
    setOrderStatus(null);
    try {
      await API.post('/pos', {
        room_number: roomNumber,
        items: cartItems.map((item) => ({
          item_name: item.name,
          quantity: quantities[item.menu_id],
          unit_price: item.base_price,
        })),
      });
      setOrderStatus(
        lang === 'am'
          ? `የትዕዛዝ ጥያቄዎ ወደ ክፍል ${roomNumber} ተልኳል!`
          : `Order sent to Room ${roomNumber}! Delivering shortly.`
      );
      setQuantities({});
      setShowCart(false);
      setOrderError(null);
    } catch {
      setOrderError(
        lang === 'am'
          ? 'ትዕዛዙን መላክ አልተቻለም። እባክዎ እንደገና ይሞክሩ።'
          : 'Could not send your order. Please try again.'
      );
    } finally {
      setIsSubmittingOrder(false);
      setTimeout(() => setOrderStatus(null), 5000);
    }
  };


  const requestService = async (serviceType: string) => {
    try {
      await API.post('/services/requests', { room_number: roomNumber, service_type: serviceType });
      setServiceStatus(
        lang === 'am'
          ? `${serviceType} ጥያቄዎ ወደ ማናጀር ዳሽቦርድ ተልኳል!`
          : `${serviceType} request sent to manager dashboard!`
      );
    } catch {
      setServiceStatus(
        lang === 'am'
          ? 'ይቅርታ፣ ጥያቄውን መላክ አልተቻለም።'
          : 'Sorry, unable to send request.'
      );
    } finally {
      setTimeout(() => setServiceStatus(null), 4000);
    }
  };

  const handleVoiceSearch = () => {
    setIsListening(true);
    setTimeout(() => {
      setSearchTerm(menu[0]?.name.split(' ')[0] || '');
      setIsListening(false);
      setActiveTab('menu');
    }, 1500);
  };

  return (
    <div className="min-h-screen bg-[#F3F0E6] flex items-center justify-center p-4">
      <div className="w-[400px] h-[820px] bg-[#FDFBF7] border-[10px] border-[#1A1512] rounded-[50px] shadow-2xl flex flex-col overflow-hidden relative text-[#2C221E]">
        
        {/* Status bar */}
        <div className="bg-[#1A1512] text-white px-6 py-2 flex justify-between items-center text-[10px]">
          <span>3:15</span>
          <div className="w-20 h-3 bg-black rounded-full mx-auto" />
          <span>5G 🔋</span>
        </div>

        {/* Header */}
        <div className="bg-white p-4 border-b border-[#EFECE6] flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-[#D4AF37] rounded-xl flex items-center justify-center text-white font-bold text-sm shadow">
              👑
            </div>
            <div>
              <h2 className="font-serif font-bold text-xs text-[#1A1512]">
                {lang === 'am' ? 'ወርቃማው ሆቴል' : 'Golden Hotel'}
              </h2>
              <p className="text-[9px] text-[#D4AF37]">
                {lang === 'am' ? 'የደንበኛ መተግበሪያ' : 'Customer App'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowCart(true)}
              className="relative p-2 rounded-xl bg-[#F3F0E6] text-[#1A1512] border border-[#EFECE6]"
              aria-label={lang === 'am' ? 'የግዢ ቅርጫት' : 'Open cart'}
            >
              <ShoppingCart className="h-4 w-4" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-[#D4AF37] text-white text-[9px] font-bold flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </button>
            <button
              onClick={() => setLanguage(lang === 'am' ? 'en' : 'am')}
              className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#F3F0E6] text-[#1A1512] border border-[#EFECE6] hover:bg-[#EAE5D9] transition-all"
              aria-label="Toggle language"
            >
              <Globe className="h-3 w-3 text-[#D4AF37]" />
              <span>{lang === 'am' ? 'English' : 'አማርኛ'}</span>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 pb-20">
          {activeTab === 'home' && (
            <div className="space-y-4">
              <div className="p-4 bg-gradient-to-r from-[#1A1512] to-[#2C221E] text-white rounded-3xl space-y-2 shadow-lg">
                <div className="flex items-center gap-1.5 text-[#D4AF37] text-xs font-semibold">
                  <Sparkles className="h-3.5 w-3.5" />
                  {lang === 'am' ? 'የ AI ስማርት ምክሮች' : 'AI Smart Recommendations'}
                </div>
                <h3 className="font-serif font-bold text-sm">
                  {lang === 'am' ? 'እንኳን ደህና መጡ!' : 'Welcome!'}
                </h3>
              </div>

              <div className="bg-white border border-[#EFECE6] p-4 rounded-3xl text-center space-y-2 shadow-sm">
                <div className={`w-12 h-12 mx-auto rounded-full flex items-center justify-center text-white transition ${isListening ? 'bg-red-500 animate-pulse' : 'bg-[#D4AF37]'}`}>
                  <Mic className="h-6 w-6" />
                </div>
                <h4 className="font-serif font-bold text-xs">
                  {lang === 'am' ? 'በድምፅ ይፈልጉ' : 'Voice Search'}
                </h4>
                <button onClick={handleVoiceSearch} className="px-4 py-2 bg-[#1A1512] text-white rounded-xl text-xs font-semibold shadow">
                  {isListening
                    ? (lang === 'am' ? 'በማዳመጥ ላይ ነው...' : 'Listening...')
                    : (lang === 'am' ? '🎙️ ማይክ ይጫኑ' : '🎙️ Tap to Speak')}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => setActiveTab('menu')} className="p-3 bg-white border border-[#EFECE6] rounded-2xl text-left space-y-1 shadow-sm">
                  <Utensils className="h-5 w-5 text-[#D4AF37]" />
                  <h5 className="font-bold text-xs">{lang === 'am' ? 'ምናሌ ማዘዝ' : 'Order Menu'}</h5>
                </button>
                <button onClick={() => setActiveTab('map')} className="p-3 bg-white border border-[#EFECE6] rounded-2xl text-left space-y-1 shadow-sm">
                  <Compass className="h-5 w-5 text-[#D4AF37]" />
                  <h5 className="font-bold text-xs">{lang === 'am' ? 'የሆቴል ካርታ' : 'Hotel Map'}</h5>
                </button>
              </div>
            </div>
          )}

          {activeTab === 'menu' && (
            <div className="space-y-3">
              {/* Room Target Banner */}
              <div className="bg-[#1A1512] text-white p-3 rounded-2xl flex items-center justify-between shadow-sm">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-[#D4AF37]/20 flex items-center justify-center text-[#D4AF37]">
                    <BedDouble className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[10px] text-gray-400 block font-medium">
                      {lang === 'am' ? 'የሚታዘዝበት ክፍል' : 'Ordering to Room'}
                    </span>
                    {isEditingRoom ? (
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <input
                          type="text"
                          value={tempRoom}
                          onChange={(e) => setTempRoom(e.target.value)}
                          className="w-16 px-1.5 py-0.5 bg-black/40 border border-[#D4AF37] rounded text-xs text-white font-bold"
                          autoFocus
                        />
                        <button
                          onClick={() => {
                            if (tempRoom.trim()) setRoomNumber(tempRoom.trim());
                            setIsEditingRoom(false);
                          }}
                          className="p-1 bg-[#D4AF37] text-black rounded hover:bg-[#C5A028]"
                        >
                          <Check className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs font-bold text-[#D4AF37]">
                        {lang === 'am' ? 'ክፍል' : 'Room'} {roomNumber}
                      </span>
                    )}
                  </div>
                </div>
                {!isEditingRoom && (
                  <button
                    onClick={() => {
                      setTempRoom(roomNumber);
                      setIsEditingRoom(true);
                    }}
                    className="p-1.5 bg-white/10 hover:bg-white/20 rounded-xl text-gray-300 hover:text-white transition"
                    title="Change Room"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {orderStatus && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0" />
                  <span>{orderStatus}</span>
                </div>
              )}

              <div className="relative">
                <Search className="absolute left-3.5 top-3 h-4 w-4 text-[#D4AF37]" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={lang === 'am' ? 'ምግብ ወይም መጠጥ ይፈልጉ...' : 'Search food or beverage...'}
                  className="w-full pl-10 pr-3 py-2.5 bg-white border border-[#EFECE6] rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-[#D4AF37]"
                />
              </div>

              <div className="space-y-3">
                {filteredItems.map((item) => {
                  const qty = quantities[item.menu_id] || 0;
                  const itemImg = getMenuItemImage(item);
                  return (
                    <div key={item.menu_id} className="bg-white border border-[#EFECE6] rounded-2xl shadow-sm overflow-hidden flex flex-col space-y-2">
                      <div className="h-28 w-full relative overflow-hidden bg-slate-100">
                        <img
                          src={itemImg}
                          alt={item.name}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=400&q=80';
                          }}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                        {item.tag && (
                          <span className="absolute top-2 right-2 text-[9px] bg-[#D4AF37] text-black px-2 py-0.5 rounded-full font-bold shadow">
                            {item.tag}
                          </span>
                        )}
                        <span className="absolute bottom-2 left-2 text-white font-bold text-xs drop-shadow">
                          {item.base_price} {lang === 'am' ? 'ብር' : 'ETB'}
                        </span>
                      </div>
                      
                      <div className="p-3 space-y-2">
                        <div>
                          <h4 className="font-serif font-bold text-xs text-[#1A1512]">{item.name}</h4>
                          <p className="text-[10px] text-[#6B5E55] line-clamp-1">{item.description}</p>
                        </div>
                        <div className="flex justify-between items-center pt-2 border-t border-[#EFECE6]">
                          <div className="flex items-center gap-2 bg-[#FDFBF7] border border-[#EFECE6] px-2 py-1 rounded-xl">
                            <button onClick={() => handleQuantityChange(item.menu_id, -1)} className="text-gray-500 hover:text-[#D4AF37]">
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="text-xs font-bold w-4 text-center">{qty}</span>
                            <button onClick={() => handleQuantityChange(item.menu_id, 1)} className="text-gray-500 hover:text-[#D4AF37]">
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                          <span className="text-xs font-bold text-[#1A1512]">
                            {lang === 'am' ? `ድምር: ${item.base_price * qty} ብር` : `Total: ${item.base_price * qty} ETB`}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {cartCount > 0 && (
                <div className="sticky bottom-0 bg-white/95 backdrop-blur-md border border-[#D4AF37]/40 p-3 rounded-2xl shadow-xl flex items-center justify-between gap-3 animate-in slide-in-from-bottom-2">
                  <div>
                    <span className="text-[10px] text-gray-500 block">
                      {cartCount} {lang === 'am' ? 'የተመረጡ ምግቦች' : 'items selected'}
                    </span>
                    <span className="text-sm font-bold text-[#1A1512]">
                      {cartTotal} {lang === 'am' ? 'ብር' : 'ETB'}
                    </span>
                  </div>
                  <button
                    onClick={() => setShowCart(true)}
                    className="px-4 py-2.5 bg-[#D4AF37] hover:bg-[#C5A028] text-white font-bold rounded-xl text-xs flex items-center gap-2 shadow-md transition active:scale-95"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    {lang === 'am' ? 'ቅርጫትን ይመልከቱ' : 'Review cart'}
                  </button>
                </div>
              )}
            </div>
          )}


          {activeTab === 'services' && (
            <div className="space-y-3">
              <h3 className="font-serif font-bold text-sm">
                {lang === 'am' ? 'የክፍል ውስጥ አገልግሎት ጥያቄ' : 'In-Room Service Request'}
              </h3>
              {serviceStatus && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0" />
                  <span>{serviceStatus}</span>
                </div>
              )}
              <div className="space-y-2">
                {['Housekeeping', 'Laundry', 'Room Service', 'Maintenance'].map((srv) => (
                  <div key={srv} className="bg-white border border-[#EFECE6] p-3.5 rounded-2xl flex justify-between items-center shadow-sm">
                    <h4 className="font-serif font-bold text-xs text-[#1A1512]">{srv}</h4>
                    <button
                      onClick={() => requestService(srv)}
                      className="px-3 py-1.5 bg-[#D4AF37]/10 text-[#D4AF37] hover:bg-[#D4AF37] hover:text-white rounded-xl text-xs font-semibold transition"
                    >
                      {lang === 'am' ? 'ጥያቄ ላክ' : 'Send Request'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'map' && (
            <div className="space-y-3">
              <h3 className="font-serif font-bold text-sm">
                {lang === 'am' ? 'የወርቃማው ሆቴል ዲጂታል ካርታ' : 'Golden Hotel Digital Map'}
              </h3>
              <div className="bg-[#1A1512] text-white p-4 rounded-3xl space-y-3 shadow-inner">
                <div className="flex items-center gap-2 text-[#D4AF37]">
                  <MapPin className="h-5 w-5" />
                  <span className="font-bold text-xs">{lang === 'am' ? 'ዋናው ሕንፃ' : 'Main Building'}</span>
                </div>
                <div className="space-y-2 text-[11px] text-gray-300 border-t border-gray-800 pt-2">
                  <p>{lang === 'am' ? '🏊 ዋና ገንዳ - ምስራቅ ክንፍ' : '🏊 Swimming Pool - East Wing'}</p>
                  <p>{lang === 'am' ? '🏋️ ጂም እና ስፓ - 2ኛ ፎቅ' : '🏋️ Gym & Spa - 2nd Floor'}</p>
                  <p>{lang === 'am' ? '🍽️ ዋናው ሬስቶራንት - ምድር ወለል' : '🍽️ Main Restaurant - Ground Floor'}</p>
                  <p>{lang === 'am' ? '🛏️ ቪአይፒ ክፍሎች - 3ኛ–5ኛ ፎቅ' : '🛏️ VIP Rooms - Floors 3–5'}</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="space-y-3 text-center py-6">
              <div className="w-14 h-14 bg-gray-200 rounded-full mx-auto flex items-center justify-center text-lg font-bold">
                {lang === 'am' ? 'ዳ' : 'D'}
              </div>
              <h3 className="font-serif font-bold text-sm">
                {lang === 'am' ? 'ዳዊት ደምሴ' : 'Dawit Demissie'}
              </h3>
              <p className="text-xs text-[#6B5E55]">dawit@goldenhotel.com</p>
            </div>
          )}
        </div>

        {showCart && (
          <div className="absolute inset-0 z-30 bg-[#FDFBF7] flex flex-col">
            <div className="p-4 border-b border-[#EFECE6] flex items-center justify-between">
              <div>
                <h3 className="font-serif font-bold text-sm text-[#1A1512]">
                  {lang === 'am' ? 'የእርስዎ ቅርጫት' : 'Your cart'}
                </h3>
                <p className="text-[10px] text-[#6B5E55]">
                  {lang === 'am' ? `ክፍል ${roomNumber}` : `Room ${roomNumber}`}
                </p>
              </div>
              <button
                onClick={() => setShowCart(false)}
                className="p-2 rounded-xl bg-[#F3F0E6] text-[#1A1512]"
                aria-label={lang === 'am' ? 'ቅርጫቱን ዝጋ' : 'Close cart'}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {orderError && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs">
                  {orderError}
                </div>
              )}
              {cartItems.map((item) => {
                const quantity = quantities[item.menu_id] || 0;
                return (
                  <div key={item.menu_id} className="bg-white border border-[#EFECE6] rounded-2xl p-3 flex items-center gap-3">
                    <img
                      src={getMenuItemImage(item)}
                      alt=""
                      className="w-14 h-14 rounded-xl object-cover"
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-xs text-[#1A1512] truncate">{item.name}</h4>
                      <p className="text-[10px] text-[#6B5E55]">
                        {item.base_price} × {quantity} = {item.base_price * quantity} {lang === 'am' ? 'ብር' : 'ETB'}
                      </p>
                      <div className="mt-2 inline-flex items-center gap-3 bg-[#FDFBF7] border border-[#EFECE6] px-2 py-1 rounded-xl">
                        <button onClick={() => handleQuantityChange(item.menu_id, -1)} aria-label="Decrease quantity">
                          <Minus className="h-3 w-3 text-gray-600" />
                        </button>
                        <span className="text-xs font-bold w-4 text-center">{quantity}</span>
                        <button onClick={() => handleQuantityChange(item.menu_id, 1)} aria-label="Increase quantity">
                          <Plus className="h-3 w-3 text-gray-600" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
              {cartItems.length === 0 && (
                <div className="py-12 text-center text-xs text-[#6B5E55]">
                  {lang === 'am' ? 'ቅርጫቱ ባዶ ነው' : 'Your cart is empty'}
                </div>
              )}
            </div>
            <div className="p-4 bg-white border-t border-[#EFECE6] space-y-3">
              <div className="flex items-center justify-between text-sm font-bold text-[#1A1512]">
                <span>{lang === 'am' ? 'ጠቅላላ' : 'Total'}</span>
                <span>{cartTotal} {lang === 'am' ? 'ብር' : 'ETB'}</span>
              </div>
              <button
                onClick={handleRoomOrder}
                disabled={cartItems.length === 0 || isSubmittingOrder}
                className="w-full py-3 bg-[#D4AF37] hover:bg-[#C5A028] disabled:opacity-50 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 transition"
              >
                <ShoppingBag className="w-4 h-4" />
                {isSubmittingOrder
                  ? (lang === 'am' ? 'በመላክ ላይ...' : 'Sending order...')
                  : (lang === 'am' ? `ወደ ክፍል ${roomNumber} ይዘዙ` : `Place order to Room ${roomNumber}`)}
              </button>
            </div>
          </div>
        )}

        {/* Bottom Bar */}
        <div className="absolute bottom-0 left-0 right-0 bg-white border-t border-[#EFECE6] px-3 py-2 flex justify-between items-center text-xs">
          <button onClick={() => setActiveTab('home')} className={`flex flex-col items-center gap-1 ${activeTab === 'home' ? 'text-[#D4AF37]' : 'text-gray-400'}`}>
            <Home className="h-4 w-4" /><span className="text-[9px]">{lang === 'am' ? 'መነሻ' : 'Home'}</span>
          </button>
          <button onClick={() => setActiveTab('menu')} className={`flex flex-col items-center gap-1 ${activeTab === 'menu' ? 'text-[#D4AF37]' : 'text-gray-400'}`}>
            <Utensils className="h-4 w-4" /><span className="text-[9px]">{lang === 'am' ? 'ምናሌ' : 'Menu'}</span>
          </button>
          <button onClick={() => setActiveTab('services')} className={`flex flex-col items-center gap-1 ${activeTab === 'services' ? 'text-[#D4AF37]' : 'text-gray-400'}`}>
            <BellRing className="h-4 w-4" /><span className="text-[9px]">{lang === 'am' ? 'አገልግሎት' : 'Services'}</span>
          </button>
          <button onClick={() => setActiveTab('map')} className={`flex flex-col items-center gap-1 ${activeTab === 'map' ? 'text-[#D4AF37]' : 'text-gray-400'}`}>
            <Compass className="h-4 w-4" /><span className="text-[9px]">{lang === 'am' ? 'ካርታ' : 'Map'}</span>
          </button>
          <button onClick={() => setActiveTab('profile')} className={`flex flex-col items-center gap-1 ${activeTab === 'profile' ? 'text-[#D4AF37]' : 'text-gray-400'}`}>
            <User className="h-4 w-4" /><span className="text-[9px]">{lang === 'am' ? 'ግል' : 'Profile'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
