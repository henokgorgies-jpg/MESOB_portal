'use client';

import { useState } from 'react';
import useSWR from 'swr';
import Link from 'next/link';
import {
  Volume2,
  CheckCircle2,
  XCircle,
  Play,
  ArrowRight,
  Clock,
  Building2,
  UserCheck,
  RotateCcw,
  Globe
} from 'lucide-react';
import { fetcher, api } from '@/lib/api';
import { useLanguage } from '@/contexts/language-context';
import { toast } from 'sonner';

export default function CounterOfficerPage() {
  const { lang, setLang, t } = useLanguage();
  const [counterNumber, setCounterNumber] = useState('Counter 02');
  const [currentTicket, setCurrentTicket] = useState<any>(null);
  const [servingState, setServingState] = useState<'IDLE' | 'CALLED' | 'IN_SERVICE'>('IDLE');
  const [loading, setLoading] = useState(false);

  const { data: waitingQueue, mutate: refreshQueue } = useSWR('/queue/waiting', fetcher, {
    refreshInterval: 5000,
  });

  const waiting = waitingQueue || [];

  const handleCallNext = async () => {
    setLoading(true);
    try {
      const res = await api.post(`/queue/call-next/${counterNumber}`);
      const ticket = res.data.data;
      if (ticket) {
        setCurrentTicket(ticket);
        setServingState('CALLED');
        toast.success(`${t('ቲኬት በመጥራት ላይ፡', 'Calling Ticket:')} ${ticket.ticketNumber}`);
        refreshQueue();
      } else {
        toast.info(t('በወረፋ ውስጥ የሚጠብቅ ቲኬት የለም።', 'No waiting tickets in queue.'));
      }
    } catch {
      // Mock call next if offline
      if (waiting.length > 0) {
        const next = waiting[0];
        setCurrentTicket(next);
        setServingState('CALLED');
        toast.success(`${t('በመጥራት ላይ፡', 'Calling')} ${next.ticketNumber}`);
      } else {
        toast.info(t('የሚጠብቅ ቲኬት የለም።', 'No tickets waiting.'));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleStartService = async () => {
    if (!currentTicket) return;
    setLoading(true);
    try {
      await api.put(`/queue/${currentTicket.id}/start`);
      setServingState('IN_SERVICE');
      toast.success(t('አገልግሎቱ ተጀምሯል', 'Service started'));
    } catch {
      setServingState('IN_SERVICE');
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteService = async () => {
    if (!currentTicket) return;
    setLoading(true);
    try {
      await api.put(`/queue/${currentTicket.id}/complete`);
      toast.success(`${t('ቲኬት ተጠናቋል፡', 'Completed Ticket:')} ${currentTicket.ticketNumber}`);
      setCurrentTicket(null);
      setServingState('IDLE');
      refreshQueue();
    } catch {
      setCurrentTicket(null);
      setServingState('IDLE');
    } finally {
      setLoading(false);
    }
  };

  const handleNoShow = async () => {
    if (!currentTicket) return;
    setLoading(true);
    try {
      await api.put(`/queue/${currentTicket.id}/no-show`);
      toast.warning(`${t('አልመጣም ተብሎ ተመዝግቧል፡', 'Marked No-Show:')} ${currentTicket.ticketNumber}`);
      setCurrentTicket(null);
      setServingState('IDLE');
      refreshQueue();
    } catch {
      setCurrentTicket(null);
      setServingState('IDLE');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 py-8 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Top Control Header */}
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">
              {t('የመስኮት ሰራተኛ ዴስክ', 'Counter Service Terminal')}
            </span>
            <h1 className="text-xl font-bold text-gray-900 mt-1">
              {t('ወልቂጤ MESOB — የወረፋ ሰራተኛ', 'Wolkite MESOB — Queue Officer')}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button onClick={() => setLang(lang === 'am' ? 'en' : 'am')} className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-primary-700" aria-label={t('ቋንቋ ቀይር', 'Change language')}>
              <Globe size={14} />{lang === 'am' ? 'English' : 'አማርኛ'}
            </button>
            <span className="text-xs font-semibold text-gray-600">{t('መስኮት ምረጥ:', 'Select Counter:')}</span>
            <select
              value={counterNumber}
              onChange={(e) => setCounterNumber(e.target.value)}
              className="p-2 border border-gray-300 rounded-lg text-xs font-bold bg-white text-gray-900 focus:ring-2 focus:ring-primary-500 outline-none"
            >
              <option value="Counter 01">{t('መስኮት 01 (መሬትና ንብረት)', 'Counter 01 (Land & Property)')}</option>
              <option value="Counter 02">{t('መስኮት 02 (ንግድና ንግድ ሥራ)', 'Counter 02 (Trade & Business)')}</option>
              <option value="Counter 03">{t('መስኮት 03 (የሲቪል ሁኔታ)', 'Counter 03 (Civil Status)')}</option>
              <option value="Counter 04">{t('መስኮት 04 (ግብርና ገቢ)', 'Counter 04 (Tax & Revenue)')}</option>
              <option value="Counter 05">{t('መስኮት 05 (ፍትህና ሕግ)', 'Counter 05 (Justice & Legal)')}</option>
            </select>
            <Link
              href="/reception"
              className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold rounded-lg transition-colors"
            >
              {t('ወደ ሪሴፕሽን', 'Reception')}
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Action Terminal (2 cols) */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-200 shadow-sm p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between border-b pb-4">
              <div>
                <h2 className="text-base font-bold text-gray-800">
                  {counterNumber} — {t('የአሁኑ አገልግሎት መስጫ', 'Current Session')}
                </h2>
                <p className="text-xs text-gray-500">
                  {servingState === 'IDLE'
                    ? t('መስኮቱ ዝግጁ ነው፤ ቀጣይ ቲኬት ይጥሩ', 'Counter ready. Click Call Next to serve waiting citizen.')
                    : t('ዜጋውን በማስተናገድ ላይ ነዎት', 'Currently serving assigned visitor.')}
                </p>
              </div>
              <span
                className={`text-xs font-bold px-3 py-1 rounded-full ${
                  servingState === 'IN_SERVICE'
                    ? 'bg-green-100 text-green-800'
                    : servingState === 'CALLED'
                    ? 'bg-amber-100 text-amber-800 animate-pulse'
                    : 'bg-gray-100 text-gray-600'
                }`}
              >
                  {servingState === 'IDLE' ? t('ዝግጁ', 'READY') : servingState === 'CALLED' ? t('ተጠርቷል', 'CALLED') : t('በአገልግሎት ላይ', 'IN SERVICE')}
              </span>
            </div>

            {/* Currently Active Ticket Card */}
            {currentTicket ? (
              <div className="bg-primary-50/50 border-2 border-primary-200 rounded-2xl p-6 text-center space-y-4">
                <div>
                  <span className="text-xs uppercase font-bold text-primary-600">{t('ንቁ የቲኬት ቁጥር', 'Active Ticket Number')}</span>
                  <h3 className="text-5xl font-black font-mono text-primary-900 tracking-wider mt-1">
                    {currentTicket.ticketNumber}
                  </h3>
                </div>

                <div className="text-sm font-semibold text-gray-800">
                  {t(currentTicket.service?.nameAm || currentTicket.service?.nameEn || 'የመንግሥት አገልግሎት ጥያቄ', currentTicket.service?.nameEn || 'Government Service Request')}
                </div>

                <div className="flex flex-wrap justify-center gap-3 pt-4 border-t border-primary-200">
                  {servingState === 'CALLED' && (
                    <button
                      onClick={handleStartService}
                      disabled={loading}
                      className="inline-flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white font-bold text-xs px-5 py-3 rounded-xl shadow transition-colors"
                    >
                      <Play size={16} />
                      {t('አገልግሎት ጀምር (Start Service)', 'Start Serving')}
                    </button>
                  )}

                  {servingState === 'IN_SERVICE' && (
                    <button
                      onClick={handleCompleteService}
                      disabled={loading}
                      className="inline-flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white font-bold text-xs px-6 py-3 rounded-xl shadow transition-colors"
                    >
                      <CheckCircle2 size={16} />
                      {t('አገልግሎት አጠናቅቅ (Complete)', 'Complete Service')}
                    </button>
                  )}

                  <button
                    onClick={handleNoShow}
                    disabled={loading}
                    className="inline-flex items-center gap-2 bg-red-100 hover:bg-red-200 text-red-700 font-bold text-xs px-4 py-3 rounded-xl transition-colors"
                  >
                    <XCircle size={16} />
                    {t('አልመጣም (No-Show)', 'Mark No-Show')}
                  </button>
                </div>
              </div>
            ) : (
              <div className="py-16 text-center bg-gray-50 rounded-2xl border border-dashed border-gray-200">
                <p className="text-gray-400 text-sm mb-4 font-medium">
                  {t('በአሁኑ ሰዓት በዚህ መስኮት ላይ የተመደበ ቲኬት የለም', 'No ticket currently in session at this counter')}
                </p>
                <button
                  onClick={handleCallNext}
                  disabled={loading}
                  className="inline-flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white font-bold text-sm px-8 py-3.5 rounded-xl shadow-lg transition-transform active:scale-95"
                >
                  <Volume2 size={18} />
                  <span>{t('ቀጣይ ቲኬት ጥራ (Call Next)', 'Call Next Ticket')}</span>
                </button>
              </div>
            )}
          </div>

          {/* Waiting Queue List (1 col) */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b pb-3 mb-3">
                <h3 className="font-bold text-sm text-gray-800">
                  {t('በመጠባበቅ ላይ ያሉ ቲኬቶች', 'Waiting Queue')}
                </h3>
                <span className="bg-primary-100 text-primary-800 text-xs font-bold px-2.5 py-0.5 rounded-full">
                  {waiting.length} {t('ዜጎች', 'Waiting')}
                </span>
              </div>

              {waiting.length === 0 ? (
                <div className="py-10 text-center text-xs text-gray-400">
                  {t('በመጠባበቅ ላይ ያለ ቲኬት የለም', 'Queue is empty')}
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                  {waiting.map((ticket: any, idx: number) => (
                    <div
                      key={ticket.id || idx}
                      className="p-3 bg-gray-50 rounded-xl border border-gray-100 flex items-center justify-between text-xs"
                    >
                      <div>
                        <span className="font-mono font-bold text-primary-700 block">
                          {ticket.ticketNumber}
                        </span>
                        <span className="text-[11px] text-gray-500 truncate max-w-[140px] block">
                          {t(ticket.service?.nameAm || ticket.service?.nameEn || 'የሕዝብ አገልግሎት', ticket.service?.nameEn || 'Public Service')}
                        </span>
                      </div>
                      <span className="text-[10px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded">
                        {t(ticket.priority, ticket.priority)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              onClick={() => refreshQueue()}
              className="w-full py-2 text-xs font-semibold text-gray-600 hover:text-primary-700 border border-gray-200 rounded-lg flex items-center justify-center gap-1.5 transition-colors"
            >
              <RotateCcw size={13} />
              {t('አድስ (Refresh Queue)', 'Refresh List')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
