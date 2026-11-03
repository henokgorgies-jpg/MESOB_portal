'use client';

import useSWR from 'swr';
import Link from 'next/link';
import { notFound, useParams } from 'next/navigation';
import {
  Building2,
  Phone,
  Mail,
  Globe,
  MapPin,
  Clock,
  ClipboardList,
  ArrowLeft,
  ChevronRight,
  Wifi,
  WifiOff
} from 'lucide-react';
import { fetcher } from '@/lib/api';
import { useLanguage } from '@/contexts/language-context';
import { formatCurrency } from '@/lib/utils';

export default function InstitutionDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data: inst, error } = useSWR(`/institutions/${slug}`, fetcher);
  const { t } = useLanguage();

  if (error) return notFound();
  if (!inst) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="w-8 h-8 border-3 border-primary-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const services = inst.services || [];
  const counters = inst.serviceCounters || [];

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-gray-500">
          <Link href="/institutions" className="hover:text-primary-600 flex items-center gap-1 font-medium">
            <ArrowLeft size={13} />
            {t('ወደ ተቋማት ማውጫ', 'Back to Institutions')}
          </Link>
          <span>/</span>
          <span className="text-gray-800 font-semibold">{t(inst.nameAm, inst.nameEn)}</span>
        </div>

        {/* Institution Banner Card */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="h-32 bg-gradient-to-r from-primary-800 via-primary-700 to-primary-900 relative">
            <div className="absolute -bottom-8 left-6 sm:left-8 w-20 h-20 bg-white rounded-2xl shadow-lg border-2 border-white flex items-center justify-center text-primary-700 font-black text-2xl">
              <Building2 size={36} />
            </div>
          </div>

          <div className="pt-12 p-6 sm:p-8 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
                  {t(inst.nameAm, inst.nameEn)}
                </h1>
                {inst.acronym && (
                  <span className="inline-block bg-primary-50 text-primary-700 font-bold text-xs px-2.5 py-0.5 rounded-full mt-1">
                    {inst.acronym}
                  </span>
                )}
              </div>
              <span className="inline-block bg-green-50 text-green-700 border border-green-200 text-xs font-bold px-3 py-1 rounded-full self-start sm:self-auto">
                {inst.status || 'ACTIVE'}
              </span>
            </div>

            <p className="text-sm text-gray-600 leading-relaxed max-w-4xl">
              {inst.description ||
                t(
                  'ይህ የመንግሥት ተቋም በወልቂጤ MESOB አንድ ቤት አገልግሎት ማዕከል ውስጥ ዜጎችን በማስተናገድ ላይ ይገኛል።',
                  'This participating government agency is stationed at Wolkite MESOB One-Stop Service Center to provide integrated public administrative services.'
                )}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t border-gray-100 text-xs text-gray-600">
              {inst.phone && (
                <div className="flex items-center gap-2">
                  <Phone size={14} className="text-primary-600 flex-shrink-0" />
                  <a href={`tel:${inst.phone}`} className="hover:underline text-gray-900 font-medium">
                    {inst.phone}
                  </a>
                </div>
              )}
              {inst.email && (
                <div className="flex items-center gap-2">
                  <Mail size={14} className="text-primary-600 flex-shrink-0" />
                  <a href={`mailto:${inst.email}`} className="hover:underline text-gray-900 font-medium">
                    {inst.email}
                  </a>
                </div>
              )}
              <div className="flex items-center gap-2">
                <Clock size={14} className="text-primary-600 flex-shrink-0" />
                <span>Mon–Fri: 8:30 AM – 5:30 PM</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin size={14} className="text-primary-600 flex-shrink-0" />
                <span>Wolkite MESOB Hall</span>
              </div>
            </div>
          </div>
        </div>

        {/* Assigned Service Desks & Counters */}
        {counters.length > 0 && (
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-3">
            <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">
              {t('የተመደቡ የአገልግሎት መስኮቶች', 'Assigned Counters & Desks')}
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {counters.map((cnt: any) => (
                <div key={cnt.id} className="p-3 bg-gray-50 border border-gray-200 rounded-xl text-center">
                  <span className="text-[10px] uppercase font-bold text-gray-400 block">Desk</span>
                  <span className="font-bold text-sm text-primary-800">{cnt.number}</span>
                  <p className="text-[11px] text-gray-600 mt-0.5 truncate">{cnt.nameEn}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Available Services Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-gray-900">
                {t('በዚህ ተቋም የሚሰጡ አገልግሎቶች', 'Services Provided by this Institution')}
              </h2>
              <p className="text-xs text-gray-500">
                {services.length} {t('አገልግሎቶች ተዘርዝረዋል', 'services available for citizens')}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {services.map((svc: any) => (
              <Link
                key={svc.id}
                href={`/services/${svc.slug}`}
                className="group bg-white rounded-2xl border border-gray-200 shadow-sm p-5 hover:border-primary-500 hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-mono text-[11px] font-bold text-primary-700 bg-primary-50 px-2.5 py-0.5 rounded">
                      {svc.code}
                    </span>
                    {svc.isOnlineAvailable ? (
                      <span className="text-[10px] font-bold bg-green-50 text-green-700 border border-green-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                        <Wifi size={10} /> Online
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold bg-gray-50 text-gray-600 border border-gray-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                        <WifiOff size={10} /> In Person
                      </span>
                    )}
                  </div>

                  <h3 className="font-bold text-sm text-gray-900 group-hover:text-primary-700 transition-colors mb-1">
                    {t(svc.nameAm, svc.nameEn)}
                  </h3>
                  <p className="text-xs text-gray-500 line-clamp-2 mb-3">
                    {svc.descriptionEn || svc.descriptionAm}
                  </p>
                </div>

                <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs">
                  <span className="text-gray-400 font-medium">
                    {svc.processingDays} {t('ቀናት', 'days SLA')}
                  </span>
                  <span className="font-bold text-secondary-600">
                    {svc.fees == null || Number(svc.fees) === 0
                      ? t('ነጻ', 'Free')
                      : formatCurrency(Number(svc.fees))}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
