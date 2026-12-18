'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Check, AlertCircle, ChevronDown, Search } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { ALL_COUNTRY_CODES, type CountryCode } from '@/data/countries';

export { type CountryCode } from '@/data/countries';
export const COUNTRY_CODES: CountryCode[] = ALL_COUNTRY_CODES;

export function CountryFlag({
  iso,
  country,
  className = 'w-5 h-3.5',
}: {
  iso: string;
  country: string;
  className?: string;
}) {
  const [imgError, setImgError] = useState(false);
  const isoCode = (iso || 'et').toLowerCase();

  if (imgError) {
    return (
      <span className="text-[10px] font-bold uppercase tracking-wider text-amber-500 bg-amber-500/10 px-1 py-0.5 rounded">
        {isoCode.toUpperCase()}
      </span>
    );
  }

  return (
    <img
      src={`https://flagcdn.com/w40/${isoCode}.png`}
      srcSet={`https://flagcdn.com/w80/${isoCode}.png 2x`}
      alt={`${country} flag`}
      className={`${className} object-cover rounded-[3px] shadow-xs border border-black/10 shrink-0 inline-block`}
      onError={() => setImgError(true)}
      loading="lazy"
    />
  );
}

interface PhoneInputProps {
  countryCode: string;
  onCountryCodeChange: (code: string) => void;
  phoneNumber: string;
  onPhoneNumberChange: (phone: string) => void;
  label?: string;
  required?: boolean;
  isDark?: boolean;
  errorMessage?: string;
}

