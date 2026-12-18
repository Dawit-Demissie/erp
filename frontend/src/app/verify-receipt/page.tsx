'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, Globe, Loader2, ShieldCheck } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { useAuth } from '@/context/AuthContext';
import ReceiptVerifierPanel from '@/components/ReceiptVerifierPanel';
import { OfficialReceiptData } from '@/lib/downloadReceipt';

function VerifyReceiptContent() {
  const { lang, setLanguage } = useLanguage();
  const { user } = useAuth();
  const searchParams = useSearchParams();

  const ref = searchParams?.get('ref') || '';
  const rt = (searchParams?.get('rt') as OfficialReceiptData['receiptType']) || 'Dining & Beverage Receipt';
  const tx = searchParams?.get('tx') || '';
  const tb = searchParams?.get('tb') || '';
  const amt = Number(searchParams?.get('amt') || 0);
  const sub = Number(searchParams?.get('sub') || amt);
  const vat = searchParams?.get('vat') ? Number(searchParams.get('vat')) : undefined;
  const svc = searchParams?.get('svc') ? Number(searchParams.get('svc')) : undefined;
  const cur = searchParams?.get('cur') || 'ETB';
  const m = searchParams?.get('m') || 'Paid';
  const g = searchParams?.get('g') || 'Golden Guest';
  const em = searchParams?.get('em') || undefined;
  const ph = searchParams?.get('ph') || undefined;
  const loc = searchParams?.get('loc') || 'Golden Hotel';
  const st = searchParams?.get('st') || 'Paid';
  const dt = searchParams?.get('dt') || undefined;
  let items: OfficialReceiptData['items'] = [];
  const itRaw = searchParams?.get('it');
  if (itRaw) {
    try {
      const parsedItems = JSON.parse(itRaw);
      if (Array.isArray(parsedItems)) {
        items = parsedItems.map((row: any) =>
          Array.isArray(row)
            ? {
                name: String(row[0] || 'Item'),
                qty: Number(row[1] || 1),
                unitPrice: Number(row[2] || 0),
                totalPrice: Number(row[3] || 0),
              }
            : {
                name: String(row.name || 'Item'),
                qty: Number(row.qty || 1),
                unitPrice: Number(row.unitPrice || 0),
                totalPrice: Number(row.totalPrice || 0),
              }
        );
      }
    } catch {}
  }

  const qrFallback: Partial<OfficialReceiptData> | null = ref
    ? {
        reference: ref,
        paymentReference: tx || undefined,
        telebirrReference: tb || undefined,
        total: amt,
        subtotal: sub,
        vat,
        serviceCharge: svc,
        currency: cur,
        paymentMethod: m,
        guestName: g,
        guestEmail: em,
        guestPhone: ph,
        location: loc,
        statusLabel: st,
        receiptType: rt,
        issuedAt: dt,
        items,
      }
    : null;

  return (
    <div className="min-h-screen bg-[#EDE8DF] text-[#183B36]">
      <header className="sticky top-0 z-40 bg-[#EDE8DF] border-b border-[#E5DDD5] px-4 sm:px-8 lg:px-16 py-3.5">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white border border-[#E5DDD5] text-xs font-bold text-[#183B36] hover:border-[#A05C3B] transition shadow-xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{lang === 'am' ? 'ወደ ዋናው ገጽ' : 'Golden Hotel Home'}</span>
          </Link>

          <button
            type="button"
            onClick={() => setLanguage(lang === 'am' ? 'en' : 'am')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-white border border-[#E5DDD5] text-xs font-bold text-[#183B36] hover:border-[#D4AF37] transition cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>{lang === 'am' ? 'EN' : 'አማ'}</span>
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-8 py-8 sm:py-12 space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white border border-[#E5DDD5] text-xs font-bold text-[#183B36] shadow-xs">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>
              {lang === 'am' ? 'የሪሴፕሽን እና የአስተናጋጅ የክፍያ ማረጋገጫ' : 'Receptionist & Waiter Payment Verification'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-serif font-bold text-[#183B36]">
            {lang === 'am' ? 'የደረሰኝ QR ማረጋገጫ' : 'Official Receipt Verification'}
          </h1>
        </div>

        <ReceiptVerifierPanel
          staffName={user?.full_name || 'Hotel Staff'}
          staffRole={user?.role || 'Receptionist / Waiter'}
          initialQuery={ref || tx}
          initialQrFallback={qrFallback}
          darkTheme={false}
        />
      </main>
    </div>
  );
}

export default function VerifyReceiptPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#EDE8DF] flex items-center justify-center p-6">
          <Loader2 className="w-6 h-6 animate-spin text-[#A05C3B]" />
        </div>
      }
    >
      <VerifyReceiptContent />
    </Suspense>
  );
}
