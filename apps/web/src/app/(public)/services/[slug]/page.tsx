'use client';

import useSWR from 'swr';
import Link from 'next/link';
import { notFound, useParams } from 'next/navigation';
import {
  Building2, Clock, DollarSign, FileText, CheckCircle,
  Wifi, WifiOff, Calendar, ArrowLeft, ExternalLink
} from 'lucide-react';
import { fetcher } from '@/lib/api';
import { sanitizeHtml } from '@/lib/sanitize-html';
import { useLanguage } from '@/contexts/language-context';
import { formatCurrency } from '@/lib/utils';

export default function ServiceDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data: svc, error } = useSWR(`/services/${slug}`, fetcher);
  const { t } = useLanguage();

  if (error) return notFound();
  if (!svc) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Breadcrumb & back */}
      <div className="bg-white border-b">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center gap-2 text-sm text-gray-500">
          <Link href="/services" className="flex items-center gap-1 hover:text-primary-600 transition-colors">
            <ArrowLeft size={14} />
            {t('ወደ አገልግሎቶች', 'Back to Services')}
          </Link>
          <span>/</span>
          <span className="text-gray-800 font-medium">{t(svc.nameAm, svc.nameEn)}</span>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        {svc.code?.startsWith('WKM-') && (
          <div role="note" className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
            {t(
              'ይህ ከረቂቅ ካታሎግ የተወሰደ መረጃ ነው። ከማመልከትዎ በፊት ስሞችን፣ ሰነዶችን፣ ክፍያዎችንና የሂደት ጊዜን ከተቋሙ ያረጋግጡ።',
              'This entry comes from a draft catalog. Confirm the service, required documents, fees, and processing time with the office before applying.'
            )}
          </div>
        )}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Main content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Header card */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 bg-primary-50 rounded-xl flex items-center justify-center flex-shrink-0">
                  <FileText size={26} className="text-primary-600" />
                </div>
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <span className="text-xs font-mono bg-gray-100 text-gray-600 px-2 py-0.5 rounded">
                      {svc.code}
                    </span>
                    {svc.isOnlineAvailable ? (
                      <span className="text-xs bg-green-50 text-green-700 border border-green-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                        <Wifi size={10} /> {t('ኦንላይን ይገኛል', 'Available Online')}
                      </span>
                    ) : (
                      <span className="text-xs bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                        <WifiOff size={10} /> {t('ቢሮ ይጎብኙ', 'Visit Office')}
                      </span>
                    )}
                  </div>
                  <h1 className="text-2xl font-bold text-gray-900">
                    {t(svc.nameAm, svc.nameEn)}
                  </h1>
                  <p className="text-gray-500 text-sm mt-1 flex items-center gap-1">
                    <Building2 size={14} />
                    {t(svc.institution?.nameAm, svc.institution?.nameEn)}
                  </p>
                </div>
              </div>
            </div>

            {/* Description */}
            {(svc.descriptionEn || svc.descriptionAm) && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                <h2 className="font-bold text-gray-900 mb-3">{t('ስለ አገልግሎቱ', 'About This Service')}</h2>
                <div
                  className="text-gray-600 leading-relaxed prose prose-sm max-w-none"
                  dangerouslySetInnerHTML={{ __html: sanitizeHtml(t(svc.descriptionAm || '', svc.descriptionEn || '')) }}
                />
              </div>
            )}

            {/* Eligibility */}
            {svc.eligibility && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                <h2 className="font-bold text-gray-900 mb-3">{t('ብቁ የሚሆኑ', 'Eligibility Requirements')}</h2>
                <p className="text-gray-600">{svc.eligibility}</p>
              </div>
            )}

            {/* Requirements */}
            {svc.requirements?.length > 0 && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                <h2 className="font-bold text-gray-900 mb-4">{t('የሚያስፈልጉ ሰነዶች', 'Required Documents')}</h2>
                <ul className="space-y-3">
                  {svc.requirements.map((req: any) => (
                    <li key={req.id} className="flex items-start gap-3">
                      <CheckCircle size={18} className={`mt-0.5 flex-shrink-0 ${req.isMandatory ? 'text-primary-500' : 'text-gray-300'}`} />
                      <div>
                        <p className="text-gray-800 font-medium text-sm">{t(req.nameAm, req.nameEn)}</p>
                        {req.description && <p className="text-gray-500 text-xs mt-0.5">{req.description}</p>}
                        {!req.isMandatory && (
                          <span className="text-xs text-orange-500">{t('አማራጭ', 'Optional')}</span>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Legal basis */}
            {svc.legalBasis && (
              <div className="bg-amber-50 border border-amber-100 rounded-xl p-6">
                <h2 className="font-bold text-amber-800 mb-2">{t('ሕጋዊ ድጋፍ', 'Legal Basis')}</h2>
                <p className="text-amber-700 text-sm">{svc.legalBasis}</p>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            {/* Quick info */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
              <h3 className="font-bold text-gray-900 mb-4">{t('ፈጣን መረጃ', 'Quick Information')}</h3>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <Clock size={18} className="text-primary-500 flex-shrink-0" />
                  <div>
                    <p className="text-xs text-gray-500">{t('የሂደት ጊዜ', 'Processing Time')}</p>
                    <p className="font-semibold text-gray-800">
                      {t(
                        svc.processingTimeAm || (svc.processingDays ? `${svc.processingDays} የሥራ ቀናት` : 'ከተቋሙ ያረጋግጡ'),
                        svc.processingTimeEn || (svc.processingDays ? `${svc.processingDays} working days` : 'Confirm with office')
                      )}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <DollarSign size={18} className="text-secondary-500 flex-shrink-0" />
                  <div>
                    <p className="text-xs text-gray-500">{t('ክፍያ', 'Fee')}</p>
                    <p className="font-semibold text-gray-800">
                      {svc.fees == null
                        ? t(svc.feeDescriptionAm || 'ከተቋሙ ያረጋግጡ', svc.feeDescription || 'Confirm with office')
                        : Number(svc.fees) === 0
                          ? t('ነጻ', 'Free')
                          : formatCurrency(Number(svc.fees))}
                    </p>
                  </div>
                </div>
                {svc.requiresAppointment && (
                  <div className="flex items-center gap-3">
                    <Calendar size={18} className="text-blue-500 flex-shrink-0" />
                    <div>
                      <p className="text-xs text-gray-500">{t('ቀጠሮ', 'Appointment')}</p>
                      <p className="font-semibold text-gray-800">{t('ያስፈልጋል', 'Required')}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* CTA */}
            <div className="bg-primary-50 border border-primary-100 rounded-xl p-5">
              <h3 className="font-bold text-primary-800 mb-3">{t('አሁን ጀምሩ', 'Get Started')}</h3>
              {svc.isOnlineAvailable ? (
                <Link
                  href={`/citizen/applications/new?serviceId=${svc.id}`}
                  className="block w-full bg-primary-600 text-white text-center font-semibold py-3 rounded-lg hover:bg-primary-700 transition-colors mb-2"
                >
                  {t('ኦንላይን ያመልክቱ', 'Apply Online')}
                </Link>
              ) : null}
              {svc.requiresAppointment && (
                <Link
                  href={`/citizen/appointments/new?serviceId=${svc.id}`}
                  className="block w-full border border-primary-600 text-primary-700 text-center font-semibold py-3 rounded-lg hover:bg-primary-50 transition-colors mb-2"
                >
                  {t('ቀጠሮ ያስይዙ', 'Book Appointment')}
                </Link>
              )}
              <p className="text-xs text-primary-600 text-center mt-2">
                {t('ወይም ማዕከሉን ይጎብኙ', 'Or visit the center in person')}
              </p>
            </div>

            {/* Institution */}
            {svc.institution && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
                <h3 className="font-bold text-gray-900 mb-3">{t('ሃላፊ ተቋም', 'Responsible Institution')}</h3>
                <Link
                  href={`/institutions/${svc.institution.slug}`}
                  className="flex items-center gap-3 hover:text-primary-600 transition-colors group"
                >
                  <div className="w-10 h-10 bg-primary-50 rounded-lg flex items-center justify-center">
                    <Building2 size={18} className="text-primary-600" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-gray-800 text-sm group-hover:text-primary-700">
                      {t(svc.institution.nameAm, svc.institution.nameEn)}
                    </p>
                    {svc.institution.phone && (
                      <p className="text-xs text-gray-500">{svc.institution.phone}</p>
                    )}
                  </div>
                  <ExternalLink size={14} className="text-gray-300 group-hover:text-primary-500" />
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
