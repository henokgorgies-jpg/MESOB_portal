'use client';

import { useState } from 'react';
import useSWR from 'swr';
import {
  FileText,
  Search,
  Building2,
  Eye,
  X,
  Download,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { fetcher, api } from '@/lib/api';
import { formatDate, getStatusColor } from '@/lib/utils';
import { toast } from 'sonner';
import { useLanguage } from '@/contexts/language-context';
import { useAuth } from '@/contexts/auth-context';

const VALID_TRANSITIONS: Record<string, string[]> = {
  DRAFT: ['SUBMITTED', 'CANCELLED'],
  SUBMITTED: ['UNDER_REVIEW', 'ADDITIONAL_INFO_REQUIRED', 'APPROVED', 'REJECTED', 'CANCELLED'],
  UNDER_REVIEW: ['ADDITIONAL_INFO_REQUIRED', 'APPROVED', 'REJECTED', 'COMPLETED', 'CANCELLED'],
  ADDITIONAL_INFO_REQUIRED: ['SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'CANCELLED'],
  APPROVED: ['COMPLETED', 'CLOSED', 'CANCELLED'],
  REJECTED: ['CLOSED'],
  COMPLETED: ['CLOSED'],
  CLOSED: [],
  CANCELLED: [],
};

const ALL_STATUSES = [
  '',
  'SUBMITTED',
  'UNDER_REVIEW',
  'ADDITIONAL_INFO_REQUIRED',
  'APPROVED',
  'REJECTED',
  'COMPLETED',
  'CLOSED',
  'DRAFT',
  'CANCELLED',
];

export default function AdminApplicationsPage() {
  const { t } = useLanguage();
  const { isRole } = useAuth();
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [decisionNotes, setDecisionNotes] = useState('');
  const [updating, setUpdating] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const canDecide = isRole('super_admin', 'mesob_admin', 'institution_admin', 'service_officer');

  const params = new URLSearchParams();
  params.set('page', String(page));
  params.set('limit', '20');
  if (statusFilter) params.set('status', statusFilter);
  if (search.trim()) params.set('search', search.trim());

  const { data, error, isLoading, mutate } = useSWR(`/applications?${params.toString()}`, fetcher);
  const {
    data: detail,
    error: detailError,
    isLoading: detailLoading,
    mutate: mutateDetail,
  } = useSWR(selectedId ? `/applications/${selectedId}` : null, fetcher);

  const applications: any[] = Array.isArray(data?.data) ? data.data : [];
  const totalPages = Number(data?.totalPages) || 1;

  const handleTransition = async (nextStatus: string) => {
    if (!selectedId) return;
    setUpdating(true);
    setModalError(null);
    try {
      await api.put(`/applications/${selectedId}/status`, {
        status: nextStatus,
        notes: decisionNotes.trim() || `Status updated to ${nextStatus}`,
      });
      toast.success(`${t('የማመልከቻው ሁኔታ ተዘምኗል:', 'Application updated to')} ${nextStatus}`);
      setDecisionNotes('');
      await Promise.all([mutate(), mutateDetail()]);
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        t('የማመልከቻውን ሁኔታ ማዘመን አልተቻለም።', 'Failed to update application status.');
      const displayMsg = Array.isArray(msg) ? msg.join(', ') : String(msg);
      setModalError(displayMsg);
      toast.error(displayMsg);
    } finally {
      setUpdating(false);
    }
  };

  const handleDownloadDocument = async (appId: string, doc: any) => {
    try {
      const res = await api.get(`/applications/${appId}/documents/${doc.id}`, {
        responseType: 'blob',
      });
      const url = URL.createObjectURL(res.data);
      const link = document.createElement('a');
      link.href = url;
      link.download = doc.fileName || 'document';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message ||
          t('ሰነዱን ማውረድ አልተቻለም።', 'Unable to download authorized document.'),
      );
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          {t('የዜጎች አገልግሎት ማመልከቻዎች ግምገማ', 'Citizen Applications Review')}
        </h1>
        <p className="text-xs text-gray-500 mt-0.5">
          {t(
            'በተቋምዎ ወሰን ውስጥ የገቡ ማመልከቻዎችን ይገምግሙ፣ ሰነዶችን ያረጋግጡና ውሳኔ ይስጡ',
            'Review submitted applications, inspect verified documents, and record processing decisions within your institution scope',
          )}
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-2.5 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={t(
                'በማጣቀሻ ቁጥር፣ በአመልካች ስም ወይም በአገልግሎት ይፈልጉ...',
                'Search by reference number, applicant name, or service...',
              )}
              className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-xs outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {ALL_STATUSES.map((st) => (
            <button
              key={st}
              onClick={() => {
                setStatusFilter(st);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-colors ${
                statusFilter === st
                  ? 'bg-slate-900 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {st ? st.replaceAll('_', ' ') : t('ሁሉም', 'All Statuses')}
            </button>
          ))}
        </div>
      </div>

      {/* Applications Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-12 flex justify-center">
            <div className="w-7 h-7 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : error ? (
          <div role="alert" className="p-8 text-center space-y-3">
            <p className="text-sm font-semibold text-red-700">
              {t('ማመልከቻዎችን ከአገልጋዩ መጫን አልተቻለም።', 'Failed to load applications from server.')}
            </p>
            <button
              onClick={() => mutate()}
              className="px-4 py-2 bg-slate-900 text-white rounded-lg text-xs font-bold"
            >
              {t('እንደገና ሞክር', 'Retry')}
            </button>
          </div>
        ) : applications.length === 0 ? (
          <div className="p-12 text-center text-sm text-gray-500">
            {t('ምንም ማመልከቻዎች አልተገኙም።', 'No applications match the current filters.')}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200 text-gray-500 uppercase tracking-wider font-semibold">
                  <th className="py-3 px-4">{t('ማጣቀሻ', 'Reference')}</th>
                  <th className="py-3 px-4">{t('አገልግሎት', 'Service')}</th>
                  <th className="py-3 px-4">{t('አመልካች', 'Applicant')}</th>
                  <th className="py-3 px-4">{t('ሰነዶች', 'Docs')}</th>
                  <th className="py-3 px-4">{t('ሁኔታ', 'Status')}</th>
                  <th className="py-3 px-4">{t('ቀን', 'Date')}</th>
                  <th className="py-3 px-4 text-right">{t('እርምጃ', 'Action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {applications.map((app: any) => (
                  <tr key={app.id} className="hover:bg-gray-50/80">
                    <td className="py-3 px-4 font-mono font-bold text-primary-700">
                      {app.referenceNumber}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-bold text-gray-900">
                        {t(app.service?.nameAm || app.service?.nameEn, app.service?.nameEn || app.service?.nameAm)}
                      </p>
                      <p className="text-[11px] text-gray-500 flex items-center gap-1">
                        <Building2 size={11} />
                        {t(
                          app.service?.institution?.nameAm || app.service?.institution?.nameEn,
                          app.service?.institution?.nameEn || app.service?.institution?.nameAm,
                        )}
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-gray-900">
                        {app.citizenProfile?.user
                          ? `${app.citizenProfile.user.firstName} ${app.citizenProfile.user.lastName}`
                          : '—'}
                      </p>
                      <p className="text-[11px] text-gray-500">{app.citizenProfile?.user?.phone || ''}</p>
                    </td>
                    <td className="py-3 px-4 font-mono">{app._count?.documents ?? 0}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${getStatusColor(app.status)}`}>
                        {app.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-gray-500">{formatDate(app.createdAt)}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => {
                          setSelectedId(app.id);
                          setModalError(null);
                          setDecisionNotes('');
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-semibold"
                      >
                        <Eye size={12} />
                        <span>{t('ገምግም', 'Review')}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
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

      {/* Detail Review Modal */}
      {selectedId && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h2 className="text-base font-bold text-gray-900">
                  {detail?.referenceNumber || t('የማመልከቻ ዝርዝር', 'Application Detail')}
                </h2>
                {detail?.status && (
                  <span className={`inline-block mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${getStatusColor(detail.status)}`}>
                    {detail.status}
                  </span>
                )}
              </div>
              <button onClick={() => setSelectedId(null)} className="text-gray-400 hover:text-gray-600">
                <X size={18} />
              </button>
            </div>

            {detailLoading ? (
              <div className="py-12 flex justify-center">
                <div className="w-6 h-6 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : detailError ? (
              <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                {t('የማመልከቻውን ዝርዝር መጫን አልተቻለም።', 'Failed to load application details.')}
              </div>
            ) : detail ? (
              <>
                {modalError && (
                  <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                    {modalError}
                  </div>
                )}

                <div className="grid sm:grid-cols-2 gap-3 text-xs bg-gray-50 p-4 rounded-xl">
                  <div>
                    <span className="text-gray-400 block font-semibold">{t('አመልካች', 'Applicant')}</span>
                    <span className="font-bold text-gray-900">
                      {detail.citizenProfile?.user
                        ? `${detail.citizenProfile.user.firstName} ${detail.citizenProfile.user.lastName}`
                        : '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 block font-semibold">{t('መገኛ', 'Contact')}</span>
                    <span className="font-medium text-gray-800">
                      {detail.citizenProfile?.user?.phone || detail.citizenProfile?.user?.email || '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 block font-semibold">{t('አገልግሎት', 'Service')}</span>
                    <span className="font-bold text-gray-900">
                      {t(detail.service?.nameAm, detail.service?.nameEn)}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 block font-semibold">{t('ተቋም', 'Institution')}</span>
                    <span className="font-medium text-gray-800">
                      {t(detail.service?.institution?.nameAm, detail.service?.institution?.nameEn)}
                    </span>
                  </div>
                </div>

                {detail.notes && (
                  <div className="text-xs bg-blue-50/60 border border-blue-100 p-3 rounded-xl">
                    <span className="font-bold text-blue-900 block mb-1">{t('የአመልካች ማስታወሻ', 'Applicant Notes')}</span>
                    <p className="text-gray-700">{detail.notes}</p>
                  </div>
                )}

                {detail.fieldValues?.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold text-gray-500 uppercase">{t('የቅጽ መረጃዎች', 'Form Values')}</h3>
                    <div className="grid sm:grid-cols-2 gap-2 text-xs">
                      {detail.fieldValues.map((fv: any) => (
                        <div key={fv.id} className="p-2.5 bg-gray-50 rounded-lg">
                          <span className="text-gray-500">{fv.fieldName}: </span>
                          <span className="font-semibold text-gray-900">{fv.fieldValue || '—'}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <h3 className="text-xs font-bold text-gray-500 uppercase">
                    {t('የተያያዙ ሰነዶች', 'Attached Documents')} ({detail.documents?.length || 0})
                  </h3>
                  {!detail.documents?.length ? (
                    <p className="text-xs text-gray-400">{t('ሰነድ አልተያያዘም።', 'No documents attached.')}</p>
                  ) : (
                    <div className="space-y-2">
                      {detail.documents.map((doc: any) => (
                        <div
                          key={doc.id}
                          className="p-2.5 bg-gray-50 rounded-lg border border-gray-100 flex items-center justify-between text-xs"
                        >
                          <div>
                            <p className="font-bold text-gray-900">{doc.fileName}</p>
                            <p className="text-[11px] text-gray-500">
                              {doc.documentType} • {doc.mimeType} • {Math.max(1, Math.round(doc.fileSize / 1024))} KB
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDownloadDocument(detail.id, doc)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white border border-gray-300 hover:bg-gray-100 rounded-lg font-semibold text-gray-700"
                          >
                            <Download size={12} />
                            <span>{t('አውርድ', 'Download')}</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {detail.statusHistory?.length > 0 && (
                  <div className="space-y-2 border-t pt-3">
                    <h3 className="text-xs font-bold text-gray-500 uppercase flex items-center gap-1">
                      <Clock size={12} />
                      <span>{t('የውሳኔ ታሪክ', 'Decision Audit Trail')}</span>
                    </h3>
                    <div className="space-y-2 max-h-40 overflow-y-auto text-xs">
                      {detail.statusHistory.map((h: any) => (
                        <div key={h.id} className="p-2 rounded-lg bg-gray-50 flex items-start justify-between gap-2">
                          <div>
                            <span className="font-bold text-gray-900">
                              {h.fromStatus ? `${h.fromStatus} → ${h.toStatus}` : h.toStatus}
                            </span>
                            {h.notes && <p className="text-gray-600 mt-0.5">{h.notes}</p>}
                          </div>
                          <span className="text-[10px] text-gray-400 whitespace-nowrap">
                            {formatDate(h.changedAt)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {canDecide && (
                  <div className="space-y-3 border-t pt-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        {t('የገምጋሚ ውሳኔ ማስታወሻ', 'Reviewer Decision Notes')}
                      </label>
                      <textarea
                        rows={2}
                        value={decisionNotes}
                        onChange={(e) => setDecisionNotes(e.target.value)}
                        placeholder={t(
                          'ውሳኔውን ወይም የሚፈለገውን ተጨማሪ መረጃ ይጻፉ...',
                          'Record review findings, approval reason, or requested missing info...',
                        )}
                        className="w-full p-2.5 border border-gray-300 rounded-lg text-xs outline-none focus:ring-2 focus:ring-slate-900"
                      />
                    </div>

                    <div className="flex flex-wrap gap-2 justify-end">
                      {(VALID_TRANSITIONS[detail.status] ?? []).length === 0 ? (
                        <span className="text-xs text-gray-500 flex items-center gap-1">
                          <CheckCircle2 size={13} />
                          {t('ተጨማሪ የሁኔታ ለውጥ አይቻልም።', 'Application is in terminal status.')}
                        </span>
                      ) : (
                        (VALID_TRANSITIONS[detail.status] ?? []).map((nextStatus) => (
                          <button
                            key={nextStatus}
                            disabled={updating}
                            onClick={() => handleTransition(nextStatus)}
                            className={`px-3 py-2 rounded-lg text-xs font-bold disabled:opacity-50 ${
                              nextStatus === 'APPROVED' || nextStatus === 'COMPLETED'
                                ? 'bg-green-600 hover:bg-green-700 text-white'
                                : nextStatus === 'REJECTED' || nextStatus === 'CANCELLED'
                                ? 'bg-red-100 hover:bg-red-200 text-red-800'
                                : 'bg-slate-900 hover:bg-slate-800 text-white'
                            }`}
                          >
                            {nextStatus.replaceAll('_', ' ')}
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
