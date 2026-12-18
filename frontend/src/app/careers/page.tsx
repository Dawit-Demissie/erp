'use client';
import { useState, useEffect } from 'react';
import API from '@/services/api';
import { Briefcase, Send } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import PhoneInput from '@/components/PhoneInput';

interface Job {
  job_id: number;
  title: string;
  department: string;
  status: string;
}

export default function RecruitmentPage() {
  const { lang } = useLanguage();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [countryCode, setCountryCode] = useState('+251');
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [applicant, setApplicant] = useState({ applicant_name: '', phone_number: '', email: '', resume_url: '' });

  useEffect(() => {
    API.get('/hr/jobs')
      .then((res) => setJobs(res.data.data))
      .catch(() => setJobs([]));
  }, []);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedJob) return;

    if (!applicant.phone_number || applicant.phone_number.length !== 10) {
      setPhoneError(
        lang === 'am'
          ? 'እባክዎ ትክክለኛ ባለ 10 ዲጂት ስልክ ቁጥር ያስገቡ'
          : 'Please enter a valid 10-digit phone number'
      );
      return;
    }

    const fullPhone = `${countryCode} ${applicant.phone_number}`;

    await API.post('/hr/applications', {
      job_id: selectedJob.job_id,
      ...applicant,
      phone_number: fullPhone,
    }).catch(() => {});

    alert(
      lang === 'am'
        ? `ማመልከቻዎ ለ "${selectedJob.title}" በተሳካ ሁኔታ ተልኳል!`
        : `Your application for "${selectedJob.title}" has been successfully submitted!`
    );
    setShowApplyModal(false);
    setApplicant({ applicant_name: '', phone_number: '', email: '', resume_url: '' });
  };

  return (
    <div className="space-y-6 text-[#2C221E] p-6 max-w-5xl mx-auto">
      <div className="border-b border-[#EFECE6] pb-4">
        <h1 className="text-2xl font-serif font-bold text-[#1A1512]">
          {lang === 'am' ? 'የስራ ማስታወቂያዎች እና ቅጥር' : 'Job Postings & Recruitment'}
        </h1>
        <p className="text-sm text-[#6B5E55]">
          {lang === 'am' ? 'በወርቃማው ሆቴል ያሉ ክፍት የስራ መደቦች' : 'Open positions at Golden Hotel'}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {jobs.map((job) => (
          <div key={job.job_id} className="bg-white border border-[#EFECE6] p-6 rounded-2xl shadow-sm space-y-4">
            <div className="flex justify-between items-start">
              <div>
                <span className="px-3 py-1 text-xs font-semibold rounded-full bg-[#FDFBF7] text-[#9A7B1C] border border-[#EFECE6]">
                  {job.department}
                </span>
                <h3 className="font-serif font-bold text-lg text-[#1A1512] mt-2">{job.title}</h3>
              </div>
              <Briefcase className="h-6 w-6 text-[#D4AF37]" />
            </div>
            <button
              onClick={() => {
                setSelectedJob(job);
                setPhoneError(null);
                setShowApplyModal(true);
              }}
              className="w-full py-2.5 bg-[#1A1512] hover:bg-[#D4AF37] text-white text-sm font-medium rounded-xl transition shadow"
            >
              {lang === 'am' ? 'ለዚህ ስራ አመለክት' : 'Apply for this Position'}
            </button>
          </div>
        ))}
      </div>

      {showApplyModal && selectedJob && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-8 w-full max-w-lg shadow-2xl space-y-6 animate-in zoom-in-95 duration-200">
            <h2 className="text-xl font-serif font-bold text-[#1A1512]">
              {lang === 'am' ? 'ማመልከቻ - ' : 'Application - '}{selectedJob.title}
            </h2>
            <form onSubmit={handleApply} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#6B5E55] mb-1">
                  {lang === 'am' ? 'ሙሉ ስም' : 'Full Name'}
                </label>
                <input
                  required
                  placeholder={lang === 'am' ? 'ሙሉ ስም' : 'Full Name'}
                  value={applicant.applicant_name}
                  onChange={(e) => setApplicant({ ...applicant, applicant_name: e.target.value })}
                  className="w-full px-4 py-2.5 bg-[#FDFBF7] border border-[#EFECE6] rounded-xl focus:ring-2 focus:ring-[#D4AF37] focus:outline-none text-xs font-medium"
                />
              </div>

              <div>
                <PhoneInput
                  countryCode={countryCode}
                  onCountryCodeChange={setCountryCode}
                  phoneNumber={applicant.phone_number}
                  onPhoneNumberChange={(phone) => {
                    setApplicant({ ...applicant, phone_number: phone });
                    if (phoneError) setPhoneError(null);
                  }}
                  errorMessage={phoneError || undefined}
                  isDark={false}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#6B5E55] mb-1">
                  {lang === 'am' ? 'ኢሜይል' : 'Email Address'}
                </label>
                <input
                  required
                  type="email"
                  placeholder={lang === 'am' ? 'ኢሜይል' : 'Email Address'}
                  value={applicant.email}
                  onChange={(e) => setApplicant({ ...applicant, email: e.target.value })}
                  className="w-full px-4 py-2.5 bg-[#FDFBF7] border border-[#EFECE6] rounded-xl focus:ring-2 focus:ring-[#D4AF37] focus:outline-none text-xs font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#6B5E55] mb-1">
                  {lang === 'am' ? 'የሲቪ / ሬዙሜ ሊንክ' : 'CV / Resume Link'}
                </label>
                <input
                  required
                  placeholder="https://..."
                  value={applicant.resume_url}
                  onChange={(e) => setApplicant({ ...applicant, resume_url: e.target.value })}
                  className="w-full px-4 py-2.5 bg-[#FDFBF7] border border-[#EFECE6] rounded-xl focus:ring-2 focus:ring-[#D4AF37] focus:outline-none text-xs font-medium"
                />
              </div>

              <div className="flex gap-4 pt-4">
                <button
                  type="button"
                  onClick={() => setShowApplyModal(false)}
                  className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-[#6B5E55] font-medium rounded-xl transition"
                >
                  {lang === 'am' ? 'ይቅር' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 bg-[#D4AF37] hover:bg-[#C5A028] text-white font-medium rounded-xl shadow-md transition flex items-center justify-center gap-2"
                >
                  <Send className="h-4 w-4" /> {lang === 'am' ? 'ላክ' : 'Submit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
