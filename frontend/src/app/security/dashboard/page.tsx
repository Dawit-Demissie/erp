'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ShieldAlert,
  ShieldCheck,
  Eye,
  Car,
  KeyRound,
  AlertTriangle,
  Clock,
  CheckCircle2,
  FileText,
  Video,
  Radio,
} from 'lucide-react';
import RoleDashboardShell from '@/components/RoleDashboardShell';
import { useLanguage } from '@/context/LanguageContext';
import { useToast } from '@/context/ToastContext';

export default function SecurityDashboard() {
  const { lang } = useLanguage();
  const { showToast, broadcastToast } = useToast();
  const [patrolRound, setPatrolRound] = useState<'In Progress' | 'Completed'>('In Progress');
  const [checkpoints, setCheckpoints] = useState([
    { spot: 'Main Lobby & Front Gate', status: 'Checked (10:00 AM)', ok: true },
    { spot: 'Basement Parking & Generator Room', status: 'Checked (10:15 AM)', ok: true },
    { spot: 'Rear Kitchen Exit & Waste Bay', status: 'Checked (10:30 AM)', ok: true },
    { spot: 'Upper Guest Floors (2 - 5)', status: 'In Progress (Officer Dawit)', ok: false },
    { spot: 'Rooftop Lounge & Water Tanks', status: 'Scheduled (11:00 AM)', ok: false },
  ]);

  const toggleCheckpoint = (index: number) => {
    const updated = [...checkpoints];
    updated[index].ok = !updated[index].ok;
    updated[index].status = updated[index].ok
      ? `Checked (${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`
      : 'In Progress';
    setCheckpoints(updated);

    showToast(
      'success',
      lang === 'am' ? 'የጥበቃ ዙርያ ተመዘገበ' : 'Checkpoint Recorded',
      lang === 'am'
        ? `"${updated[index].spot}" የጥበቃ ዙርያ ፍተሻ ተረጋግጧል።`
        : `Checkpoint "${updated[index].spot}" verified and logged.`
    );
  };

  const handleTriggerAlert = () => {
    broadcastToast(
      'error',
      lang === 'am' ? '🚨 አስቸኳይ የደህንነት ማስጠንቀቂያ!' : '🚨 Security Incident Alert!',
      lang === 'am'
        ? 'ከዋናው በር የደህንነት ክፍል ማስጠንቀቂያ ተልኳል፡ ስራ አስኪያጁ እና የፊት ዴስክ ተረድተው እርምጃ ይውሰዱ።'
        : 'Emergency incident broadcasted to Duty Manager and Front Desk team.',
      ['Hotel Manager', 'Manager', 'Receptionist', 'Front Desk', 'Admin', 'Super Admin']
    );
  };

  return (
    <RoleDashboardShell
      role="Security"
      title={{ en: 'Security & Surveillance Command', am: 'የደህንነት እና የቁጥጥር ማዕከል' }}
      subtitle={{
        en: 'Premises gate vehicle access, visitor logs, CCTV camera status, patrol checkpoints & incident escalation',
        am: 'የግቢ መግቢያ መኪኖች እና እንግዶች ምዝገባ፣ የደህንነት ካሜራ ቁጥጥር፣ የጥበቃ ዙር እና አደጋ ሪፖርት',
      }}
      icon={<ShieldAlert className="w-8 h-8 text-rose-600" />}
      quickLinks={[
        { label: { en: 'Daily Activity Logs', am: 'የእለት እንቅስቃሴ' }, href: '/dashboard/reports', icon: <FileText className="w-4 h-4" /> },
        { label: { en: 'Guest Key Logs', am: 'የቁልፍ ቁጥጥር' }, href: '/dashboard/rooms', icon: <KeyRound className="w-4 h-4" /> },
      ]}
    >
      <div className="space-y-6">
        {/* Security KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#F7F4EE] border border-[#E5DDD5] p-5 rounded-2xl space-y-1 shadow-xs">
            <div className="flex items-center justify-between text-xs font-bold text-emerald-800">
              <span>{lang === 'am' ? 'የደህንነት ሁኔታ' : 'Perimeter Status'}</span>
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="text-2xl font-bold font-serif text-emerald-700">SECURE</p>
            <p className="text-[10px] text-emerald-700 font-bold">All 6 checkposts manned</p>
          </div>

          <div className="bg-[#F7F4EE] border border-[#E5DDD5] p-5 rounded-2xl space-y-1 shadow-xs">
            <div className="flex items-center justify-between text-xs font-bold text-[#183B36]">
              <span>{lang === 'am' ? 'የተመዘገቡ መኪኖች' : 'Vehicles Parked'}</span>
              <Car className="w-4 h-4 text-[#D4AF37]" />
            </div>
            <p className="text-2xl font-bold font-serif text-[#183B36]">18 Cars</p>
            <p className="text-[10px] text-[#8B7355]">14 Guest • 4 Staff / Official</p>
          </div>

          <div className="bg-[#F7F4EE] border border-[#E5DDD5] p-5 rounded-2xl space-y-1 shadow-xs">
            <div className="flex items-center justify-between text-xs font-bold text-[#183B36]">
              <span>{lang === 'am' ? 'ካሜራዎች' : 'CCTV Feeds Active'}</span>
              <Video className="w-4 h-4 text-blue-600" />
            </div>
            <p className="text-2xl font-bold font-serif text-[#183B36]">24 / 24</p>
            <p className="text-[10px] text-emerald-700 font-bold">100% Signal Online</p>
          </div>

          <div className="bg-[#F7F4EE] border border-[#E5DDD5] p-5 rounded-2xl space-y-1 shadow-xs">
            <div className="flex items-center justify-between text-xs font-bold text-rose-800">
              <span>{lang === 'am' ? 'ያልተፈቱ አደጋዎች' : 'Open Incident Reports'}</span>
              <AlertTriangle className="w-4 h-4 text-rose-600" />
            </div>
            <p className="text-2xl font-bold font-serif text-rose-700">0 Active</p>
            <p className="text-[10px] text-gray-500">No unresolved breaches</p>
          </div>
        </div>

        {/* Patrol Checklist & Gate Entry Logs */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Gate Logs */}
          <div className="lg:col-span-2 bg-white border border-[#E5DDD5] rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-[#F0EBE1] pb-3">
              <h3 className="font-bold text-[#183B36] flex items-center gap-2">
                <Car className="w-5 h-5 text-[#D4AF37]" />
                {lang === 'am' ? 'የዋና በር የመኪና እና የእንግዳ ምዝገባ' : 'Main Gate Vehicle & Visitor Access Stream'}
              </h3>
              <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Live Log
              </span>
            </div>

            <div className="divide-y divide-[#F7F4EE] text-sm">
              {[
                { plate: 'AA-3-B4821', driver: 'Abebe Bikila (Guest)', purpose: 'Room 204 Check-in Parking', time: '10:45 AM', type: 'IN' },
                { plate: 'ET-2-A1099', driver: 'Fresh Valley Supplies', purpose: 'Kitchen Vegetable Delivery', time: '09:30 AM', type: 'OUT' },
                { plate: 'AA-2-C9381', driver: 'Hanna Solomon (Guest)', purpose: 'Executive Suite 305', time: '09:12 AM', type: 'IN' },
                { plate: 'UN-4-99211', driver: 'UN Diplomatic Delegation', purpose: 'Conference Hall A Access', time: '08:40 AM', type: 'IN' },
                { plate: 'ET-3-88321', driver: 'Linen Care Express', purpose: 'Laundry Dispatch pickup', time: '07:50 AM', type: 'OUT' },
              ].map((log, idx) => (
                <div key={idx} className="py-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className={`px-2 py-1 rounded text-xs font-mono font-bold ${
                      log.type === 'IN' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-gray-100 text-gray-700 border border-gray-300'
                    }`}>
                      {log.type}
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-[#183B36]">{log.plate}</span>
                        <span className="text-xs text-gray-500 font-sans">({log.driver})</span>
                      </div>
                      <p className="text-xs text-[#8B7355]">{log.purpose}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-mono text-gray-500">{log.time}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Guard Patrol Status & Incident Log Action */}
          <div className="space-y-6">
            <div className="bg-white border border-[#E5DDD5] rounded-2xl p-6 shadow-xs space-y-4">
              <h3 className="font-bold text-[#183B36] flex items-center gap-2 border-b border-[#F0EBE1] pb-3">
                <Radio className="w-5 h-5 text-[#183B36]" />
                {lang === 'am' ? 'የጥበቃ ዙርያ ቼክሊስት' : 'Hourly Patrol Checkpoints'}
              </h3>
              <div className="space-y-2.5 text-xs">
                {checkpoints.map((pt, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => toggleCheckpoint(i)}
                    className="w-full text-left flex items-center justify-between p-2.5 bg-[#F7F4EE] hover:bg-white rounded-xl border border-[#E5DDD5] hover:border-[#183B36] transition cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      {pt.ok ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                      )}
                      <div>
                        <p className="font-bold text-[#183B36]">{pt.spot}</p>
                        <p className="text-[10px] text-[#8B7355]">{pt.status}</p>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold text-[#D4AF37]">
                      {pt.ok ? (lang === 'am' ? 'ጸድቋል' : 'Verified') : (lang === 'am' ? 'ፍተሻ መዝግብ' : 'Verify')}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-rose-50 border border-rose-200 rounded-2xl p-5 shadow-xs space-y-3">
              <div className="flex items-center gap-2 text-rose-800 font-bold text-sm">
                <ShieldAlert className="w-5 h-5 text-rose-600" />
                {lang === 'am' ? 'አስቸኳይ የደህንነት ሪፖርት' : 'Security Incident Escalation'}
              </div>
              <p className="text-xs text-rose-700">
                {lang === 'am'
                  ? 'ያልተፈቀደ መግቢያ ወይም አጠራጣሪ ነገር ሲኖር ወዲያውኑ ለሆቴል ስራ አስኪያጅ ያሳውቁ።'
                  : 'Report unauthorized entries, lost keycards, or suspicious luggage directly to duty manager.'}
              </p>
              <button
                type="button"
                onClick={handleTriggerAlert}
                className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 active:scale-98 text-white text-xs font-bold rounded-xl transition shadow-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                <ShieldAlert className="w-4 h-4" />
                <span>{lang === 'am' ? 'የአደጋ ማስጠንቀቂያ ላክ (Broadcast)' : 'Trigger Security Alert'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </RoleDashboardShell>
  );
}
