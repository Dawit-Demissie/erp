'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Loader2, Lock, LogIn, Mail, UserPlus, X } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { useAuth, AuthUser, UserRole } from '@/context/AuthContext';
import { loginUser, registerGuestAccount, googleAuthLogin } from '@/services/api';
import { requestGoogleAccessToken } from '@/utils/googleAuth';
import PhoneInput from '@/components/PhoneInput';

interface GuestAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: 'signup' | 'signin';
  reasonEn?: string;
  reasonAm?: string;
  onAuthenticated?: (user: AuthUser) => void;
}

export default function GuestAuthModal({
  isOpen,
  onClose,
  initialTab = 'signup',
  reasonEn,
  reasonAm,
  onAuthenticated,
}: GuestAuthModalProps) {
  const { lang } = useLanguage();
  const { login } = useAuth();

  const [authTab, setAuthTab] = useState<'signup' | 'signin'>(initialTab);

  React.useEffect(() => {
    if (isOpen) {
      setAuthTab(initialTab);
      setError('');
    }
  }, [isOpen, initialTab]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [signupForm, setSignupForm] = useState({
    fullName: '',
    email: '',
    countryCode: '+251',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [signinForm, setSigninForm] = useState({ email: '', password: '' });
  const [lockedUntilMs, setLockedUntilMs] = useState<number | null>(null);

  const isPasswordLocked = Boolean(lockedUntilMs && lockedUntilMs > Date.now());

  React.useEffect(() => {
    const clean = signinForm.email.trim().toLowerCase();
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
  }, [signinForm.email, isOpen]);

  if (!isOpen) return null;

  const completeAuth = (u: AuthUser) => {
    login(u);
    onAuthenticated?.(u);
    onClose();
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!signupForm.fullName.trim() || !signupForm.email.trim() || !signupForm.password) {
      setError(lang === 'am' ? 'እባክዎ ሁሉንም አስፈላጊ መረጃዎች ያስገቡ።' : 'Please fill in all required fields.');
      return;
    }

    const isEth = signupForm.countryCode === '+251';
    const validPhone = isEth
      ? signupForm.phone.length >= 9 && signupForm.phone.length <= 10
      : signupForm.phone.length >= 7 && signupForm.phone.length <= 15;
    if (!validPhone) {
      setError(lang === 'am' ? 'እባክዎ ትክክለኛ ስልክ ቁጥር ያስገቡ።' : 'Please enter a valid phone number.');
      return;
    }

    if (signupForm.password.length < 6) {
      setError(lang === 'am' ? 'የይለፍ ቃል ቢያንስ 6 ፊደላት መሆን አለበት።' : 'Password must be at least 6 characters.');
      return;
    }

    if (signupForm.password !== signupForm.confirmPassword) {
      setError(lang === 'am' ? 'የይለፍ ቃሎቹ አይመሳሰሉም።' : 'Passwords do not match.');
      return;
    }

    setLoading(true);
    const fullPhone = `${signupForm.countryCode} ${signupForm.phone}`.trim();
    const cleanEmail = signupForm.email.trim().toLowerCase();

    try {
      const res = await registerGuestAccount({
        full_name: signupForm.fullName.trim(),
        email: cleanEmail,
        phone_number: fullPhone,
        password: signupForm.password,
      });

      const createdUser: AuthUser = res?.user
        ? {
            ...res.user,
            phone_number: fullPhone,
            role: (res.user.role || 'Guest') as UserRole,
          }
        : {
            user_id: Date.now(),
            full_name: signupForm.fullName.trim(),
            email: cleanEmail,
            role: 'Guest',
            phone_number: fullPhone,
          };
      completeAuth(createdUser);
    } catch (err: any) {
      if (err?.response?.status === 409) {
        setError(
          lang === 'am'
            ? 'ይህ ኢሜይል ቀድሞ ተመዝግቧል። እባክዎ ይግቡ።'
            : 'An account with this email already exists. Please sign in.'
        );
        setLoading(false);
        return;
      }
      // Offline / fallback registration
      completeAuth({
        user_id: Date.now(),
        full_name: signupForm.fullName.trim(),
        email: cleanEmail,
        role: 'Guest',
        phone_number: fullPhone,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSignin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!signinForm.email.trim() || !signinForm.password) {
      setError(lang === 'am' ? 'እባክዎ ኢሜይል እና የይለፍ ቃል ያስገቡ።' : 'Please enter your email and password.');
      return;
    }

    const cleanEmail = signinForm.email.trim().toLowerCase();
    const lockKey = `golden_hotel_guest_lock_${cleanEmail}`;
    try {
      const localLock = JSON.parse(localStorage.getItem(lockKey) || 'null');
      if (localLock?.lockedUntil && localLock.lockedUntil > Date.now()) {
        const remMs = localLock.lockedUntil - Date.now();
        const h = Math.floor(remMs / (1000 * 60 * 60));
        const m = Math.max(1, Math.ceil((remMs % (1000 * 60 * 60)) / (1000 * 60)));
        setError(
          lang === 'am'
            ? `በተደጋጋሚ የተሳሳተ የይለፍ ቃል ስላስገቡ መለያዎ ለ24 ሰዓት ታግዷል። ከ ${h} ሰዓት ${m} ደቂቃ በኋላ ይሞክሩ።`
            : `Account is blocked for 24 hours due to too many incorrect password attempts. Try again in ${h}h ${m}m.`
        );
        return;
      }
    } catch {}

    setLoading(true);
    try {
      const res = await loginUser({ email: cleanEmail, password: signinForm.password });
      if (res?.status === 'success' && res.user) {
        try { localStorage.removeItem(lockKey); } catch {}
        completeAuth(res.user);
      } else {
        setError(res?.message || (lang === 'am' ? 'መግባት አልተሳካም።' : 'Invalid email or password.'));
      }
    } catch (err: any) {
      if (err?.response?.data?.message) {
        if (err.response.status === 429 || err.response.data.locked) {
          const until = err.response.data.locked_until
            ? new Date(err.response.data.locked_until).getTime()
            : Date.now() + 24 * 60 * 60 * 1000;
          setLockedUntilMs(until);
          try {
            localStorage.setItem(lockKey, JSON.stringify({ attempts: 4, lockedUntil: until }));
          } catch {}
        }
        setError(err.response.data.message);
      } else {
        // Offline fallback 4-attempt / 24h lock tracking
        try {
          const prev = JSON.parse(localStorage.getItem(lockKey) || '{"attempts":0}');
          const nextAttempts = (Number(prev.attempts) || 0) + 1;
          if (nextAttempts >= 4) {
            const lockedUntil = Date.now() + 24 * 60 * 60 * 1000;
            setLockedUntilMs(lockedUntil);
            localStorage.setItem(lockKey, JSON.stringify({ attempts: nextAttempts, lockedUntil }));
            setError(
              lang === 'am'
                ? 'በተደጋጋሚ የተሳሳተ የይለፍ ቃል (4/4) ስላስገቡ መለያዎ ለ24 ሰዓት ታግዷል።'
                : 'Too many incorrect password attempts (4/4). Your account is blocked for 24 hours.'
            );
          } else {
            localStorage.setItem(lockKey, JSON.stringify({ attempts: nextAttempts, lockedUntil: null }));
            const rem = 4 - nextAttempts;
            setError(
              lang === 'am'
                ? `የተሳሳተ የይለፍ ቃል! ከ24 ሰዓት እገዳ በፊት ${rem} ሙከራ ቀርቶታል።`
                : `Invalid password. ${rem} attempt${rem === 1 ? '' : 's'} remaining before 24-hour block.`
            );
          }
        } catch {
          setError(lang === 'am' ? 'መግባት አልተሳካም።' : 'Invalid email or password.');
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    setError('');
    setLoading(true);
    try {
      const accessToken = await requestGoogleAccessToken();
      const res = await googleAuthLogin({ access_token: accessToken });
      if (res?.status === 'success' && res.user) {
        completeAuth(res.user);
      } else {
        setError(res?.message || (lang === 'am' ? 'በጉግል መግባት አልተሳካም።' : 'Google sign-in failed.'));
      }
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          (lang === 'am' ? 'በጉግል መግባት አልተሳካም።' : 'Google sign-in failed.')
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white border border-[#E5DDD5] rounded-[28px] w-full max-w-md max-h-[92vh] overflow-y-auto p-6 sm:p-7 shadow-2xl relative space-y-5">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 text-[#8B7355] hover:text-[#183B36] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center space-y-2 pt-1">
          <div className="w-12 h-12 rounded-2xl bg-[#F7ECE4] text-[#A05C3B] flex items-center justify-center mx-auto">
            {authTab === 'signup' ? <UserPlus className="w-6 h-6" /> : <Lock className="w-6 h-6" />}
          </div>
          <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#183B36]">
            {authTab === 'signup'
              ? lang === 'am'
                ? 'የእንግዳ መለያ ይፍጠሩ'
                : 'Create a Guest Account'
              : lang === 'am'
              ? 'ወደ መለያዎ ይግቡ'
              : 'Sign In to Your Account'}
          </h2>
          <p className="text-xs text-[#6B5E55] leading-relaxed">
            {lang === 'am'
              ? reasonAm || 'ተወዳጆችን ለማስቀመጥ፣ ምግብ ለማዘዝ እና አገልግሎቶችን ለመጠቀም በመጀመሪያ መለያ ይፍጠሩ።'
              : reasonEn || 'Create a free guest account (or sign in) to save favorites, order dining, and book services.'}
          </p>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[#FAF8F5] border border-[#EDE8DF]">
          <button
            type="button"
            onClick={() => {
              setAuthTab('signup');
              setError('');
            }}
            className={`py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              authTab === 'signup' ? 'bg-[#183B36] text-white shadow-xs' : 'text-[#6B5E55] hover:text-[#183B36]'
            }`}
          >
            {lang === 'am' ? 'መለያ ፍጠር' : 'Create Account'}
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthTab('signin');
              setError('');
            }}
            className={`py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              authTab === 'signin' ? 'bg-[#183B36] text-white shadow-xs' : 'text-[#6B5E55] hover:text-[#183B36]'
            }`}
          >
            {lang === 'am' ? 'ግባ (Sign In)' : 'Sign In'}
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold text-center">
            {error}
          </div>
        )}

        {authTab === 'signup' ? (
          <form onSubmit={handleSignup} className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-[#6B5E55] mb-1">
                {lang === 'am' ? 'ሙሉ ስም *' : 'Full Name *'}
              </label>
              <input
                type="text"
                required
                value={signupForm.fullName}
                onChange={(e) => setSignupForm((p) => ({ ...p, fullName: e.target.value }))}
                placeholder={lang === 'am' ? 'ሙሉ ስምዎ' : 'Abebe Kebede'}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] border border-[#E5DDD5] text-xs font-semibold text-[#183B36] focus:outline-none focus:border-[#183B36]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#6B5E55] mb-1">
                {lang === 'am' ? 'ኢሜይል አድራሻ *' : 'Email Address *'}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#8B7355] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={signupForm.email}
                  onChange={(e) => setSignupForm((p) => ({ ...p, email: e.target.value }))}
                  placeholder="guest@example.com"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#FAF8F5] border border-[#E5DDD5] text-xs font-semibold text-[#183B36] focus:outline-none focus:border-[#183B36]"
                />
              </div>
            </div>

            <div>
              <PhoneInput
                countryCode={signupForm.countryCode}
                onCountryCodeChange={(code) => setSignupForm((p) => ({ ...p, countryCode: code }))}
                phoneNumber={signupForm.phone}
                onPhoneNumberChange={(val) => setSignupForm((p) => ({ ...p, phone: val }))}
                label={lang === 'am' ? 'ስልክ ቁጥር' : 'Phone Number'}
                isDark={false}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#6B5E55] mb-1">
                  {lang === 'am' ? 'የይለፍ ቃል *' : 'Password *'}
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={signupForm.password}
                  onChange={(e) => setSignupForm((p) => ({ ...p, password: e.target.value }))}
                  placeholder="Min. 6 chars"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] border border-[#E5DDD5] text-xs font-semibold text-[#183B36] focus:outline-none focus:border-[#183B36]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#6B5E55] mb-1">
                  {lang === 'am' ? 'ያረጋግጡ *' : 'Confirm *'}
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={signupForm.confirmPassword}
                  onChange={(e) => setSignupForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                  placeholder="Re-enter"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] border border-[#E5DDD5] text-xs font-semibold text-[#183B36] focus:outline-none focus:border-[#183B36]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-5 rounded-2xl bg-[#183B36] hover:bg-[#122B28] disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md transition cursor-pointer"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4 text-[#D4AF37]" />}
              <span>{lang === 'am' ? 'መለያ ፍጠር እና ቀጥል' : 'Create Account & Continue'}</span>
            </button>
          </form>
        ) : (
          <form onSubmit={handleSignin} className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-[#6B5E55] mb-1">
                {lang === 'am' ? 'ኢሜይል አድራሻ *' : 'Email Address *'}
              </label>
              <input
                type="email"
                required
                value={signinForm.email}
                onChange={(e) => setSigninForm((p) => ({ ...p, email: e.target.value }))}
                placeholder="guest@goldenhotel.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] border border-[#E5DDD5] text-xs font-semibold text-[#183B36] focus:outline-none focus:border-[#183B36]"
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-[#6B5E55]">
                  {lang === 'am' ? 'የይለፍ ቃል *' : 'Password *'}
                </label>
                {isPasswordLocked && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-600">
                    <Lock className="w-3 h-3" />
                    {lang === 'am' ? 'ለ24 ሰዓት ተቆልፏል' : 'Locked 24h'}
                  </span>
                )}
              </div>
              <input
                type="password"
                required
                disabled={isPasswordLocked}
                value={signinForm.password}
                onChange={(e) => setSigninForm((p) => ({ ...p, password: e.target.value }))}
                placeholder={isPasswordLocked ? (lang === 'am' ? 'የይለፍ ቃል ታግዷል' : 'Password field locked for 24h') : '••••••••'}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-semibold focus:outline-none ${
                  isPasswordLocked
                    ? 'bg-rose-50/70 border-rose-200 text-rose-400 cursor-not-allowed'
                    : 'bg-[#FAF8F5] border-[#E5DDD5] text-[#183B36] focus:border-[#183B36]'
                }`}
              />
            </div>
            <button
              type="submit"
              disabled={loading || isPasswordLocked}
              className="w-full py-3 px-5 rounded-2xl bg-[#183B36] hover:bg-[#122B28] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md transition cursor-pointer"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : isPasswordLocked ? <Lock className="w-4 h-4 text-rose-300" /> : <LogIn className="w-4 h-4 text-[#D4AF37]" />}
              <span>
                {isPasswordLocked
                  ? lang === 'am'
                    ? 'ለ24 ሰዓት ታግዷል'
                    : 'Locked for 24 Hours'
                  : lang === 'am'
                  ? 'ግባ እና ቀጥል'
                  : 'Sign In & Continue'}
              </span>
            </button>
            <button
              type="button"
              onClick={handleGoogleAuth}
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-2xl bg-[#FAF8F5] hover:bg-[#F3EDE4] border border-[#E5DDD5] text-[#183B36] text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.66-2.85z" />
                <path fill="#EB4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
              </svg>
              <span>{lang === 'am' ? 'በGoogle ይግቡ' : 'Continue with Google'}</span>
            </button>
            <div className="text-center pt-1">
              <Link href="/login" className="text-[11px] font-semibold text-[#A05C3B] hover:text-[#183B36] transition">
                {lang === 'am' ? 'ወደ ዋናው የመግቢያ ገጽ ሂድ →' : 'Open full login page →'}
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
