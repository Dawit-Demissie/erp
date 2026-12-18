'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Sparkles,
  LogOut,
  Globe,
  Layers,
  Pencil,
  Menu,
  X,
  Bell,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { useAuth, UserRole, ROLE_LABELS } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import RoleGuard from '@/components/RoleGuard';
import RoleSwitcherDropdown from '@/components/RoleSwitcherDropdown';
import EditProfileModal from '@/components/EditProfileModal';
import NotificationDropdown from '@/components/NotificationDropdown';

interface RoleDashboardShellProps {
  role: UserRole;
  title: { en: string; am: string };
  subtitle: { en: string; am: string };
  icon: React.ReactNode;
  children: React.ReactNode;
  quickLinks?: { label: { en: string; am: string }; href?: string; onClick?: () => void; icon: React.ReactNode }[];
  sidebar?: React.ReactNode;
  showRoleSwitcher?: boolean;
}

export default function RoleDashboardShell({
  role,
  title,
  subtitle,
  icon,
  children,
  quickLinks,
  sidebar,
  showRoleSwitcher = true,
}: RoleDashboardShellProps) {
  const router = useRouter();
  const { lang, setLanguage } = useLanguage();
  const { user, logout } = useAuth();
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const roleInfo = ROLE_LABELS[role] || ROLE_LABELS['Hotel Manager'];
  const { showToast, broadcastToast } = useToast();

  const handleLogout = () => {
    logout();
    showToast(
      'info',
      lang === 'am' ? 'ደህና ሁኑ' : 'Logged Out',
      lang === 'am' ? 'በተሳካ ሁኔታ ከሲስተሙ ወጥተዋል።' : 'You have been successfully logged out.'
    );
    router.push('/');
  };

  const handleLanguageToggle = (newLang: 'en' | 'am') => {
    setLanguage(newLang);
    // No popup toast — the UI language change is self-evident
  };

  return (
    <RoleGuard allowedRoles={[role, 'Super Admin', 'Admin', 'Hotel Manager', 'Manager']} pageName={title}>
      <div className="min-h-screen bg-[#EDE8DF] text-[#1A1512] font-sans">
        {sidebar ? (
          /* =========================================================
             FULL RESPONSIVE SIDEBAR LAYOUT (Drawer on Mobile, Sidebar on Desktop)
             ========================================================= */
          <div className="flex flex-col lg:flex-row h-screen overflow-hidden">
            {/* Mobile Top App Bar (visible on screens < 1024px) */}
            <header className="lg:hidden bg-[#F7F4EE] border-b border-[#E5DDD5] px-3.5 py-2.5 flex items-center justify-between shrink-0 z-30 shadow-2xs">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  className="p-2 rounded-xl bg-white border border-[#E5DDD5] text-[#183B36] hover:bg-[#EDE8DF] shadow-2xs transition active:scale-95 cursor-pointer shrink-0"
                  aria-label="Open navigation menu"
                >
                  <Menu className="w-5 h-5 text-[#183B36]" />
                </button>
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-[#183B36] text-[#D4AF37] flex items-center justify-center font-serif font-bold text-xs shrink-0 shadow-2xs">
                    GH
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-serif font-bold text-xs sm:text-sm text-[#183B36] truncate">
                      {lang === 'am' ? title.am : title.en}
                    </h2>
                    <span className="text-[10px] text-[#8B7355] font-semibold block truncate">
                      {lang === 'am' ? roleInfo.am : roleInfo.en}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <NotificationDropdown buttonClassName="p-1.5 rounded-xl bg-white hover:bg-[#FAF8F5] text-[#183B36] hover:text-[#A05C3B] border border-[#E5DDD5] shadow-2xs transition active:scale-95 cursor-pointer relative flex items-center justify-center" />
                <div className="flex items-center bg-[#EDE8DF] border border-[#E5DDD5] rounded-full p-0.5 text-xs font-semibold shadow-2xs">
                  <button
                    onClick={() => handleLanguageToggle('en')}
                    className={`px-2 py-0.5 rounded-full text-[10px] transition ${
                      lang === 'en' ? 'bg-white text-[#183B36] font-bold shadow-xs' : 'text-[#8B7355]'
                    }`}
                  >
                    EN
                  </button>
                  <button
                    onClick={() => handleLanguageToggle('am')}
                    className={`px-2 py-0.5 rounded-full text-[10px] transition ${
                      lang === 'am' ? 'bg-white text-[#183B36] font-bold shadow-xs' : 'text-[#8B7355]'
                    }`}
                  >
                    አማ
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setShowProfileModal(true)}
                  className="w-8 h-8 rounded-full overflow-hidden bg-[#183B36] text-[#D4AF37] border border-[#D4AF37]/60 flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs cursor-pointer"
                  title={lang === 'am' ? 'መገለጫ' : 'Profile'}
                >
                  {user?.avatar_url ? (
                    <img src={user.avatar_url} alt={user.full_name} className="w-full h-full object-cover" />
                  ) : (
                    <span>{user?.full_name ? user.full_name.charAt(0).toUpperCase() : 'U'}</span>
                  )}
                </button>
              </div>
            </header>

            {/* Mobile Backdrop Overlay */}
            {mobileMenuOpen && (
              <div
                className="fixed inset-0 bg-black/60 backdrop-blur-xs z-40 lg:hidden transition-opacity duration-300"
                onClick={() => setMobileMenuOpen(false)}
              />
            )}

            {/* Left Sidebar (Slide-in Drawer on mobile, Fixed Sidebar on desktop) */}
            <aside
              className={`fixed lg:static inset-y-0 left-0 z-50 w-72 lg:w-64 bg-[#F7F4EE] border-r border-[#E5DDD5] flex flex-col justify-between shrink-0 shadow-2xl lg:shadow-xs h-full lg:h-screen overflow-y-auto transform transition-transform duration-300 ease-in-out ${
                mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
              }`}
            >
              <div>
                {/* Mobile Drawer Close Button */}
                <div className="lg:hidden flex items-center justify-end px-3 pt-2.5 pb-1">
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    className="p-1.5 rounded-xl bg-white border border-[#E5DDD5] text-[#6B5E55] hover:text-[#183B36] shadow-2xs transition cursor-pointer"
                    aria-label="Close menu"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* User Profile Card with Avatar at Top of Sidebar */}
                <button
                  type="button"
                  onClick={() => {
                    setShowProfileModal(true);
                    setMobileMenuOpen(false);
                  }}
                  className="mx-3 mt-3 lg:mt-4 mb-3 p-3 bg-[#EDE8DF]/70 border border-[#E5DDD5] hover:border-[#D4AF37]/50 rounded-2xl flex items-center gap-2.5 transition group shadow-2xs w-[calc(100%-1.5rem)] cursor-pointer text-left"
                  title={lang === 'am' ? 'መገለጫ እና ፎቶ ለማስተካከል ይጫኑ' : 'Click profile to edit photo & name'}
                >
                  <div className="relative w-9 h-9 rounded-full overflow-hidden bg-[#183B36] text-[#D4AF37] border border-[#D4AF37]/60 flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
                    {user?.avatar_url ? (
                      <img src={user.avatar_url} alt={user.full_name} className="w-full h-full object-cover" />
                    ) : (
                      <span>{user?.full_name ? user.full_name.charAt(0).toUpperCase() : 'U'}</span>
                    )}
                    <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition">
                      <Pencil className="w-3 h-3" />
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="font-serif font-bold text-[#183B36] text-xs group-hover:text-[#A05C3B] transition flex items-center gap-1 truncate">
                      {user?.full_name || (lang === 'am' ? 'የሆቴሉ ሰራተኛ' : 'Staff Member')}
                      <Pencil className="w-2.5 h-2.5 text-[#8B7355] opacity-0 group-hover:opacity-100 transition shrink-0" />
                    </span>
                    <div className="flex items-center gap-1 mt-0.5">
                      <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full border ${roleInfo.badgeColor}`}>
                        {lang === 'am' ? roleInfo.am : roleInfo.en}
                      </span>
                    </div>
                  </div>
                </button>

                {/* Sidebar Navigation Items - closes drawer on mobile click */}
                <div
                  className="px-3 py-1 space-y-1"
                  onClick={() => {
                    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                      setMobileMenuOpen(false);
                    }
                  }}
                >
                  {sidebar}
                </div>
              </div>

              {/* Sidebar Footer Controls */}
              <div className="p-3 border-t border-[#E5DDD5] space-y-2 bg-[#F7F4EE]">
                <div className="flex items-center justify-between gap-1">
                  <div className="flex items-center bg-[#EDE8DF] border border-[#E5DDD5] rounded-full p-0.5 text-xs font-semibold shadow-xs">
                    <button
                      onClick={() => setLanguage('en')}
                      className={`px-2 py-0.5 rounded-full text-[10px] transition ${
                        lang === 'en' ? 'bg-white text-[#183B36] font-bold shadow-xs' : 'text-[#8B7355]'
                      }`}
                    >
                      EN
                    </button>
                    <button
                      onClick={() => setLanguage('am')}
                      className={`px-2 py-0.5 rounded-full text-[10px] transition ${
                        lang === 'am' ? 'bg-white text-[#183B36] font-bold shadow-xs' : 'text-[#8B7355]'
                      }`}
                    >
                      አማ
                    </button>
                  </div>
                  <NotificationDropdown
                    align="left"
                    openDirection="up"
                    buttonClassName="p-2 rounded-xl bg-white hover:bg-[#EDE8DF] text-[#183B36] hover:text-[#A05C3B] border border-[#E5DDD5] shadow-xs transition active:scale-95 cursor-pointer relative flex items-center justify-center"
                  />
                </div>

                <div className="space-y-2 pt-2 border-t border-[#EDE8DF]">
                  {['Super Admin', 'Admin'].includes(role) && (
                    <Link
                      href="/dashboard"
                      className="flex items-center gap-1 text-[11px] font-bold text-[#183B36] hover:text-[#A05C3B] transition"
                    >
                      <Layers className="w-3 h-3 text-[#D4AF37]" />
                      <span>{lang === 'am' ? 'ማዕከላዊ' : 'Main Hub'}</span>
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="group relative w-full flex items-center justify-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold text-rose-700 hover:text-white bg-gradient-to-r from-rose-50 via-rose-100/70 to-rose-50 hover:from-rose-600 hover:via-rose-600 hover:to-rose-700 border border-rose-200 hover:border-rose-600 shadow-2xs hover:shadow-md hover:shadow-rose-600/25 active:scale-[0.98] transition-all duration-200 cursor-pointer overflow-hidden"
                  >
                    <div className="w-6 h-6 rounded-lg bg-rose-200/80 group-hover:bg-white/20 flex items-center justify-center text-rose-700 group-hover:text-white transition-colors shrink-0 shadow-2xs">
                      <LogOut className="w-3.5 h-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" />
                    </div>
                    <span className="font-serif tracking-wide text-xs">
                      {lang === 'am' ? 'ከሲስተሙ ውጣ' : 'Sign Out / Logout'}
                    </span>
                  </button>
                </div>
              </div>
            </aside>

            {/* Right Main Content Area */}
            <main className="flex-1 min-w-0 w-full overflow-y-auto p-3.5 sm:p-6 lg:p-8 space-y-6 pb-24">
              {/* Header Banner */}
              <div className="bg-[#F7F4EE] border border-[#E5DDD5] rounded-2xl sm:rounded-3xl p-4 sm:p-6 lg:p-8 shadow-xs flex flex-col md:flex-row justify-between md:items-center gap-4 sm:gap-6">
                <div className="space-y-1.5 sm:space-y-2">
                  <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#D4AF37]/10 text-[#8B6914] rounded-full text-xs font-semibold border border-[#D4AF37]/30">
                    <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>{lang === 'am' ? roleInfo.am : roleInfo.en}</span>
                  </div>
                  <h1 className="text-xl sm:text-2xl md:text-3xl font-serif font-bold text-[#183B36] flex items-center gap-2 sm:gap-2.5">
                    {icon}
                    <span>{lang === 'am' ? title.am : title.en}</span>
                  </h1>
                  <p className="text-xs sm:text-sm text-[#6B5E55] max-w-2xl leading-relaxed">
                    {lang === 'am' ? subtitle.am : subtitle.en}
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {quickLinks && quickLinks.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                    {quickLinks.map((ql, idx) =>
                      ql.onClick ? (
                        <button
                          key={idx}
                          type="button"
                          onClick={ql.onClick}
                          className="flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-[#F7F4EE] border border-[#E5DDD5] hover:border-[#183B36] rounded-xl text-xs font-bold text-[#183B36] shadow-xs transition cursor-pointer"
                        >
                          {ql.icon}
                          <span>{lang === 'am' ? ql.label.am : ql.label.en}</span>
                        </button>
                      ) : (
                        <Link
                          key={idx}
                          href={ql.href || '#'}
                          className="flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-gray-50 border border-[#E5DDD5] hover:border-[#D4AF37] rounded-xl text-xs font-bold text-[#183B36] shadow-xs transition"
                        >
                          {ql.icon}
                          <span>{lang === 'am' ? ql.label.am : ql.label.en}</span>
                        </Link>
                      )
                    )}
                  </div>
                )}
                </div>
              </div>

              {/* Role-Specific Body */}
              {children}
            </main>
          </div>
        ) : (
          /* =========================================================
             DEFAULT TOP-HEADER LAYOUT (when no sidebar prop passed)
             ========================================================= */
          <>
            {/* Top Sticky Navigation Bar */}
            <header className="sticky top-0 z-30 bg-[#F7F4EE] border-b border-[#E5DDD5] px-4 sm:px-8 py-3.5 shadow-xs flex items-center justify-between">
              <div className="flex items-center gap-3">
                {/* User Profile Card with Avatar & Quick Edit */}
                <button
                  type="button"
                  onClick={() => setShowProfileModal(true)}
                  className="flex items-center gap-2.5 text-left group cursor-pointer"
                  title={lang === 'am' ? 'መገለጫ እና ፎቶ ለማስተካከል ይጫኑ' : 'Click to edit profile & photo'}
                >
                  <div className="relative w-9 h-9 rounded-full overflow-hidden bg-[#183B36] text-[#D4AF37] border-2 border-[#D4AF37]/60 flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
                    {user?.avatar_url ? (
                      <img
                        src={user.avatar_url}
                        alt={user.full_name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span>{user?.full_name ? user.full_name.charAt(0).toUpperCase() : 'U'}</span>
                    )}
                    <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition">
                      <Pencil className="w-3 h-3" />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-serif font-bold text-[#183B36] text-xs sm:text-sm group-hover:text-[#A05C3B] transition flex items-center gap-1">
                        {user?.full_name || 'Golden Hotel Staff'}
                        <Pencil className="w-3 h-3 text-[#8B7355] opacity-0 group-hover:opacity-100 transition" />
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${roleInfo.badgeColor}`}>
                        {lang === 'am' ? roleInfo.am : roleInfo.en}
                      </span>
                    </div>
                    <p className="text-[10px] text-[#8B7355] hidden sm:block">
                      {user?.department ? `${user.department} • ` : ''}{user?.email}
                    </p>
                  </div>
                </button>
              </div>

              <div className="flex items-center gap-2.5">
                {showRoleSwitcher && role !== 'Housekeeping' && <RoleSwitcherDropdown />}

                <NotificationDropdown buttonClassName="p-2 rounded-xl bg-white hover:bg-[#FAF8F5] text-[#183B36] hover:text-[#A05C3B] border border-[#E5DDD5] shadow-xs transition active:scale-95 cursor-pointer relative flex items-center justify-center" />

                <div className="flex items-center bg-[#EDE8DF] border border-[#E5DDD5] rounded-full p-0.5 text-xs font-semibold shadow-xs">
                  <button
                    onClick={() => handleLanguageToggle('en')}
                    className={`px-2.5 py-1 rounded-full text-[10px] transition ${
                      lang === 'en' ? 'bg-white text-[#183B36] font-bold shadow-xs' : 'text-[#8B7355]'
                    }`}
                  >
                    EN
                  </button>
                  <button
                    onClick={() => handleLanguageToggle('am')}
                    className={`px-2.5 py-1 rounded-full text-[10px] transition ${
                      lang === 'am' ? 'bg-white text-[#183B36] font-bold shadow-xs' : 'text-[#8B7355]'
                    }`}
                  >
                    አማ
                  </button>
                </div>

                {['Super Admin', 'Admin'].includes(role) && (
                  <Link
                    href="/dashboard"
                    className="hidden md:flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-gray-50 border border-[#E5DDD5] text-xs font-bold rounded-xl text-[#183B36] shadow-xs transition"
                  >
                    <Layers className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>{lang === 'am' ? 'ማዕከላዊ ዳሽቦርድ' : 'Main Hub'}</span>
                  </Link>
                )}

                <button
                  onClick={handleLogout}
                  className="flex items-center gap-1 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{lang === 'am' ? 'ውጣ' : 'Logout'}</span>
                </button>
              </div>
            </header>

            {/* Dashboard Main Content Area */}
            <div className="max-w-7xl mx-auto p-4 sm:p-8 space-y-6 pb-20">
              {/* Header Banner */}
              <div className="bg-[#F7F4EE] border border-[#E5DDD5] rounded-3xl p-6 sm:p-8 shadow-xs flex flex-col md:flex-row justify-between md:items-center gap-6">
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#D4AF37]/10 text-[#8B6914] rounded-full text-xs font-semibold border border-[#D4AF37]/30">
                    <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>{lang === 'am' ? roleInfo.am : roleInfo.en}</span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#183B36] flex items-center gap-2.5">
                    {icon}
                    {lang === 'am' ? title.am : title.en}
                  </h1>
                  <p className="text-xs sm:text-sm text-[#6B5E55] max-w-2xl">
                    {lang === 'am' ? subtitle.am : subtitle.en}
                  </p>
                </div>

                {quickLinks && quickLinks.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {quickLinks.map((ql, idx) =>
                      ql.onClick ? (
                        <button
                          key={idx}
                          type="button"
                          onClick={ql.onClick}
                          className="flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-[#F7F4EE] border border-[#E5DDD5] hover:border-[#183B36] rounded-xl text-xs font-bold text-[#183B36] shadow-xs transition cursor-pointer"
                        >
                          {ql.icon}
                          <span>{lang === 'am' ? ql.label.am : ql.label.en}</span>
                        </button>
                      ) : (
                        <Link
                          key={idx}
                          href={ql.href || '#'}
                          className="flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-gray-50 border border-[#E5DDD5] hover:border-[#D4AF37] rounded-xl text-xs font-bold text-[#183B36] shadow-xs transition"
                        >
                          {ql.icon}
                          <span>{lang === 'am' ? ql.label.am : ql.label.en}</span>
                        </Link>
                      )
                    )}
                  </div>
                )}
              </div>

              {/* Role-Specific Body */}
              {children}
            </div>
          </>
        )}

        {/* Edit Profile & Photo Modal */}
        <EditProfileModal
          isOpen={showProfileModal}
          onClose={() => setShowProfileModal(false)}
        />
      </div>
    </RoleGuard>
  );
}

