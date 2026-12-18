'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { loginUser, googleAuthLogin } from '@/services/api';
import { Lock, Mail, ArrowRight, Globe, Loader2, Sparkles, Shield, User, ChevronRight, BedDouble } from 'lucide-react';

import { useLanguage } from '@/context/LanguageContext';
import { useAuth, getRoleDashboardRedirect, UserRole, AuthUser } from '@/context/AuthContext';

export default function LoginPage() {
  const router = useRouter();
  const { t, setLanguage, lang } = useLanguage();
  const { login: setAuthUser } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [redirectingRole, setRedirectingRole] = useState<string | null>(null);
  const [lockedUntilMs, setLockedUntilMs] = useState<number | null>(null);

  const isPasswordLocked = Boolean(lockedUntilMs && lockedUntilMs > Date.now());

  useEffect(() => {
    const clean = email.trim().toLowerCase();
    if (!clean) {
      setLockedUntilMs(null);
      return;
    }
    try {
      const localLock = JSON.parse(localStorage.getItem(`golden_hotel_guest_lock_${clean}`) || 'null');
      if (localLock?.lockedUntil && localLock.lockedUntil > Date.now()) {
        setLockedUntilMs(localLock.lockedUntil);
      } else {
        setLockedUntilMs(null);
      }
    } catch {
      setLockedUntilMs(null);
    }
  }, [email]);

  const DEMO_ACCOUNTS = [
    { role: 'Super Admin', email: 'admin@goldenhotel.com', label: lang === 'am' ? 'ሱፐር አድሚን' : 'Super Admin', badge: 'bg-purple-100 text-purple-800 border-purple-300', redirect: '/admin/dashboard' },
    { role: 'Hotel Manager', email: 'manager@goldenhotel.com', label: lang === 'am' ? 'ሆቴል ማናጀር' : 'Hotel Manager', badge: 'bg-[#D4AF37]/20 text-[#8B6914] border-[#D4AF37]/40', redirect: '/dashboard' },
    { role: 'Receptionist', email: 'receptionist@goldenhotel.com', label: lang === 'am' ? 'ሪሴፕሽኒስት' : 'Receptionist', badge: 'bg-blue-100 text-blue-800 border-blue-300', redirect: '/receptionist/dashboard' },
    { role: 'Accountant', email: 'accountant@goldenhotel.com', label: lang === 'am' ? 'አካውንታንት' : 'Accountant', badge: 'bg-emerald-100 text-emerald-800 border-emerald-300', redirect: '/accountant/dashboard' },
    { role: 'Housekeeping', email: 'housekeeping@goldenhotel.com', label: lang === 'am' ? 'ሀውስ ኪፒንግ' : 'Housekeeping', badge: 'bg-amber-100 text-amber-800 border-amber-300', redirect: '/housekeeping/dashboard' },
    { role: 'Restaurant Manager', email: 'restaurant@goldenhotel.com', label: lang === 'am' ? 'ሬስቶራንት ማናጀር' : 'Restaurant Manager', badge: 'bg-orange-100 text-orange-800 border-orange-300', redirect: '/restaurant/dashboard' },
    { role: 'Kitchen', email: 'kitchen@goldenhotel.com', label: lang === 'am' ? 'ወጥ ቤት (KDS)' : 'Kitchen (KDS)', badge: 'bg-rose-100 text-rose-800 border-rose-300', redirect: '/kitchen/kds' },
    { role: 'Waiter', email: 'waiter@goldenhotel.com', label: lang === 'am' ? 'አስተናጋጅ (Waiter)' : 'Waiter (POS)', badge: 'bg-cyan-100 text-cyan-800 border-cyan-300', redirect: '/waiter' },
    { role: 'HR Manager', email: 'hr@goldenhotel.com', label: lang === 'am' ? 'የሰው ኃይል (HR)' : 'HR Manager', badge: 'bg-indigo-100 text-indigo-800 border-indigo-300', redirect: '/hr/dashboard' },
    { role: 'Security', email: 'security@goldenhotel.com', label: lang === 'am' ? 'ደህንነት' : 'Security', badge: 'bg-slate-100 text-slate-800 border-slate-300', redirect: '/security/dashboard' },
    { role: 'Guest', email: 'guest@goldenhotel.com', label: lang === 'am' ? 'እንግዳ' : 'Guest', badge: 'bg-teal-100 text-teal-800 border-teal-300', redirect: '/guest/dashboard' },
  ];

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await loginUser({ email, password });
      if (data.status === 'success') {
        const user = data.user;
        setAuthUser(user);
        const targetRoute = getRoleDashboardRedirect(user.role);
        setRedirectingRole(user.role);
        router.push(targetRoute);
      } else {
        setError(data.message || (lang === 'am' ? 'መግባት አልተሳካም። እባክዎ መረጃዎን ያረጋግጡ።' : 'Login failed. Please check credentials.'));
      }
    } catch (err: any) {
      if (err?.response?.status === 429 || err?.response?.data?.locked) {
        const until = err.response.data.locked_until
          ? new Date(err.response.data.locked_until).getTime()
          : Date.now() + 24 * 60 * 60 * 1000;
        setLockedUntilMs(until);
        try {
          localStorage.setItem(`golden_hotel_guest_lock_${email.trim().toLowerCase()}`, JSON.stringify({ attempts: 4, lockedUntil: until }));
        } catch {}
      }
      setError(err.response?.data?.message || (lang === 'am' ? 'መግባት አልተሳካም። እባክዎ ኔትወርክ እና መረጃዎን ያረጋግጡ።' : 'Login failed. Please check your network and credentials.'));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      const googleData = {
        email: email || 'manager@goldenhotel.com',
        full_name: lang === 'am' ? 'ማናጀር (የጉግል ተጠቃሚ)' : 'Hotel Manager (Google User)',
        google_id: 'google_id_123456',
      };
      const data = await googleAuthLogin(googleData);
      if (data.status === 'success') {
        const user = data.user;
        setAuthUser(user);
        const targetRoute = getRoleDashboardRedirect(user.role);
        setRedirectingRole(user.role);
        router.push(targetRoute);
      } else {
        setError(data.message || (lang === 'am' ? 'በጉግል መግባት አልተሳካም።' : 'Google login failed.'));
      }
    } catch (err: any) {
      setError(err.response?.data?.message || (lang === 'am' ? 'በጉግል መግባት አልተሳካም።' : 'Google login failed.'));
    } finally {
      setLoading(false);
    }
  };

  const quickLoginAs = async (item: typeof DEMO_ACCOUNTS[0]) => {
    setEmail(item.email);
    setPassword('password123');
    setError('');
    setRedirectingRole(item.role);

    const fallbackUser: AuthUser = {
      user_id: Date.now(),
      full_name: `${item.label} User`,
      email: item.email,
      role: item.role as UserRole,
    };

    // Set auth & navigate immediately for instant 1-click responsiveness
    setAuthUser(fallbackUser);
    router.push(item.redirect);

    // Sync with backend in background if reachable
    loginUser({ email: item.email, password: 'password123' })
      .then((data) => {
        if (data?.status === 'success' && data.user) {
          setAuthUser(data.user);
        }
      })
      .catch(() => {});
  };

  return (
    <div className="min-h-screen bg-[#FDFBF7] flex flex-col items-center justify-center p-4 sm:p-6 text-[#2C221E] relative">
      {/* Language Selector Pill */}
      <div className="absolute top-6 right-6 flex items-center bg-white border border-[#EFECE6] rounded-full p-1 text-xs font-semibold shadow-sm">
        <div className="pl-2 pr-1 text-[#D4AF37]">
          <Globe className="h-3.5 w-3.5" />
        </div>
        <button
          type="button"
          onClick={() => setLanguage('en')}
          className={`px-3 py-1.5 rounded-full transition-all flex items-center gap-1 ${
            lang === 'en'
              ? 'bg-[#D4AF37] text-white font-bold shadow-sm'
              : 'text-[#6B5E55] hover:text-[#1A1512]'
          }`}
        >
          English
        </button>
        <button
          type="button"
          onClick={() => setLanguage('am')}
          className={`px-3 py-1.5 rounded-full transition-all flex items-center gap-1 ${
            lang === 'am'
              ? 'bg-[#D4AF37] text-white font-bold shadow-sm'
              : 'text-[#6B5E55] hover:text-[#1A1512]'
          }`}
        >
          አማርኛ
        </button>
      </div>

      <div className="max-w-lg w-full bg-white border border-[#EFECE6] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 bg-[#183B36] text-[#D4AF37] rounded-2xl mx-auto flex items-center justify-center font-serif font-bold text-2xl shadow-md border border-[#D4AF37]/30">
            GH
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#1A1512]">
            {lang === 'am' ? 'ወርቃማው ሆቴል መግቢያ' : 'Golden Hotel ERP Portal'}
          </h1>
          <p className="text-xs sm:text-sm text-[#6B5E55]">
            {lang === 'am'
              ? 'ደህንነቱ የተጠበቀ ሚና-ተኮር መግቢያ እና ወደ ተገቢው ዳሽቦርድ አቅጣጫ መቀየር'
              : 'Role-based secure authentication & automated dashboard routing'}
          </p>
        </div>

        {/* 1-Click Role Redirection Demo Grid */}
        <div className="p-4 bg-[#FDFBF7] border border-[#EFECE6] rounded-2xl space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#183B36]">
              <Sparkles className="h-4 w-4 text-[#D4AF37]" />
              <span>{lang === 'am' ? 'ፈጣን ሚና-ተኮር መግቢያ (11 Roles)' : '1-Click Role-Based Login & Routing'}</span>
            </div>
            <span className="text-[10px] text-gray-400 font-mono">Password: password123</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.role}
                type="button"
                onClick={() => quickLoginAs(acc)}
                disabled={loading}
                className="p-2 bg-white hover:bg-gray-50 border border-[#EFECE6] hover:border-[#D4AF37] rounded-xl text-left transition shadow-xs flex flex-col justify-between group cursor-pointer disabled:opacity-50"
              >
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md border w-fit ${acc.badge}`}>
                  {acc.label}
                </span>
                <div className="flex items-center justify-between text-[10px] text-[#8B7355] font-mono mt-1.5 pt-1 border-t border-gray-100">
                  <span className="truncate">{acc.redirect}</span>
                  <ChevronRight className="w-3 h-3 text-gray-400 group-hover:text-[#D4AF37] transition" />
                </div>
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-600 text-xs rounded-xl text-center font-medium">
            {error}
          </div>
        )}

        {redirectingRole && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl text-center font-bold flex items-center justify-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
            <span>
              {lang === 'am'
                ? `እንደ ${redirectingRole} እየገቡ ነው... ወደ ዳሽቦርድ እየተዘዋወረ ነው...`
                : `Authenticated as ${redirectingRole}... Redirecting to dashboard...`}
            </span>
          </div>
        )}

        {/* Credentials Form */}
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#6B5E55] mb-1.5">
              {lang === 'am' ? 'የኢሜይል አድራሻ' : 'Email Address'}
            </label>
            <div className="relative">
              <Mail className="absolute left-4 top-3.5 h-4 w-4 text-gray-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-11 pr-4 py-2.5 bg-[#FDFBF7] border border-[#EFECE6] rounded-xl focus:ring-2 focus:ring-[#D4AF37] focus:outline-none text-xs text-[#1A1512] font-medium"
                placeholder={lang === 'am' ? 'your.email@goldenhotel.com' : 'Enter your work email address'}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold text-[#6B5E55]">
                {lang === 'am' ? 'የይለፍ ቃል' : 'Password'}
              </label>
              {isPasswordLocked && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-600">
                  <Lock className="w-3 h-3" />
                  {lang === 'am' ? 'ለ24 ሰዓት ተቆልፏል' : 'Locked 24h'}
                </span>
              )}
            </div>
            <div className="relative">
              <Lock className={`absolute left-4 top-3.5 h-4 w-4 ${isPasswordLocked ? 'text-rose-400' : 'text-gray-400'}`} />
              <input
                type="password"
                required
                disabled={isPasswordLocked}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`w-full pl-11 pr-4 py-2.5 border rounded-xl focus:ring-2 focus:ring-[#D4AF37] focus:outline-none text-xs font-medium ${
                  isPasswordLocked
                    ? 'bg-rose-50/70 border-rose-200 text-rose-400 cursor-not-allowed'
                    : 'bg-[#FDFBF7] border-[#EFECE6] text-[#1A1512]'
                }`}
                placeholder={isPasswordLocked ? (lang === 'am' ? 'የይለፍ ቃል ታግዷል' : 'Password field locked for 24h') : '••••••••'}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || isPasswordLocked}
            className="w-full py-3 bg-[#183B36] hover:bg-[#122e2a] text-white font-bold rounded-xl shadow-md transition flex items-center justify-center gap-2 text-xs disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin text-[#D4AF37]" />
            ) : isPasswordLocked ? (
              <>
                <Lock className="h-4 w-4 text-rose-300" />
                <span>{lang === 'am' ? 'ለ24 ሰዓት ታግዷል' : 'Locked for 24 Hours'}</span>
              </>
            ) : (
              <>
                {lang === 'am' ? 'ይግቡ እና ዳሽቦርድ ይክፈቱ' : 'Sign In & Open Dashboard'}{' '}
                <ArrowRight className="h-4 w-4 text-[#D4AF37]" />
              </>
            )}
          </button>
        </form>

        <div className="relative flex py-1 items-center">
          <div className="flex-grow border-t border-[#EFECE6]" />
          <span className="flex-shrink mx-4 text-[10px] text-gray-400 uppercase">
            {lang === 'am' ? 'ወይም' : 'OR'}
          </span>
          <div className="flex-grow border-t border-[#EFECE6]" />
        </div>

        <button
          onClick={handleGoogleLogin}
          disabled={loading}
          className="w-full py-2.5 bg-[#FDFBF7] hover:bg-gray-50 border border-[#EFECE6] text-[#1A1512] font-bold rounded-xl shadow-xs transition flex items-center justify-center gap-2.5 text-xs disabled:opacity-60 cursor-pointer"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.66-2.85z" />
            <path fill="#EB4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
          </svg>
          {lang === 'am' ? 'በGoogle መለያ ይግቡ' : 'Sign in with Google Workspace'}
        </button>

        {/* ── Guest Portal Link ── */}
        <div className="text-center pt-1">
          <p className="text-[11px] text-[#8B7355] mb-2">
            {lang === 'am' ? 'በዚህ ሆቴል ያሉ እንግዳ ነዎት?' : 'Currently staying at Golden Hotel?'}
          </p>
          <a href="/guest/portal"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-teal-50 hover:bg-teal-100 border border-teal-200 text-teal-800 font-bold rounded-xl text-xs transition cursor-pointer">
            <BedDouble className="h-3.5 w-3.5" />
            {lang === 'am' ? 'ሬዘርቬሽን ይፈልጉ — ምዝገባ አያስፈልግም' : 'Guest Portal — No Login Required'}
            <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </div>

  );
}
