'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';

export type UserRole =
  | 'Super Admin'
  | 'Admin'
  | 'Hotel Manager'
  | 'Manager'
  | 'Receptionist'
  | 'Accountant'
  | 'Housekeeping'
  | 'Housekeeper'
  | 'Restaurant Manager'
  | 'Restaurant'
  | 'Kitchen'
  | 'Waiter'
  | 'HR Manager'
  | 'HR'
  | 'Security'
  | 'Guest';

export interface AuthUser {
  user_id?: number;
  full_name: string;
  email: string;
  role: UserRole;
  phone_number?: string;
  avatar_url?: string;
  department?: string;
  bio?: string;
}

export const ROLE_DASHBOARD_ROUTES: Record<string, string> = {
  'Super Admin': '/admin/dashboard',
  'Admin': '/admin/dashboard',
  'Hotel Manager': '/dashboard',
  'Manager': '/dashboard',
  'Receptionist': '/receptionist/dashboard',
  'Accountant': '/accountant/dashboard',
  'Housekeeping': '/housekeeping/dashboard',
  'Housekeeper': '/housekeeping/dashboard',
  'Restaurant Manager': '/restaurant/dashboard',
  'Restaurant': '/restaurant/dashboard',
  'Kitchen': '/kitchen/kds',
  'Waiter': '/waiter',
  'HR Manager': '/hr/dashboard',
  'HR': '/hr/dashboard',
  'Security': '/security/dashboard',
  'Guest': '/guest/dashboard',
};

export const getRoleDashboardRedirect = (role?: string): string => {
  if (!role) return '/dashboard';
  const clean = role.trim();
  return ROLE_DASHBOARD_ROUTES[clean] || '/dashboard';
};

export const ROLE_PERMISSIONS: Record<string, string[]> = {
  'Super Admin': ['/dashboard', '/admin/dashboard', '/dashboard/rooms', '/dashboard/reservations', '/dashboard/pos', '/dashboard/attendance', '/dashboard/reports'],
  'Admin': ['/dashboard', '/admin/dashboard', '/dashboard/rooms', '/dashboard/reservations', '/dashboard/pos', '/dashboard/attendance', '/dashboard/reports'],
  'Hotel Manager': ['/dashboard', '/dashboard/rooms', '/dashboard/reservations', '/dashboard/pos', '/dashboard/attendance', '/dashboard/reports'],
  'Manager': ['/dashboard', '/dashboard/rooms', '/dashboard/reservations', '/dashboard/pos', '/dashboard/attendance', '/dashboard/reports'],
  'Receptionist': ['/dashboard', '/receptionist/dashboard', '/dashboard/rooms', '/dashboard/reservations', '/dashboard/pos', '/dashboard/attendance'],
  'Accountant': ['/dashboard', '/accountant/dashboard', '/dashboard/attendance', '/dashboard/reports', '/dashboard/pos'],
  'Housekeeping': ['/dashboard', '/housekeeping/dashboard', '/dashboard/rooms'],
  'Housekeeper': ['/dashboard', '/housekeeping/dashboard', '/dashboard/rooms'],
  'Restaurant Manager': ['/restaurant/dashboard', '/dashboard/pos', '/dashboard/reports', '/kitchen/kds', '/waiter'],
  'Restaurant': ['/restaurant/dashboard', '/dashboard/pos', '/dashboard/reports', '/kitchen/kds', '/waiter'],
  'Kitchen': ['/kitchen/kds'],
  'Waiter': ['/waiter', '/kitchen/kds'],
  'HR Manager': ['/dashboard', '/hr/dashboard', '/dashboard/attendance', '/dashboard/reports'],
  'HR': ['/dashboard', '/hr/dashboard', '/dashboard/attendance', '/dashboard/reports'],
  'Security': ['/dashboard', '/security/dashboard', '/dashboard/attendance'],
  'Guest': ['/guest/dashboard'],
};

