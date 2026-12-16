'use client';

import { useState } from 'react';
import Link from 'next/link';
import useSWR from 'swr';
import {
  Users,
  Ticket,
  Printer,
  Search,
  Building2,
  Clock,
  CheckCircle,
  PlusCircle,
  ArrowRight,
  Globe
} from 'lucide-react';
import { fetcher, api } from '@/lib/api';
import { useAuth } from '@/contexts/auth-context';
import { useLanguage } from '@/contexts/language-context';
import { toast } from 'sonner';

export default function ReceptionDeskPage() {
  const { isRole } = useAuth();
  const { lang, setLang, t } = useLanguage();

  const [visitorName, setVisitorName] = useState('');
  const [visitorPhone, setVisitorPhone] = useState('');
  const [selectedServiceId, setSelectedServiceId] = useState('');
  const [priority, setPriority] = useState('NORMAL');
  const [generating, setGenerating] = useState(false);
  const [lastTicket, setLastTicket] = useState<any>(null);

  const { data: svcData } = useSWR('/services?limit=100', fetcher);
  const services = svcData?.data || [];

  const handleIssueTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedServiceId) {
      toast.error(t('እባክዎ አገልግሎት ይምረጡ', 'Please choose a service'));
      return;
    }

    setGenerating(true);
    try {
      const res = await api.post('/queue/issue', {
        serviceId: selectedServiceId,
        priority,
      });

      const ticket = res.data.data;
      setLastTicket(ticket);
      toast.success(`${t('ቲኬት ወጥቷል:', 'Ticket Issued:')} ${ticket.ticketNumber}`);
      setVisitorName('');
      setVisitorPhone('');
    } catch (err: any) {
      toast.error(err.response?.data?.message || t('ቲኬት ማውጣት አልተቻለም።', 'Failed to issue ticket.'));
    } finally {
      setGenerating(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-primary-900 text-white p-6 rounded-2xl shadow-md">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-secondary-500 rounded-xl flex items-center justify-center font-bold text-white text-xl">
              M
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold">
                {t('የእንግዳ መቀበያ እና ወረፋ መስጫ ዴስክ', 'Reception & Queue Management')}
              </h1>
              <p className="text-xs text-blue-200">
                {t('ወልቂጤ MESOB አንድ ቤት አገልግሎት ማዕከል', 'Wolkite MESOB One-Stop Service Center')}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setLang(lang === 'am' ? 'en' : 'am')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-white/90 hover:text-white text-xs font-semibold"
              aria-label={t('ቋንቋ ቀይር', 'Change language')}
            >
              <Globe size={14} />{lang === 'am' ? 'English' : 'አማርኛ'}
            </button>
            {isRole('super_admin', 'mesob_admin', 'mesob_manager', 'institution_admin', 'service_officer') && (
              <Link
                href="/admin/applications"
                className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-semibold border border-white/20 transition-colors"
              >
                {t('ማመልከቻዎች ግምገማ', 'Applications Review')}
              </Link>
            )}
            <a
              href="/reception/display"
              target="_blank"
              className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-semibold border border-white/20 transition-colors"
            >
              {t('የአዳራሽ ስክሪን (Display Board)', 'Open Hall Display')} ↗
            </a>
            <a
              href="/reception/counter"
              className="px-4 py-2 bg-secondary-500 hover:bg-secondary-600 text-white rounded-xl text-xs font-bold transition-colors"
            >
              {t('የመስኮት ሰራተኛ (Counter View)', 'Counter Officer')}
            </a>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Issue Ticket Form */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-200 shadow-sm p-6 sm:p-8 space-y-5">
            <div className="border-b pb-3">
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <Ticket className="text-primary-600" size={20} />
                {t('ለአካል ጎብኚ ቲኬት ማውጣት', 'Issue Walk-in Citizen Queue Ticket')}
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                {t('የዜጋውን መረጃ ያስገቡ እና የሚፈልጉትን አገልግሎት በመምረጥ ቲኬት ያትሙ', 'Select desired service, assign priority, and generate ticket for visitor')}
              </p>
            </div>

            <form onSubmit={handleIssueTicket} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    {t('የዜጋው ሙሉ ስም (አማራጭ)', 'Visitor Full Name')}
                  </label>
                  <input
                    type="text"
                    value={visitorName}
                    onChange={(e) => setVisitorName(e.target.value)}
                    placeholder={t('ለምሳሌ፡ አልማዝ በቀለ', 'e.g. Almaz Bekele')}
                    className="w-full p-2.5 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    {t('ስልክ ቁጥር (አማራጭ)', 'Phone Number')}
                  </label>
                  <input
                    type="tel"
                    value={visitorPhone}
                    onChange={(e) => setVisitorPhone(e.target.value)}
                    placeholder="+2519..."
                    className="w-full p-2.5 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  {t('ተፈላጊው የመንግሥት አገልግሎት *', 'Requested Service *')}
                </label>
                <select
                  required
                  value={selectedServiceId}
                  onChange={(e) => setSelectedServiceId(e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-xl text-sm font-medium bg-white text-gray-900 outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="">-- {t('አገልግሎት ይምረጡ', 'Select service to queue for')} --</option>
                  {services.map((svc: any) => (
                    <option key={svc.id} value={svc.id}>
                      [{svc.code}] {t(svc.nameAm, svc.nameEn)} ({t(svc.institution?.nameAm || svc.institution?.nameEn, svc.institution?.nameEn || svc.institution?.nameAm)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  {t('ቅድሚያ መስጫ ደረጃ (Priority)', 'Priority Tier')}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { key: 'NORMAL', label: t('መደበኛ', 'Normal') },
                    { key: 'PRIORITY', label: t('ለአረጋውያንና ለአካል ጉዳተኞች ቅድሚያ', 'Elderly & Disabled Priority') },
                    { key: 'VIP', label: t('አስቸኳይ / VIP', 'Urgent / VIP') },
                  ].map((p) => (
                    <button
                      type="button"
                      key={p.key}
                      onClick={() => setPriority(p.key)}
                      className={`py-2 px-3 rounded-lg text-xs font-bold border transition-colors ${
                        priority === p.key
                          ? 'bg-primary-600 text-white border-primary-600 shadow'
                          : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t flex justify-end">
                <button
                  type="submit"
                  disabled={generating}
                  className="flex items-center gap-2 bg-secondary-500 hover:bg-secondary-600 text-white font-bold text-sm px-6 py-3 rounded-xl shadow-md transition-colors"
                >
                  <Ticket size={18} />
                  <span>{generating ? t('በማውጣት ላይ...', 'Generating...') : t('ቲኬት አውጣ', 'Generate Ticket')}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Ticket preview and print */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wider mb-4 border-b pb-2">
                {t('የመጨረሻው የወጣ ቲኬት', 'Ticket Print Preview')}
              </h3>

              {lastTicket ? (
                <div className="bg-amber-50/50 border-2 border-dashed border-amber-300 rounded-xl p-5 text-center space-y-3 font-mono">
                  <div className="space-y-0.5">
                    <p className="text-xs font-black text-gray-800 uppercase">{t('ወልቂጤ MESOB ማዕከል', 'Wolkite MESOB Center')}</p>
                    <p className="text-[10px] text-gray-500">{t('አንድ ቤት የሕዝብ አገልግሎት', 'One-Stop Public Service')}</p>
                  </div>

                  <div className="py-3 bg-white rounded-lg shadow-inner">
                    <p className="text-xs text-gray-400 uppercase font-sans font-bold">{t('የቲኬት ቁጥርዎ', 'Your Ticket Number')}</p>
                    <p className="text-3xl font-black text-primary-800 tracking-wider">
                      {lastTicket.ticketNumber}
                    </p>
                  </div>

                  <div className="text-left text-xs space-y-1 font-sans text-gray-700">
                    <p>
                      <span className="text-gray-400 font-bold">{t('አገልግሎት፡ ', 'Service: ')}</span>
                      {t(lastTicket.service?.nameAm || lastTicket.service?.nameEn, lastTicket.service?.nameEn || lastTicket.service?.nameAm)}
                    </p>
                    <p>
                      <span className="text-gray-400 font-bold">{t('ቢሮ፡ ', 'Office: ')}</span>
                      {t(lastTicket.service?.institution?.nameAm || lastTicket.service?.institution?.nameEn, lastTicket.service?.institution?.nameEn || lastTicket.service?.institution?.nameAm)}
                    </p>
                    <p>
                      <span className="text-gray-400 font-bold">{t('ቅድሚያ፡ ', 'Priority: ')}</span>
                      <span className="font-bold text-amber-700">{lastTicket.priority}</span>
                    </p>
                    <p className="text-[10px] text-gray-400 pt-1 border-t">
                      {t('የወጣበት ሰዓት፡ ', 'Issued: ')}{lastTicket.createdAt ? new Date(lastTicket.createdAt).toLocaleTimeString(lang === 'am' ? 'am-ET' : 'en-US') : ''}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="py-12 text-center text-gray-400 text-xs">
                  <Ticket size={32} className="mx-auto mb-2 opacity-30" />
                  <p>{t('እስካሁን የወጣ ቲኬት የለም', 'No ticket issued yet')}</p>
                </div>
              )}
            </div>

            {lastTicket && (
              <div className="pt-4 border-t mt-4">
                <button
                  type="button"
                  onClick={handlePrint}
                  className="w-full flex items-center justify-center gap-2 py-2.5 bg-primary-700 hover:bg-primary-800 text-white rounded-xl text-xs font-bold shadow transition-colors"
                >
                  <Printer size={15} />
                  <span>{t('ቲኬቱን አትም (Print Receipt)', 'Print Ticket')}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
