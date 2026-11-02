'use client';

import useSWR from 'swr';
import Link from 'next/link';
import { useState } from 'react';
import { Search, FileText, Calendar, ArrowRight } from 'lucide-react';
import { fetcher } from '@/lib/api';
import { useLanguage } from '@/contexts/language-context';
import { formatDate, truncate } from '@/lib/utils';

export default function NewsPage() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const { t } = useLanguage();

  const params = new URLSearchParams({ page: String(page), limit: '9' });
  if (search) params.set('search', search);
  const { data, isLoading } = useSWR(`/cms/news?${params}`, fetcher);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="hero-gradient text-white py-12">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h1 className="text-3xl md:text-4xl font-bold mb-4">{t('ዜናዎችና ማስታወቂያዎች', 'News & Announcements')}</h1>
          <p className="text-blue-200">{t('ወቅታዊ ዜናዎች ያንብቡ', 'Stay updated with latest news from MESOB Center')}</p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {/* Search */}
        <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-4 py-3 mb-8 shadow-sm max-w-md">
          <Search size={18} className="text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder={t('ዜናዎችን ፈልጉ...', 'Search news...')}
            className="flex-1 outline-none text-sm text-gray-800 placeholder-gray-400"
          />
        </div>

        {isLoading ? (
          <div className="grid md:grid-cols-3 gap-6">
            {Array(9).fill(0).map((_, i) => <div key={i} className="bg-gray-100 rounded-xl h-64 animate-pulse" />)}
          </div>
        ) : !data?.data?.length ? (
          <div className="text-center py-16 bg-white rounded-xl">
            <FileText size={48} className="mx-auto mb-4 text-gray-300" />
            <p className="text-gray-500">{t('ዜናዎች አልተገኙም', 'No news found')}</p>
          </div>
        ) : (
          <>
            {/* Featured news */}
            {data.data.filter((n: any) => n.isFeatured).length > 0 && (
              <div className="mb-8">
                {data.data.filter((n: any) => n.isFeatured).map((item: any) => (
                  <Link
                    key={item.id}
                    href={`/news/${item.slug}`}
                    className="group flex flex-col md:flex-row bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden card-hover"
                  >
                    <div className="md:w-2/5 h-48 md:h-auto bg-gradient-to-br from-primary-100 to-primary-200 flex items-center justify-center relative">
                      <span className="absolute top-4 left-4 bg-secondary-500 text-white text-xs font-bold px-3 py-1 rounded-full">
                        {t('ተለይቶ', 'Featured')}
                      </span>
                      <FileText size={48} className="text-primary-300" />
                    </div>
                    <div className="flex-1 p-6 flex flex-col justify-center">
                      <p className="text-xs text-gray-400 flex items-center gap-1 mb-2">
                        <Calendar size={12} />
                        {formatDate(item.publishedAt || item.createdAt)}
                      </p>
                      <h2 className="text-xl font-bold text-gray-900 group-hover:text-primary-700 transition-colors mb-2">
                        {t(item.titleAm, item.titleEn)}
                      </h2>
                      {item.summaryEn && <p className="text-gray-600 text-sm mb-4">{item.summaryEn}</p>}
                      <span className="flex items-center gap-1 text-primary-600 text-sm font-medium">
                        {t('ሙሉ ዜናውን ያንብቡ', 'Read full article')} <ArrowRight size={14} />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}

            {/* Regular news */}
            <div className="grid md:grid-cols-3 gap-6">
              {data.data.filter((n: any) => !n.isFeatured).map((item: any) => (
                <Link
                  key={item.id}
                  href={`/news/${item.slug}`}
                  className="group bg-white border border-gray-200 rounded-xl overflow-hidden card-hover shadow-sm"
                >
                  <div className="h-40 bg-gradient-to-br from-primary-50 to-primary-100 flex items-center justify-center">
                    <FileText size={32} className="text-primary-200" />
                  </div>
                  <div className="p-5">
                    <p className="text-xs text-gray-400 flex items-center gap-1 mb-2">
                      <Calendar size={11} />
                      {formatDate(item.publishedAt || item.createdAt)}
                    </p>
                    <h3 className="font-semibold text-gray-900 text-sm leading-snug group-hover:text-primary-700 transition-colors line-clamp-2 mb-1">
                      {t(item.titleAm, item.titleEn)}
                    </h3>
                    {item.summaryEn && (
                      <p className="text-xs text-gray-500 line-clamp-2">{item.summaryEn}</p>
                    )}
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
  );
}
