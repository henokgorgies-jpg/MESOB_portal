'use client';

import useSWR from 'swr';
import Link from 'next/link';
import {
  FileText,
  Calendar,
  Clock,
  CheckCircle,
  AlertCircle,
  PlusCircle,
  ArrowRight,
  Building2,
  ChevronRight,
  ShieldAlert
} from 'lucide-react';
import { fetcher } from '@/lib/api';
import { useAuth } from '@/contexts/auth-context';
import { useLanguage } from '@/contexts/language-context';
import { formatDate, getStatusColor } from '@/lib/utils';

export default function CitizenDashboardPage() {
  const { user } = useAuth();
  const { t } = useLanguage();

  const { data: appData, isLoading } = useSWR('/applications/my?limit=5', fetcher);

  const applications = appData?.data || [];
  const totalApps = appData?.total || 0;
  const pendingApps = applications.filter(
    (a: any) => a.status === 'SUBMITTED' || a.status === 'UNDER_REVIEW'
  ).length;
  const completedApps = applications.filter((a: any) => a.status === 'COMPLETED').length;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Welcome banner */}
      <div className="bg-gradient-to-r from-primary-800 to-primary-900 rounded-2xl p-6 sm:p-8 text-white shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <span className="bg-white/10 text-secondary-300 text-xs font-semibold px-3 py-1 rounded-full uppercase tracking-wider">
            {t('የዜጎች መለያ', 'Citizen Account')}
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold mt-2">
            {t('ሰላም', 'Hello')}, {user?.firstName} {user?.lastName}!
          </h1>
          <p className="text-blue-100 text-sm mt-1 max-w-xl">
            {t(
              'የወልቂጤ MESOB ዲጂታል አገልግሎቶች ዳሽቦርድ። ማመልከቻዎችዎን ይከታተሉ፣ ቀጠሮ ያስይዙ ወይም ቅሬታ ያቅርቡ።',
              'Welcome to your Wolkite MESOB portal. Track your submissions, view appointment slots, and manage public service requests.'
            )}
          </p>
        </div>
        <div className="flex flex-wrap sm:flex-nowrap gap-3">
          <Link
            href="/services"
            className="flex items-center gap-2 bg-secondary-500 hover:bg-secondary-600 text-white font-bold text-sm px-5 py-3 rounded-xl shadow transition-colors whitespace-nowrap"
          >
            <PlusCircle size={18} />
            {t('አዲስ ማመልከቻ', 'Apply for Service')}
          </Link>
          <Link
            href="/citizen/appointments"
            className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white font-semibold text-sm px-4 py-3 rounded-xl border border-white/20 transition-colors whitespace-nowrap"
          >
            <Calendar size={18} />
            {t('ቀጠሮ', 'Book Slot')}
          </Link>
        </div>
      </div>

      {/* KPI Stats cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            titleAm: 'ጠቅላላ ማመልከቻዎች',
            titleEn: 'Total Applications',
            value: totalApps,
            icon: FileText,
            color: 'text-blue-600',
            bg: 'bg-blue-50',
          },
          {
            titleAm: 'በሂደት ላይ ያሉ',
            titleEn: 'Under Review',
            value: pendingApps,
            icon: Clock,
            color: 'text-amber-600',
            bg: 'bg-amber-50',
          },
          {
            titleAm: 'የተጠናቀቁ አገልግሎቶች',
            titleEn: 'Completed',
            value: completedApps,
            icon: CheckCircle,
            color: 'text-green-600',
            bg: 'bg-green-50',
          },
          {
            titleAm: 'የተያዙ ቀጠሮዎች',
            titleEn: 'Active Appointments',
            value: 0,
            icon: Calendar,
            color: 'text-purple-600',
            bg: 'bg-purple-50',
          },
        ].map((item, idx) => {
          const Icon = item.icon;
          return (
            <div
              key={idx}
              className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm flex items-center justify-between"
            >
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  {t(item.titleAm, item.titleEn)}
                </p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{item.value}</p>
              </div>
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${item.bg}`}>
                <Icon size={22} className={item.color} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Recent Applications Section */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-gray-900">
              {t('የቅርብ ጊዜ ማመልከቻዎች', 'Recent Applications')}
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              {t('ያመለከቷቸው አገልግሎቶች ሁኔታ', 'Status of your submitted government service requests')}
            </p>
          </div>
          <Link
            href="/citizen/applications"
            className="text-xs font-semibold text-primary-600 hover:text-primary-800 flex items-center gap-1"
          >
            {t('ሁሉንም ይመልከቱ', 'View All')}
            <ChevronRight size={14} />
          </Link>
        </div>

        {isLoading ? (
          <div className="p-8 text-center">
            <div className="w-8 h-8 border-2 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs text-gray-400 mt-2">{t('በመጫን ላይ...', 'Loading applications...')}</p>
          </div>
        ) : applications.length === 0 ? (
          <div className="py-12 px-4 text-center">
            <div className="w-16 h-16 bg-primary-50 rounded-full flex items-center justify-center mx-auto mb-3 text-primary-600">
              <FileText size={28} />
            </div>
            <h3 className="font-semibold text-gray-800 text-sm">
              {t('ምንም ማመልከቻ እስካሁን አላስገቡም', 'No service applications found yet')}
            </h3>
            <p className="text-xs text-gray-500 max-w-sm mx-auto mt-1 mb-4">
              {t(
                'ከመንግሥት ተቋማት የሚፈልጉትን አገልግሎት በመምረጥ በቀላሉ ኦንላይን ማመልከት ይችላሉ።',
                'Choose from 50+ services provided by Wolkite MESOB partner institutions and apply online.'
              )}
            </p>
            <Link
              href="/services"
              className="inline-flex items-center gap-2 bg-primary-600 text-white font-medium text-xs px-4 py-2.5 rounded-lg hover:bg-primary-700 transition-colors shadow-sm"
            >
              <PlusCircle size={15} />
              {t('አገልግሎት ይፈልጉ', 'Browse Services Catalog')}
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-gray-50/80 border-b border-gray-100 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  <th className="py-3 px-5">{t('የማጣቀሻ ቁጥር', 'Reference No')}</th>
                  <th className="py-3 px-5">{t('አገልግሎት', 'Service')}</th>
                  <th className="py-3 px-5">{t('ተቋም', 'Institution')}</th>
                  <th className="py-3 px-5">{t('ቀን', 'Date')}</th>
                  <th className="py-3 px-5">{t('ሁኔታ', 'Status')}</th>
                  <th className="py-3 px-5 text-right">{t('እርምጃ', 'Action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {applications.map((app: any) => (
                  <tr key={app.id} className="hover:bg-gray-50/70 transition-colors">
                    <td className="py-3.5 px-5 font-mono text-xs font-semibold text-gray-700">
                      {app.referenceNumber}
                    </td>
                    <td className="py-3.5 px-5 font-medium text-gray-900">
                      {t(app.service?.nameAm, app.service?.nameEn)}
                    </td>
                    <td className="py-3.5 px-5 text-xs text-gray-500">
                      {t(app.service?.institution?.nameAm, app.service?.institution?.nameEn)}
                    </td>
                    <td className="py-3.5 px-5 text-xs text-gray-500">
                      {formatDate(app.createdAt)}
                    </td>
                    <td className="py-3.5 px-5">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${getStatusColor(
                          app.status
                        )}`}
                      >
                        {app.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <Link
                        href={`/citizen/applications/${app.id}`}
                        className="text-xs font-semibold text-primary-600 hover:text-primary-800"
                      >
                        {t('ዝርዝር', 'View Details')} →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Quick Access Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-primary-50 rounded-lg flex items-center justify-center text-primary-600">
              <Calendar size={20} />
            </div>
            <h3 className="font-bold text-sm text-gray-900">{t('ቀጠሮ ይያዙ', 'Book Appointment')}</h3>
          </div>
          <p className="text-xs text-gray-500 leading-relaxed mb-4">
            {t(
              'በማዕከሉ ውስጥ ለሚሰጡ አገልግሎቶች አስቀድመው ቀጠሮ በማስያዝ ወረፋ ሳይጠብቁ አገልግሎት ያግኙ።',
              'Reserve time slots for specific counter offices in advance to minimize waiting time.'
            )}
          </p>
          <Link
            href="/citizen/appointments"
            className="text-xs font-semibold text-primary-600 hover:text-primary-700 flex items-center gap-1"
          >
            {t('ቀጠሮ ይምረጡ', 'Select Slot')} <ArrowRight size={13} />
          </Link>
        </div>

        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-amber-50 rounded-lg flex items-center justify-center text-amber-600">
              <ShieldAlert size={20} />
            </div>
            <h3 className="font-bold text-sm text-gray-900">{t('ቅሬታ አቅርቡ', 'File a Complaint')}</h3>
          </div>
          <p className="text-xs text-gray-500 leading-relaxed mb-4">
            {t(
              'በአገልግሎት አሰጣጥ ላይ ቅሬታ ወይም አስተያየት ካለዎት በሚስጥር ያስገቡ፤ ማዕከሉ በፍጥነት ይመረምራል።',
              'Submit service delay or staff conduct concerns directly to the center inspection committee.'
            )}
          </p>
          <Link
            href="/citizen/complaints"
            className="text-xs font-semibold text-amber-700 hover:text-amber-800 flex items-center gap-1"
          >
            {t('ቅሬታ አስገባ', 'Submit Feedback')} <ArrowRight size={13} />
          </Link>
        </div>

        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-green-50 rounded-lg flex items-center justify-center text-green-600">
              <Building2 size={20} />
            </div>
            <h3 className="font-bold text-sm text-gray-900">{t('የተቋማት ማውጫ', 'Directory')}</h3>
          </div>
          <p className="text-xs text-gray-500 leading-relaxed mb-4">
            {t(
              'በወልቂጤ MESOB ማዕከል ውስጥ የሚገኙ 15+ የመንግሥት ቢሮዎችን እና የሥራ ሰዓቶቻቸውን ይመልከቱ።',
              'Browse all municipal, zonal, and regional administrative service offices stationed at the hall.'
            )}
          </p>
          <Link
            href="/institutions"
            className="text-xs font-semibold text-green-700 hover:text-green-800 flex items-center gap-1"
          >
            {t('ቢሮዎችን ይመልከቱ', 'Explore Offices')} <ArrowRight size={13} />
          </Link>
        </div>
      </div>
    </div>
  );
}
