import QRCode from 'qrcode';
import { savePaymentReceiptApi } from '@/services/api';

export interface ReceiptLineItem {
  name: string;
  qty: number;
  unitPrice: number;
  totalPrice: number;
}

export interface OfficialReceiptData {
  reference: string;
  receiptType: 'Dining & Beverage Receipt' | 'Room Reservation Receipt';
  guestName: string;
  guestEmail?: string;
  guestPhone?: string;
  location: string;
  paymentMethod: string;
  paymentReference?: string;
  telebirrReference?: string;
  statusLabel: string;
  subtotal: number;
  vat?: number;
  serviceCharge?: number;
  total: number;
  currency?: string;
  items: ReceiptLineItem[];
  issuedAt?: string;
  verifiedBy?: string | null;
  verifiedAt?: string | null;
}

const PAID_RECEIPTS_KEY = 'golden_hotel_paid_receipts';

export function getReceiptVerifyUrl(data: OfficialReceiptData): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3001';
  const params = new URLSearchParams();
  params.set('ref', data.reference);
  if (data.receiptType) params.set('rt', data.receiptType);
  if (data.paymentReference) params.set('tx', data.paymentReference);
  if (data.telebirrReference) params.set('tb', data.telebirrReference);
  params.set('sub', String(data.subtotal ?? data.total ?? 0));
  if (data.vat) params.set('vat', String(data.vat));
  if (data.serviceCharge) params.set('svc', String(data.serviceCharge));
  params.set('amt', String(data.total || 0));
  params.set('cur', data.currency || 'ETB');
  params.set('m', data.paymentMethod || 'Paid');
  if (data.guestName) params.set('g', data.guestName);
  if (data.guestEmail) params.set('em', data.guestEmail);
  if (data.guestPhone) params.set('ph', data.guestPhone);
  if (data.location) params.set('loc', data.location);
  if (data.statusLabel) params.set('st', data.statusLabel);
  if (data.issuedAt) params.set('dt', data.issuedAt);
  if (Array.isArray(data.items) && data.items.length > 0) {
    try {
      const compactItems = data.items.slice(0, 6).map((it) => [it.name, it.qty, it.unitPrice, it.totalPrice]);
      params.set('it', JSON.stringify(compactItems));
    } catch {}
  }
  return `${origin}/verify-receipt?${params.toString()}`;
}

