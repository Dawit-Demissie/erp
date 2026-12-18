'use client';

import React, { useState, useRef } from 'react';
import {
  X,
  Camera,
  Upload,
  User,
  Mail,
  Phone,
  Briefcase,
  FileText,
  CheckCircle2,
  Sparkles,
  Trash2,
  Image as ImageIcon,
} from 'lucide-react';
import { useAuth, ROLE_LABELS, UserRole } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';

interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const PRESET_AVATARS = [
  {
    name: 'Executive Manager',
    nameAm: 'ሆቴል ማናጀር',
    url: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=256&q=80',
  },
  {
    name: 'Front Desk Receptionist',
    nameAm: 'ሪሴፕሽን አስተናጋጅ',
    url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=256&q=80',
  },
  {
    name: 'Executive Housekeeper',
    nameAm: 'የጽዳት ተቆጣጣሪ',
    url: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=256&q=80',
  },
  {
    name: 'Head Accountant',
    nameAm: 'የሂሳብ ሹም',
    url: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=256&q=80',
  },
  {
    name: 'F&B Chef / Director',
    nameAm: 'ምግብ ቤት እና ባር',
    url: 'https://images.unsplash.com/photo-1577219491135-ce391730fb2c?auto=format&fit=crop&w=256&q=80',
  },
  {
    name: 'HR Specialist',
    nameAm: 'የሰው ኃይል ባለሙያ',
    url: 'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?auto=format&fit=crop&w=256&q=80',
  },
  {
    name: 'Chief of Security',
    nameAm: 'የደህንነት ሃላፊ',
    url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&q=80',
  },
  {
    name: 'System Admin',
    nameAm: 'ሲስተም አድሚን',
    url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80',
  },
];

