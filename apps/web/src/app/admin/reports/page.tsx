'use client';

import { useState } from 'react';
import useSWR from 'swr';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { Download } from 'lucide-react';
import { fetcher } from '@/lib/api';
import { useAuth } from '@/contexts/auth-context';
import { toast } from 'sonner';
import { useLanguage } from '@/contexts/language-context';

function sanitizeCsvCell(value: unknown): string {
  const raw = String(value ?? '');
  const neutralized = /^(?:[=+\-@\t\r\n]| +[=+\-@])/.test(raw) ? `'${raw}` : raw;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

const SECTOR_COLORS = [
  { color: '#1B4B8A', dotClass: 'bg-[#1B4B8A]' },
  { color: '#F0A500', dotClass: 'bg-[#F0A500]' },
  { color: '#10B981', dotClass: 'bg-[#10B981]' },
  { color: '#6366F1', dotClass: 'bg-[#6366F1]' },
  { color: '#EC4899', dotClass: 'bg-[#EC4899]' },
  { color: '#0EA5E9', dotClass: 'bg-[#0EA5E9]' },
];

export default function AdminReportsPage() {
  const [period, setPeriod] = useState('monthly');
  const { isRole } = useAuth();
  const { t } = useLanguage();
  const canViewCenterBenchmarks = isRole('super_admin', 'mesob_admin', 'mesob_manager', 'auditor');
  const { data: overview } = useSWR('/dashboard/overview', fetcher);
  const { data: weeklyTrend, isLoading: trendLoading } = useSWR('/dashboard/weekly-trend', fetcher);
  const { data: topServices, isLoading: topServicesLoading } = useSWR(canViewCenterBenchmarks ? '/dashboard/top-services' : null, fetcher);

  const localizedTrafficData = Array.isArray(weeklyTrend)
    ? weeklyTrend.map((entry: any) => ({
        day: String(entry.date ?? entry.day ?? ''),
        walkIn: Number(entry.walkIn ?? entry.tickets ?? 0),
        online: Number(entry.online ?? 0),
        completed: Number(entry.completed ?? 0),
      }))
    : [];

  const categoryTotals = new Map<string, { nameEn: string; nameAm: string; rawCount: number }>();
  if (Array.isArray(topServices)) {
    for (const svc of topServices) {
      const catKey = svc.category?.id || 'uncategorized';
      const catNameEn = svc.category?.nameEn || 'General Services';
      const catNameAm = svc.category?.nameAm || catNameEn;
      const requests = Number(svc._count?.queueTickets ?? 0) + Number(svc._count?.applications ?? 0);
      const prev = categoryTotals.get(catKey);
      if (prev) {
        prev.rawCount += requests;
      } else {
        categoryTotals.set(catKey, { nameEn: catNameEn, nameAm: catNameAm, rawCount: requests });
      }
    }
  }
  const grandTotalRequests = Array.from(categoryTotals.values()).reduce((sum, item) => sum + item.rawCount, 0);
  const localizedCategories = Array.from(categoryTotals.values())
    .filter((item) => item.rawCount > 0)
    .map((item, idx) => {
      const palette = SECTOR_COLORS[idx % SECTOR_COLORS.length];
      const pct = grandTotalRequests > 0 ? Math.round((item.rawCount / grandTotalRequests) * 100) : 0;
      return {
        name: t(item.nameAm, item.nameEn),
        value: pct,
        rawCount: item.rawCount,
        color: palette.color,
        dotClass: palette.dotClass,
      };
    });

  const handleExportCSV = () => {
    const headerRow = ['Day', 'WalkInVisitors', 'OnlineApplications', 'CompletedRequests']
      .map(sanitizeCsvCell)
      .join(',');
    const bodyRows = localizedTrafficData.map((entry) =>
      [entry.day, entry.walkIn, entry.online, entry.completed].map(sanitizeCsvCell).join(','),
    );
    const csvContent = [headerRow, ...bodyRows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = `MESOB_Report_${period}_${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(objectUrl);
    toast.success(t('ሪፖርቱ በCSV በተሳካ ሁኔታ ወጥቷል!', 'Report exported to CSV successfully!'));
  };

  const completionRate =
    overview && overview.totalApplications > 0
      ? `${Math.round((overview.completedApplications / overview.totalApplications) * 100)}%`
      : '—';

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {t('የተቋማት አፈጻጸምና የተጠቃለሉ ሪፖርቶች', 'Institutional Performance & Consolidated Reports')}
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            {t('የዜጎች አገልግሎት ብዛትን፣ የሂደት ቅልጥፍናንና የጊዜ ገደብ አፈጻጸምን የሚመለከት ትንተና', 'Statistical analysis of citizen throughput, processing efficiency, and SLA fulfillment')}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="p-2 border border-gray-300 rounded-xl text-xs font-bold bg-white text-gray-800 outline-none"
          >
            <option value="daily">{t('ዕለታዊ ማጠቃለያ', 'Daily Summary')}</option>
            <option value="weekly">{t('ሳምንታዊ ማጠቃለያ', 'Weekly Aggregate')}</option>
            <option value="monthly">{t('ወርሃዊ ሪፖርት (አሁን)', 'Monthly Report (Current)')}</option>
            <option value="quarterly">{t('የሩብ ዓመት ግምገማ', 'Quarterly Review')}</option>
            <option value="annual">{t('ዓመታዊ የተጠቃለለ', 'Annual Consolidated')}</option>
          </select>
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold shadow transition-colors"
          >
            <Download size={14} />
            <span>{t('CSV አውጣ', 'Export CSV')}</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: t('አጠቃላይ የማጠናቀቂያ መጠን', 'Overall Completion Rate'),
            value: completionRate,
            sub: t('በቀጥታ መረጃ ላይ የተመሠረተ', 'Live scoped overview'),
            color: 'text-green-700',
          },
          {
            label: t('አማካይ የአዳራሽ መጠበቂያ ጊዜ', 'Avg Hall Waiting Time'),
            value: overview ? t(`${overview.avgWaitMinutes ?? 0} ደቂቃ`, `${overview.avgWaitMinutes ?? 0} min`) : '—',
            sub: t('ግብ፡ ከ15 ደቂቃ በታች', 'Target: < 15 min'),
            color: 'text-indigo-700',
          },
          {
            label: t('ጠቅላላ ማመልከቻዎች', 'Total Applications'),
            value: overview ? String(overview.totalApplications ?? 0) : '—',
            sub: t('በተቋም የተገደበ ድምር', 'Institution-scoped total'),
            color: 'text-blue-700',
          },
          {
            label: t('የዛሬ ቲኬቶች', "Today's Queue Tickets"),
            value: overview ? String(overview.todayTickets ?? 0) : '—',
            sub: t('የዛሬ የአካል አገልግሎት', 'Today walk-in activity'),
            color: 'text-amber-700',
          },
        ].map((card, i) => (
          <div key={i} className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-1">
            <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block">
              {card.label}
            </span>
            <p className={`text-2xl font-black ${card.color}`}>{card.value}</p>
            <p className="text-[11px] text-gray-400">{card.sub}</p>
          </div>
        ))}
      </div>

      {/* Recharts Analytics Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Weekly Traffic Comparison (8 cols) */}
        <div className="lg:col-span-8 bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b pb-3">
            <div>
              <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">
                {t('ሳምንታዊ የአገልግሎት ብዛት (በአካል እና ኦንላይን)', 'Weekly Service Volume & Throughput (Walk-in vs Online)')}
              </h2>
              <p className="text-xs text-gray-400">{t('በ15ቱም መስኮቶች የተመዘገቡ ጠቅላላ ጥያቄዎች', 'Total requests logged across all 15 counters')}</p>
            </div>
          </div>

          <div className="h-72 w-full pt-4">
            {trendLoading ? (
              <div className="h-full flex items-center justify-center text-xs text-gray-400">
                {t('በመጫን ላይ...', 'Loading weekly trend...')}
              </div>
            ) : localizedTrafficData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-gray-400">
                {t('ምንም ሳምንታዊ መረጃ አልተገኘም', 'No weekly trend data available')}
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={localizedTrafficData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="day" stroke="#64748b" fontSize={12} tickLine={false} />
                  <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                  <Bar dataKey="walkIn" name={t('በአካል የመጡ ቲኬቶች', 'Walk-In Tickets')} fill="#1B4B8A" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="online" name={t('ኦንላይን የቀረቡ', 'Online Submissions')} fill="#F0A500" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="completed" name={t('የተጠናቀቁ አገልግሎቶች', 'Completed Services')} fill="#10B981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Category Breakdown (4 cols) */}
        <div className="lg:col-span-4 bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider border-b pb-3">
              {t('ጥያቄዎች በዘርፍ %', 'Requests by Sector %')}
            </h2>
            <div className="h-56 w-full pt-2">
              {!canViewCenterBenchmarks ? (
                <div className="h-full flex items-center justify-center text-xs text-gray-500 text-center px-4">
                  {t('የዘርፍ ንጽጽር መረጃ ለማዕከላዊ አስተዳደርና ኦዲት ሚናዎች ብቻ የተገደበ ነው።', 'Center-wide sector breakdown is restricted to central management and audit roles.')}
                </div>
              ) : topServicesLoading ? (
                <div className="h-full flex items-center justify-center text-xs text-gray-400">
                  {t('በመጫን ላይ...', 'Loading sector breakdown...')}
                </div>
              ) : localizedCategories.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-gray-400 text-center px-4">
                  {t('ምንም የተመዘገበ የዘርፍ ጥያቄ የለም', 'No recorded service requests yet')}
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={localizedCategories}
                      innerRadius={55}
                      outerRadius={80}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {localizedCategories.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderRadius: '8px', color: '#fff', fontSize: '11px' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="space-y-2 border-t pt-3 text-xs">
            {localizedCategories.length === 0 ? (
              <p className="text-gray-400 text-center text-[11px]">—</p>
            ) : (
              localizedCategories.map((cat) => (
                <div key={cat.name} className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 font-medium text-gray-700">
                    <span className={`w-2.5 h-2.5 rounded-full ${cat.dotClass}`} />
                    {cat.name}
                  </span>
                  <span className="font-bold text-gray-900">
                    {cat.value}% ({cat.rawCount})
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