export default function PhoneInput({
  countryCode,
  onCountryCodeChange,
  phoneNumber,
  onPhoneNumberChange,
  label,
  required = true,
  isDark = true,
  errorMessage,
}: PhoneInputProps) {
  const { lang } = useLanguage();
  const [touched, setTouched] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const isEth = countryCode === '+251';
  const maxDigits = isEth ? 10 : 15;
  const minDigits = isEth ? 9 : 7;

  // Handle phone input to enforce numbers only
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value;
    const digitsOnly = rawValue.replace(/\D/g, '').slice(0, maxDigits);
    onPhoneNumberChange(digitsOnly);
  };

  const selectedCountry =
    COUNTRY_CODES.find((c) => c.code === countryCode) || COUNTRY_CODES[0];

  const isValid = phoneNumber.length >= minDigits && phoneNumber.length <= maxDigits;
  const showError = (touched || errorMessage) && phoneNumber.length > 0 && !isValid;

  const defaultLabel = label || (lang === 'am' ? 'ስልክ ቁጥር' : 'Phone Number');
  const helperText =
    lang === 'am'
      ? isEth
        ? 'ስልክ ቁጥር በትክክል 10 ዲጂት መሆን አለበት (ምሳሌ: 0911234567)'
        : 'እባክዎ ትክክለኛ ስልክ ቁጥር ያስገቡ (ከ 7 እስከ 15 ዲጂት)'
      : isEth
      ? 'Phone number must be 9 or 10 digits (e.g. 0911234567)'
      : 'Please enter a valid phone number (7-15 digits)';

  const filteredCountries = COUNTRY_CODES.filter(
    (c) =>
      c.country.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.countryAm.includes(searchQuery) ||
      c.code.includes(searchQuery) ||
      c.iso.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-1.5 w-full text-left relative" ref={dropdownRef}>
      {/* Label and Character Counter */}
      <div className="flex justify-between items-center">
        <label
          className={`block text-xs font-semibold ${
            isDark ? 'text-slate-300' : 'text-[#6B5E55]'
          }`}
        >
          {defaultLabel} {required && <span className="text-amber-500">*</span>}
        </label>

        <span
          className={`text-[10px] font-mono transition-colors ${
            isValid
              ? 'text-emerald-500 font-bold'
              : phoneNumber.length > 0
              ? 'text-amber-500'
              : isDark
              ? 'text-slate-500'
              : 'text-gray-400'
          }`}
        >
          {isEth
            ? `${phoneNumber.length}/10 ${lang === 'am' ? 'ዲጂት' : 'digits'}`
            : `${phoneNumber.length} ${lang === 'am' ? 'ዲጂት' : 'digits'}`}
        </span>
      </div>

      {/* Combined Country Flag, Code & Input */}
      <div
        className={`flex items-center rounded-xl border transition-all ${
          showError
            ? 'border-rose-500 ring-1 ring-rose-500'
            : isValid
            ? 'border-emerald-500 ring-1 ring-emerald-500/50'
            : isDark
            ? 'border-slate-800 focus-within:border-amber-500 focus-within:ring-1 focus-within:ring-amber-500'
            : 'border-[#E5DDD5] focus-within:border-[#D4AF37] focus-within:ring-1 focus-within:ring-[#D4AF37]'
        } ${isDark ? 'bg-slate-950 text-slate-100' : 'bg-[#FAF8F5] text-[#1A1512]'}`}
      >
        {/* Country Flag & Code Trigger Button */}
        <button
          type="button"
          onClick={() => setIsDropdownOpen((prev) => !prev)}
          className={`flex items-center gap-2 px-3 py-2.5 border-r cursor-pointer transition select-none group focus:outline-none shrink-0 ${
            isDark
              ? 'border-slate-800 bg-slate-900/90 hover:bg-slate-800'
              : 'border-[#E5DDD5] bg-white hover:bg-gray-50'
          }`}
          aria-label="Select Country"
        >
          <CountryFlag iso={selectedCountry.iso} country={selectedCountry.country} className="w-5 h-3.5 shadow-xs" />

          <span
            className={`text-xs font-bold font-mono tracking-tight ${
              isDark ? 'text-amber-400' : 'text-[#183B36]'
            }`}
          >
            {selectedCountry.code}
          </span>
          <ChevronDown
            className={`w-3.5 h-3.5 text-gray-400 group-hover:text-amber-500 transition-transform ${
              isDropdownOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {/* Phone Input Field */}
        <input
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          maxLength={maxDigits}
          required={required}
          value={phoneNumber}
          onChange={handleInputChange}
          onBlur={() => setTouched(true)}
          placeholder={isEth ? '0911234567' : '1234567890'}
          className={`w-full px-3 py-2.5 text-xs font-mono tracking-wider outline-none bg-transparent ${
            isDark ? 'text-slate-100 placeholder-slate-600' : 'text-[#183B36] placeholder-gray-400'
          }`}
        />

        {/* Validation Checkmark / Alert Icon */}
        <div className="pr-3 flex items-center shrink-0">
          {isValid ? (
            <div className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-600 flex items-center justify-center animate-in zoom-in-50">
              <Check className="w-3.5 h-3.5 stroke-[3]" />
            </div>
          ) : showError ? (
            <div className="w-5 h-5 rounded-full bg-rose-500/20 text-rose-500 flex items-center justify-center animate-in zoom-in-50">
              <AlertCircle className="w-3.5 h-3.5" />
            </div>
          ) : null}
        </div>
      </div>

      {/* Interactive Flag & Country Selector Dropdown Menu */}
      {isDropdownOpen && (
        <div
          className={`absolute left-0 top-full mt-1.5 w-80 sm:w-96 max-w-[calc(100vw-2rem)] rounded-2xl shadow-2xl border z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150 ${
            isDark
              ? 'bg-slate-900 border-slate-700 text-slate-100'
              : 'bg-white border-[#E5DDD5] text-[#1A1512]'
          }`}
        >
          {/* Search Box */}
          <div className={`p-2.5 border-b ${isDark ? 'border-slate-800 bg-slate-950/80' : 'border-gray-100 bg-gray-50'}`}>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={lang === 'am' ? 'አገር ወይም ኮድ ይፈልጉ... (200+ አገራት)' : 'Search country or code... (200+ countries)'}
                className={`w-full pl-8 pr-3 py-1.5 text-xs rounded-xl outline-none border focus:ring-1 focus:ring-amber-500 ${
                  isDark
                    ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder-slate-500'
                    : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400'
                }`}
                autoFocus
              />
            </div>
          </div>

          {/* Country List with Real Flags */}
          <div className="max-h-60 overflow-y-auto divide-y divide-gray-100 dark:divide-slate-800/40">
            {filteredCountries.length === 0 ? (
              <div className="p-4 text-center text-xs text-gray-400">
                {lang === 'am' ? 'ምንም አገር አልተገኘም' : 'No country found'}
              </div>
            ) : (
              filteredCountries.map((c) => {
                const isSelected = c.code === countryCode && c.iso === selectedCountry.iso;
                return (
                  <button
                    key={`${c.iso}-${c.code}`}
                    type="button"
                    onClick={() => {
                      onCountryCodeChange(c.code);
                      setIsDropdownOpen(false);
                      setSearchQuery('');
                    }}
                    className={`w-full px-3 py-2 text-xs flex items-center justify-between transition text-left cursor-pointer ${
                      isSelected
                        ? isDark
                          ? 'bg-amber-500/15 text-amber-400 font-bold'
                          : 'bg-[#D4AF37]/15 text-[#183B36] font-bold'
                        : isDark
                        ? 'hover:bg-slate-800 text-slate-200'
                        : 'hover:bg-gray-50 text-gray-800'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CountryFlag iso={c.iso} country={c.country} className="w-5 h-3.5 shadow-2xs shrink-0" />
                      <div className="truncate">
                        <span className="font-medium">
                          {lang === 'am' ? c.countryAm : c.country}
                        </span>
                        <span className="text-[10px] text-gray-400 ml-1.5 hidden sm:inline">
                          ({lang === 'am' ? c.country : c.countryAm})
                        </span>
                      </div>
                    </div>
                    <span className="font-mono text-xs font-semibold text-gray-500 shrink-0 ml-2">
                      {c.code}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Helper / Error Notice */}
      {showError && (
        <p className="text-[11px] text-rose-500 flex items-center gap-1 font-medium animate-in fade-in duration-200">
          <AlertCircle className="w-3 h-3 shrink-0" />
          <span>{helperText}</span>
        </p>
      )}
    </div>
  );
}
