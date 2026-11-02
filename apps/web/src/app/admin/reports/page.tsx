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
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import {
  Download,
  Calendar,
  Filter,
  FileSpreadsheet,
  TrendingUp,
  CheckCircle,
  Clock,
  Printer
} from 'lucide-react';
import { fetcher } from '@/lib/api';
import { toast } from 'sonner';

const weeklyTrafficData = [
  { day: 'Mon', walkIn: 240, online: 120, completed: 330 },
  { day: 'Tue', walkIn: 300, online: 150, completed: 410 },
  { day: 'Wed', walkIn: 280, online: 190, completed: 440 },
  { day: 'Thu', walkIn: 320, online: 160, completed: 450 },
  { day: 'Fri', walkIn: 390, online: 210, completed: 560 },
  { day: 'Sat', walkIn: 180, online: 90, completed: 250 },
];

const categoryDistribution = [
  { name: 'Trade & Business', value: 38, color: '#1B4B8A' },
  { name: 'Revenue & Tax', value: 24, color: '#F0A500' },
  { name: 'Civil Status', value: 18, color: '#10B981' },
  { name: 'Land & Property', value: 12, color: '#6366F1' },
  { name: 'Justice & Legal', value: 8, color: '#EC4899' },
];

export default function AdminReportsPage() {
  const [period, setPeriod] = useState('monthly');
  const { data: overview } = useSWR('/dashboard/overview', fetcher);

  const handleExportCSV = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,Day,WalkInVisitors,OnlineApplications,CompletedRequests\n' +
      weeklyTrafficData.map((e) => `${e.day},${e.walkIn},${e.online},${e.completed}`).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `MESOB_Report_${period}_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Report exported to CSV successfully!');
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Institutional Performance & Consolidated Reports
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Statistical analysis of citizen throughput, processing efficiency, and SLA fulfillment
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="p-2 border border-gray-300 rounded-xl text-xs font-bold bg-white text-gray-800 outline-none"
          >
            <option value="daily">Daily Summary</option>
            <option value="weekly">Weekly Aggregate</option>
            <option value="monthly">Monthly Report (Current)</option>
            <option value="quarterly">Quarterly Review</option>
            <option value="annual">Annual Consolidated</option>
          </select>
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold shadow transition-colors"
          >
            <Download size={14} />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Overall Completion Rate', value: '96.4%', sub: '+2.1% from last month', color: 'text-green-700' },
          { label: 'Avg Hall Waiting Time', value: '8.4 min', sub: 'Target: < 15 min', color: 'text-indigo-700' },
          { label: 'Total Requests Served', value: '12,480', sub: 'Walk-in & Online combined', color: 'text-blue-700' },
          { label: 'Citizen Satisfaction Index', value: '98.1%', sub: 'Based on 3,400 survey ratings', color: 'text-amber-700' },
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
                Weekly Service Volume & Throughput (Walk-in vs Online)
              </h2>
              <p className="text-xs text-gray-400">Total requests logged across all 15 counters</p>
            </div>
          </div>

          <div className="h-72 w-full pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyTrafficData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="day" stroke="#64748b" fontSize={12} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                <Bar dataKey="walkIn" name="Walk-In Tickets" fill="#1B4B8A" radius={[4, 4, 0, 0]} />
                <Bar dataKey="online" name="Online Submissions" fill="#F0A500" radius={[4, 4, 0, 0]} />
                <Bar dataKey="completed" name="Completed Services" fill="#10B981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Breakdown (4 cols) */}
        <div className="lg:col-span-4 bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider border-b pb-3">
              Requests by Sector %
            </h2>
            <div className="h-56 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryDistribution}
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {categoryDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderRadius: '8px', color: '#fff', fontSize: '11px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="space-y-2 border-t pt-3 text-xs">
            {categoryDistribution.map((cat) => (
              <div key={cat.name} className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-medium text-gray-700">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: cat.color }} />
                  {cat.name}
                </span>
                <span className="font-bold text-gray-900">{cat.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