export const ROLE_LABELS: Record<string, { en: string; am: string; badgeColor: string; description: string; defaultRoute: string }> = {
  'Super Admin': {
    en: 'Super Admin',
    am: 'ዋና ሲስተም አድሚን',
    badgeColor: 'bg-purple-100 text-purple-800 border-purple-300',
    description: 'System root control, user roles, database health & audit logs',
    defaultRoute: '/admin/dashboard',
  },
  'Admin': {
    en: 'Super Admin',
    am: 'ሲስተም አድሚን',
    badgeColor: 'bg-purple-100 text-purple-800 border-purple-300',
    description: 'System control, user roles & audit logs',
    defaultRoute: '/admin/dashboard',
  },
  'Hotel Manager': {
    en: 'Hotel Manager',
    am: 'ሆቴል ማናጀር',
    badgeColor: 'bg-[#D4AF37]/20 text-[#8B6914] border-[#D4AF37]/40',
    description: 'Executive overview, room pricing, occupancy & financials',
    defaultRoute: '/dashboard',
  },
  'Manager': {
    en: 'Hotel Manager',
    am: 'ሆቴል ማናጀር',
    badgeColor: 'bg-[#D4AF37]/20 text-[#8B6914] border-[#D4AF37]/40',
    description: 'Executive operations & revenue',
    defaultRoute: '/dashboard',
  },
  'Receptionist': {
    en: 'Receptionist / Front Desk',
    am: 'የፊት ጠረጴዛ አስተናጋጅ',
    badgeColor: 'bg-blue-100 text-blue-800 border-blue-300',
    description: 'Guest check-in/out, KYC verification & room stays',
    defaultRoute: '/receptionist/dashboard',
  },
  'Accountant': {
    en: 'Accountant & Finance',
    am: 'የሂሳብ ባለሙያ',
    badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    description: 'Financial reports, payments & cash shortages ledger',
    defaultRoute: '/accountant/dashboard',
  },
  'Housekeeping': {
    en: 'Housekeeping Supervisor',
    am: 'የጽዳት ተቆጣጣሪ',
    badgeColor: 'bg-amber-100 text-amber-800 border-amber-300',
    description: 'Room cleaning inspection, linen stock & maintenance',
    defaultRoute: '/housekeeping/dashboard',
  },
  'Housekeeper': {
    en: 'Housekeeping Staff',
    am: 'የጽዳት ሰራተኛ',
    badgeColor: 'bg-amber-100 text-amber-800 border-amber-300',
    description: 'Room cleaning status & schedules',
    defaultRoute: '/housekeeping/dashboard',
  },
  'Restaurant Manager': {
    en: 'Restaurant & Bar Manager',
    am: 'ሬስቶራንት እና ባር ማናጀር',
    badgeColor: 'bg-orange-100 text-orange-800 border-orange-300',
    description: 'Food & drinks menu, kitchen orders & POS revenue',
    defaultRoute: '/restaurant/dashboard',
  },
  'Restaurant': {
    en: 'Restaurant Staff',
    am: 'የምግብ ቤት ሰራተኛ',
    badgeColor: 'bg-orange-100 text-orange-800 border-orange-300',
    description: 'POS orders & dining',
    defaultRoute: '/restaurant/dashboard',
  },
  'Kitchen': {
    en: 'Kitchen (KDS)',
    am: 'ወጥ ቤት (KDS)',
    badgeColor: 'bg-rose-100 text-rose-800 border-rose-300',
    description: 'Kitchen Display System, live order queue & dish preparation',
    defaultRoute: '/kitchen/kds',
  },
  'Waiter': {
    en: 'Waiter (POS)',
    am: 'አስተናጋጅ (Waiter)',
    badgeColor: 'bg-cyan-100 text-cyan-800 border-cyan-300',
    description: 'Table orders, dine-in POS, waiter shift & live order tracker',
    defaultRoute: '/waiter',
  },
  'HR Manager': {
    en: 'HR & Recruitment Manager',
    am: 'የሰው ኃይል እና ቅጥር ማናጀር',
    badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-300',
    description: 'Staff attendance, recruitment jobs & applicant tracking',
    defaultRoute: '/hr/dashboard',
  },
  'HR': {
    en: 'HR Specialist',
    am: 'የሰው ኃይል ባለሙያ',
    badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-300',
    description: 'Staff attendance & jobs',
    defaultRoute: '/hr/dashboard',
  },
  'Security': {
    en: 'Security Officer',
    am: 'የደህንነት ኦፊሰር',
    badgeColor: 'bg-slate-100 text-slate-800 border-slate-300',
    description: 'Hotel entry log, CCTV monitoring & incident records',
    defaultRoute: '/security/dashboard',
  },
  'Guest': {
    en: 'Hotel Guest',
    am: 'የሆቴሉ እንግዳ',
    badgeColor: 'bg-teal-100 text-teal-800 border-teal-300',
    description: 'Personal room stay, in-room service & dining orders',
    defaultRoute: '/guest/dashboard',
  },
};

