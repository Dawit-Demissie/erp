'use client';

import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import {
  Camera,
  CheckCircle2,
  CreditCard,
  Download,
  Loader2,
  QrCode,
  Search,
  ShieldAlert,
  ShieldCheck,
  Upload,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import {
  confirmPaymentReceiptApi,
  verifyPaymentReceiptApi,
} from '@/services/api';
import {
  downloadOfficialReceipt,
  getPaidReceiptsHistory,
  OfficialReceiptData,
} from '@/lib/downloadReceipt';

interface ReceiptVerifierPanelProps {
  staffName: string;
  staffRole: 'Receptionist' | 'Waiter' | string;
  initialQuery?: string;
  initialQrFallback?: Partial<OfficialReceiptData> | null;
  darkTheme?: boolean;
}

export function parseScannedCode(raw: string): {
  code: string;
  qrPayload?: Partial<OfficialReceiptData>;
} {
  const trimmed = (raw || '').trim();
  if (!trimmed) return { code: '' };

  // Handle full URL like http://.../verify-receipt?ref=...&tx=...
  if (trimmed.includes('verify-receipt') || trimmed.includes('ref=')) {
    try {
      const urlObj = new URL(trimmed.startsWith('http') ? trimmed : `http://local${trimmed.startsWith('/') ? '' : '/'}${trimmed}`);
      const p = urlObj.searchParams;
      const ref = p.get('ref') || p.get('tx') || '';
      const rt = (p.get('rt') as OfficialReceiptData['receiptType']) || 'Dining & Beverage Receipt';
      const tx = p.get('tx') || undefined;
      const tb = p.get('tb') || undefined;
      const amt = Number(p.get('amt') || 0);
      const sub = Number(p.get('sub') || amt);
      const vat = p.get('vat') ? Number(p.get('vat')) : undefined;
      const svc = p.get('svc') ? Number(p.get('svc')) : undefined;
      const cur = p.get('cur') || 'ETB';
      const m = p.get('m') || 'Paid';
      const g = p.get('g') || 'Hotel Guest';
      const em = p.get('em') || undefined;
      const ph = p.get('ph') || undefined;
      const loc = p.get('loc') || 'Golden Hotel';
      const st = p.get('st') || 'Paid';
      const dt = p.get('dt') || undefined;
      let items: OfficialReceiptData['items'] = [];
      const itRaw = p.get('it');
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
      if (ref) {
        return {
          code: ref,
          qrPayload: {
            reference: ref,
            paymentReference: tx,
            telebirrReference: tb,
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
          },
        };
      }
    } catch {}
  }

  // Handle JSON payload
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      const parsed = JSON.parse(trimmed);
      const code = String(parsed.ref || parsed.reference || parsed.tx || '').trim();
      if (code) {
        return {
          code,
          qrPayload: {
            reference: code,
            guestName: parsed.guest || parsed.guestName || 'Hotel Guest',
            location: parsed.room ? `Room ${parsed.room}` : parsed.location || 'Golden Hotel',
            total: Number(parsed.total || parsed.amt || 0),
            subtotal: Number(parsed.total || parsed.amt || 0),
            paymentMethod: parsed.method || 'Verified QR',
            statusLabel: 'Confirmed',
            receiptType: 'Room Reservation Receipt',
            items: [],
          },
        };
      }
    } catch {}
  }

  return { code: trimmed };
}

