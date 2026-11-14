'use client';

import { useState } from 'react';
import useSWR from 'swr';
import { Building2, Search, PlusCircle, Phone, Mail, CheckCircle, ExternalLink } from 'lucide-react';
import { fetcher } from '@/lib/api';
import { useLanguage } from '@/contexts/language-context';

export default function AdminInstitutionsPage() {
  const [search, setSearch] = useState('');
  const { t } = useLanguage();
  const { data, isLoading } = useSWR(`/institutions?limit=50&search=${search}`, fetcher);
  const institutions = data?.data || [];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {t('አጋር የመንግሥት ተቋማት', 'Partner Government Institutions')}
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            {t('ተሳታፊ መምሪያዎችን፣ ቢሮዎችንና የተመደቡ የአገልግሎት መስኮቶችን ያዋቅሩ', 'Configure participating departments, offices, and assigned service desks')}
          </p>
        </div>
      </div>

      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex items-center gap-3">
        <Search size={16} className="text-gray-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('ተቋማትን በስም ወይም በምህጻረ ቃል ያጣሩ...', 'Filter institutions by name or acronym...')}
          className="flex-1 text-xs outline-none text-gray-900"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {institutions.map((inst: any) => (
          <div
            key={inst.id}
            className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-4 hover:border-slate-400 transition-colors"
          >
            <div className="flex items-start gap-3">
              <div className="w-12 h-12 bg-primary-50 rounded-xl flex items-center justify-center text-primary-700 flex-shrink-0">
                <Building2 size={24} />
              </div>
              <div className="min-w-0">
                <h3 className="font-bold text-gray-900 text-sm leading-tight">{t(inst.nameAm || inst.nameEn, inst.nameEn || inst.nameAm)}</h3>
                <p className="text-xs text-gray-400 mt-0.5">{inst.nameAm}</p>
                {inst.acronym && (
                  <span className="inline-block text-[10px] bg-gray-100 text-gray-600 font-bold px-2 py-0.5 rounded mt-1">
                    {inst.acronym}
                  </span>
                )}
              </div>
            </div>

            <p className="text-xs text-gray-600 line-clamp-2">{t(inst.descriptionAm || inst.description, inst.description || inst.descriptionAm)}</p>

            <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
              <span>{t(`${inst._count?.services || 0} ንቁ አገልግሎቶች`, `${inst._count?.services || 0} Services Active`)}</span>
              <span className="text-green-700 font-bold bg-green-50 px-2 py-0.5 rounded">
                {t(inst.statusAm || inst.status, inst.statusEn || inst.status)}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