interface AuthContextType {
  user: AuthUser | null;
  role: UserRole;
  login: (userData: AuthUser) => void;
  logout: () => void;
  switchRole: (newRole: UserRole) => void;
  updateProfile: (updatedFields: Partial<AuthUser>) => void;
  hasAccess: (path: string) => boolean;
  getDashboardRoute: () => string;
}

export const ROLE_PERSONAS: Record<string, { full_name: string; email: string; phone_number: string; avatar_url: string; department: string; bio: string }> = {
  'Hotel Manager': {
    full_name: 'Dawit Demissie (General Manager)',
    email: 'manager@goldenhotel.com',
    phone_number: '+251 911 200 101',
    avatar_url: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=256&q=80',
    department: 'Executive Management',
    bio: 'Executive hotel operations, yield management, and guest satisfaction.',
  },
  'Manager': {
    full_name: 'Dawit Demissie (General Manager)',
    email: 'manager@goldenhotel.com',
    phone_number: '+251 911 200 101',
    avatar_url: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=256&q=80',
    department: 'Executive Management',
    bio: 'Executive hotel operations, yield management, and guest satisfaction.',
  },
  'Receptionist': {
    full_name: 'Bethelhem Tadesse (Front Desk)',
    email: 'reception@goldenhotel.com',
    phone_number: '+251 912 300 202',
    avatar_url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=256&q=80',
    department: 'Front Desk & Concierge',
    bio: 'Guest check-ins, reservations management, KYC verifications, and room assignments.',
  },
  'Housekeeping': {
    full_name: 'Tigist Alemu (Executive Housekeeper)',
    email: 'housekeeping@goldenhotel.com',
    phone_number: '+251 913 400 303',
    avatar_url: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=256&q=80',
    department: 'Housekeeping & Facilities',
    bio: 'Room cleanliness inspection, turnovers, linen supply, and hygiene quality control.',
  },
  'Housekeeper': {
    full_name: 'Tigist Alemu (Executive Housekeeper)',
    email: 'housekeeping@goldenhotel.com',
    phone_number: '+251 913 400 303',
    avatar_url: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=256&q=80',
    department: 'Housekeeping & Facilities',
    bio: 'Room cleanliness inspection, turnovers, linen supply, and hygiene quality control.',
  },
  'Accountant': {
    full_name: 'Yonas Haile (Head Accountant)',
    email: 'accounts@goldenhotel.com',
    phone_number: '+251 914 500 404',
    avatar_url: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=256&q=80',
    department: 'Finance & Accounting',
    bio: 'Ledger reconciliation, cash shortage audits, daily revenue reports, and fiscal tracking.',
  },
  'Restaurant Manager': {
    full_name: 'Kassahun Bekele (F&B Director)',
    email: 'restaurant@goldenhotel.com',
    phone_number: '+251 915 600 505',
    avatar_url: 'https://images.unsplash.com/photo-1577219491135-ce391730fb2c?auto=format&fit=crop&w=256&q=80',
    department: 'Food & Beverage',
    bio: 'Restaurant dining room service, bar inventory, kitchen operations, and POS revenue.',
  },
  'Restaurant': {
    full_name: 'Kassahun Bekele (F&B Director)',
    email: 'restaurant@goldenhotel.com',
    phone_number: '+251 915 600 505',
    avatar_url: 'https://images.unsplash.com/photo-1577219491135-ce391730fb2c?auto=format&fit=crop&w=256&q=80',
    department: 'Food & Beverage',
    bio: 'Restaurant dining room service, bar inventory, kitchen operations, and POS revenue.',
  },
  'Kitchen': {
    full_name: 'Chef Alemayehu Tadesse (Head Chef)',
    email: 'kitchen@goldenhotel.com',
    phone_number: '+251 915 600 506',
    avatar_url: 'https://images.unsplash.com/photo-1577219491135-ce391730fb2c?auto=format&fit=crop&w=256&q=80',
    department: 'Kitchen & Culinary',
    bio: 'Kitchen Display System (KDS) order preparation, station coordination, and dish readiness.',
  },
  'Waiter': {
    full_name: 'Abebe Bikila (Senior Waiter)',
    email: 'waiter@goldenhotel.com',
    phone_number: '+251 915 600 507',
    avatar_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&q=80',
    department: 'Food & Beverage Service',
    bio: 'Dine-in table service, POS order taking, shift cash float, and live order tracking.',
  },
  'HR Manager': {
    full_name: 'Selamawit Kebede (HR Director)',
    email: 'hr@goldenhotel.com',
    phone_number: '+251 916 700 606',
    avatar_url: 'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?auto=format&fit=crop&w=256&q=80',
    department: 'Human Resources',
    bio: 'Staff attendance management, shift schedules, recruitment vacancies, and employee care.',
  },
  'HR': {
    full_name: 'Selamawit Kebede (HR Director)',
    email: 'hr@goldenhotel.com',
    phone_number: '+251 916 700 606',
    avatar_url: 'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?auto=format&fit=crop&w=256&q=80',
    department: 'Human Resources',
    bio: 'Staff attendance management, shift schedules, recruitment vacancies, and employee care.',
  },
  'Security': {
    full_name: 'Solomon Worku (Chief Security)',
    email: 'security@goldenhotel.com',
    phone_number: '+251 917 800 707',
    avatar_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&q=80',
    department: 'Security & Safety',
    bio: 'Premises protection, CCTV monitoring, guest safety, and incident report control.',
  },
  'Super Admin': {
    full_name: 'Alex Vance (System Admin)',
    email: 'admin@goldenhotel.com',
    phone_number: '+251 918 900 808',
    avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80',
    department: 'IT & System Security',
    bio: 'System root control, user roles, database health, audit logs, and infrastructure.',
  },
  'Admin': {
    full_name: 'Alex Vance (System Admin)',
    email: 'admin@goldenhotel.com',
    phone_number: '+251 918 900 808',
    avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80',
    department: 'IT & System Security',
    bio: 'System root control, user roles, database health, audit logs, and infrastructure.',
  },
  'Guest': {
    full_name: 'Abebe Bikila (VIP Resident)',
    email: 'guest@goldenhotel.com',
    phone_number: '+251 919 000 909',
    avatar_url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=256&q=80',
    department: 'Guest Stay',
    bio: 'Valued hotel resident experiencing luxury hospitality and in-room amenities.',
  },
};