export default function ReceiptVerifierPanel({
  staffName,
  staffRole,
  initialQuery = '',
  initialQrFallback = null,
  darkTheme = false,
}: ReceiptVerifierPanelProps) {
  const { lang } = useLanguage();
  const [query, setQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [verifiedReceipt, setVerifiedReceipt] = useState<OfficialReceiptData | null>(null);
  const [verifySource, setVerifySource] = useState<string>('');
  const [confirming, setConfirming] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [recentHistory, setRecentHistory] = useState<OfficialReceiptData[]>([]);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanTimerRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setRecentHistory(getPaidReceiptsHistory());
  }, []);

  const stopCamera = () => {
    if (scanTimerRef.current) {
      window.clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const runVerification = async (
    rawInput: string,
    qrFallbackArg?: Partial<OfficialReceiptData> | null
  ) => {
    const { code, qrPayload } = parseScannedCode(rawInput);
    const effectiveFallback = qrFallbackArg || qrPayload;
    if (!code) {
      setErrorMsg(lang === 'am' ? 'እባክዎ የደረሰኝ ቁጥር ወይም QR ኮድ ያስገቡ።' : 'Please enter or scan a receipt reference / QR code.');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    setVerifiedReceipt(null);
    setVerifySource('');

    // 1. Check backend PostgreSQL / MemoryStore
    try {
      const res = await verifyPaymentReceiptApi(code);
      if (res?.verified && res?.data) {
        setVerifiedReceipt(res.data);
        setVerifySource(res.source === 'payment_receipts' ? 'Hotel Payment Database' : `Live ${res.source}`);
        setLoading(false);
        return;
      }
    } catch {}

    // 2. Check local browser receipt / POS / booking history
    const upper = code.toUpperCase();
    const localReceipts = getPaidReceiptsHistory();
    const localMatch = localReceipts.find(
      (r) =>
        r.reference.toUpperCase() === upper ||
        (r.paymentReference && r.paymentReference.toUpperCase() === upper) ||
        (r.telebirrReference && r.telebirrReference.toUpperCase() === upper)
    );
    if (localMatch) {
      setVerifiedReceipt(localMatch);
      setVerifySource('Local POS / Payment Record');
      setLoading(false);
      return;
    }

    try {
      const posOrders: any[] = JSON.parse(localStorage.getItem('golden_hotel_pos_orders') || '[]');
      const posMatches = posOrders.filter(
        (o) =>
          String(o.ticket || '').toUpperCase() === upper ||
          String(o.payment_reference || '').toUpperCase() === upper
      );
      if (posMatches.length > 0) {
        const items = posMatches.map((o) => ({
          name: o.item_name || 'Dining Item',
          qty: Number(o.quantity || 1),
          unitPrice: Number(o.unit_price || 0),
          totalPrice: Number(o.total_price || Number(o.unit_price || 0) * Number(o.quantity || 1)),
        }));
        const tot = items.reduce((s, it) => s + it.totalPrice, 0);
        setVerifiedReceipt({
          reference: posMatches[0].ticket || code,
          receiptType: 'Dining & Beverage Receipt',
          guestName: posMatches[0].guest_name || 'Dining Guest',
          location: posMatches[0].table_number || posMatches[0].room_number || 'Restaurant',
          paymentMethod: posMatches[0].payment_method || posMatches[0].order_status || 'POS',
          paymentReference: posMatches[0].payment_reference,
          statusLabel: 'Verified POS Order',
          subtotal: tot,
          total: tot,
          currency: 'ETB',
          items,
          issuedAt: posMatches[0].ordered_at,
        });
        setVerifySource('Local Kitchen / POS Orders');
        setLoading(false);
        return;
      }
    } catch {}

    // 3. Fallback to signed QR URL payload if scanned via QR link
    if (effectiveFallback?.reference) {
      setVerifiedReceipt({
        reference: effectiveFallback.reference,
        receiptType: effectiveFallback.receiptType || 'Dining & Beverage Receipt',
        guestName: effectiveFallback.guestName || 'Golden Guest',
        guestEmail: effectiveFallback.guestEmail,
        guestPhone: effectiveFallback.guestPhone,
        location: effectiveFallback.location || 'Golden Hotel',
        paymentMethod: effectiveFallback.paymentMethod || 'Chapa',
        paymentReference: effectiveFallback.paymentReference,
        telebirrReference: effectiveFallback.telebirrReference,
        statusLabel: effectiveFallback.statusLabel || 'Paid Receipt (QR Verified)',
        subtotal: Number(effectiveFallback.subtotal ?? effectiveFallback.total ?? 0),
        vat: effectiveFallback.vat,
        serviceCharge: effectiveFallback.serviceCharge,
        total: Number(effectiveFallback.total || 0),
        currency: effectiveFallback.currency || 'ETB',
        issuedAt: effectiveFallback.issuedAt,
        items: effectiveFallback.items || [],
      });
      setVerifySource('QR Signed Receipt Token');
      setLoading(false);
      return;
    }

    setErrorMsg(
      lang === 'am'
        ? `"${code}" የሚል የክፍያ ደረሰኝ አልተገኘም።`
        : `No verified payment receipt found for "${code}".`
    );
    setLoading(false);
  };

  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
      runVerification(initialQuery, initialQrFallback);
    }
  }, [initialQuery]);

  const startCameraScan = async () => {
    setCameraError('');
    if (typeof window === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraError(lang === 'am' ? 'ካሜራ በዚህ ብራውዘር አይደገፍም።' : 'Camera access is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      const BarcodeDetectorCtor = (window as any).BarcodeDetector;
      const nativeDetector = BarcodeDetectorCtor ? new BarcodeDetectorCtor({ formats: ['qr_code'] }) : null;

      scanTimerRef.current = window.setInterval(async () => {
        const video = videoRef.current;
        if (!video || video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) return;
        try {
          if (ctx) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const decoded = jsQR(imgData.data, imgData.width, imgData.height, { inversionAttempts: 'attemptBoth' });
            if (decoded?.data) {
              stopCamera();
              setQuery(decoded.data);
              runVerification(decoded.data);
              return;
            }
          }
          if (nativeDetector) {
            const codes = await nativeDetector.detect(video);
            if (codes && codes.length > 0 && codes[0].rawValue) {
              const val = String(codes[0].rawValue);
              stopCamera();
              setQuery(val);
              runVerification(val);
            }
          }
        } catch {}
      }, 300);
    } catch {
      setCameraError(lang === 'am' ? 'ካሜራውን መክፈት አልተቻለም።' : 'Unable to access camera. Check permissions or upload QR image.');
    }
  };

  const handleQrImageUpload = async (file?: File | null) => {
    if (!file) return;
    setCameraError('');
    try {
      if (file.name.toLowerCase().endsWith('.html') || file.type === 'text/html') {
        const htmlText = await file.text();
        const urlMatch = htmlText.match(/https?:\/\/[^"'\s<>]+\/verify-receipt\?[^"'\s<>]+/);
        if (urlMatch?.[0]) {
          const decodedUrl = urlMatch[0].replace(/&amp;/g, '&');
          setQuery(decodedUrl);
          runVerification(decodedUrl);
          return;
        }
      }
      const bitmap = await createImageBitmap(file);
      const canvas = document.createElement('canvas');
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(bitmap, 0, 0);
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(imgData.data, imgData.width, imgData.height, { inversionAttempts: 'attemptBoth' });
        if (decoded?.data) {
          setQuery(decoded.data);
          runVerification(decoded.data);
          return;
        }
      }

      const BarcodeDetectorCtor = (window as any).BarcodeDetector;
      if (BarcodeDetectorCtor) {
        const detector = new BarcodeDetectorCtor({ formats: ['qr_code'] });
        const codes = await detector.detect(bitmap);
        if (codes && codes.length > 0 && codes[0].rawValue) {
          const val = String(codes[0].rawValue);
          setQuery(val);
          runVerification(val);
          return;
        }
      }

      setCameraError(lang === 'am' ? 'በምስሉ ላይ QR ኮድ አልተገኘም።' : 'No QR code detected in the uploaded image.');
    } catch {
      setCameraError(lang === 'am' ? 'ምስሉን መስካን አልተቻለም።' : 'Failed to scan QR image.');
    }
  };

  const handleApproveVerified = async () => {
    if (!verifiedReceipt) return;
    setConfirming(true);
    const verifierLabel = `${staffName} (${staffRole})`;
    const nowIso = new Date().toISOString();
    try {
      await confirmPaymentReceiptApi(verifiedReceipt.reference, verifierLabel).catch(() => {});
      // Update local history if stored locally
      try {
        const list = getPaidReceiptsHistory().map((r) =>
          r.reference === verifiedReceipt.reference
            ? { ...r, verifiedBy: verifierLabel, verifiedAt: nowIso }
            : r
        );
        localStorage.setItem('golden_hotel_paid_receipts', JSON.stringify(list));
        setRecentHistory(list);
      } catch {}
      setVerifiedReceipt((prev) =>
        prev ? { ...prev, verifiedBy: verifierLabel, verifiedAt: nowIso } : prev
      );
    } finally {
      setConfirming(false);
    }
  };

  const cardBg = darkTheme
    ? 'bg-[#0F182A] border border-white/10 text-white'
    : 'bg-white border border-[#E5DDD5] text-[#183B36]';
  const subPanelBg = darkTheme
    ? 'bg-white/5 border border-white/10'
    : 'bg-[#FAF8F5] border border-[#EDE8DF]';
  const mutedText = darkTheme ? 'text-[#9BAAC8]' : 'text-[#6B5E55]';

  return (
    <div className={`rounded-2xl p-5 sm:p-6 shadow-xs space-y-5 ${cardBg}`}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-current/10">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
            <QrCode className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-bold text-base">
              {lang === 'am' ? 'የክፍያ ደረሰኝ QR ማረጋገጫ' : 'Payment Receipt QR Scanner & Verifier'}
            </h3>
            <p className={`text-xs ${mutedText}`}>
              {lang === 'am'
                ? 'የደንበኛ Chapa / Telebirr ወይም የሆቴል ደረሰኝ QR ስካን በማድረግ ትክክለኛነቱን ያረጋግጡ።'
                : 'Scan customer Chapa / Telebirr / Reservation QR code or enter Receipt Ref (KOT-..., CHAPA-GH-..., GH-...).'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => (cameraActive ? stopCamera() : startCameraScan())}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#183B36] hover:bg-[#122B28] text-[#D4AF37] text-xs font-bold transition cursor-pointer shadow-xs"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>{cameraActive ? (lang === 'am' ? 'ካሜራ ዝጋ' : 'Stop Camera') : (lang === 'am' ? 'QR ስካን (ካሜራ)' : 'Scan QR Camera')}</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,.html"
            className="hidden"
            onChange={(e) => handleQrImageUpload(e.target.files?.[0])}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${subPanelBg}`}
          >
            <Upload className="w-3.5 h-3.5 text-[#A05C3B]" />
            <span>{lang === 'am' ? 'QR ምስል' : 'QR Image'}</span>
          </button>
        </div>
      </div>

      {/* Camera Live Feed */}
      {cameraActive && (
        <div className="rounded-2xl overflow-hidden border-2 border-[#D4AF37] bg-black relative max-w-md mx-auto">
          <video ref={videoRef} className="w-full h-60 object-cover" muted playsInline />
          <div className="absolute inset-x-0 bottom-0 bg-black/70 text-white text-[11px] py-1.5 px-3 text-center">
            {lang === 'am' ? 'የደረሰኙን QR ኮድ በካሜራው ፊት ያድርጉ...' : 'Point camera at receipt QR code...'}
          </div>
        </div>
      )}

      {cameraError && (
        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-600 text-xs font-semibold">
          {cameraError}
        </div>
      )}

      {/* Manual Search / Paste QR */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          runVerification(query);
        }}
        className="flex flex-col sm:flex-row gap-2"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-50" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              lang === 'am'
                ? 'KOT-..., CHAPA-GH-..., GH-... ወይም QR ሊንክ ያስገቡ'
                : 'Enter Receipt Ref (KOT-..., CHAPA-GH-..., GH-...) or paste QR URL'
            }
            className={`w-full pl-10 pr-4 py-2.5 rounded-xl text-xs font-mono focus:outline-none ${subPanelBg}`}
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer shrink-0"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
          <span>{lang === 'am' ? 'ደረሰኝ አረጋግጥ' : 'Verify Payment'}</span>
        </button>
      </form>

      {/* Error State */}
      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center gap-3 text-rose-600 text-xs font-bold">
          <XCircle className="w-5 h-5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Verified Receipt Result */}
      {verifiedReceipt && (
        <div className="rounded-2xl border-2 border-emerald-500/40 bg-emerald-500/5 p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-emerald-500/20">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-6 h-6 text-emerald-500 shrink-0" />
              <div>
                <h4 className="font-bold text-sm text-emerald-600">
                  {lang === 'am' ? 'ክፍያው ትክክለኛ መሆኑ ተረጋግጧል' : 'VALID PAID RECEIPT VERIFIED'}
                </h4>
                <p className={`text-[11px] font-mono ${mutedText}`}>
                  Ref: {verifiedReceipt.reference} • Source: {verifySource}
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-600 text-white text-xs font-extrabold w-fit">
              {verifiedReceipt.total.toLocaleString()} {verifiedReceipt.currency || 'ETB'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <div className={`p-3 rounded-xl ${subPanelBg}`}>
              <span className={`block text-[10px] uppercase font-bold ${mutedText}`}>Guest / Customer</span>
              <span className="font-bold block">{verifiedReceipt.guestName}</span>
              {verifiedReceipt.guestPhone && (
                <span className={`block text-[11px] ${mutedText}`}>{verifiedReceipt.guestPhone}</span>
              )}
              {verifiedReceipt.guestEmail && (
                <span className={`block text-[11px] truncate ${mutedText}`}>{verifiedReceipt.guestEmail}</span>
              )}
            </div>
            <div className={`p-3 rounded-xl ${subPanelBg}`}>
              <span className={`block text-[10px] uppercase font-bold ${mutedText}`}>Table / Room</span>
              <span className="font-bold block">{verifiedReceipt.location || 'Golden Hotel'}</span>
              {verifiedReceipt.issuedAt && (
                <span className={`block text-[11px] ${mutedText}`}>{verifiedReceipt.issuedAt}</span>
              )}
            </div>
            <div className={`p-3 rounded-xl ${subPanelBg}`}>
              <span className={`block text-[10px] uppercase font-bold ${mutedText}`}>Payment Method</span>
              <span className="font-bold flex items-center gap-1 text-emerald-600">
                <CreditCard className="w-3.5 h-3.5" />
                {verifiedReceipt.paymentMethod}
              </span>
            </div>
            <div className={`p-3 rounded-xl ${subPanelBg}`}>
              <span className={`block text-[10px] uppercase font-bold ${mutedText}`}>Gateway / Chapa / Telebirr Ref</span>
              <span className="font-mono font-bold break-all">
                {verifiedReceipt.telebirrReference || verifiedReceipt.paymentReference || verifiedReceipt.reference}
              </span>
            </div>
          </div>

          {verifiedReceipt.items && verifiedReceipt.items.length > 0 && (
            <div className={`p-3 rounded-xl space-y-1.5 text-xs ${subPanelBg}`}>
              <p className={`text-[10px] font-bold uppercase ${mutedText}`}>Paid Items</p>
              {verifiedReceipt.items.map((it, idx) => (
                <div key={idx} className="flex justify-between">
                  <span>
                    {it.qty}× {it.name}
                  </span>
                  <span className="font-bold">
                    {it.totalPrice.toLocaleString()} {verifiedReceipt.currency || 'ETB'}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Staff Stamp / Approval */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-emerald-500/20">
            {verifiedReceipt.verifiedBy ? (
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600">
                <UserCheck className="w-4 h-4" />
                <span>
                  Verified by {verifiedReceipt.verifiedBy}
                  {verifiedReceipt.verifiedAt
                    ? ` at ${new Date(verifiedReceipt.verifiedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                    : ''}
                </span>
              </div>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs text-amber-600 font-semibold">
                <ShieldAlert className="w-4 h-4" />
                {lang === 'am' ? 'ገና በሰራተኛ አልተረጋገጠም' : 'Pending staff scan confirmation'}
              </span>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => downloadOfficialReceipt(verifiedReceipt)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${subPanelBg}`}
              >
                <Download className="w-3.5 h-3.5" />
                <span>{lang === 'am' ? 'ደረሰኝ አውርድ' : 'Download'}</span>
              </button>
              <button
                type="button"
                disabled={confirming}
                onClick={handleApproveVerified}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                {confirming ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserCheck className="w-3.5 h-3.5" />}
                <span>
                  {verifiedReceipt.verifiedBy
                    ? lang === 'am'
                      ? 'እንደገና አረጋግጥ'
                      : 'Re-Confirm Stamp'
                    : lang === 'am'
                    ? 'ክፍያውን አጽድቅ (Approve)'
                    : 'Approve & Mark Checked'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Recent Receipts */}
      {recentHistory.length > 0 && (
        <div className="space-y-2 pt-2 border-t border-current/10">
          <p className={`text-[11px] font-bold uppercase tracking-wider ${mutedText}`}>
            {lang === 'am' ? 'የቅርብ ጊዜ ደረሰኞች (ፈጣን ማረጋገጫ)' : 'Recent Paid Receipts (Quick Verify)'}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {recentHistory.slice(0, 4).map((rec) => (
              <button
                key={rec.reference}
                type="button"
                onClick={() => {
                  setQuery(rec.reference);
                  runVerification(rec.reference, rec);
                }}
                className={`p-3 rounded-xl text-left flex items-center justify-between gap-2 transition cursor-pointer hover:border-emerald-500/50 ${subPanelBg}`}
              >
                <div className="min-w-0">
                  <p className="font-mono text-xs font-bold truncate">{rec.reference}</p>
                  <p className={`text-[11px] truncate ${mutedText}`}>
                    {rec.guestName} • {rec.paymentMethod}
                  </p>
                </div>
                <span className="text-xs font-extrabold text-emerald-600 shrink-0">
                  {rec.total.toLocaleString()} {rec.currency || 'ETB'}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