export default function EditProfileModal({ isOpen, onClose }: EditProfileModalProps) {
  const { user, role, updateProfile } = useAuth();
  const { lang } = useLanguage();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone_number || '');
  const [department, setDepartment] = useState(user?.department || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url || '');
  const [customUrlInput, setCustomUrlInput] = useState('');
  const [showUrlField, setShowUrlField] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  // Sync state when modal opens or user changes
  React.useEffect(() => {
    if (isOpen) {
      let customProfile: Partial<any> = {};
      let activeAvatar: string | null = null;
      if (typeof window !== 'undefined') {
        try {
          const customProfiles = JSON.parse(localStorage.getItem('golden_hotel_custom_profiles') || '{}');
          const globalProfile = JSON.parse(localStorage.getItem('golden_hotel_user_profile') || '{}');
          customProfile = { ...globalProfile, ...(customProfiles[role] || {}) };
          activeAvatar =
            localStorage.getItem(`golden_hotel_avatar_${role}`) ||
            localStorage.getItem('golden_hotel_active_avatar');
        } catch {}
      }

      setFullName(customProfile.full_name || user?.full_name || '');
      setEmail(customProfile.email || user?.email || '');
      setPhone(customProfile.phone_number || user?.phone_number || '');
      setDepartment(customProfile.department || user?.department || '');
      setBio(customProfile.bio || user?.bio || '');
      setAvatarUrl(activeAvatar || customProfile.avatar_url || user?.avatar_url || '');
      setSavedSuccess(false);
    }
  }, [user, isOpen, role]);

  if (!isOpen) return null;

  const roleInfo = ROLE_LABELS[role] || ROLE_LABELS['Hotel Manager'];

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        alert(lang === 'am' ? 'እባክዎ ትክክለኛ ምስል ይምረጡ' : 'Please select a valid image file');
        return;
      }
      if (file.size > 15 * 1024 * 1024) {
        alert(lang === 'am' ? 'የምስሉ መጠን ከ 15MB በታች መሆን አለበት' : 'Image size must be less than 15MB');
        return;
      }

      const reader = new FileReader();
      reader.onload = (uploadEvent) => {
        const dataUrl = uploadEvent.target?.result as string;
        if (!dataUrl) return;

        // Automatically resize and compress image to 140x140 (< 10KB) so it saves permanently in localStorage
        const img = new Image();
        img.onload = () => {
          const maxDim = 140;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > maxDim) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            }
          } else {
            if (height > maxDim) {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            const compressed = canvas.toDataURL('image/jpeg', 0.75);
            setAvatarUrl(compressed);
          } else if (dataUrl.length < 250000) {
            setAvatarUrl(dataUrl);
          }
        };
        img.onerror = () => {
          if (dataUrl.length < 250000) {
            setAvatarUrl(dataUrl);
          } else {
            alert(lang === 'am' ? 'ምስሉን ማዘጋጀት አልተቻለም፡ እባክዎ ሌላ ምስል ይምረጡ' : 'Failed to process image: please choose another image');
          }
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return;

    const trimmedName = fullName.trim();
    const trimmedAvatar = avatarUrl.trim();

    const profilePayload = {
      full_name: trimmedName,
      email: email.trim(),
      phone_number: phone.trim(),
      department: department.trim(),
      bio: bio.trim(),
      avatar_url: trimmedAvatar,
    };

    // 1. Update AuthContext state
    updateProfile(profilePayload);

    // 2. Direct synchronous localStorage backup to guarantee zero loss on page refresh
    if (typeof window !== 'undefined') {
      try {
        const globalProfile = { ...profilePayload, role };
        localStorage.setItem('golden_hotel_user_profile', JSON.stringify(globalProfile));

        const storedCustom = JSON.parse(localStorage.getItem('golden_hotel_custom_profiles') || '{}');
        storedCustom[role] = profilePayload;
        localStorage.setItem('golden_hotel_custom_profiles', JSON.stringify(storedCustom));

        if (trimmedAvatar) {
          localStorage.setItem(`golden_hotel_avatar_${role}`, trimmedAvatar);
          localStorage.setItem('golden_hotel_active_avatar', trimmedAvatar);
        }

        window.dispatchEvent(new Event('golden_hotel_profile_updated'));
        window.dispatchEvent(new Event('storage'));
      } catch (err) {
        console.warn('LocalStorage profile backup write warning:', err);
      }
    }

    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 1000);
  };

  const initialLetter = fullName ? fullName.charAt(0).toUpperCase() : 'U';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        className="fixed inset-0"
        onClick={onClose}
      />

      <div className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-[#E5DDD5] overflow-hidden z-10 max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-5 border-b border-[#EFECE6] bg-[#FDFBF7] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[#183B36] text-[#D4AF37] flex items-center justify-center font-bold shadow-xs">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-serif font-bold text-[#183B36]">
                  {lang === 'am' ? 'የስራ ባልደረባ መገለጫ እና ፎቶ ማስተካከያ' : 'Edit Staff Profile & Photo'}
                </h2>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${roleInfo.badgeColor}`}>
                  {lang === 'am' ? roleInfo.am : roleInfo.en}
                </span>
              </div>
              <p className="text-[11px] text-[#8B7355]">
                {lang === 'am'
                  ? 'የእርስዎን ስም፣ ፎቶ እና የስራ ዝርዝር እዚህ ያዘምኑ'
                  : 'Customize your persona, portrait photo, and official contact information'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-500 hover:text-gray-700 flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSave} className="p-4 sm:p-6 space-y-4 sm:space-y-6 overflow-y-auto flex-1">
          {savedSuccess && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-2.5 text-emerald-800 text-xs font-bold animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                {lang === 'am' ? 'መገለጫዎ እና ፎቶዎ በሚገባ ተዘምኗል!' : 'Profile and photo updated successfully!'}
              </span>
            </div>
          )}

          {/* Profile Photo Section */}
          <div className="p-4 bg-[#FDFBF7] rounded-2xl border border-[#EFECE6] space-y-4">
            <label className="block text-xs font-bold text-[#183B36]">
              {lang === 'am' ? 'የመገለጫ ፎቶ / አምሳያ' : 'Profile Picture / Avatar'}
            </label>

            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
              {/* Avatar Preview */}
              <div className="relative group shrink-0">
                <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-[#D4AF37] shadow-md bg-[#183B36] flex items-center justify-center text-white text-2xl font-bold font-serif">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={fullName}
                      className="w-full h-full object-cover"
                      onError={() => setAvatarUrl('')}
                    />
                  ) : (
                    <span>{initialLetter}</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition cursor-pointer"
                  title={lang === 'am' ? 'ፎቶ ቀይር' : 'Change Photo'}
                >
                  <Camera className="w-6 h-6" />
                </button>
              </div>

              {/* Upload & Preset Options */}
              <div className="flex-1 space-y-2.5 text-center sm:text-left">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png, image/jpeg, image/webp, image/gif"
                  className="hidden"
                  onChange={handleFileUpload}
                />

                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#183B36] hover:bg-[#122e2a] text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>{lang === 'am' ? 'ፎቶ ከኮምፒውተር ይምረጡ' : 'Upload from Device'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowUrlField(!showUrlField)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-gray-50 border border-[#D5C9BC] text-[#183B36] rounded-xl text-xs font-semibold transition shadow-xs cursor-pointer"
                  >
                    <ImageIcon className="w-3.5 h-3.5 text-[#8B7355]" />
                    <span>{lang === 'am' ? 'በሊንክ (URL)' : 'Paste Image URL'}</span>
                  </button>

                  {avatarUrl && (
                    <button
                      type="button"
                      onClick={() => setAvatarUrl('')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-rose-600 hover:bg-rose-50 rounded-xl text-xs font-medium transition cursor-pointer"
                      title={lang === 'am' ? 'ፎቶ አስወግድ' : 'Remove Photo'}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{lang === 'am' ? 'አስወግድ' : 'Remove'}</span>
                    </button>
                  )}
                </div>

                {showUrlField && (
                  <div className="flex gap-2 pt-1">
                    <input
                      type="url"
                      placeholder="https://example.com/avatar.jpg"
                      value={customUrlInput}
                      onChange={(e) => setCustomUrlInput(e.target.value)}
                      className="flex-1 px-3 py-1.5 border border-[#D5C9BC] rounded-xl text-xs focus:outline-hidden focus:ring-1 focus:ring-[#183B36]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (customUrlInput.trim()) {
                          setAvatarUrl(customUrlInput.trim());
                          setCustomUrlInput('');
                          setShowUrlField(false);
                        }
                      }}
                      className="px-3 py-1.5 bg-[#183B36] text-white rounded-xl text-xs font-bold hover:bg-[#122e2a]"
                    >
                      {lang === 'am' ? 'ተግብር' : 'Apply'}
                    </button>
                  </div>
                )}

                <p className="text-[10px] text-[#8B7355]">
                  {lang === 'am'
                    ? 'JPG, PNG, ወይም WebP (እስከ 5MB)። እንዲሁም ከታች ከተዘጋጁት ዝግጁ ፎቶዎች መምረጥ ይችላሉ:'
                    : 'JPG, PNG, or WebP up to 5MB. Or choose from pre-set hotel staff portraits below:'}
                </p>

                {/* Preset Avatars Gallery */}
                <div className="flex flex-wrap gap-2 pt-1 justify-center sm:justify-start">
                  {PRESET_AVATARS.map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setAvatarUrl(preset.url)}
                      title={lang === 'am' ? preset.nameAm : preset.name}
                      className={`relative w-8 h-8 rounded-full overflow-hidden border-2 transition hover:scale-110 cursor-pointer ${
                        avatarUrl === preset.url ? 'border-[#D4AF37] ring-2 ring-[#D4AF37]/50' : 'border-transparent hover:border-gray-300'
                      }`}
                    >
                      <img src={preset.url} alt={preset.name} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Text Fields Grid */}
          <div className="space-y-4">
            {/* Full Name */}
            <div>
              <label className="block text-xs font-bold text-[#183B36] mb-1 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>{lang === 'am' ? 'ሙሉ ስም (Full Name) *' : 'Full Name *'}</span>
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Bethelhem Tadesse (Front Desk)"
                className="w-full px-3.5 py-2.5 bg-white border border-[#D5C9BC] rounded-xl text-xs font-medium text-[#1A1512] focus:outline-hidden focus:ring-2 focus:ring-[#183B36]/20 focus:border-[#183B36]"
              />
            </div>

            {/* Email & Phone */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#183B36] mb-1 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>{lang === 'am' ? 'የስራ ኢሜይል (Email)' : 'Official Email'}</span>
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="reception@goldenhotel.com"
                  className="w-full px-3.5 py-2.5 bg-white border border-[#D5C9BC] rounded-xl text-xs font-medium text-[#1A1512] focus:outline-hidden focus:ring-2 focus:ring-[#183B36]/20 focus:border-[#183B36]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#183B36] mb-1 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>{lang === 'am' ? 'ስልክ ቁጥር (Phone)' : 'Phone Number'}</span>
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+251 912 345 678"
                  className="w-full px-3.5 py-2.5 bg-white border border-[#D5C9BC] rounded-xl text-xs font-medium text-[#1A1512] focus:outline-hidden focus:ring-2 focus:ring-[#183B36]/20 focus:border-[#183B36]"
                />
              </div>
            </div>

            {/* Department / Position */}
            <div>
              <label className="block text-xs font-bold text-[#183B36] mb-1 flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>{lang === 'am' ? 'የስራ ክፍል / ድርሻ (Department / Title)' : 'Department & Position'}</span>
              </label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="Front Desk Supervisor"
                className="w-full px-3.5 py-2.5 bg-white border border-[#D5C9BC] rounded-xl text-xs font-medium text-[#1A1512] focus:outline-hidden focus:ring-2 focus:ring-[#183B36]/20 focus:border-[#183B36]"
              />
            </div>

            {/* Bio / Responsibilities */}
            <div>
              <label className="block text-xs font-bold text-[#183B36] mb-1 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>{lang === 'am' ? 'ስለ ሰራተኛው ማስታወሻ (Bio / Notes)' : 'Staff Notes & Responsibilities'}</span>
              </label>
              <textarea
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder={
                  lang === 'am'
                    ? 'የእንግዶች አቀባበል፣ ክፍሎች መረጣ እና የክፍያ ስራዎች...'
                    : 'Managing reservations, check-ins, VIP concierge, and folio reconciliation...'
                }
                className="w-full px-3.5 py-2.5 bg-white border border-[#D5C9BC] rounded-xl text-xs font-medium text-[#1A1512] focus:outline-hidden focus:ring-2 focus:ring-[#183B36]/20 focus:border-[#183B36]"
              />
            </div>
          </div>

          {/* Footer Buttons */}
          <div className="pt-2 border-t border-[#EFECE6] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-[#6B5E55] rounded-xl text-xs font-bold transition cursor-pointer"
            >
              {lang === 'am' ? 'ሰርዝ' : 'Cancel'}
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#183B36] hover:bg-[#122e2a] text-white rounded-xl text-xs font-bold transition shadow-md hover:shadow-lg cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-[#D4AF37]" />
              <span>{lang === 'am' ? 'መገለጫውን መዝግብ' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
