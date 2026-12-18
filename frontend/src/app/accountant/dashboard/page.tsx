'use client';

import React from 'react';
import Link from 'next/link';
import {
  DollarSign,
  Banknote,
  FileText,
  TrendingUp,
  AlertTriangle,
  Download,
  Receipt,
  CreditCard,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Printer,
} from 'lucide-react';
import RoleDashboardShell from '@/components/RoleDashboardShell';
import { useLanguage } from '@/context/LanguageContext';
import { useToast } from '@/context/ToastContext';

export default function AccountantDashboard() {
  const { lang } = useLanguage();
  const { showToast, broadcastToast } = useToast();

  const handleReconcileShift = () => {
    showToast(
      'success',
      lang === 'am' ? 'የጥሬ ገንዘብ ኦዲት ጸደቀ' : 'Shift Shortage Reconciled',
      lang === 'am'
        ? 'የ 800 ብር የፈረቃ ጉድለት ተመርምሮ ማረጋገጫ ተሰጥቶታል (Reconciled & Cleared)።'
        : 'ETB 800 shortage was verified and marked as resolved by Accounting.'
    );
  };

  const handleExportStatement = () => {
    showToast(
      'info',
      lang === 'am' ? 'የፋይናንስ መግለጫ ተዘጋጅቷል' : 'Audit Statement Ready',
      lang === 'am'
        ? 'የወሩ አጠቃላይ የተጣራ ገቢ እና ወጪ ሪፖርት ዝግጁ ሆኗል።'
        : 'Gross revenue and tax reconciliation report prepared for export.'
    );
  };

  return (
    <RoleDashboardShell
      role="Accountant"
      title={{ en: 'Finance & Accounting Dashboard', am: 'የሂሳብ እና የፋይናንስ ዳሽቦርድ' }}
      subtitle={{
        en: 'Revenue audit, cash drawer shortages ledger, invoices & multi-channel payment reconciliation',
        am: 'የገቢ ኦዲት፣ የካሽኞች የገንዘብ ጉድለት መዝገብ፣ ደረሰኞች እና የቴሌብር፣ ንግድ ባንክ እና ጥሬ ገንዘብ ማመሳከሪያ',
      }}
      icon={<DollarSign className="w-8 h-8 text-emerald-600" />}
      quickLinks={[
        { label: { en: 'Financial Reports', am: 'የፋይናንስ ሪፖርት' }, href: '/dashboard/reports', icon: <FileText className="w-4 h-4" /> },
        { label: { en: 'Cash Shortages', am: 'የጥሬ ገንዘብ ዘገባ' }, href: '/dashboard/attendance', icon: <Banknote className="w-4 h-4" /> },
        { label: { en: 'POS Revenue', am: 'የምግብ ቤት ገቢ' }, href: '/dashboard/pos', icon: <Receipt className="w-4 h-4" /> },
      ]}
    >
      <div className="space-y-6">
        {/* Accounting KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#F7F4EE] border border-[#E5DDD5] p-5 rounded-2xl space-y-1 shadow-xs">
            <div className="flex items-center justify-between text-xs font-bold text-emerald-800">
              <span>{lang === 'am' ? 'የክፍሎች የተጣራ ገቢ' : 'Room Stays Revenue'}</span>
              <DollarSign className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="text-2xl font-bold font-serif text-[#183B36]">ETB 28,540</p>
            <p className="text-[10px] text-emerald-700 font-bold">100% Invoiced & Tracked</p>
          </div>

          <div className="bg-[#F7F4EE] border border-[#E5DDD5] p-5 rounded-2xl space-y-1 shadow-xs">
            <div className="flex items-center justify-between text-xs font-bold text-[#8B6914]">
              <span>{lang === 'am' ? 'የምግብና መጠጥ ገቢ' : 'Restaurant & Bar Sales'}</span>
              <Receipt className="w-4 h-4 text-[#D4AF37]" />
            </div>
            <p className="text-2xl font-bold font-serif text-[#183B36]">ETB 9,910</p>
            <p className="text-[10px] text-[#8B7355]">POS register settlement</p>
          </div>

          <div className="bg-[#F7F4EE] border border-rose-200 p-5 rounded-2xl space-y-1 shadow-xs">
            <div className="flex items-center justify-between text-xs font-bold text-rose-800">
              <span>{lang === 'am' ? 'የጥሬ ገንዘብ ጉድለት' : 'Cash Shortages'}</span>
              <AlertTriangle className="w-4 h-4 text-rose-600" />
            </div>
            <p className="text-2xl font-bold font-serif text-rose-700">ETB 800</p>
            <p className="text-[10px] text-rose-600 font-bold">1 Shift Under Review</p>
          </div>

          <div className="bg-[#F7F4EE] border border-[#E5DDD5] p-5 rounded-2xl space-y-1 shadow-xs">
            <div className="flex items-center justify-between text-xs font-bold text-blue-800">
              <span>{lang === 'am' ? 'ዲጂታል ክፍያዎች' : 'Digital Payments'}</span>
              <CreditCard className="w-4 h-4 text-blue-600" />
            </div>
            <p className="text-2xl font-bold font-serif text-[#183B36]">68%</p>
            <p className="text-[10px] text-blue-700 font-bold">Telebirr & CBE Birr</p>
          </div>
        </div>

        {/* Ledger Navigation Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Link
            href="/dashboard/reports"
            className="p-6 bg-white border border-[#E5DDD5] hover:border-[#D4AF37] rounded-3xl transition shadow-xs space-y-3 group"
          >
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <FileText className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                Audit Ready
              </span>
            </div>
            <h3 className="font-serif font-bold text-lg text-[#183B36] group-hover:text-[#8B6914] flex items-center justify-between">
              <span>{lang === 'am' ? 'የፋይናንስ ኦዲት እና ሪፖርቶች' : 'Financial Statement & Export'}</span>
              <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-[#D4AF37] transition" />
            </h3>
            <p className="text-xs text-[#6B5E55]">
              {lang === 'am' ? 'የሆቴሉን አጠቃላይ ገቢ፣ የክፍሎች ገቢ እና የገንዘብ ጉድለት በPDF/Excel ያውርዱ' : 'View full gross revenue breakdowns, yield analytics, and generate downloadable audit records'}
            </p>
          </Link>

          <Link
            href="/dashboard/attendance"
            className="p-6 bg-white border border-[#E5DDD5] hover:border-rose-300 rounded-3xl transition shadow-xs space-y-3 group"
          >
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
                <Banknote className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-rose-700 bg-rose-50 px-2.5 py-1 rounded-full">
                Action Required
              </span>
            </div>
            <h3 className="font-serif font-bold text-lg text-[#183B36] group-hover:text-rose-700 flex items-center justify-between">
              <span>{lang === 'am' ? 'የካሽኞች ጉድለት መዝገብ' : 'Cash Drawer Discrepancy Ledger'}</span>
              <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-rose-500 transition" />
            </h3>
            <p className="text-xs text-[#6B5E55]">
              {lang === 'am' ? 'የሰራተኞችን የጥሬ ገንዘብ ጉድለት ይመዝግቡ፣ ይመርምሩ እና ተፈትቷል (Resolved) ብለው ያፅድቁ' : 'Review cashier discrepancy reports, inspect shift missing amounts, and approve resolutions'}
            </p>
          </Link>
        </div>

        {/* Quick Accounting Actions Bar */}
        <div className="bg-white border border-[#E5DDD5] rounded-3xl p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
          <div>
            <h4 className="font-serif font-bold text-[#183B36] text-sm">
              {lang === 'am' ? 'ፈጣን የሂሳብ እርምጃዎች' : 'Quick Financial Actions'}
            </h4>
            <p className="text-xs text-[#8B7355]">
              {lang === 'am' ? 'የጥሬ ገንዘብ ጉድለት መዝገብ ይመርምሩ ወይም ኦዲት ሪፖርት ያመንጩ' : 'Audit shift cash registers and trigger balance reconciliations'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleReconcileShift}
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition shadow-xs flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-200" />
              <span>{lang === 'am' ? 'ጉድለት አፅድቅ (Reconcile)' : 'Reconcile Shortages'}</span>
            </button>
            <button
              type="button"
              onClick={handleExportStatement}
              className="px-4 py-2 bg-[#183B36] hover:bg-[#122e2a] text-[#D4AF37] rounded-xl text-xs font-bold transition shadow-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>{lang === 'am' ? 'የገቢ መግለጫ አውርድ' : 'Export Statement'}</span>
            </button>
          </div>
        </div>
      </div>
    </RoleDashboardShell>
  );
}
