'use client';

import React, { useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Shield, ChevronDown, Check, Sparkles, ExternalLink } from 'lucide-react';
import { useAuth, UserRole, ROLE_LABELS, ROLE_DASHBOARD_ROUTES, ALL_AVAILABLE_ROLES } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';

interface RoleSwitcherDropdownProps {
  className?: string;
  showAllRoles?: boolean;
}

export default function RoleSwitcherDropdown({ className = '', showAllRoles = true }: RoleSwitcherDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const { role, switchRole } = useAuth();
  const { lang } = useLanguage();

  const currentRoleInfo = ROLE_LABELS[role] || ROLE_LABELS['Hotel Manager'];

  const rolesToDisplay: UserRole[] = showAllRoles
    ? (ALL_AVAILABLE_ROLES as UserRole[])
    : ['Hotel Manager', 'Receptionist', 'Housekeeping', 'Accountant'];

  const handleSelectRole = (targetRole: UserRole) => {
    switchRole(targetRole);
    setIsOpen(false);
    const targetRoute = ROLE_DASHBOARD_ROUTES[targetRole] || '/dashboard';
    if (pathname !== targetRoute) {
      router.push(targetRoute);
    }
  };

  return (
    <div className={`relative ${className}`}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-bold transition shadow-xs cursor-pointer ${currentRoleInfo.badgeColor} hover:scale-102 active:scale-98`}
        title={lang === 'am' ? 'የሥራ ድርሻዎን ይቀይሩ' : 'Switch Active Role / Dashboard'}
      >
        <Shield className="w-3.5 h-3.5" />
        <span>{lang === 'am' ? currentRoleInfo.am : currentRoleInfo.en}</span>
        <ChevronDown className={`w-3 h-3 opacity-70 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute right-0 mt-2 w-72 sm:w-80 bg-white rounded-2xl shadow-2xl border border-[#E5DDD5] p-2 z-50 space-y-1 animate-in fade-in zoom-in-95 duration-100">
            {/* Dropdown Header */}
            <div className="px-3 py-2 border-b border-[#EFECE6] flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-[#183B36] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>{lang === 'am' ? 'የሥራ ድርሻ መቀየሪያ' : 'Role Dashboard Switcher'}</span>
                </p>
                <p className="text-[10px] text-[#8B7355]">
                  {lang === 'am' ? 'እያንዳንዱ ክፍል የራሱ የተለየ ዳሽቦርድ አለው' : 'Each role has their dedicated dashboard'}
                </p>
              </div>
            </div>

            {/* Role List */}
            <div className="max-h-80 overflow-y-auto space-y-1 p-0.5">
              {rolesToDisplay.map((r) => {
                const isCurrent = r === role;
                const info = ROLE_LABELS[r] || { am: r, en: r, badgeColor: 'bg-gray-100 text-gray-800 border-gray-300', description: '', defaultRoute: '/dashboard' };
                const route = ROLE_DASHBOARD_ROUTES[r] || info.defaultRoute || '/dashboard';

                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => handleSelectRole(r)}
                    className={`w-full flex items-start gap-2.5 p-2 rounded-xl text-left transition group cursor-pointer ${
                      isCurrent
                        ? 'bg-[#183B36]/10 text-[#183B36] font-semibold'
                        : 'hover:bg-[#FDFBF7] text-[#6B5E55]'
                    }`}
                  >
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 mt-0.5 ${info.badgeColor}`}
                    >
                      {lang === 'am' ? info.am : info.en}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-[#8B7355] truncate group-hover:text-[#183B36]">
                          {info.description}
                        </span>
                      </div>
                      <span className="text-[9px] text-[#A05C3B] font-mono block">
                        {route}
                      </span>
                    </div>
                    {isCurrent ? (
                      <Check className="w-4 h-4 text-[#183B36] shrink-0 mt-0.5" />
                    ) : (
                      <ExternalLink className="w-3 h-3 text-[#B0A695] group-hover:text-[#183B36] shrink-0 mt-1 opacity-0 group-hover:opacity-100 transition" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
