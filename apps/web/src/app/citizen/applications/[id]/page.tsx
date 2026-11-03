'use client';

import useSWR from 'swr';
import Link from 'next/link';
import { notFound, useParams } from 'next/navigation';
import {
  FileText,
  Building2,
  Clock,
  CheckCircle,
  Calendar,
  ArrowLeft,
  AlertCircle,
  Send,
  FileCheck
} from 'lucide-react';
import { fetcher, api } from '@/lib/api';
import { useLanguage } from '@/contexts/language-context';
import { formatDate, getStatusColor, formatCurrency } from '@/lib/utils';
import { useState } from 'react';
import { toast } from 'sonner';

export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: app, mutate, error } = useSWR(`/applications/my/${id}`, fetcher);
  const { t } = useLanguage();
  const [submitting, setSubmitting] = useState(false);

  if (error) return notFound();
  if (!app) {
    return (
      <div className="py-20 text-center">
        <div className="w-8 h-8 border-2 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto" />
      </div>
    );
  }

  const handleFinalSubmit = async () => {
    setSubmitting(true);
    try {
      await api.put(`/applications/${app.id}/submit`);
      toast.success(t('ማመልከቻዎ በተሳካ ሁኔታ ገብቷል', 'Application submitted successfully'));
      mutate();
    } catch (err: any) {
      toast.error('Submission failed. Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const steps = [
    { key: 'DRAFT', labelAm: 'ረቂቅ', labelEn: 'Draft' },
    { key: 'SUBMITTED', labelAm: 'የገባ', labelEn: 'Submitted' },
    { key: 'UNDER_REVIEW', labelAm: 'በመመርመር ላይ', labelEn: 'Under Review' },
    { key: 'APPROVED', labelAm: 'ተቀባይነት አግኝቷል', labelEn: 'Approved' },
    { key: 'COMPLETED', labelAm: 'የተጠናቀቀ', labelEn: 'Completed' },
  ];

  const currentStepIdx = steps.findIndex((s) => s.key === app.status);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <Link href="/citizen/applications" className="hover:text-primary-600 flex items-center gap-1">
          <ArrowLeft size={15} />
          {t('ወደ ማመልከቻዎች ተመለስ', 'Back to Applications')}
        </Link>
      </div>

      {/* Main Status Header Card */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-gray-100">
          <div>
            <div className="flex items-center gap-3">
              <span className="font-mono text-sm font-bold text-primary-700 bg-primary-50 px-3 py-1 rounded-md">
                {app.referenceNumber}
              </span>
              <span
                className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(
                  app.status
                )}`}
              >
                {app.status}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 mt-2">
              {t(app.service?.nameAm, app.service?.nameEn)}
            </h1>
            <p className="text-xs text-gray-500 mt-1 flex items-center gap-2">
              <Building2 size={13} />
              <span>{t(app.service?.institution?.nameAm, app.service?.institution?.nameEn)}</span>
              <span>•</span>
              <span>{formatDate(app.createdAt)}</span>
            </p>
          </div>

          {app.status === 'DRAFT' && (
            <button
              onClick={handleFinalSubmit}
              disabled={submitting}
              className="inline-flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow transition-colors"
            >
              <Send size={14} />
              {t('አሁን አስገባ', 'Submit Now')}
            </button>
          )}
        </div>

        {/* Status Pipeline Progress */}
        <div className="py-8">
          <h2 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-6">
            {t('የሂደት ደረጃ', 'Application Progress')}
          </h2>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {steps.map((st, i) => {
              const isPastOrCurrent = currentStepIdx >= i || app.status === 'COMPLETED';
              const isCurrent = app.status === st.key;
              return (
                <div
                  key={st.key}
                  className={`p-3 rounded-xl border text-center transition-all ${
                    isCurrent
                      ? 'bg-primary-600 text-white border-primary-600 shadow-md'
                      : isPastOrCurrent
                      ? 'bg-primary-50 text-primary-900 border-primary-200'
                      : 'bg-gray-50 text-gray-400 border-gray-100'
                  }`}
                >
                  <p className="text-[11px] font-bold">0{i + 1}</p>
                  <p className="text-xs font-semibold mt-1">{t(st.labelAm, st.labelEn)}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Submission Details */}
        <div className="space-y-4 pt-6 border-t border-gray-100 text-sm">
          <h2 className="text-xs font-bold text-gray-500 uppercase tracking-wider">
            {t('የቀረበ መረጃ', 'Submitted Details')}
          </h2>

          {app.notes && (
            <div className="bg-gray-50 p-4 rounded-xl text-gray-700 text-xs leading-relaxed">
              <p className="font-semibold text-gray-900 mb-1">{t('መግለጫ / ማስታወሻ', 'Applicant Notes')}:</p>
              {app.notes}
            </div>
          )}

          {app.fieldValues?.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {app.fieldValues.map((fv: any) => (
                <div key={fv.id} className="p-3 bg-gray-50 rounded-lg text-xs">
                  <span className="text-gray-500 font-medium capitalize">{fv.fieldName}: </span>
                  <span className="font-semibold text-gray-900">{fv.fieldValue || '—'}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Audit status history */}
        {app.statusHistory?.length > 0 && (
          <div className="mt-8 pt-6 border-t border-gray-100">
            <h2 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-4">
              {t('የሂደት ታሪክ (Audit Trail)', 'Status History')}
            </h2>
            <div className="space-y-3">
              {app.statusHistory.map((h: any) => (
                <div key={h.id} className="flex items-start gap-3 text-xs">
                  <div className="w-2 h-2 rounded-full bg-primary-600 mt-1.5 flex-shrink-0" />
                  <div className="flex-1">
                    <span className="font-bold text-gray-900">{h.toStatus}</span>
                    {h.notes && <span className="text-gray-600 ml-2">— {h.notes}</span>}
                    <p className="text-gray-400 text-[11px] mt-0.5">{formatDate(h.changedAt)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