export const ALL_AVAILABLE_ROLES: UserRole[] = [
  'Hotel Manager',
  'Receptionist',
  'Housekeeping',
  'Accountant',
  'Restaurant Manager',
  'Kitchen',
  'Waiter',
  'HR Manager',
  'Security',
  'Super Admin',
];

const DEFAULT_USER: AuthUser = {
  user_id: 1,
  full_name: 'Dawit Demissie (General Manager)',
  email: 'manager@goldenhotel.com',
  role: 'Hotel Manager',
  phone_number: '+251 911 200 101',
  avatar_url: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=256&q=80',
  department: 'Executive Management',
  bio: 'Executive hotel operations, yield management, and guest satisfaction.',
};

const AuthContext = createContext<AuthContextType>({
  user: DEFAULT_USER,
  role: 'Hotel Manager',
  login: () => {},
  logout: () => {},
  switchRole: () => {},
  updateProfile: () => {},
  hasAccess: () => true,
  getDashboardRoute: () => '/dashboard',
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<AuthUser | null>(DEFAULT_USER);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('user');
        let parsed: Partial<AuthUser> | null = null;
        if (stored) {
          try {
            parsed = JSON.parse(stored);
          } catch {}
        }

        // Custom profiles saved per-role
        let customProfiles: Record<string, Partial<AuthUser>> = {};
        try {
          customProfiles = JSON.parse(localStorage.getItem('golden_hotel_custom_profiles') || '{}');
        } catch {}

        // Global user profile fallback
        let globalProfile: Partial<AuthUser> = {};
        try {
          globalProfile = JSON.parse(localStorage.getItem('golden_hotel_user_profile') || '{}');
        } catch {}

        const targetRole: UserRole = (parsed?.role || globalProfile.role || DEFAULT_USER.role) as UserRole;
        const roleCustom = customProfiles[targetRole] || {};
        const persona = ROLE_PERSONAS[targetRole] || ROLE_PERSONAS['Hotel Manager'];

        // Determine dedicated avatar cache
        let dedicatedAvatar: string | null = null;
        try {
          dedicatedAvatar =
            localStorage.getItem(`golden_hotel_avatar_${targetRole}`) ||
            localStorage.getItem('golden_hotel_active_avatar') ||
            roleCustom.avatar_url ||
            globalProfile.avatar_url ||
            null;
        } catch {}

        // Effective full name (prioritize user custom edits over mock persona)
        const effectiveFullName =
          roleCustom.full_name ||
          globalProfile.full_name ||
          parsed?.full_name ||
          persona.full_name;

        // Effective avatar
        const effectiveAvatar =
          dedicatedAvatar ||
          parsed?.avatar_url ||
          roleCustom.avatar_url ||
          globalProfile.avatar_url ||
          persona.avatar_url;

        const hydratedUser: AuthUser = {
          user_id: parsed?.user_id || DEFAULT_USER.user_id,
          role: targetRole,
          full_name: effectiveFullName,
          avatar_url: effectiveAvatar,
          email: roleCustom.email || globalProfile.email || parsed?.email || persona.email,
          phone_number: roleCustom.phone_number || globalProfile.phone_number || parsed?.phone_number || persona.phone_number,
          department: roleCustom.department || globalProfile.department || parsed?.department || persona.department,
          bio: roleCustom.bio || globalProfile.bio || parsed?.bio || persona.bio,
        };

        setUser(hydratedUser);
        try {
          localStorage.setItem('user', JSON.stringify(hydratedUser));
        } catch {}
      } catch {
        setUser(DEFAULT_USER);
      }
    }
  }, []);

  const login = (userData: AuthUser) => {
    let effectiveUser: AuthUser = { ...userData };
    if (typeof window !== 'undefined') {
      try {
        const customProfiles = JSON.parse(localStorage.getItem('golden_hotel_custom_profiles') || '{}');
        const roleCustom = customProfiles[userData.role];
        const dedicatedAvatar =
          localStorage.getItem(`golden_hotel_avatar_${userData.role}`) ||
          localStorage.getItem('golden_hotel_active_avatar');

        if (roleCustom?.full_name) {
          effectiveUser.full_name = roleCustom.full_name;
        }
        if (roleCustom?.avatar_url || dedicatedAvatar) {
          effectiveUser.avatar_url = roleCustom?.avatar_url || dedicatedAvatar || effectiveUser.avatar_url;
        }
      } catch {}
    }

    setUser(effectiveUser);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('user', JSON.stringify(effectiveUser));
        localStorage.setItem('golden_hotel_authenticated', 'true');
      } catch {}
    }
  };

  const logout = () => {
    setUser(null);
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem('user');
        localStorage.removeItem('golden_hotel_authenticated');
      } catch {}
    }
  };

  const switchRole = (newRole: UserRole) => {
    let customProfile: Partial<AuthUser> | null = null;
    let customAvatar: string | null = null;
    let globalProfile: Partial<AuthUser> | null = null;
    if (typeof window !== 'undefined') {
      try {
        const storedCustom = JSON.parse(localStorage.getItem('golden_hotel_custom_profiles') || '{}');
        if (storedCustom[newRole]) {
          customProfile = storedCustom[newRole];
        }
        customAvatar =
          localStorage.getItem(`golden_hotel_avatar_${newRole}`) ||
          localStorage.getItem('golden_hotel_active_avatar');
        globalProfile = JSON.parse(localStorage.getItem('golden_hotel_user_profile') || '{}');
      } catch {
        // ignore
      }
    }

    const persona = ROLE_PERSONAS[newRole] || {
      full_name: `${newRole} Staff`,
      email: `${newRole.toLowerCase().replace(/\s+/g, '')}@goldenhotel.com`,
      phone_number: '+251 911 000 000',
      avatar_url: '',
      department: newRole,
      bio: '',
    };

    const updated: AuthUser = {
      ...(user || DEFAULT_USER),
      role: newRole,
      full_name: customProfile?.full_name || globalProfile?.full_name || persona.full_name,
      email: customProfile?.email || globalProfile?.email || persona.email,
      phone_number: customProfile?.phone_number || globalProfile?.phone_number || persona.phone_number,
      avatar_url: customProfile?.avatar_url || customAvatar || globalProfile?.avatar_url || persona.avatar_url,
      department: customProfile?.department || globalProfile?.department || persona.department,
      bio: customProfile?.bio || globalProfile?.bio || persona.bio,
    };

    setUser(updated);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('user', JSON.stringify(updated));
        localStorage.setItem('golden_hotel_authenticated', 'true');
      } catch {}
    }
  };

  const updateProfile = (updatedFields: Partial<AuthUser>) => {
    const currentUser = user || DEFAULT_USER;
    const updated: AuthUser = {
      ...currentUser,
      ...updatedFields,
    };
    setUser(updated);

    if (typeof window !== 'undefined') {
      // 1. Save user object safely (with quota overflow fallback)
      try {
        localStorage.setItem('user', JSON.stringify(updated));
      } catch (err) {
        console.warn('Failed to save full user in localStorage, retrying without large data URL:', err);
        try {
          const safeUser = {
            ...updated,
            avatar_url: updated.avatar_url?.startsWith('data:') && updated.avatar_url.length > 50000 ? '' : updated.avatar_url,
          };
          localStorage.setItem('user', JSON.stringify(safeUser));
        } catch {}
      }

      // 2. Save in custom profiles map
      try {
        const storedCustom = JSON.parse(localStorage.getItem('golden_hotel_custom_profiles') || '{}');
        storedCustom[updated.role] = {
          full_name: updated.full_name,
          email: updated.email,
          phone_number: updated.phone_number,
          avatar_url: updated.avatar_url,
          department: updated.department,
          bio: updated.bio,
        };
        localStorage.setItem('golden_hotel_custom_profiles', JSON.stringify(storedCustom));
      } catch (e) {
        console.warn('Failed to save custom profile:', e);
      }

      // 3. Save global user profile fallback (independent of role)
      try {
        const globalProfile = {
          full_name: updated.full_name,
          email: updated.email,
          phone_number: updated.phone_number,
          avatar_url: updated.avatar_url,
          department: updated.department,
          bio: updated.bio,
          role: updated.role,
        };
        localStorage.setItem('golden_hotel_user_profile', JSON.stringify(globalProfile));
      } catch (e) {}

      // 4. Dedicated avatar storage for maximum resilience across refresh
      if (updated.avatar_url) {
        try {
          localStorage.setItem(`golden_hotel_avatar_${updated.role}`, updated.avatar_url);
          localStorage.setItem('golden_hotel_active_avatar', updated.avatar_url);
        } catch (e) {
          console.warn('Failed to save dedicated avatar cache:', e);
        }
      }

      // 5. Broadcast to all open tabs and components
      try {
        window.dispatchEvent(new Event('golden_hotel_profile_updated'));
        window.dispatchEvent(new Event('storage'));
      } catch {}
    }
  };

  const hasAccess = (path: string): boolean => {
    const currentRole = user?.role || 'Hotel Manager';
    const allowed = ROLE_PERMISSIONS[currentRole] || ROLE_PERMISSIONS['Hotel Manager'] || [];
    return allowed.some((allowedPath) => path === allowedPath || path.startsWith(`${allowedPath}/`));
  };

  const getDashboardRoute = (): string => {
    return getRoleDashboardRedirect(user?.role);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role || 'Hotel Manager',
        login,
        logout,
        switchRole,
        updateProfile,
        hasAccess,
        getDashboardRoute,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
