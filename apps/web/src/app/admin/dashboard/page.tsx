'use client';

import useSWR from 'swr';
import Link from 'next/link';
import {
  Users,
  Ticket,
  Clock,
  CheckCircle,
  Building2,
  AlertCircle,
  TrendingUp,
  FileText,
  Calendar,
  ExternalLink
} from 'lucide-react';
import { fetcher } from '@/lib/api';
import { useAuth } from '@/contexts/auth-context';
import { useLanguage } from '@/contexts/language-context';

export default function AdminDashboardPage() {
  const { isRole } = useAuth();
  const { t } = useLanguage();
  const canViewBenchmarks = isRole('super_admin', 'mesob_admin', 'mesob_manager', 'auditor');
  const { data: overview, error: overviewError, isLoading: overviewLoading } = useSWR('/dashboard/overview', fetcher);
  const { data: instPerf, error: instPerfError, isLoading: instPerfLoading } = useSWR(
    canViewBenchmarks ? '/dashboard/institution-performance' : null,
    fetcher,
  );
  const { data: topServices, error: topServicesError, isLoading: topServicesLoading } = useSWR(
    canViewBenchmarks ? '/dashboard/top-services' : null,
    fetcher,
  );

  const stats = [
    {
      title: t('የዛሬ የዜጎች ጉብኝት', "Today's Citizen Visits"),
      value: overviewLoading ? '—' : (overview?.todayTickets ?? 0),
      icon: Users,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
    },
    {
      title: t('በወረፋ ላይ ያሉ', 'Active In-Queue / Waiting'),
      value: overviewLoading ? '—' : (overview?.activeQueues ?? 0),
      icon: Ticket,
      color: 'text-amber-600',
      bg: 'bg-amber-50',
    },
    {
      title: t('አማካይ የመጠበቂያ ጊዜ', 'Avg Waiting Time'),
      value: overviewLoading
        ? '—'
        : t(`${overview?.avgWaitMinutes ?? 0} ደቂቃ`, `${overview?.avgWaitMinutes ?? 0} min`),
      icon: Clock,
      color: 'text-indigo-600',
      bg: 'bg-indigo-50',
    },
    {
      title: t('ንቁ ተቋማት', 'Active Institutions'),
      value: overviewLoading ? '—' : (overview?.activeInstitutions ?? 0),
      icon: Building2,
      color: 'text-green-600',
      bg: 'bg-green-50',
    },
    {
      title: t('ጠቅላላ ማመልከቻዎች', 'Total Applications'),
      value: overviewLoading ? '—' : (overview?.totalApplications ?? 0),
      icon: FileText,
      color: 'text-purple-600',
      bg: 'bg-purple-50',
    },
    {
      title: t('ክፍት ቅሬታዎች', 'Open Complaints'),
      value: overviewLoading ? '—' : (overview?.complaintsOpen ?? 0),
      icon: AlertCircle,
      color: 'text-red-600',
      bg: 'bg-red-50',
    },
  ];

  const institutionRows: any[] = Array.isArray(instPerf) ? instPerf : [];
  const topServiceRows: any[] = Array.isArray(topServices) ? topServices.slice(0, 5) : [];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Welcome Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {t('የMESOB ኦፕሬሽንና የአገልግሎት አፈጻጸም ዳሽቦርድ', 'MESOB Operations & Service Performance Dashboard')}
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            {t('ለወልቂጤ አንድ ቤት ማዕከል የሕዝብ አገልግሎት በቀጥታ መለኪያዎች', 'Real-time public service metrics for Wolkite One-Stop Service Center')}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/reception"
            className="px-4 py-2 bg-primary-700 hover:bg-primary-800 text-white rounded-xl text-xs font-bold shadow-sm transition-colors"
          >
            {t('መቀበያ ወረፋ ዴስክ', 'Reception Queue Desk')} →
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {stats.map((item, idx) => {
          const Icon = item.icon;
          return (
            <div
              key={idx}
              className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wide">
                  {item.title}
                </span>
                <div className={`p-2 rounded-lg ${item.bg}`}>
                  <Icon size={16} className={item.color} />
                </div>
              </div>
              <p className="text-2xl font-black text-gray-900 mt-3">{item.value}</p>
            </div>
          );
        })}
      </div>

      {/* Institution Performance Section */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-gray-900">
              {t('የተሳታፊ ተቋማት የአገልግሎት አፈጻጸም (30 ቀናት)', 'Participating Institutions Service Performance (30 Days)')}
            </h2>
            <p className="text-xs text-gray-500">
              {t('የአገልግሎት ብዛትን፣ የማጠናቀቅ መጠንን፣ አማካይ የመጠበቂያ ጊዜንና የቅሬታ መዝገቦችን ይከታተሉ', 'Track throughput, completion rates, average wait durations, and complaint records')}
            </p>
          </div>
          <Link
            href="/admin/institutions"
            className="text-xs font-semibold text-primary-600 hover:underline flex items-center gap-1"
          >
            {t('ተቋማትን ያስተዳድሩ', 'Manage Institutions')} <ExternalLink size={12} />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-gray-50/80 border-b border-gray-200 text-gray-500 uppercase tracking-wider font-semibold">
                <th className="py-3 px-5">{t('ተቋም', 'Institution')}</th>
                <th className="py-3 px-5 text-center">{t('ጠቅላላ አገልግሎት', 'Total Serviced')}</th>
                <th className="py-3 px-5 text-center">{t('የተጠናቀቁ', 'Completed')}</th>
                <th className="py-3 px-5 text-center">{t('የማጠናቀቂያ መጠን', 'Completion Rate')}</th>
                <th className="py-3 px-5 text-center">{t('አማካይ የመጠበቂያ ጊዜ', 'Avg Wait Time')}</th>
                <th className="py-3 px-5 text-center">{t('ቅሬታዎች', 'Complaints')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 font-medium">
              {!canViewBenchmarks ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-gray-500">
                    {t(
                      'የተቋማት አጠቃላይ ንጽጽር መረጃ ለማዕከላዊ አስተዳደርና ኦዲት ሚናዎች ብቻ የተገደበ ነው።',
                      'Center-wide institution comparison benchmarks are restricted to central administration and audit roles.',
                    )}
                  </td>
                </tr>
              ) : instPerfLoading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-gray-400">
                    {t('መረጃ በመጫን ላይ...', 'Loading institution performance...')}
                  </td>
                </tr>
              ) : instPerfError || overviewError ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-red-600 font-semibold">
                    {t('የተቋማት አፈጻጸም መረጃ መጫን አልተቻለም።', 'Failed to load institution performance from server.')}
                  </td>
                </tr>
              ) : institutionRows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-gray-400">
                    {t('ምንም የተመዘገበ የተቋም መረጃ የለም።', 'No active institution metrics available.')}
                  </td>
                </tr>
              ) : (
                institutionRows.map((inst: any) => (
                  <tr key={inst.id} className="hover:bg-gray-50/80 transition-colors">
                    <td className="py-3.5 px-5 font-bold text-gray-900">{t(inst.nameAm || inst.nameEn, inst.nameEn || inst.nameAm)}</td>
                    <td className="py-3.5 px-5 text-center font-mono">{inst.totalServiced}</td>
                    <td className="py-3.5 px-5 text-center font-mono text-green-700 font-bold">
                      {inst.completed}
                    </td>
                    <td className="py-3.5 px-5 text-center">
                      <span className="inline-block bg-green-50 text-green-700 border border-green-200 font-bold px-2 py-0.5 rounded-full text-[10px]">
                        {inst.completionRate}%
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-center font-mono text-gray-600">
                      {t(`${inst.avgWaitMinutes} ደቂቃ`, `${inst.avgWaitMinutes} min`)}
                    </td>
                    <td className="py-3.5 px-5 text-center">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          inst.complaints > 0
                            ? 'bg-red-50 text-red-700 border border-red-200'
                            : 'text-gray-400'
                        }`}
                      >
                        {inst.complaints}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom Grid: Top Services */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-4">
          <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider">
            {t('በብዛት የሚሰጡ የሕዝብ አገልግሎቶች', 'High Volume Public Services')}
          </h3>
          <div className="space-y-3">
            {!canViewBenchmarks ? (
              <p className="text-xs text-gray-500 py-4 text-center">
                {t(
                  'የተቋም አገልግሎት ትንተና ለማዕከላዊ አስተዳደርና ኦዲት ሚናዎች ብቻ የተገደበ ነው።',
                  'Top-services rankings are restricted to central administration and audit roles.',
                )}
              </p>
            ) : topServicesLoading ? (
              <p className="text-xs text-gray-400 py-4 text-center">
                {t('መረጃ በመጫን ላይ...', 'Loading top services...')}
              </p>
            ) : topServicesError ? (
              <p className="text-xs text-red-600 font-semibold py-4 text-center">
                {t('የአገልግሎት መረጃን መጫን አልተቻለም።', 'Failed to load service throughput stats.')}
              </p>
            ) : topServiceRows.length === 0 ? (
              <p className="text-xs text-gray-400 py-4 text-center">
                {t('ምንም የአገልግሎት ስታቲስቲክስ የለም።', 'No active services found.')}
              </p>
            ) : (
              topServiceRows.map((svc: any) => {
                const totalRequests =
                  Number(svc._count?.queueTickets ?? 0) + Number(svc._count?.applications ?? 0);
                return (
                  <div
                    key={svc.id}
                    className="p-3 bg-gray-50 rounded-xl flex items-center justify-between text-xs"
                  >
                    <div>
                      <p className="font-bold text-gray-900">
                        {t(svc.nameAm || svc.nameEn, svc.nameEn || svc.nameAm)}
                      </p>
                      <p className="text-[10px] text-gray-400 mt-0.5">
                        {svc.code} • {t(svc.institution?.nameAm || svc.institution?.nameEn || '', svc.institution?.nameEn || '')}
                      </p>
                    </div>
                    <span className="font-mono font-bold text-primary-700 bg-primary-50 px-2.5 py-1 rounded-lg">
                      {t(`${totalRequests} ጥያቄዎች`, `${totalRequests} requests`)}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-4">
          <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider">
            {t('የማዕከሉ አገልግሎት መመሪያዎችና የጥራት ደረጃዎች', 'Center Service Guidelines & Quality Standards')}
          </h3>
          <ul className="space-y-3 text-xs text-gray-600 leading-relaxed">
            <li className="flex items-start gap-2">
              <CheckCircle size={16} className="text-green-600 mt-0.5 flex-shrink-0" />
              <span>{t('ለሁሉም በአካል ለሚመጡ ደንበኞች የመጠበቂያ ጊዜ ከ', 'Target average waiting time for walk-in visitors: ')}<strong>{t('15 ደቂቃ በታች', 'under 15 minutes')}</strong>{t(' እንዲሆን ያድርጉ።', '.')}</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle size={16} className="text-green-600 mt-0.5 flex-shrink-0" />
              <span>{t('ለአረጋውያን፣ ለአካል ጉዳተኞችና ለነፍሰ ጡር እናቶች ቅድሚያ ወረፋ በጥብቅ ይተግብሩ።', 'Priority queues are strictly enforced for senior citizens, persons with disabilities, and expectant mothers.')}</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle size={16} className="text-green-600 mt-0.5 flex-shrink-0" />
              <span>{t('የቅሬታ መፍትሄ ጊዜ፡ ከ', 'Complaint resolution deadline: ')}<strong>{t('7 የቀን መቁጠሪያ ቀናት ከፍተኛ', 'maximum 7 calendar days')}</strong>{t(' አይበልጥም፤ ዜጎችንም በሂደቱ ያሳውቁ።', ', with status updates to citizens.')}</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle size={16} className="text-green-600 mt-0.5 flex-shrink-0" />
              <span>{t('ቲኬት ከተጠራ በኋላ ሁሉም ሠራተኞች በመስኮት ተርሚናል ላይ የአገልግሎት ሂደቱን ወዲያውኑ ይጀምሩ።', 'Staff should start the service session on the counter terminal immediately after calling a ticket.')}</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