export function getReceiptQrImageUrl(data: OfficialReceiptData, size = 220): string {
  const verifyUrl = getReceiptVerifyUrl(data);
  try {
    const qr = QRCode.create(verifyUrl, { errorCorrectionLevel: 'H' });
    const count = qr.modules.size;
    const quiet = 2;
    const total = count + quiet * 2;
    let paths = '';
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (qr.modules.get(r, c)) {
          paths += `M${c + quiet},${r + quiet}h1v1h-1z`;
        }
      }
    }
    const center = total / 2;
    const haloR = total * 0.145;
    const badgeR = total * 0.12;
    const fontSize = total * 0.105;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${total} ${total}"><rect width="${total}" height="${total}" fill="#ffffff"/><path d="${paths}" fill="#183B36" shape-rendering="crispEdges"/><circle cx="${center}" cy="${center}" r="${haloR}" fill="#ffffff"/><circle cx="${center}" cy="${center}" r="${badgeR}" fill="#183B36" stroke="#D4AF37" stroke-width="${total * 0.015}"/><text x="${center}" y="${center + fontSize * 0.35}" text-anchor="middle" font-family="Georgia, serif" font-weight="bold" font-size="${fontSize}" fill="#D4AF37">GH</text></svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  } catch {
    return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(
      verifyUrl
    )}&color=18-59-54&bgcolor=255-255-255`;
  }
}

export function savePaidReceiptToHistory(receipt: OfficialReceiptData) {
  if (typeof window === 'undefined') return;
  const withDate = { ...receipt, issuedAt: receipt.issuedAt || new Date().toLocaleString() };
  try {
    const existing: OfficialReceiptData[] = JSON.parse(localStorage.getItem(PAID_RECEIPTS_KEY) || '[]');
    const filtered = Array.isArray(existing)
      ? existing.filter((r) => r.reference !== receipt.reference)
      : [];
    localStorage.setItem(PAID_RECEIPTS_KEY, JSON.stringify([withDate, ...filtered].slice(0, 40)));
  } catch {}

  // Sync to backend PostgreSQL so Waiter & Receptionist can verify from any device
  savePaymentReceiptApi(withDate).catch(() => {});
}

export function getPaidReceiptsHistory(): OfficialReceiptData[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = JSON.parse(localStorage.getItem(PAID_RECEIPTS_KEY) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

const escapeHtml = (str: string) =>
  String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export function buildReceiptHtml(data: OfficialReceiptData): string {
  const curr = data.currency || 'ETB';
  const issued = data.issuedAt || new Date().toLocaleString();
  const qrImgUrl = getReceiptQrImageUrl(data, 200);
  const verifyUrl = getReceiptVerifyUrl(data);
  const rows = data.items
    .map(
      (item) => `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid #EDE8DF;">
          <strong>${escapeHtml(item.name)}</strong><br/>
          <span style="color:#8B7355;font-size:12px;">${item.qty} × ${item.unitPrice.toLocaleString()} ${curr}</span>
        </td>
        <td style="padding:10px 0;border-bottom:1px solid #EDE8DF;text-align:right;font-weight:700;">
          ${item.totalPrice.toLocaleString()} ${curr}
        </td>
      </tr>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Golden Hotel Receipt - ${escapeHtml(data.reference)}</title>
  <style>
    body { font-family: Georgia, 'Times New Roman', serif; background: #EDE8DF; color: #183B36; margin: 0; padding: 32px 16px; }
    .card { max-width: 560px; margin: 0 auto; background: #FFFFFF; border: 1px solid #E5DDD5; border-radius: 24px; padding: 32px; box-shadow: 0 12px 30px rgba(24,59,54,0.08); }
    .badge { display: inline-block; background: #ECFDF5; color: #047857; border: 1px solid #A7F3D0; padding: 4px 12px; border-radius: 999px; font-family: system-ui, sans-serif; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; }
    .meta { background: #FAF8F5; border: 1px solid #EDE8DF; border-radius: 16px; padding: 14px 16px; margin: 18px 0; font-family: system-ui, sans-serif; font-size: 12px; color: #5C5048; }
    .meta-row { display: flex; justify-content: space-between; gap: 12px; margin: 5px 0; }
    table { width: 100%; border-collapse: collapse; font-family: system-ui, sans-serif; font-size: 13px; }
    .totals { margin-top: 16px; padding-top: 12px; border-top: 1px solid #EDE8DF; font-family: system-ui, sans-serif; font-size: 13px; color: #5C5048; }
    .tot-row { display: flex; justify-content: space-between; margin: 6px 0; }
    .grand { display: flex; justify-content: space-between; margin-top: 12px; padding-top: 12px; border-top: 2px solid #183B36; font-size: 20px; font-weight: 700; color: #183B36; }
    .actions { margin-top: 24px; text-align: center; font-family: system-ui, sans-serif; }
    .btn { background: #183B36; color: #fff; border: none; padding: 10px 22px; border-radius: 999px; font-size: 12px; font-weight: 700; cursor: pointer; }
    @media print { body { background: #fff; padding: 0; } .card { box-shadow: none; border: none; } .actions { display: none; } }
  </style>
</head>
<body>
  <div class="card">
    <div style="text-align:center;border-bottom:1px solid #EDE8DF;padding-bottom:18px;">
      <div style="width:44px;height:44px;border-radius:999px;border:1.5px solid #183B36;display:inline-flex;align-items:center;justify-content:center;font-weight:700;margin-bottom:8px;">GH</div>
      <h1 style="margin:0;font-size:22px;letter-spacing:0.06em;">GOLDEN HOTEL &amp; RESORT</h1>
      <p style="margin:4px 0 10px;font-family:system-ui,sans-serif;font-size:12px;color:#8B7355;">${escapeHtml(data.receiptType)} • Addis Ababa</p>
      <span class="badge">${escapeHtml(data.statusLabel)}</span>
    </div>

    <div class="meta">
      <div class="meta-row"><span>Receipt / Ticket Ref:</span><strong style="font-family:monospace;">${escapeHtml(data.reference)}</strong></div>
      <div class="meta-row"><span>Guest:</span><strong>${escapeHtml(data.guestName)}</strong></div>
      ${data.guestEmail ? `<div class="meta-row"><span>Email:</span><span>${escapeHtml(data.guestEmail)}</span></div>` : ''}
      ${data.guestPhone ? `<div class="meta-row"><span>Phone:</span><span>${escapeHtml(data.guestPhone)}</span></div>` : ''}
      <div class="meta-row"><span>Location / Suite:</span><strong>${escapeHtml(data.location)}</strong></div>
      <div class="meta-row"><span>Payment Method:</span><strong style="color:#A05C3B;">${escapeHtml(data.paymentMethod)}</strong></div>
      ${data.paymentReference ? `<div class="meta-row"><span>Chapa Tx Ref:</span><strong style="font-family:monospace;">${escapeHtml(data.paymentReference)}</strong></div>` : ''}
      ${data.telebirrReference ? `<div class="meta-row"><span>Telebirr / Gateway Ref:</span><strong style="font-family:monospace;">${escapeHtml(data.telebirrReference)}</strong></div>` : ''}
      <div class="meta-row"><span>Issued At:</span><span>${escapeHtml(issued)}</span></div>
    </div>

    <table>
      <tbody>
        ${rows}
      </tbody>
    </table>

    <div class="totals">
      <div class="tot-row"><span>Subtotal:</span><strong>${data.subtotal.toLocaleString()} ${curr}</strong></div>
      ${typeof data.vat === 'number' && data.vat > 0 ? `<div class="tot-row"><span>VAT (15%):</span><strong>${data.vat.toLocaleString()} ${curr}</strong></div>` : ''}
      ${typeof data.serviceCharge === 'number' && data.serviceCharge > 0 ? `<div class="tot-row"><span>Service Charge (10%):</span><strong>${data.serviceCharge.toLocaleString()} ${curr}</strong></div>` : ''}
      <div class="grand"><span>Total Paid:</span><span>${data.total.toLocaleString()} ${curr}</span></div>
    </div>

    <div style="margin-top:20px;padding:16px;border-radius:16px;background:#FAF8F5;border:1.5px dashed #D4AF37;display:flex;align-items:center;gap:16px;">
      <img src="${escapeHtml(qrImgUrl)}" alt="Receipt Verification QR Code" style="width:110px;height:110px;border-radius:12px;border:1px solid #E5DDD5;background:#fff;padding:6px;flex-shrink:0;" />
      <div style="font-family:system-ui,sans-serif;font-size:11px;color:#5C5048;line-height:1.5;">
        <div style="font-weight:700;color:#183B36;font-size:12px;margin-bottom:4px;">STAFF PAYMENT VERIFICATION QR</div>
        <div>Receptionist or Waiter: scan this QR code to verify payment authenticity and mark order/folio settled.</div>
        <div style="margin-top:6px;font-family:monospace;font-size:10px;color:#8B7355;word-break:break-all;">Ref: ${escapeHtml(data.reference)}</div>
        <a href="${escapeHtml(verifyUrl)}" style="display:inline-block;margin-top:4px;color:#A05C3B;font-weight:700;text-decoration:none;">Open Verification Link →</a>
      </div>
    </div>

    <div class="actions">
      <button class="btn" onclick="window.print()">Print / Save as PDF</button>
    </div>
  </div>
</body>
</html>`;
}

export function downloadOfficialReceipt(data: OfficialReceiptData) {
  if (typeof window === 'undefined') return;
  const html = buildReceiptHtml(data);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeRef = (data.reference || 'Receipt').replace(/[^a-zA-Z0-9_-]/g, '_');
  a.href = url;
  a.download = `Golden-Hotel-Receipt-${safeRef}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadReceiptScreenshot(data: OfficialReceiptData) {
  if (typeof window === 'undefined') return;
  const curr = data.currency || 'ETB';
  const issued = data.issuedAt || new Date().toLocaleString();
  const verifyUrl = getReceiptVerifyUrl(data);

  const width = 900;
  const items = data.items || [];
  const height = 760 + Math.max(1, items.length) * 56;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Outer ivory background
  ctx.fillStyle = '#EDE8DF';
  ctx.fillRect(0, 0, width, height);

  // White receipt card
  const cx = 44;
  const cy = 40;
  const cw = width - 88;
  const ch = height - 80;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(cx, cy, cw, ch, 28);
  ctx.fill();
  ctx.strokeStyle = '#E5DDD5';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Emerald top banner
  ctx.fillStyle = '#183B36';
  ctx.beginPath();
  ctx.roundRect(cx, cy, cw, 136, [28, 28, 0, 0]);
  ctx.fill();

  ctx.fillStyle = '#D4AF37';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('GOLDEN HOTEL & RESORT', width / 2, cy + 56);

  ctx.fillStyle = '#F7F4EE';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText(`${data.receiptType} • Addis Ababa`, width / 2, cy + 86);

  ctx.fillStyle = '#86EFAC';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(`✓ ${data.statusLabel.toUpperCase()}`, width / 2, cy + 114);

  // Metadata rows
  let y = cy + 178;
  const padX = cx + 40;
  const rightX = cx + cw - 40;
  const drawRow = (label: string, val: string, boldVal = false, valColor = '#183B36') => {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#8B7355';
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText(label, padX, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = valColor;
    ctx.font = `${boldVal ? 'bold ' : ''}15px system-ui, sans-serif`;
    ctx.fillText(val.slice(0, 48), rightX, y);
    y += 32;
  };

  drawRow('Receipt / Booking Ref:', data.reference, true);
  drawRow('Guest Name:', data.guestName || 'Golden Guest', true);
  if (data.guestPhone) drawRow('Phone:', data.guestPhone);
  drawRow('Room / Location:', data.location || 'Golden Hotel', true);
  drawRow('Payment Method:', data.paymentMethod || 'Confirmed', true, '#A05C3B');
  if (data.paymentReference) drawRow('Chapa Tx Ref:', data.paymentReference, true);
  if (data.telebirrReference) drawRow('Telebirr Ref:', data.telebirrReference, true);
  drawRow('Issued At:', issued);

  // Divider
  y += 6;
  ctx.strokeStyle = '#EDE8DF';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padX, y);
  ctx.lineTo(rightX, y);
  ctx.stroke();
  y += 30;

  // Items
  items.forEach((it) => {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#183B36';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(`${it.qty}× ${it.name}`.slice(0, 46), padX, y);
    ctx.textAlign = 'right';
    ctx.fillText(`${it.totalPrice.toLocaleString()} ${curr}`, rightX, y);
    y += 22;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#8B7355';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(`${it.unitPrice.toLocaleString()} ${curr} each`, padX, y);
    y += 32;
  });

  // Total box
  y += 4;
  ctx.fillStyle = '#FAF8F5';
  ctx.beginPath();
  ctx.roundRect(padX, y, cw - 80, 62, 16);
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#183B36';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('Total Amount', padX + 20, y + 38);
  ctx.textAlign = 'right';
  ctx.fillText(`${data.total.toLocaleString()} ${curr}`, rightX - 20, y + 38);
  y += 88;

  // QR Verification Box
  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.roundRect(padX, y, cw - 80, 150, 18);
  ctx.stroke();
  ctx.setLineDash([]);

  try {
    const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
      width: 124,
      margin: 1,
      errorCorrectionLevel: 'H',
      color: { dark: '#183B36', light: '#FFFFFF' },
    });
    const qrImg = new Image();
    await new Promise<void>((resolve) => {
      qrImg.onload = () => resolve();
      qrImg.onerror = () => resolve();
      qrImg.src = qrDataUrl;
    });
    const qrX = padX + 14;
    const qrY = y + 13;
    const qrSize = 124;
    ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);

    // Center "GH" logo badge on PNG QR
    const cxQr = qrX + qrSize / 2;
    const cyQr = qrY + qrSize / 2;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(cxQr, cyQr, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#183B36';
    ctx.beginPath();
    ctx.arc(cxQr, cyQr, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#D4AF37';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#D4AF37';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('GH', cxQr, cyQr + 4.5);
  } catch {}

  ctx.textAlign = 'left';
  ctx.fillStyle = '#183B36';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('STAFF PAYMENT VERIFICATION QR', padX + 158, y + 48);
  ctx.fillStyle = '#5C5048';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('Receptionist or Waiter: scan this QR code', padX + 158, y + 76);
  ctx.fillText('to verify booking & payment authenticity.', padX + 158, y + 98);
  ctx.fillStyle = '#A05C3B';
  ctx.font = 'bold 13px monospace';
  ctx.fillText(`Ref: ${data.reference}`, padX + 158, y + 126);

  const pngUrl = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  const safeRef = (data.reference || 'Receipt').replace(/[^a-zA-Z0-9_-]/g, '_');
  a.href = pngUrl;
  a.download = `Golden-Hotel-Receipt-${safeRef}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
