'use client';

import { useState } from 'react';
import useSWR from 'swr';
import { History, Search, RefreshCw, AlertCircle } from 'lucide-react';
import { fetcher } from '@/lib/api';
import { formatDate } from '@/lib/utils';
import { useLanguage } from '@/contexts/language-context';

export default function AdminAuditPage() {
  const { t } = useLanguage();
  const [page, setPage] = useState(1);
  const [resourceFilter, setResourceFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');

  const params = new URLSearchParams({
    page: String(page),
    limit: '25',
  });
  if (resourceFilter.trim()) params.set('resource', resourceFilter.trim());
  if (actionFilter.trim()) params.set('action', actionFilter.trim());

  const { data, error, isLoading, mutate } = useSWR(`/audit-logs?${params.toString()}`, fetcher);
  const logs = data?.data || [];
  const meta = data?.meta || { total: 0, page: 1, totalPages: 1 };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <History size={22} className="text-primary-700" />
            {t('የሥርዓት ኦዲት መዝገብ', 'System Audit Logs')}
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            {t('ለተፈቀደላቸው አስተዳዳሪዎችና ኦዲተሮች ብቻ የተመዘገቡ የደህንነትና የሥራ እንቅስቃሴዎች', 'Redacted operational and security events for administrators and auditors')}
          </p>
        </div>
        <button
          onClick={() => mutate()}
          className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-gray-200 rounded-lg text-xs font-semibold text-gray-700 hover:bg-gray-50"
        >
          <RefreshCw size={14} /> {t('አድስ', 'Refresh')}
        </button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-2.5 text-gray-400" />
          <input
            type="text"
            value={resourceFilter}
            onChange={(e) => {
              setResourceFilter(e.target.value);
              setPage(1);
            }}
            placeholder={t('በምንጭ ያጣሩ (ለምሳሌ፡ Application, User)', 'Filter by resource (e.g. Application, User)')}
            className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-xs outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>
        <input
          type="text"
          value={actionFilter}
          onChange={(e) => {
            setActionFilter(e.target.value);
            setPage(1);
          }}
          placeholder={t('በድርጊት ያጣሩ (ለምሳሌ፡ LOGIN, CREATE)', 'Filter by action (e.g. LOGIN, CREATE)')}
          className="sm:w-64 px-3 py-2 border border-gray-300 rounded-lg text-xs outline-none focus:ring-2 focus:ring-primary-500"
        />
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center justify-between text-xs text-red-800">
          <div className="flex items-center gap-2">
            <AlertCircle size={16} />
            <span>{t('የኦዲት መዝገቦችን መጫን አልተቻለም።', 'Failed to load audit logs.')}</span>
          </div>
          <button onClick={() => mutate()} className="font-semibold underline">
            {t('እንደገና ሞክር', 'Retry')}
          </button>
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 border-b border-gray-200 text-gray-600 uppercase font-semibold">
              <tr>
                <th className="px-4 py-3">{t('ጊዜ', 'Timestamp')}</th>
                <th className="px-4 py-3">{t('ተጠቃሚ', 'Actor')}</th>
                <th className="px-4 py-3">{t('ድርጊት', 'Action')}</th>
                <th className="px-4 py-3">{t('ምንጭ / መለያ', 'Resource / ID')}</th>
                <th className="px-4 py-3">{t('አይፒ (IP)', 'IP Address')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-gray-500">
                    {t('በመጫን ላይ...', 'Loading audit logs...')}
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-gray-500">
                    {t('ምንም የኦዲት መዝገብ አልተገኘም።', 'No audit log entries match the current filter.')}
                  </td>
                </tr>
              ) : (
                logs.map((entry: any) => (
                  <tr key={entry.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 whitespace-nowrap text-gray-600">
                      {formatDate(entry.createdAt, 'dd MMM yyyy HH:mm')}
                    </td>
                    <td className="px-4 py-3">
                      {entry.user ? (
                        <div>
                          <div className="font-semibold text-gray-900">
                            {entry.user.firstName} {entry.user.lastName}
                          </div>
                          <div className="text-[11px] text-gray-500">{entry.user.email || entry.userId}</div>
                        </div>
                      ) : (
                        <span className="text-gray-400">{entry.userId || t('ስም-አልባ / ሥርዓት', 'System / Anonymous')}</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-mono text-[11px] font-semibold">
                        {entry.action}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-gray-800">{entry.resource}</div>
                      {entry.resourceId && (
                        <div className="text-[11px] font-mono text-gray-500 truncate max-w-[220px]">
                          {entry.resourceId}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-gray-500">
                      {entry.ipAddress || '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-between text-xs text-gray-600 bg-gray-50">
          <span>
            {t('ገጽ', 'Page')} {meta.page} / {meta.totalPages} ({meta.total} {t('መዝገቦች', 'entries')})
          </span>
          <div className="flex items-center gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1 rounded border border-gray-300 bg-white disabled:opacity-40"
            >
              {t('ቀዳሚ', 'Previous')}
            </button>
            <button
              disabled={page >= meta.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1 rounded border border-gray-300 bg-white disabled:opacity-40"
            >
              {t('ቀጣይ', 'Next')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
