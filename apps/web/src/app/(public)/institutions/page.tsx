'use client';

import { useState } from 'react';
import useSWR from 'swr';
import Link from 'next/link';
import { Search, Building2, ChevronRight, Phone, Mail, Clock } from 'lucide-react';
import { fetchAllPages } from '@/lib/api';
import { useLanguage } from '@/contexts/language-context';

export default function InstitutionsPage() {
  const [search, setSearch] = useState('');
  const { t } = useLanguage();

  const { data, error, isLoading } = useSWR(
    `/institutions?${search ? `search=${encodeURIComponent(search)}` : ''}`,
    fetchAllPages<any>
  );

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <div className="hero-gradient text-white py-12">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h1 className="text-3xl md:text-4xl font-bold mb-4">
            {t('አጋር ተቋማት', 'Partner Institutions')}
          </h1>
          <p className="text-blue-200">
            {t('በWOLKITE MESOB ውስጥ አገልግሎት ሰጪ ተቋማት', 'Government institutions providing services at Wolkite MESOB Center')}
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="bg-white border-b sticky top-16 z-10 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex items-center gap-2 bg-gray-50 border rounded-lg px-3 py-2 max-w-md">
            <Search size={18} className="text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('ተቋም ፈልጉ...', 'Search institutions...')}
              className="flex-1 bg-transparent outline-none text-sm text-gray-800 placeholder-gray-400"
            />
          </div>
        </div>
      </div>

      {/* Institutions grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        {error ? (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-5 py-8 text-center text-sm text-red-700">
            {t('ተቋማትን መጫን አልተቻለም። እባክዎ በኋላ ይሞክሩ።', 'Unable to load institutions. Please try again later.')}
          </div>
        ) : isLoading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array(6).fill(0).map((_, i) => (
              <div key={i} className="bg-gray-100 rounded-xl h-48 animate-pulse" />
            ))}
          </div>
        ) : !data?.data?.length ? (
          <div className="text-center py-16 text-gray-500">
            <Building2 size={48} className="mx-auto mb-4 opacity-30" />
            <p className="text-lg">{t('ምንም ተቋም አልተገኘም', 'No institutions found')}</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {data.data.map((inst: any) => (
              <Link
                key={inst.id}
                href={`/institutions/${inst.slug}`}
                className="group bg-white border border-gray-200 rounded-xl overflow-hidden card-hover shadow-sm"
              >
                <div className="h-2 bg-primary-600" />
                <div className="p-6">
                  <div className="flex items-start gap-4 mb-4">
                    <div className="w-14 h-14 bg-primary-50 rounded-xl flex items-center justify-center flex-shrink-0 group-hover:bg-primary-100 transition-colors">
                      <Building2 size={24} className="text-primary-600" />
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900 text-base leading-tight group-hover:text-primary-700 transition-colors">
                        {t(inst.nameAm, inst.nameEn)}
                      </h3>
                      {inst.acronym && (
                        <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full mt-1 inline-block">
                          {inst.acronym}
                        </span>
                      )}
                    </div>
                  </div>
                  {inst.description && (
                    <p className="text-sm text-gray-600 mb-4 line-clamp-2">{inst.description}</p>
                  )}
                  <div className="space-y-1.5 text-xs text-gray-500">
                    {inst.phone && (
                      <div className="flex items-center gap-2">
                        <Phone size={12} className="text-gray-400" />
                        <span>{inst.phone}</span>
                      </div>
                    )}
                    {inst.email && (
                      <div className="flex items-center gap-2">
                        <Mail size={12} className="text-gray-400" />
                        <span>{inst.email}</span>
                      </div>
                    )}
                  </div>
                  <div className="mt-4 flex items-center justify-between">
                    <span className="text-xs text-primary-600 font-medium">
                      {inst._count?.services} {t('አገልግሎቶች', 'services')}
                    </span>
                    <ChevronRight size={16} className="text-gray-300 group-hover:text-primary-500" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
