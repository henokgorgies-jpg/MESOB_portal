'use client';

import { useState } from 'react';
import useSWR from 'swr';
import { ClipboardList, Search, PlusCircle, Wifi, WifiOff, Clock } from 'lucide-react';
import { fetcher } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';

export default function AdminServicesPage() {
  const [search, setSearch] = useState('');
  const { data, isLoading } = useSWR(`/services?limit=50&search=${search}`, fetcher);
  const services = data?.data || [];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Public Services Catalogue
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Configure citizen eligibility, processing SLAs, legal basis, and fees
          </p>
        </div>
      </div>

      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex items-center gap-3">
        <Search size={16} className="text-gray-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search services by code, title, or keywords..."
          className="flex-1 text-xs outline-none text-gray-900"
        />
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-gray-50/80 border-b border-gray-200 text-gray-500 uppercase tracking-wider font-semibold">
                <th className="py-3 px-5">Code</th>
                <th className="py-3 px-5">Service Title</th>
                <th className="py-3 px-5">Institution</th>
                <th className="py-3 px-5 text-center">Mode</th>
                <th className="py-3 px-5 text-center">Processing SLA</th>
                <th className="py-3 px-5 text-right">Fee</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 font-medium">
              {services.map((svc: any) => (
                <tr key={svc.id} className="hover:bg-gray-50/80 transition-colors">
                  <td className="py-3.5 px-5 font-mono font-bold text-primary-700">{svc.code}</td>
                  <td className="py-3.5 px-5">
                    <p className="font-bold text-gray-900">{svc.nameEn}</p>
                    <p className="text-[10px] text-gray-400">{svc.nameAm}</p>
                  </td>
                  <td className="py-3.5 px-5 text-gray-600">{svc.institution?.nameEn}</td>
                  <td className="py-3.5 px-5 text-center">
                    {svc.isOnlineAvailable ? (
                      <span className="inline-flex items-center gap-1 text-[10px] bg-green-50 text-green-700 border border-green-200 px-2 py-0.5 rounded-full font-bold">
                        <Wifi size={10} /> Online
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] bg-gray-50 text-gray-600 border border-gray-200 px-2 py-0.5 rounded-full font-bold">
                        <WifiOff size={10} /> In Person
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-5 text-center font-mono text-gray-700">
                    {svc.processingTimeEn || (svc.processingDays ? `${svc.processingDays} days` : 'Confirm with office')}
                  </td>
                  <td className="py-3.5 px-5 text-right font-bold text-secondary-600">
                    {svc.fees == null
                      ? 'Confirm with office'
                      : Number(svc.fees) === 0
                        ? 'Free'
                        : formatCurrency(Number(svc.fees))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
