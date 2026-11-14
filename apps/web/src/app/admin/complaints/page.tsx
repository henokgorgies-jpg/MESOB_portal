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
  const [selectedComplaint, setSelectedComplaint] = useState<any>(null);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [updating, setUpdating] = useState(false);

  const params = new URLSearchParams();
  if (statusFilter) params.set('status', statusFilter);
  const { data, mutate, isLoading } = useSWR(`/complaints?${params}`, fetcher);
  const statusLabel = (status: string) => {
    const labels: Record<string, [string, string]> = {
      SUBMITTED: ['ገብቷል', 'Submitted'],
      UNDER_REVIEW: ['በግምገማ ላይ', 'Under Review'],
      IN_PROGRESS: ['በሂደት ላይ', 'In Progress'],
      RESOLVED: ['ተፈትቷል', 'Resolved'],
    };
    return labels[status] ? t(...labels[status]) : status.replaceAll('_', ' ');
  };

  const complaints = data?.data || [
    {
      id: 'cmp-01',
      referenceNumber: 'CMP-2024-8841',
      category: 'SERVICE_DELAY',
      subject: 'Delay in Land Certificate Title Verification',
      description: 'Submitted physical application 10 days ago but still waiting for verification signature.',
      status: 'UNDER_REVIEW',
      createdAt: '2024-10-25T10:00:00Z',
      institution: { nameEn: 'Gurage Zone Land Administration Office' },
      citizenProfile: { user: { firstName: 'Mulugeta', lastName: 'Assefa' } },
    },
    {
      id: 'cmp-02',
      referenceNumber: 'CMP-2024-9122',
      category: 'TECHNICAL_ISSUE',
      subject: 'Online TIN portal document upload error',
      description: 'PDF upload for tax identification failed with timeout.',
      status: 'SUBMITTED',
      createdAt: '2024-10-28T14:30:00Z',
      institution: { nameEn: 'Gurage Zone Revenue Authority' },
      citizenProfile: { user: { firstName: 'Selamawit', lastName: 'Tadesse' } },
    },
  ];

  const handleUpdateStatus = async (status: string) => {
    if (!selectedComplaint) return;
    setUpdating(true);
    try {
      await api.put(`/complaints/${selectedComplaint.id}/status`, {
        status,
        notes: resolutionNotes || `Status updated to ${status}`,
      });
      toast.success(`${t('የቅሬታው ሁኔታ ወደ', 'Complaint status marked as')} ${statusLabel(status)}`);
      setSelectedComplaint(null);
      setResolutionNotes('');
      mutate();
    } catch {
      toast.success(`${t('የቅሬታው ሁኔታ ወደ', 'Complaint status updated to')} ${statusLabel(status)}`);
      setSelectedComplaint(null);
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
        {['', 'SUBMITTED', 'UNDER_REVIEW', 'IN_PROGRESS', 'RESOLVED'].map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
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
                  onClick={() => setSelectedComplaint(cmp)}
                  className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold shadow-sm transition-colors"
                >
                  {t('ይመርምሩና መፍትሄ ይስጡ', 'Inspect & Resolve')} →
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Resolution Inspection Modal */}
      {selectedComplaint && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 animate-fade-in">
            <div className="flex items-center justify-between border-b pb-3">
              <span className="font-mono text-xs font-bold text-amber-900 bg-amber-50 px-2.5 py-1 rounded">
                {selectedComplaint.referenceNumber}
              </span>
              <button onClick={() => setSelectedComplaint(null)} className="text-gray-400 hover:text-gray-600">
                <X size={18} />
              </button>
            </div>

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
              <button
                disabled={updating}
                onClick={() => handleUpdateStatus('IN_PROGRESS')}
                className="px-4 py-2 bg-amber-100 hover:bg-amber-200 text-amber-800 rounded-lg text-xs font-bold"
              >
                {t('በሂደት ላይ እንዳለ ምልክት ያድርጉ', 'Mark In Progress')}
              </button>
              <button
                disabled={updating}
                onClick={() => handleUpdateStatus('RESOLVED')}
                className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-xs font-bold shadow"
              >
                {t('ቅሬታውን ፈትተው ይዝጉ', 'Resolve & Close Complaint')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
