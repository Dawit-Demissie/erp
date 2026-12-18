'use client';

import React from 'react';
import Link from 'next/link';
import {
  Users,
  Clock,
  CalendarCheck,
  UserPlus,
  Briefcase,
  AlertCircle,
  CheckCircle2,
  TrendingUp,
  FileSpreadsheet,
} from 'lucide-react';
import RoleDashboardShell from '@/components/RoleDashboardShell';
import { useLanguage } from '@/context/LanguageContext';
import { useToast } from '@/context/ToastContext';

export default function HRDashboard() {
  const { lang } = useLanguage();
  const { showToast, broadcastToast } = useToast();

  const handleApproveLeave = () => {
    showToast(
      'success',
      lang === 'am' ? 'የእረፍት ፍቃድ ጸደቀ' : 'Staff Leave Approved',
      lang === 'am'
        ? 'የ 2 ሰራተኞች አመታዊ ፍቃድ እና የ 2 ሰራተኞች ህክምና ፍቃድ በሰው ኃይል ክፍል ጸድቋል።'
        : 'Pending annual and medical leave requests approved and logged to roster.'
    );
  };

  const handleExportTimesheet = (e: React.MouseEvent) => {
    e.preventDefault();
    showToast(
      'info',
      lang === 'am' ? 'የፈረቃ መዝገብ ተዘጋጀ' : 'Timesheet Generated',
      lang === 'am'
        ? 'የሰራተኞች የሳምንቱ የመገኘት እና የሰዓት መዝገብ (Shift Timesheet) በተሳካ ሁኔታ ተዘጋጅቷል።'
        : 'Weekly shift roster and biometric attendance records compiled.'
    );
  };

  return (
    <RoleDashboardShell
      role="HR Manager"
      title={{ en: 'HR & Staff Management', am: 'የሰው ኃይል እና የሰራተኞች አስተዳደር' }}
      subtitle={{
        en: 'Staff attendance monitoring, shift rosters, employee directory, leave management & payroll metrics',
        am: 'የሰራተኞች የሰዓት መቆጣጠሪያ፣ ፈረቃ መርሃ-ግብር፣ የሰራተኞች መረጃ እና የደመወዝ ስሌት',
      }}
      icon={<Users className="w-8 h-8 text-[#183B36]" />}
      quickLinks={[
        { label: { en: 'Attendance & Roster', am: 'የመገኘት መዝገብ' }, href: '/dashboard/attendance', icon: <Clock className="w-4 h-4" /> },
        { label: { en: 'Staff Directory', am: 'የሰራተኞች ዝርዝር' }, href: '/dashboard/users', icon: <Users className="w-4 h-4" /> },
      ]}
    >
      <div className="space-y-6">
        {/* HR KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#F7F4EE] border border-[#E5DDD5] p-5 rounded-2xl space-y-1 shadow-xs">
            <div className="flex items-center justify-between text-xs font-bold text-[#183B36]">
              <span>{lang === 'am' ? 'ጠቅላላ ሰራተኞች' : 'Total Headcount'}</span>
              <Users className="w-4 h-4 text-[#D4AF37]" />
            </div>
            <p className="text-2xl font-bold font-serif text-[#183B36]">48 Staff</p>
            <p className="text-[10px] text-emerald-700 font-bold">100% active roster</p>
          </div>

          <div className="bg-[#F7F4EE] border border-[#E5DDD5] p-5 rounded-2xl space-y-1 shadow-xs">
            <div className="flex items-center justify-between text-xs font-bold text-emerald-800">
              <span>{lang === 'am' ? 'ዛሬ የተገኙ' : 'On-Duty Today'}</span>
              <CalendarCheck className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="text-2xl font-bold font-serif text-emerald-800">36 / 38</p>
            <p className="text-[10px] text-emerald-700 font-bold">94.7% attendance rate</p>
          </div>

          <div className="bg-[#F7F4EE] border border-[#E5DDD5] p-5 rounded-2xl space-y-1 shadow-xs">
            <div className="flex items-center justify-between text-xs font-bold text-amber-800">
              <span>{lang === 'am' ? 'በእረፍት/ፍቃድ ላይ' : 'On Approved Leave'}</span>
              <Clock className="w-4 h-4 text-amber-600" />
            </div>
            <p className="text-2xl font-bold font-serif text-amber-800">4 Staff</p>
            <p className="text-[10px] text-amber-700">2 Annual • 2 Sick leave</p>
          </div>

          <div className="bg-[#F7F4EE] border border-[#E5DDD5] p-5 rounded-2xl space-y-1 shadow-xs">
            <div className="flex items-center justify-between text-xs font-bold text-[#8B7355]">
              <span>{lang === 'am' ? 'ወርሃዊ የደመወዝ ድምር' : 'Estimated Monthly Payroll'}</span>
              <TrendingUp className="w-4 h-4 text-[#183B36]" />
            </div>
            <p className="text-2xl font-bold font-serif text-[#183B36]">ETB 348,000</p>
            <p className="text-[10px] text-[#8B7355]">Disbursement: 28th of month</p>
          </div>
        </div>

        {/* Live Attendance Table & Department Roster */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white border border-[#E5DDD5] rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-[#F0EBE1] pb-3">
              <h3 className="font-bold text-[#183B36] flex items-center gap-2">
                <Clock className="w-5 h-5 text-[#D4AF37]" />
                {lang === 'am' ? 'የዛሬ የፈረቃ መግቢያ ሰዓት (Shift Clock-ins)' : "Today's Staff Clock-in Stream"}
              </h3>
              <Link href="/dashboard/attendance" className="text-xs font-bold text-[#D4AF37] hover:underline">
                {lang === 'am' ? 'ሁሉንም እይ' : 'View Full Logs'} &rarr;
              </Link>
            </div>

            <div className="divide-y divide-[#F7F4EE] text-sm">
              {[
                { name: 'Bethlehem T.', dept: 'Front Desk / Reception', shift: 'Morning (07:00 - 15:30)', time: '06:54 AM', status: 'On-Time' },
                { name: 'Kassahun M.', dept: 'Kitchen Head Chef', shift: 'Morning (06:30 - 15:00)', time: '06:28 AM', status: 'On-Time' },
                { name: 'Selamawit D.', dept: 'Housekeeping Lead', shift: 'Morning (08:00 - 16:30)', time: '07:55 AM', status: 'On-Time' },
                { name: 'Henok G.', dept: 'Main Gate Security', shift: 'Day Shift (06:00 - 18:00)', time: '05:50 AM', status: 'On-Time' },
                { name: 'Tigist A.', dept: 'Restaurant Server', shift: 'Morning (07:30 - 16:00)', time: '07:44 AM', status: 'Late (+14m)' },
              ].map((rec, idx) => (
                <div key={idx} className="py-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-[#183B36]/10 text-[#183B36] flex items-center justify-center font-bold text-xs">
                      {rec.name.split(' ').map(n => n[0]).join('')}
                    </div>
                    <div>
                      <p className="font-bold text-[#183B36]">{rec.name}</p>
                      <p className="text-xs text-[#8B7355]">{rec.dept} • {rec.shift}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold ${
                      rec.status === 'On-Time' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                    }`}>
                      {rec.status}
                    </span>
                    <p className="text-[11px] text-gray-500 mt-0.5">{rec.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Department Breakdown */}
          <div className="bg-white border border-[#E5DDD5] rounded-2xl p-6 shadow-xs space-y-4">
            <h3 className="font-bold text-[#183B36] flex items-center gap-2 border-b border-[#F0EBE1] pb-3">
              <Briefcase className="w-5 h-5 text-[#183B36]" />
              {lang === 'am' ? 'የክፍሎች ሰራተኞች ስርጭት' : 'Headcount by Department'}
            </h3>
            <div className="space-y-3">
              {[
                { dept: 'Housekeeping & Laundry', count: 14, pct: '29%' },
                { dept: 'Food & Beverage / Kitchen', count: 16, pct: '33%' },
                { dept: 'Front Desk & Concierge', count: 8, pct: '17%' },
                { dept: 'Security & Surveillance', count: 6, pct: '13%' },
                { dept: 'Finance & Administration', count: 4, pct: '8%' },
              ].map((d, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex justify-between text-xs font-bold text-[#183B36]">
                    <span>{d.dept}</span>
                    <span className="text-[#8B7355]">{d.count} staff ({d.pct})</span>
                  </div>
                  <div className="w-full bg-[#E5DDD5] h-2 rounded-full overflow-hidden">
                    <div className="bg-[#183B36] h-full rounded-full" style={{ width: d.pct }} />
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-[#F0EBE1] flex flex-col gap-2">
              <button
                type="button"
                onClick={handleApproveLeave}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl transition cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4 text-amber-200" />
                <span>{lang === 'am' ? 'የ 4 ሰራተኞች ፍቃድ አፅድቅ' : 'Approve 4 Pending Leaves'}</span>
              </button>
              <button
                type="button"
                onClick={handleExportTimesheet}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 bg-[#183B36] hover:bg-[#122e2a] text-[#D4AF37] text-xs font-bold rounded-xl transition cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4 text-[#D4AF37]" />
                <span>{lang === 'am' ? 'የተሟላ የፈረቃ ዝርዝር አውርድ' : 'Export Shift Timesheet'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </RoleDashboardShell>
  );
}
