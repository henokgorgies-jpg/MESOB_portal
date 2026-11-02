'use client';

import { useState } from 'react';
import useSWR from 'swr';
import Link from 'next/link';
import {
  Search, Filter, Clock, ChevronRight, Wifi, WifiOff,
  ClipboardList, Building2, Tag
} from 'lucide-react';
import { fetcher } from '@/lib/api';
import { useLanguage } from '@/contexts/language-context';
import { formatCurrency } from '@/lib/utils';

export default function ServicesPage() {
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [institutionId, setInstitutionId] = useState('');
  const [page, setPage] = useState(1);
  const { t } = useLanguage();

  const params = new URLSearchParams();
  if (search) params.set('search', search);
  if (categoryId) params.set('categoryId', categoryId);
  if (institutionId) params.set('institutionId', institutionId);
  params.set('page', String(page));
  params.set('limit', '12');

  const { data, isLoading } = useSWR(`/services?${params}`, fetcher);
  const { data: categories } = useSWR('/services/categories', fetcher);
  const { data: institutions } = useSWR('/institutions?limit=50', fetcher);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero */}
      <div className="hero-gradient text-white py-12">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h1 className="text-3xl md:text-4xl font-bold mb-4">
            {t('የአገልግሎት ካታሎግ', 'Service Catalogue')}
          </h1>
          <p className="text-blue-200 mb-8">
            {t('ሁሉም የሕዝብ አገልግሎቶች በአንድ ቦታ', 'All government services in one place')}
          </p>
          <div className="max-w-2xl mx-auto flex gap-2 bg-white rounded-xl p-1.5">
            <div className="flex items-center flex-1 gap-2 px-3">
              <Search size={18} className="text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder={t('አገልግሎቶችን ፈልጉ...', 'Search services...')}
                className="flex-1 text-gray-800 placeholder-gray-400 outline-none text-sm bg-transparent"
              />
            </div>
            <button className="bg-secondary-500 text-white px-5 py-2 rounded-lg text-sm font-semibold hover:bg-secondary-600">
              {t('ፈልግ', 'Search')}
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5">
        <div role="note" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          {t(
            'አንዳንድ የአገልግሎት መረጃዎች ከረቂቅ ሰነድ የተወሰዱ ናቸው። የመስፈርት፣ የክፍያና የጊዜ መረጃን ከኃላፊው ተቋም ያረጋግጡ።',
            'Some service details come from a draft source. Confirm requirements, fees, and processing times with the responsible office.'
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Sidebar filters */}
          <aside className="lg:w-64 flex-shrink-0">
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 sticky top-24">
              <div className="flex items-center gap-2 mb-4 font-semibold text-gray-800">
                <Filter size={18} className="text-primary-600" />
                {t('ማጣሪያ', 'Filter')}
              </div>

              {/* Category */}
              <div className="mb-5">
                <label className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2 block">
                  {t('ምድብ', 'Category')}
                </label>
                <select
                  value={categoryId}
                  onChange={(e) => { setCategoryId(e.target.value); setPage(1); }}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="">{t('ሁሉም ምድቦች', 'All Categories')}</option>
                  {categories?.map((cat: any) => (
                    <option key={cat.id} value={cat.id}>{t(cat.nameAm, cat.nameEn)}</option>
                  ))}
                </select>
              </div>

              {/* Institution */}
              <div className="mb-5">
                <label className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2 block">
                  {t('ተቋም', 'Institution')}
                </label>
                <select
                  value={institutionId}
                  onChange={(e) => { setInstitutionId(e.target.value); setPage(1); }}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="">{t('ሁሉም ተቋማት', 'All Institutions')}</option>
                  {institutions?.data?.map((inst: any) => (
                    <option key={inst.id} value={inst.id}>{t(inst.nameAm, inst.nameEn)}</option>
                  ))}
                </select>
              </div>

              <button
                onClick={() => { setSearch(''); setCategoryId(''); setInstitutionId(''); setPage(1); }}
                className="w-full text-sm text-primary-600 hover:text-primary-800 font-medium"
              >
                {t('ማጣሪያ ሰርዝ', 'Clear Filters')}
              </button>
            </div>
          </aside>

          {/* Services grid */}
          <div className="flex-1">
            <div className="flex items-center justify-between mb-5">
              <p className="text-sm text-gray-500">
                {data?.total || 0} {t('አገልግሎቶች ተገኝተዋል', 'services found')}
              </p>
            </div>

            {isLoading ? (
              <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {Array(12).fill(0).map((_, i) => (
                  <div key={i} className="bg-gray-100 rounded-xl h-52 animate-pulse" />
                ))}
              </div>
            ) : !data?.data?.length ? (
              <div className="text-center py-16 bg-white rounded-xl">
                <ClipboardList size={48} className="mx-auto mb-4 text-gray-300" />
                <p className="text-lg font-semibold text-gray-500">{t('አገልግሎት አልተገኘም', 'No services found')}</p>
                <p className="text-sm text-gray-400 mt-1">{t('ፍለጋዎን ይቀይሩ', 'Try a different search')}</p>
              </div>
            ) : (
              <>
                <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
                  {data.data.map((svc: any) => (
                    <Link
                      key={svc.id}
                      href={`/services/${svc.slug}`}
                      className="group bg-white border border-gray-200 rounded-xl p-5 card-hover shadow-sm flex flex-col"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="w-10 h-10 bg-primary-50 rounded-lg flex items-center justify-center">
                          <ClipboardList size={20} className="text-primary-600" />
                        </div>
                        <div className="flex items-center gap-1">
                          {svc.isOnlineAvailable ? (
                            <span className="text-xs bg-green-50 text-green-700 border border-green-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                              <Wifi size={10} /> Online
                            </span>
                          ) : (
                            <span className="text-xs bg-gray-50 text-gray-500 border border-gray-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                              <WifiOff size={10} /> In Person
                            </span>
                          )}
                        </div>
                      </div>
                      <h3 className="font-semibold text-gray-900 text-sm leading-tight group-hover:text-primary-700 transition-colors mb-1">
                        {t(svc.nameAm, svc.nameEn)}
                      </h3>
                      <div className="flex items-center gap-1 text-xs text-gray-500 mb-2">
                        <Building2 size={11} />
                        <span className="truncate">{t(svc.institution?.nameAm, svc.institution?.nameEn)}</span>
                      </div>
                      {svc.category && (
                        <div className="flex items-center gap-1 text-xs text-gray-400 mb-3">
                          <Tag size={11} />
                          <span>{t(svc.category.nameAm, svc.category.nameEn)}</span>
                        </div>
                      )}
                      <div className="mt-auto flex items-center justify-between border-t border-gray-100 pt-3">
                        <span className="flex items-center gap-1 text-xs text-gray-400">
                          <Clock size={11} />
                          {svc.processingTimeAm || (svc.processingDays
                            ? t(`${svc.processingDays} ቀናት`, `${svc.processingDays} days`)
                            : t('ከተቋሙ ያረጋግጡ', 'Confirm with office'))}
                        </span>
                        <span className="font-semibold text-sm text-secondary-600">
                          {svc.fees == null
                            ? t('ከተቋሙ ያረጋግጡ', 'Confirm with office')
                            : Number(svc.fees) === 0
                              ? t('ነጻ', 'Free')
                              : formatCurrency(Number(svc.fees))}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>

                {/* Pagination */}
                {data.totalPages > 1 && (
                  <div className="flex justify-center gap-2 mt-8">
                    {Array.from({ length: data.totalPages }, (_, i) => i + 1).map((p) => (
                      <button
                        key={p}
                        onClick={() => setPage(p)}
                        className={`w-9 h-9 rounded-lg text-sm font-medium transition-colors ${
                          p === page
                            ? 'bg-primary-600 text-white'
                            : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
