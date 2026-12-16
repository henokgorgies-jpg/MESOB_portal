'use client';

import { useState } from 'react';
import useSWR from 'swr';
import {
  MessageSquare,
  Search,
  Filter,
  CheckCircle,
  Clock,
  Building2,
  AlertCircle,
  Eye,
  Check,
  X
} from 'lucide-react';
import { fetcher, api } from '@/lib/api';
import { formatDate } from '@/lib/utils';
import { toast } from 'sonner';
import { useLanguage } from '@/contexts/language-context';

export default function AdminComplaintsPage() {
  const { t } = useLanguage();
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [selectedComplaint, setSelectedComplaint] = useState<any>(null);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [updating, setUpdating] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const params = new URLSearchParams();
  params.set('page', String(page));
  params.set('limit', '20');
  if (statusFilter) params.set('status', statusFilter);
  const { data, error, mutate, isLoading } = useSWR(`/complaints?${params}`, fetcher);
  const statusLabel = (status: string) => {
    const labels: Record<string, [string, string]> = {
      SUBMITTED: ['ገብቷል', 'Submitted'],
      UNDER_REVIEW: ['በግምገማ ላይ', 'Under Review'],
      ASSIGNED: ['ተመድቧል', 'Assigned'],
      IN_PROGRESS: ['በሂደት ላይ', 'In Progress'],
      RESOLVED: ['ተፈትቷል', 'Resolved'],
      REJECTED: ['ውድቅ ተደርጓል', 'Rejected'],
      CLOSED: ['ተዘግቷል', 'Closed'],
    };
    return labels[status] ? t(...labels[status]) : status.replaceAll('_', ' ');
  };

  const VALID_TRANSITIONS: Record<string, string[]> = {
    SUBMITTED: ['UNDER_REVIEW', 'IN_PROGRESS', 'RESOLVED', 'REJECTED', 'CLOSED'],
    UNDER_REVIEW: ['IN_PROGRESS', 'RESOLVED', 'REJECTED', 'CLOSED'],
    ASSIGNED: ['IN_PROGRESS', 'RESOLVED', 'REJECTED', 'CLOSED'],
    IN_PROGRESS: ['RESOLVED', 'REJECTED', 'CLOSED'],
    RESOLVED: ['CLOSED'],
    REJECTED: ['CLOSED'],
    CLOSED: [],
  };

  const complaints: any[] = Array.isArray(data?.data) ? data.data : [];
  const totalPages = data?.total ? Math.max(1, Math.ceil(Number(data.total) / 20)) : 1;

  const handleUpdateStatus = async (status: string) => {
    if (!selectedComplaint) return;
    setUpdating(true);
    setModalError(null);
    try {
      await api.put(`/complaints/${selectedComplaint.id}/status`, {
        status,
        notes: resolutionNotes.trim() || `Status updated to ${status}`,
      });
      toast.success(`${t('የቅሬታው ሁኔታ ወደ', 'Complaint status marked as')} ${statusLabel(status)}`);
      setSelectedComplaint(null);
      setResolutionNotes('');
      await mutate();
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        t('የቅሬታውን ሁኔታ ማዘመን አልተቻለም። እባክዎ ፈቃድዎንና ግንኙነትዎን ያረጋግጡ።', 'Failed to update complaint status. Please verify permissions and valid transition.');
      const displayMsg = Array.isArray(msg) ? msg.join(', ') : String(msg);
      setModalError(displayMsg);
      toast.error(displayMsg);
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          {t('የዜጎች ቅሬታዎችና የጥራት ማሻሻያ ጉዳዮች', 'Citizen Complaints & Quality Escalations')}
        </h1>
        <p className="text-xs text-gray-500 mt-0.5">
          {t('የሕዝብ አገልግሎት ቅሬታዎችን ይመርምሩ፣ ይመድቡና መፍትሄ ይስጡ', 'Review, investigate, assign, and resolve public service delivery complaints')}
        </p>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-3 rounded-xl border border-gray-200 shadow-sm flex flex-wrap gap-2">
        {['', 'SUBMITTED', 'UNDER_REVIEW', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'REJECTED', 'CLOSED'].map((st) => (
          <button
            key={st}
            onClick={() => {
              setStatusFilter(st);
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              statusFilter === st
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {st ? statusLabel(st) : t('ሁሉም ቅሬታዎች', 'All Complaints')}
          </button>
        ))}
      </div>

      {/* Complaints Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-12 flex justify-center">
            <div className="w-7 h-7 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : error ? (
          <div role="alert" className="p-8 text-center space-y-3">
            <p className="text-sm font-semibold text-red-700">
              {t('ቅሬታዎችን ከአገልጋዩ መጫን አልተቻለም።', 'Failed to load complaints from the server.')}
            </p>
            <button
              onClick={() => mutate()}
              className="px-4 py-2 bg-slate-900 text-white rounded-lg text-xs font-bold"
            >
              {t('እንደገና ሞክር', 'Retry')}
            </button>
          </div>
        ) : complaints.length === 0 ? (
          <div className="p-12 text-center text-sm text-gray-500">
            {t('ምንም የቀረቡ ቅሬታዎች አልተገኙም።', 'No complaints found matching the selected filter.')}
          </div>
        ) : (
        <div className="divide-y divide-gray-100">
          {complaints.map((cmp: any) => (
            <div
              key={cmp.id}
              className="p-5 hover:bg-gray-50/80 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-amber-900 bg-amber-50 px-2.5 py-0.5 rounded">
                    {cmp.referenceNumber}
                  </span>
                  <span className="text-[10px] uppercase font-bold bg-gray-100 text-gray-700 px-2 py-0.5 rounded">
                    {cmp.category}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      cmp.status === 'RESOLVED'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {statusLabel(cmp.status)}
                  </span>
                </div>
                <h3 className="font-bold text-gray-900 text-sm">{cmp.subject}</h3>
                <p className="text-xs text-gray-500">
                  {t(cmp.institution?.nameAm || cmp.institution?.nameEn || 'አጠቃላይ የማዕከሉ ጉዳይ', cmp.institution?.nameEn || 'General Center Issue')} • {t('አቅራቢ፡', 'Filed by:')}{' '}
                  <span className="font-medium text-gray-700">
                    {cmp.citizenProfile?.user
                      ? `${cmp.citizenProfile.user.firstName} ${cmp.citizenProfile.user.lastName}`
                      : t('ስም ያልተገለጸ ዜጋ', 'Anonymous Citizen')}
                  </span>
                  {' • '}
                  {formatDate(cmp.createdAt)}
                </p>
              </div>

              <div>
                <button
                  onClick={() => {
                    setSelectedComplaint(cmp);
                    setModalError(null);
                    setResolutionNotes('');
                  }}
                  className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold shadow-sm transition-colors"
                >
                  {t('ይመርምሩና መፍትሄ ይስጡ', 'Inspect & Resolve')} →
                </button>
              </div>
            </div>
          ))}
        </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-gray-600">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-3 py-1.5 rounded-lg border bg-white disabled:opacity-50"
          >
            {t('ቀዳሚ', 'Previous')}
          </button>
          <span>{t(`ገጽ ${page} ከ ${totalPages}`, `Page ${page} of ${totalPages}`)}</span>
          <button
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="px-3 py-1.5 rounded-lg border bg-white disabled:opacity-50"
          >
            {t('ቀጣይ', 'Next')}
          </button>
        </div>
      )}

      {/* Resolution Inspection Modal */}
      {selectedComplaint && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 animate-fade-in">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-amber-900 bg-amber-50 px-2.5 py-1 rounded">
                  {selectedComplaint.referenceNumber}
                </span>
                <span className="text-[11px] font-bold text-gray-600">
                  {statusLabel(selectedComplaint.status)}
                </span>
              </div>
              <button onClick={() => setSelectedComplaint(null)} className="text-gray-400 hover:text-gray-600">
                <X size={18} />
              </button>
            </div>

            {modalError && (
              <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                {modalError}
              </div>
            )}

            <div className="space-y-2">
              <h3 className="font-bold text-gray-900 text-base">{selectedComplaint.subject}</h3>
              <div className="p-3 bg-gray-50 rounded-xl text-xs text-gray-700 leading-relaxed">
                {selectedComplaint.description}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                {t('የመፍትሄ ምርመራ ማስታወሻዎች', 'Resolution Investigation Notes')}
              </label>
              <textarea
                rows={3}
                value={resolutionNotes}
                onChange={(e) => setResolutionNotes(e.target.value)}
                placeholder={t('የተወሰደውን የመፍትሄ እርምጃ ወይም የምርመራ ውጤት ይመዝግቡ...', 'Document resolution action taken or investigation findings...')}
                className="w-full p-2.5 border border-gray-300 rounded-lg text-xs outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div className="pt-3 border-t flex flex-wrap gap-2 justify-end">
              {(VALID_TRANSITIONS[selectedComplaint.status] ?? []).length === 0 ? (
                <span className="text-xs text-gray-500">
                  {t('ይህ ቅሬታ ተዘግቷል፤ ተጨማሪ የሁኔታ ለውጥ አይቻልም።', 'Complaint is closed; no further transitions available.')}
                </span>
              ) : (
                (VALID_TRANSITIONS[selectedComplaint.status] ?? []).map((nextStatus) => (
                  <button
                    key={nextStatus}
                    disabled={updating}
                    onClick={() => handleUpdateStatus(nextStatus)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-bold disabled:opacity-50 ${
                      nextStatus === 'RESOLVED'
                        ? 'bg-green-600 hover:bg-green-700 text-white shadow'
                        : nextStatus === 'REJECTED'
                        ? 'bg-red-100 hover:bg-red-200 text-red-800'
                        : nextStatus === 'CLOSED'
                        ? 'bg-slate-800 hover:bg-slate-900 text-white'
                        : 'bg-amber-100 hover:bg-amber-200 text-amber-800'
                    }`}
                  >
                    {statusLabel(nextStatus)}
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
