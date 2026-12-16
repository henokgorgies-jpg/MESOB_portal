'use client';

import { useState } from 'react';
import useSWR from 'swr';
import {
  MessageSquare,
  PlusCircle,
  Search,
  CheckCircle,
  Clock,
  ShieldAlert,
  ArrowRight,
  Building2,
  X
} from 'lucide-react';
import { fetcher, api } from '@/lib/api';
import { useLanguage } from '@/contexts/language-context';
import { formatDate } from '@/lib/utils';
import { toast } from 'sonner';

export default function CitizenComplaintsPage() {
  const { t } = useLanguage();
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [institutionId, setInstitutionId] = useState('');
  const [category, setCategory] = useState('SERVICE_DELAY');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);

  const { data: instData } = useSWR('/institutions?limit=50', fetcher);
  const {
    data: complaintsData,
    error: complaintsError,
    isLoading: complaintsLoading,
    mutate: refreshComplaints,
  } = useSWR('/complaints/my?limit=50', fetcher);

  const institutions = instData?.data || [];
  const complaints: any[] = Array.isArray(complaintsData?.data) ? complaintsData.data : [];
  const [lastAnonymousRef, setLastAnonymousRef] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject || !description) {
      toast.error(t('እባክዎ ርዕስ እና ዝርዝር መግለጫ ያስገቡ', 'Please provide subject and description'));
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/complaints', {
        institutionId: institutionId || undefined,
        category,
        subject,
        description,
        isAnonymous,
      });

      const newCmp = res.data.data;
      if (isAnonymous) {
        setLastAnonymousRef(newCmp.referenceNumber);
      } else {
        await refreshComplaints();
      }

      toast.success(
        `${t('ቅሬታዎ ገብቷል! የማጣቀሻ ቁጥር:', 'Complaint recorded! Ref:')} ${newCmp.referenceNumber}`
      );
      setModalOpen(false);
      setSubject('');
      setDescription('');
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Failed to submit complaint. Try again.';
      toast.error(Array.isArray(msg) ? msg.join(', ') : String(msg));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {t('ቅሬታ እና አስተያየት አስተዳደር', 'Complaints & Feedback')}
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            {t(
              'በአገልግሎት አሰጣጥ ላይ ቅሬታዎችን በምስጢር ያቅርቡ፤ የውሳኔ ሂደታቸውን ይከታተሉ',
              'Submit service delivery concerns confidentially and track resolution status'
            )}
          </p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 bg-amber-600 hover:bg-amber-700 text-white font-semibold text-sm px-4 py-2.5 rounded-xl shadow-sm transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <PlusCircle size={17} />
          {t('አዲስ ቅሬታ አቅርቡ', 'File Complaint')}
        </button>
      </div>

      {lastAnonymousRef && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2">
          <span>
            {t(
              'ማንነትዎ ሳይታወቅ የቀረበ ቅሬታ ከመለያዎ ጋር አይያያዝም፤ ሁኔታውን ለመከታተል ይህን ቁጥር ያስቀምጡ፡',
              'Anonymous complaints are not linked to your account. Save your tracking code:',
            )}{' '}
            <strong className="font-mono">{lastAnonymousRef}</strong>
          </span>
          <button
            onClick={() => setLastAnonymousRef(null)}
            className="text-amber-700 hover:text-amber-900 font-bold"
          >
            ✕
          </button>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {complaintsLoading ? (
          <div className="py-12 flex justify-center">
            <div className="w-7 h-7 border-2 border-amber-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : complaintsError ? (
          <div role="alert" className="p-8 text-center space-y-3">
            <p className="text-sm font-semibold text-red-700">
              {t('ቅሬታዎችን ከአገልጋዩ መጫን አልተቻለም።', 'Failed to load your complaints from server.')}
            </p>
            <button
              onClick={() => refreshComplaints()}
              className="px-4 py-2 bg-amber-600 text-white rounded-lg text-xs font-bold"
            >
              {t('እንደገና ሞክር', 'Retry')}
            </button>
          </div>
        ) : complaints.length === 0 ? (
          <div className="py-16 text-center">
            <MessageSquare size={44} className="mx-auto text-gray-300 mb-2" />
            <p className="text-sm font-semibold text-gray-600">
              {t('ምንም ቅሬታ አልተመዘገበም', 'No complaints on record')}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {complaints.map((c) => (
              <div key={c.id} className="p-5 sm:p-6 space-y-2 hover:bg-gray-50/70 transition-colors">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded">
                      {c.referenceNumber}
                    </span>
                    <span className="text-[11px] font-semibold bg-gray-100 text-gray-700 px-2 py-0.5 rounded-full">
                      {c.category}
                    </span>
                  </div>
                  <span className="text-xs text-amber-700 font-bold bg-amber-100/70 px-2.5 py-0.5 rounded-full">
                    {c.status}
                  </span>
                </div>
                <h3 className="font-bold text-gray-900 text-sm sm:text-base">{c.subject}</h3>
                <p className="text-xs text-gray-500">
                  {t(c.institution?.nameAm || c.institution?.nameEn || 'አጠቃላይ የMESOB ማዕከል', c.institution?.nameEn || 'MESOB Inspection Desk')} • {formatDate(c.createdAt)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5 animate-fade-in">
            <div className="flex items-center justify-between border-b pb-3">
              <h2 className="text-lg font-bold text-gray-900">
                {t('ቅሬታ ማቅረቢያ ቅጽ', 'Submit a Confidential Complaint')}
              </h2>
              <button onClick={() => setModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  {t('ተቋም (አማራጭ)', 'Target Institution')}
                </label>
                <select
                  value={institutionId}
                  onChange={(e) => setInstitutionId(e.target.value)}
                  className="w-full p-2.5 border border-gray-300 rounded-lg text-xs outline-none bg-white text-gray-900"
                >
                  <option value="">-- {t('ማዕከሉን በሙሉ ይመለከታል', 'General MESOB Center')} --</option>
                  {institutions.map((inst: any) => (
                    <option key={inst.id} value={inst.id}>
                      {t(inst.nameAm, inst.nameEn)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  {t('የቅሬታው ምድብ', 'Complaint Category')} *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full p-2.5 border border-gray-300 rounded-lg text-xs outline-none bg-white text-gray-900"
                >
                  <option value="SERVICE_DELAY">{t('የአገልግሎት መዘግየት', 'Service Delay')}</option>
                  <option value="STAFF_CONDUCT">{t('የሰራተኞች የስነ-ምግባር ጉድለት', 'Staff Conduct')}</option>
                  <option value="SERVICE_ACCESSIBILITY">{t('የአገልግሎት ተደራሽነት ችግር', 'Accessibility Issue')}</option>
                  <option value="TECHNICAL_ISSUE">{t('የቴክኒክ/ዲጂታል ችግር', 'Technical Issue')}</option>
                  <option value="GENERAL_SUGGESTION">{t('አጠቃላይ አስተያየት', 'General Suggestion')}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  {t('ርዕስ', 'Subject')} *
                </label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Summary of your concern..."
                  className="w-full p-2.5 border border-gray-300 rounded-lg text-xs outline-none text-gray-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  {t('ዝርዝር ማብራሪያ', 'Detailed Description')} *
                </label>
                <textarea
                  rows={4}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Explain clearly what happened, counter number, date, etc..."
                  className="w-full p-2.5 border border-gray-300 rounded-lg text-xs outline-none text-gray-900"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="anon"
                  checked={isAnonymous}
                  onChange={(e) => setIsAnonymous(e.target.checked)}
                  className="rounded text-primary-600 focus:ring-primary-500"
                />
                <label htmlFor="anon" className="text-xs text-gray-600 select-none">
                  {t('ማንነቴ እንዳይታወቅ (Anonymous submission)', 'Submit anonymously without linking my profile')}
                </label>
              </div>

              <div className="pt-3 border-t flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border rounded-lg text-xs font-semibold text-gray-600 hover:bg-gray-50"
                >
                  {t('ሰርዝ', 'Cancel')}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold shadow"
                >
                  {submitting ? t('በማስገባት ላይ...', 'Submitting...') : t('ቅሬታውን ላክ', 'Submit Complaint')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
