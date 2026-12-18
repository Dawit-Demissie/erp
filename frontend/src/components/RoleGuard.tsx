'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShieldAlert, ArrowLeft, Lock, Sparkles, ExternalLink, RefreshCw } from 'lucide-react';
import { useAuth, UserRole, ROLE_LABELS, ROLE_DASHBOARD_ROUTES, getRoleDashboardRedirect } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';

interface RoleGuardProps {
  allowedRoles: UserRole[];
  children: React.ReactNode;
  pageName?: { en: string; am: string };
}

export default function RoleGuard({ allowedRoles, children, pageName }: RoleGuardProps) {
  const router = useRouter();
  const { role, switchRole, getDashboardRoute } = useAuth();
  const { lang } = useLanguage();

  const normalizeRole = (r?: string): string => {
    if (!r) return '';
    const clean = r.toLowerCase().trim();
    if (clean.includes('restaurant')) return 'restaurant';
    if (clean.includes('kitchen') || clean.includes('chef') || clean.includes('kds')) return 'kitchen';
    if (clean.includes('waiter') || clean.includes('server')) return 'waiter';
    if (clean.includes('hr')) return 'hr';
    if (clean.includes('housekeep')) return 'housekeeping';
    if (clean.includes('account') || clean.includes('finance')) return 'accountant';
    if (clean.includes('reception')) return 'receptionist';
    if (clean.includes('security')) return 'security';
    if (clean.includes('guest')) return 'guest';
    if (clean.includes('admin')) return 'admin';
    if (clean.includes('manager')) return 'manager';
    return clean;
  };

  const normUser = normalizeRole(role);
  // Universal Executive Access: Hotel Managers and Admins have full access across the hotel dashboard
  const isExecutive = normUser === 'admin' || normUser === 'manager';

  const isAllowed =
    isExecutive ||
    allowedRoles.some((r) => r === role || normalizeRole(r) === normUser);

  if (isAllowed) {
    return <>{children}</>;
  }

  const currentRoleInfo = ROLE_LABELS[role] || ROLE_LABELS['Hotel Manager'];

  const handleSwitchAndNavigate = (targetRole: UserRole) => {
    switchRole(targetRole);
    const targetRoute = ROLE_DASHBOARD_ROUTES[targetRole] || '/dashboard';
    router.push(targetRoute);
  };

  const handleSwitchStay = (targetRole: UserRole) => {
    switchRole(targetRole);
  };

  return (
    <div className="max-w-2xl mx-auto py-12 px-4 sm:px-6">
      <div className="bg-white rounded-3xl p-8 sm:p-10 border border-rose-200 shadow-xl text-center space-y-6">
        <div className="w-16 h-16 rounded-full bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center mx-auto shadow-inner">
          <ShieldAlert className="w-8 h-8 stroke-[2.2]" />
        </div>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
            <Lock className="w-3 h-3" />
            {lang === 'am' ? 'የደህንነት ፈቃድ ያስፈልጋል' : 'Role-Based Access Restricted'}
          </div>

          <h2 className="text-2xl font-serif font-bold text-[#1A1512]">
            {lang === 'am'
              ? `${pageName?.am || 'ይህ ገጽ'} ለእርስዎ የሥራ ድርሻ አልተፈቀደም`
              : `Access to ${pageName?.en || 'this section'} is restricted`}
          </h2>

          <p className="text-xs sm:text-sm text-[#6B5E55] max-w-md mx-auto leading-relaxed">
            {lang === 'am'
              ? `አሁን የገቡበት የሥራ ድርሻ "${currentRoleInfo.am}" ነው። ይህንን ክፍል ለመክፈት ከሚከተሉት አንዱ የሥራ ፈቃድ ሊኖርዎት ይገባል:`
              : `You are currently active as "${currentRoleInfo.en}". Access to this module is restricted to the following authorized roles:`}
          </p>
        </div>

        {/* Required Roles Badges */}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          {allowedRoles.map((r) => {
            const info = ROLE_LABELS[r] || { am: r, en: r, badgeColor: 'bg-gray-100 text-gray-800 border-gray-300' };
            return (
              <span
                key={r}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border shadow-xs ${info.badgeColor}`}
              >
                ✓ {lang === 'am' ? info.am : info.en}
              </span>
            );
          })}
        </div>

        {/* Direct Role Switcher & Dedicated Dashboard Jump */}
        <div className="p-5 bg-[#FDFBF7] rounded-2xl border border-[#EFECE6] text-left space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#183B36]">
              <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>{lang === 'am' ? 'ወደ ሚመለከተው ዳሽቦርድ ይቀይሩ' : 'Switch & Open Dedicated Dashboard'}</span>
            </div>
            <span className="text-[10px] text-[#8B7355] font-medium">
              {lang === 'am' ? 'የራሳቸው የተለየ የስራ ገጽ አላቸው' : 'Each role has their own workspace'}
            </span>
          </div>
          <p className="text-[11px] text-[#6B5E55]">
            {lang === 'am'
              ? 'ከታች አንዱን በመጫን የሥራ ድርሻዎን ቀይረው በቀጥታ ወደ ሚመለከተው ዳሽቦርድ ይግቡ:'
              : 'Click any role below to switch your persona and directly open that role\'s dedicated dashboard:'}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            {allowedRoles.map((r) => {
              const info = ROLE_LABELS[r] || { am: r, en: r, defaultRoute: '/dashboard' };
              const targetRoute = ROLE_DASHBOARD_ROUTES[r] || info.defaultRoute || '/dashboard';
              return (
                <button
                  key={r}
                  onClick={() => handleSwitchAndNavigate(r)}
                  className="w-full flex items-center justify-between p-2.5 bg-white hover:bg-[#183B36] text-[#183B36] hover:text-[#D4AF37] border border-[#D5C9BC] hover:border-[#183B36] rounded-xl text-xs font-bold transition shadow-xs group cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#D4AF37] group-hover:scale-125 transition" />
                    <span>{lang === 'am' ? info.am : info.en}</span>
                  </div>
                  <div className="flex items-center gap-1 text-[10px] text-[#8B7355] group-hover:text-emerald-200">
                    <span>{targetRoute}</span>
                    <ExternalLink className="w-3 h-3" />
                  </div>
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-[#EFECE6] flex items-center justify-between text-[11px] text-[#8B7355]">
            <span>{lang === 'am' ? 'በዚህ ገጽ ላይ ብቻ ለመሞከር:' : 'Or stay on this page with new role:'}</span>
            <div className="flex flex-wrap gap-1.5">
              {allowedRoles.map((r) => (
                <button
                  key={r}
                  onClick={() => handleSwitchStay(r)}
                  className="px-2 py-0.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-[10px] font-semibold transition"
                >
                  {ROLE_LABELS[r]?.en || r}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Return Button */}
        <div className="pt-2 flex items-center justify-center gap-3">
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#183B36] hover:bg-[#122e2a] text-white font-bold rounded-xl text-xs shadow-md transition"
          >
            <ArrowLeft className="w-4 h-4 text-[#D4AF37]" />
            {lang === 'am' ? 'ወደ ሆቴል ማናጀር ዳሽቦርድ' : 'Hotel Manager Dashboard'}
          </Link>
        </div>
      </div>
    </div>
  );
}
