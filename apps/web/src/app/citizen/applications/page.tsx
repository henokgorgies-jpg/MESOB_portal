'use client';

import { useState } from 'react';
import useSWR from 'swr';
import Link from 'next/link';
import {
  FileText,
  PlusCircle,
  Clock,
  CheckCircle,
  XCircle,
  Search,
  Filter,
  Eye,
  ChevronRight
} from 'lucide-react';
import { fetcher } from '@/lib/api';
import { useLanguage } from '@/contexts/language-context';
import { formatDate, getStatusColor } from '@/lib/utils';

export default function CitizenApplicationsPage() {
  const { t } = useLanguage();
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');

  const params = new URLSearchParams();
  if (statusFilter) params.set('status', statusFilter);
  const { data, isLoading } = useSWR(`/applications/my?${params}`, fetcher);

  const applications = data?.data || [];

  const filtered = applications.filter((app: any) => {
    if (!search) return true;
    const term = search.toLowerCase();
    return (
      app.referenceNumber.toLowerCase().includes(term) ||
      app.service?.nameEn?.toLowerCase().includes(term) ||
      app.service?.nameAm?.toLowerCase().includes(term)
    );
  });

  const statuses = [
    { key: '', labelAm: 'ሁሉም', labelEn: 'All' },
    { key: 'DRAFT', labelAm: 'ረቂቅ', labelEn: 'Draft' },
    { key: 'SUBMITTED', labelAm: 'የገባ', labelEn: 'Submitted' },
    { key: 'UNDER_REVIEW', labelAm: 'በመመርመር ላይ', labelEn: 'Under Review' },
    { key: 'COMPLETED', labelAm: 'የተጠናቀቀ', labelEn: 'Completed' },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {t('የኔ ማመልከቻዎች', 'My Service Applications')}
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            {t('ያስገቧቸውን ማመልከቻዎች ዝርዝር እና የሂደት ሁኔታ', 'Manage and track your official government service submissions')}
          </p>
        </div>
        <Link
          href="/services"
          className="inline-flex items-center gap-2 bg-secondary-500 hover:bg-secondary-600 text-white font-semibold text-sm px-4 py-2.5 rounded-xl shadow-sm transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <PlusCircle size={17} />
          {t('አዲስ ማመልከቻ', 'New Application')}
        </Link>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex flex-col md:flex-row gap-4 justify-between items-center">
        <div className="flex flex-wrap gap-1.5 w-full md:w-auto">
          {statuses.map((s) => (
            <button
              key={s.key}
              onClick={() => setStatusFilter(s.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                statusFilter === s.key
                  ? 'bg-primary-600 text-white shadow-sm'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {t(s.labelAm, s.labelEn)}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search size={16} className="absolute left-3 top-2.5 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('በማጣቀሻ ቁጥር ወይም ስም ፈልግ...', 'Search by ref no or service...')}
            className="w-full pl-9 pr-3 py-1.5 border border-gray-200 rounded-lg text-xs outline-none focus:ring-2 focus:ring-primary-500 text-gray-900"
          />
        </div>
      </div>

      {/* Applications List */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="py-16 text-center">
            <div className="w-8 h-8 border-2 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs text-gray-400 mt-2">{t('በመጫን ላይ...', 'Loading...')}</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center px-4">
            <FileText size={44} className="mx-auto text-gray-300 mb-3" />
            <p className="font-semibold text-gray-700 text-sm">
              {t('ምንም ማመልከቻ አልተገኘም', 'No applications found')}
            </p>
            <p className="text-xs text-gray-400 mt-1 max-w-sm mx-auto">
              {t('ያመለከቱት አገልግሎት ካለ እዚህ ይዘረዘራል ወይም አዲስ ማመልከቻ ያስገቡ።', 'Applications matching your search or filter criteria will appear here.')}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {filtered.map((app: any) => (
              <div
                key={app.id}
                className="p-5 sm:p-6 hover:bg-gray-50/70 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-primary-700 bg-primary-50 px-2.5 py-0.5 rounded">
                      {app.referenceNumber}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${getStatusColor(
                        app.status
                      )}`}
                    >
                      {app.status}
                    </span>
                  </div>
                  <h3 className="font-bold text-gray-900 text-sm sm:text-base leading-snug">
                    {t(app.service?.nameAm, app.service?.nameEn)}
                  </h3>
                  <p className="text-xs text-gray-500">
                    {t('ተቋም:', 'Institution:')}{' '}
                    <span className="font-medium text-gray-700">
                      {t(app.service?.institution?.nameAm, app.service?.institution?.nameEn)}
                    </span>
                    {' • '}
                    {t('የቀረበበት ቀን:', 'Applied on:')}{' '}
                    <span>{formatDate(app.createdAt)}</span>
                  </p>
                </div>

                <div className="flex items-center gap-3 self-end sm:self-center">
                  <Link
                    href={`/citizen/applications/${app.id}`}
                    className="inline-flex items-center gap-1.5 bg-gray-50 hover:bg-primary-50 text-primary-700 font-semibold text-xs px-3.5 py-2 rounded-lg border border-gray-200 hover:border-primary-200 transition-colors"
                  >
                    <Eye size={14} />
                    {t('ሁኔታን ተከታተል', 'View Progress')}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
