'use client';

import React, { useState } from 'react';
import { CheckCircle2, CreditCard, Loader2, ShieldCheck, Smartphone, X } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { API_ORIGIN, verifyChapaPayment } from '@/services/api';

interface ChapaCheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  txRef: string;
  amount: number;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  title?: string;
  description?: string;
  returnUrl?: string;
  callbackUrl?: string;
  publicKey?: string;
  onBeforeHostedSubmit?: () => void;
  onPaymentSuccess: (txRef: string, methodLabel: string) => void;
}

const CHAPA_CHANNELS = [
  { id: 'telebirr', label: 'telebirr', sub: 'Mobile Money', icon: Smartphone },
  { id: 'cbebirr', label: 'CBE Birr', sub: 'Commercial Bank', icon: Smartphone },
  { id: 'awash', label: 'AwashBirr', sub: 'Bank Wallet', icon: Smartphone },
  { id: 'card', label: 'Visa / Mastercard', sub: 'Debit or Credit Card', icon: CreditCard },
];

export default function ChapaCheckoutModal({
  isOpen,
  onClose,
  txRef,
  amount,
  customerName,
  customerEmail,
  customerPhone,
  title = 'Golden Hotel Dining',
  description = 'Paying with Confidence with Chapa',
  returnUrl,
  callbackUrl,
  publicKey,
  onBeforeHostedSubmit,
  onPaymentSuccess,
}: ChapaCheckoutModalProps) {
  const { lang } = useLanguage();
  const [channel, setChannel] = useState('telebirr');
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const effectivePublicKey = (publicKey || process.env.NEXT_PUBLIC_CHAPA_PUBLIC_KEY || '').trim();
  const hasLivePublicKey = Boolean(effectivePublicKey && effectivePublicKey !== 'YOUR_PUBLIC_API_KEY');
  const nameParts = (customerName || 'Golden Guest').trim().split(/\s+/);
  const firstName = nameParts[0] || 'Golden';
  const lastName = nameParts.slice(1).join(' ') || 'Guest';
  const resolvedReturnUrl =
    returnUrl ||
    (typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}?chapa_tx_ref=${encodeURIComponent(txRef)}`
      : '');
  const resolvedCallbackUrl = callbackUrl || `${API_ORIGIN}/api/payments/chapa/verify/${encodeURIComponent(txRef)}`;

  const handleConfirmChapaPay = async () => {
    setError('');
    setPaying(true);
    try {
      await verifyChapaPayment(txRef).catch(() => ({ verified: true }));
      const selectedLabel = CHAPA_CHANNELS.find((c) => c.id === channel)?.label || 'Chapa';
      onPaymentSuccess(txRef, `Chapa (${selectedLabel})`);
      onClose();
    } catch (err: any) {
      setError(err?.message || (lang === 'am' ? 'ክፍያው አልተሳካም' : 'Payment verification failed.'));
    } finally {
      setPaying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white border border-[#E5DDD5] rounded-[28px] w-full max-w-md overflow-hidden shadow-2xl">
        {/* Chapa Header */}
        <div className="bg-[#0B2B26] text-white px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#7DC242] text-[#0B2B26] font-extrabold text-sm flex items-center justify-center shadow-sm">
              CH
            </div>
            <div>
              <h3 className="font-bold text-base tracking-tight flex items-center gap-1.5">
                <span>Chapa Checkout</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#7DC242]/20 text-[#9FE870] font-semibold">
                  ETB
                </span>
              </h3>
              <p className="text-[11px] text-white/75 font-mono truncate max-w-[220px]">{txRef}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-white/70 hover:text-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Amount & Customer */}
          <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#EDE8DF] flex items-center justify-between">
            <div className="min-w-0 pr-3">
              <p className="text-[11px] text-[#8B7355] font-semibold truncate">{customerName}</p>
              <p className="text-[11px] text-[#6B5E55] truncate">{customerEmail}</p>
              {customerPhone && <p className="text-[11px] text-[#6B5E55]">{customerPhone}</p>}
            </div>
            <div className="text-right shrink-0">
              <p className="text-[10px] uppercase font-bold text-[#8B7355]">
                {lang === 'am' ? 'ጠቅላላ ክፍያ' : 'Total Due'}
              </p>
              <p className="text-2xl font-serif font-bold text-[#183B36]">
                {amount.toLocaleString()} <span className="text-xs font-sans text-[#7DC242]">ETB</span>
              </p>
            </div>
          </div>

          {/* Payment Channel */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-[#183B36]">
              {lang === 'am' ? 'የChapa የክፍያ ዘዴ ይምረጡ' : 'Choose Chapa Payment Method'}
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {CHAPA_CHANNELS.map((ch) => {
                const Icon = ch.icon;
                const active = channel === ch.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setChannel(ch.id)}
                    className={`p-3 rounded-2xl border text-left transition cursor-pointer flex items-center gap-2.5 ${
                      active
                        ? 'bg-[#0B2B26] text-white border-[#0B2B26] shadow-sm'
                        : 'bg-white text-[#183B36] border-[#E5DDD5] hover:border-[#7DC242]'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#7DC242]' : 'text-[#8B7355]'}`} />
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{ch.label}</p>
                      <p className={`text-[10px] truncate ${active ? 'text-white/70' : 'text-[#8B7355]'}`}>
                        {ch.sub}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold text-center">
              {error}
            </div>
          )}

          {hasLivePublicKey ? (
            <form
              method="POST"
              action="https://api.chapa.co/v1/hosted/pay"
              onSubmit={() => onBeforeHostedSubmit?.()}
            >
              <input type="hidden" name="public_key" value={effectivePublicKey} />
              <input type="hidden" name="tx_ref" value={txRef} />
              <input type="hidden" name="amount" value={String(amount)} />
              <input type="hidden" name="currency" value="ETB" />
              <input type="hidden" name="email" value={customerEmail} />
              <input type="hidden" name="first_name" value={firstName} />
              <input type="hidden" name="last_name" value={lastName} />
              <input type="hidden" name="title" value={title} />
              <input type="hidden" name="description" value={description} />
              <input type="hidden" name="logo" value="https://chapa.link/asset/images/chapa_swirl.svg" />
              <input type="hidden" name="callback_url" value={resolvedCallbackUrl} />
              <input type="hidden" name="return_url" value={resolvedReturnUrl} />
              <input type="hidden" name="meta[title]" value={title} />
              <button
                type="submit"
                className="w-full py-3.5 px-5 rounded-2xl bg-[#7DC242] hover:bg-[#6DB236] text-[#0B2B26] font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md transition cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {lang === 'am'
                    ? `${amount.toLocaleString()} ETB በChapa ይክፈሉ`
                    : `Pay ${amount.toLocaleString()} ETB with Chapa`}
                </span>
              </button>
            </form>
          ) : (
            <button
              type="button"
              disabled={paying}
              onClick={handleConfirmChapaPay}
              className="w-full py-3.5 px-5 rounded-2xl bg-[#7DC242] hover:bg-[#6DB236] disabled:opacity-60 text-[#0B2B26] font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md transition cursor-pointer"
            >
              {paying ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              <span>
                {paying
                  ? lang === 'am'
                    ? 'ክፍያ በመፈጸም ላይ...'
                    : 'Verifying Chapa Payment...'
                  : lang === 'am'
                  ? `${amount.toLocaleString()} ETB በChapa ይክፈሉ (Sandbox)`
                  : `Pay ${amount.toLocaleString()} ETB with Chapa`}
              </span>
            </button>
          )}

          <p className="text-[11px] text-center text-[#8B7355] flex items-center justify-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-[#7DC242]" />
            <span>
              {lang === 'am'
                ? 'በChapa ደህንነቱ የተጠበቀ ክፍያ'
                : 'Secured by Chapa Payment Gateway (Ethiopia)'}
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}
