'use client';
import { ReactNode, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard, DoorOpen, CalendarCheck, DollarSign,
  ClipboardList, LogOut, FileText, Globe, Sparkles,
  Shield, ChevronDown, Check, User, Pencil
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { useAuth, UserRole, ROLE_LABELS } from '@/context/AuthContext';
import RoleSwitcherDropdown from '@/components/RoleSwitcherDropdown';
import EditProfileModal from '@/components/EditProfileModal';
import NotificationDropdown from '@/components/NotificationDropdown';

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { lang, setLanguage } = useLanguage();
  const { user, role, logout, hasAccess } = useAuth();
  const [showProfileModal, setShowProfileModal] = useState(false);

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  const allNavItems = [
    {
      href: '/dashboard',
      label: lang === 'am' ? 'ዶሽቦርድ' : 'Dashboard',
      icon: LayoutDashboard,
    },
    {
      href: '/dashboard/rooms',
      label: lang === 'am' ? 'የክፍሎች አስተዳደር' : 'Rooms Management',
      icon: DoorOpen,
    },
    {
      href: '/dashboard/reservations',
      label: lang === 'am' ? 'ሬዘርቬሽን' : 'Reservations',
      icon: CalendarCheck,
    },
    {
      href: '/dashboard/pos',
      label: lang === 'am' ? 'ሬስቶራንት' : 'Restaurant / POS',
      icon: DollarSign,
    },
    {
      href: '/dashboard/attendance',
      label: lang === 'am' ? 'የሰራተኞች መገኘት' : 'Staff Attendance',
      icon: ClipboardList,
    },
    {
      href: '/dashboard/reports',
      label: lang === 'am' ? 'የፋይናንስ ሪፖርቶች' : 'Financial Reports',
      icon: FileText,
    },
  ];

  // Dynamically filter navigation items based on the active role
  const visibleNavItems = allNavItems.filter((item) => hasAccess(item.href));

  const roleInfo = ROLE_LABELS[role] || ROLE_LABELS.Manager;

  return (
    <div className="flex h-screen bg-[#EDE8DF] text-[#1A1512] font-sans antialiased selection:bg-[#D4AF37]/30">
      {/* Sidebar */}
      <aside className="w-64 bg-[#F7F4EE] border-r border-[#E5DDD5] flex flex-col justify-between shadow-xs shrink-0">
        <div>
          {/* User Profile Card with Avatar at Top of Sidebar */}
          <button
            type="button"
            onClick={() => setShowProfileModal(true)}
            className="mx-3 mt-4 mb-3 p-3 bg-[#EDE8DF]/70 border border-[#E5DDD5] hover:border-[#D4AF37]/50 rounded-2xl flex items-center gap-2.5 transition group shadow-2xs w-[calc(100%-1.5rem)] cursor-pointer text-left"
            title={lang === 'am' ? 'መገለጫ እና ፎቶ ለማስተካከል ይጫኑ' : 'Click profile to edit photo & name'}
          >
            <div className="relative w-9 h-9 rounded-full overflow-hidden bg-[#183B36] text-[#D4AF37] border border-[#D4AF37]/60 flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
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
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-[#183B36] truncate group-hover:text-[#A05C3B] transition">
                {user?.full_name || 'Dawit Demissie'}
              </p>
              <div className="flex items-center gap-1 mt-0.5">
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${roleInfo.badgeColor}`}>
                  {lang === 'am' ? roleInfo.am : roleInfo.en}
                </span>
              </div>
            </div>
          </button>

          {/* Nav links (Filtered by Role) */}
          <nav className="p-4 space-y-1.5">
            {visibleNavItems.map(({ href, label, icon: Icon }) => {
              const isActive = pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  className={`flex items-center gap-3 px-4 py-2.5 rounded-xl transition text-xs font-semibold ${
                    isActive
                      ? 'bg-[#183B36] text-white shadow-sm font-bold'
                      : 'text-[#6B5E55] hover:bg-[#EAE4DC] hover:text-[#183B36]'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 ${
                      isActive ? 'text-[#D4AF37]' : 'text-[#A05C3B]'
                    }`}
                  />
                  <span>{label}</span>
                </Link>
              );
            })}

            {/* Dedicated Role Workspaces Links — shown based on current role */}
            {(() => {
              const normRole = (role || '').toLowerCase();
              const isExecutive = normRole.includes('admin') || normRole === 'hotel manager' || normRole === 'manager';
              const isReceptionist = normRole.includes('reception');
              const isRestaurant = normRole.includes('restaurant');
              const isAccountant = normRole.includes('account');
              const isHousekeeping = normRole.includes('housekeep');

              // Executive roles see all workspaces
              if (isExecutive) {
                return (
                  <div className="pt-3 mt-2 border-t border-[#E5DDD5]">
                    <p className="px-4 pb-1.5 text-[10px] font-bold tracking-wider uppercase text-[#8B7355]">
                      {lang === 'am' ? 'የተለዩ የስራ ክፍሎች' : 'Role Workspaces'}
                    </p>
                    <div className="space-y-1">
                      <Link href="/receptionist/dashboard" className="flex items-center justify-between px-4 py-2 rounded-xl text-xs font-semibold text-[#6B5E55] hover:bg-[#EAE4DC] hover:text-[#183B36] transition">
                        <span className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-blue-500" />
                          <span>{lang === 'am' ? 'ሪሴፕሽን / የፊት ጠረጴዛ' : 'Receptionist Desk'}</span>
                        </span>
                        <span className="text-[10px] text-[#A05C3B] font-mono">/receptionist</span>
                      </Link>
                      <Link href="/restaurant/dashboard" className="flex items-center justify-between px-4 py-2 rounded-xl text-xs font-semibold text-[#6B5E55] hover:bg-[#EAE4DC] hover:text-[#183B36] transition">
                        <span className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-orange-500" />
                          <span>{lang === 'am' ? 'ሬስቶራንት ማናጀር' : 'Restaurant Manager'}</span>
                        </span>
                        <span className="text-[10px] text-[#A05C3B] font-mono">/restaurant</span>
                      </Link>
                      <Link href="/housekeeping/dashboard" className="flex items-center justify-between px-4 py-2 rounded-xl text-xs font-semibold text-[#6B5E55] hover:bg-[#EAE4DC] hover:text-[#183B36] transition">
                        <span className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-amber-500" />
                          <span>{lang === 'am' ? 'የክፍሎች ጽዳት' : 'Housekeeping'}</span>
                        </span>
                        <span className="text-[10px] text-[#A05C3B] font-mono">/housekeeping</span>
                      </Link>
                      <Link href="/accountant/dashboard" className="flex items-center justify-between px-4 py-2 rounded-xl text-xs font-semibold text-[#6B5E55] hover:bg-[#EAE4DC] hover:text-[#183B36] transition">
                        <span className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-emerald-500" />
                          <span>{lang === 'am' ? 'የሂሳብ ባለሙያ' : 'Accountant'}</span>
                        </span>
                        <span className="text-[10px] text-[#A05C3B] font-mono">/accountant</span>
                      </Link>
                    </div>
                  </div>
                );
              }

              // Restaurant Manager — only sees their own workspace
              if (isRestaurant) {
                return (
                  <div className="pt-3 mt-2 border-t border-[#E5DDD5]">
                    <p className="px-4 pb-1.5 text-[10px] font-bold tracking-wider uppercase text-[#8B7355]">
                      {lang === 'am' ? 'የእርስዎ ቦታ' : 'My Workspace'}
                    </p>
                    <div className="space-y-1">
                      <Link href="/restaurant/dashboard" className="flex items-center justify-between px-4 py-2 rounded-xl text-xs font-semibold text-[#6B5E55] hover:bg-[#EAE4DC] hover:text-[#183B36] transition">
                        <span className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-orange-500" />
                          <span>{lang === 'am' ? 'ሬስቶራንት ዳሽቦርድ' : 'Restaurant Dashboard'}</span>
                        </span>
                        <span className="text-[10px] text-[#A05C3B] font-mono">/restaurant</span>
                      </Link>
                    </div>
                  </div>
                );
              }

              // Receptionist — only sees their own workspace
              if (isReceptionist) {
                return (
                  <div className="pt-3 mt-2 border-t border-[#E5DDD5]">
                    <p className="px-4 pb-1.5 text-[10px] font-bold tracking-wider uppercase text-[#8B7355]">
                      {lang === 'am' ? 'የእርስዎ ቦታ' : 'My Workspace'}
                    </p>
                    <div className="space-y-1">
                      <Link href="/receptionist/dashboard" className="flex items-center justify-between px-4 py-2 rounded-xl text-xs font-semibold text-[#6B5E55] hover:bg-[#EAE4DC] hover:text-[#183B36] transition">
                        <span className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-blue-500" />
                          <span>{lang === 'am' ? 'ሪሴፕሽን ዳሽቦርድ' : 'Receptionist Desk'}</span>
                        </span>
                        <span className="text-[10px] text-[#A05C3B] font-mono">/receptionist</span>
                      </Link>
                    </div>
                  </div>
                );
              }

              // Accountant — only sees their own workspace
              if (isAccountant) {
                return (
                  <div className="pt-3 mt-2 border-t border-[#E5DDD5]">
                    <p className="px-4 pb-1.5 text-[10px] font-bold tracking-wider uppercase text-[#8B7355]">
                      {lang === 'am' ? 'የእርስዎ ቦታ' : 'My Workspace'}
                    </p>
                    <div className="space-y-1">
                      <Link href="/accountant/dashboard" className="flex items-center justify-between px-4 py-2 rounded-xl text-xs font-semibold text-[#6B5E55] hover:bg-[#EAE4DC] hover:text-[#183B36] transition">
                        <span className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-emerald-500" />
                          <span>{lang === 'am' ? 'የሂሳብ ዳሽቦርድ' : 'Accountant Dashboard'}</span>
                        </span>
                        <span className="text-[10px] text-[#A05C3B] font-mono">/accountant</span>
                      </Link>
                    </div>
                  </div>
                );
              }

              // Housekeeping — only sees their own workspace
              if (isHousekeeping) {
                return (
                  <div className="pt-3 mt-2 border-t border-[#E5DDD5]">
                    <p className="px-4 pb-1.5 text-[10px] font-bold tracking-wider uppercase text-[#8B7355]">
                      {lang === 'am' ? 'የእርስዎ ቦታ' : 'My Workspace'}
                    </p>
                    <div className="space-y-1">
                      <Link href="/housekeeping/dashboard" className="flex items-center justify-between px-4 py-2 rounded-xl text-xs font-semibold text-[#6B5E55] hover:bg-[#EAE4DC] hover:text-[#183B36] transition">
                        <span className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-amber-500" />
                          <span>{lang === 'am' ? 'የጽዳት ዳሽቦርድ' : 'Housekeeping Dashboard'}</span>
                        </span>
                        <span className="text-[10px] text-[#A05C3B] font-mono">/housekeeping</span>
                      </Link>
                    </div>
                  </div>
                );
              }

              // Other roles — no workspace section
              return null;
            })()}
          </nav>
        </div>

        {/* Bottom actions */}
        <div className="p-4 border-t border-[#E5DDD5] space-y-3">
          {/* Language Toggle */}
          <div className="flex items-center bg-[#EDE8DF] border border-[#E5DDD5] rounded-full p-1 text-xs font-semibold shadow-xs">
            <div className="pl-2 pr-1 text-[#8B7355]">
              <Globe className="h-3.5 w-3.5" />
            </div>
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`flex-1 py-1 rounded-full transition-all text-center text-[11px] ${
                lang === 'en'
                  ? 'bg-white text-[#183B36] font-bold shadow-xs'
                  : 'text-[#8B7355] hover:text-[#183B36]'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setLanguage('am')}
              className={`flex-1 py-1 rounded-full transition-all text-center text-[11px] ${
                lang === 'am'
                  ? 'bg-white text-[#183B36] font-bold shadow-xs'
                  : 'text-[#8B7355] hover:text-[#183B36]'
              }`}
            >
              አማርኛ
            </button>
          </div>

          {/* Logout */}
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
      </aside>

      {/* Main Container */}
      <main className="flex-1 flex flex-col overflow-y-auto bg-[#EDE8DF]">
        <header className="h-16 bg-[#F7F4EE] border-b border-[#E5DDD5] flex items-center justify-between px-6 sm:px-8 shrink-0">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#D4AF37]" />
            <h2 className="text-sm font-serif font-bold text-[#183B36]">
              {lang === 'am' ? 'የሆቴል አስተዳደር መቆጣጠሪያ' : 'Hotel Management Control Panel'}
            </h2>
          </div>

          {/* Interactive Role Switcher to swap between role dashboards & Notifications */}
          <div className="flex items-center gap-3">
            <NotificationDropdown />
            <RoleSwitcherDropdown />

            <div className="hidden sm:flex text-xs bg-[#EDE8DF] border border-[#D5C9BC] px-3 py-1 rounded-full text-[#8B6914] font-semibold items-center gap-1.5 shadow-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>{lang === 'am' ? 'ኦንላይን' : 'Online'}</span>
            </div>
          </div>
        </header>

        <div className="p-6 sm:p-8 flex-1">{children}</div>
      </main>

      {/* Edit Profile & Photo Modal */}
      <EditProfileModal
        isOpen={showProfileModal}
        onClose={() => setShowProfileModal(false)}
      />
    </div>
  );
}
