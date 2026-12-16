'use client';

import { useState, useEffect } from 'react';
import useSWR from 'swr';
import { Volume2, Building2, BellRing, Clock, Globe } from 'lucide-react';
import { fetcher } from '@/lib/api';
import { useLanguage } from '@/contexts/language-context';

export default function QueueDisplayBoardPage() {
  const { lang, setLang, t } = useLanguage();
  const [time, setTime] = useState<string>('');

  const { data: displayData, error: displayError } = useSWR('/queue/display', fetcher, {
    refreshInterval: 3000,
  });

  useEffect(() => {
    const updateTime = () => {
      setTime(new Date().toLocaleTimeString(lang === 'am' ? 'am-ET' : 'en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, [lang]);

  const activeCall = displayData?.currentCall ?? null;
  const activeCounters: any[] = Array.isArray(displayData?.counters) ? displayData.counters : [];
  const waitingCount: number = typeof displayData?.waitingCount === 'number' ? displayData.waitingCount : 0;
  const avgWaitMinutes: number = typeof displayData?.avgWaitMinutes === 'number' ? displayData.avgWaitMinutes : 0;

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col font-sans select-none overflow-hidden">
      {/* Top Header */}
      <header className="bg-primary-950 border-b border-primary-900/60 px-8 py-4 flex items-center justify-between shadow-lg">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-secondary-500 rounded-xl flex items-center justify-center font-black text-2xl text-white shadow-md">
            M
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black tracking-wide text-white">
              {t('ወልቂጤ MESOB አንድ ቤት አገልግሎት ማዕከል', 'WOLKITE MESOB ONE-STOP SERVICE CENTER')}
            </h1>
            <p className="text-xs text-secondary-400 font-semibold tracking-wider uppercase">
              {t('የቀጥታ ወረፋ ማሳያ', 'LIVE QUEUE DISPLAY')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button onClick={() => setLang(lang === 'am' ? 'en' : 'am')} className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800" aria-label={t('ቋንቋ ቀይር', 'Change language')}>
            <Globe size={15} />{lang === 'am' ? 'English' : 'አማርኛ'}
          </button>
          <div className="bg-slate-900 border border-slate-800 px-5 py-2 rounded-xl text-center">
            <span className="text-xs text-slate-400 block font-semibold uppercase tracking-wider">{t('የቀጥታ ሰዓት', 'Live Time')}</span>
            <span className="text-2xl font-mono font-bold text-secondary-400">{time || '08:30:00 AM'}</span>
          </div>
        </div>
      </header>

      {/* Main Display Grid */}
      <div className="flex-1 p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* NOW SERVING Highlight box (Left 7 cols) */}
        <div className="lg:col-span-7 bg-gradient-to-br from-primary-900 via-primary-950 to-slate-900 rounded-3xl p-8 border-2 border-secondary-500/50 shadow-2xl flex flex-col justify-between relative overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <div className="flex items-center gap-3">
              <span className="flex h-3 w-3 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-secondary-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-secondary-500"></span>
              </span>
              <h2 className="text-sm sm:text-base font-extrabold text-secondary-400 uppercase tracking-widest">
                {t('አሁን የሚስተናገደው', 'NOW SERVING')}
              </h2>
            </div>
            <div className="flex items-center gap-2 text-xs text-blue-200">
              <Volume2 size={16} className="text-secondary-400 animate-pulse" />
              <span>{t('የድምፅ ማስታወቂያ ንቁ ነው', 'Voice Announcement Active')}</span>
            </div>
          </div>

          <div className="py-8 text-center space-y-4">
            {displayError ? (
              <div role="alert" className="rounded-2xl border border-red-500/40 bg-red-950/60 p-6 text-red-200 text-sm font-semibold">
                {t('የወረፋ መረጃውን ከአገልጋዩ ማግኘት አልተቻለም። በራስ-ሰር እንደገና ይሞከራል...', 'Unable to load live queue data. Retrying automatically...')}
              </div>
            ) : activeCall ? (
              <>
                <div>
                  <p className="text-sm uppercase tracking-widest text-slate-400 font-semibold">{t('የቲኬት ቁጥር', 'TICKET NUMBER')}</p>
                  <h3 className="text-6xl sm:text-7xl font-mono font-black text-white tracking-widest drop-shadow-md text-amber-300">
                    {activeCall.ticketNumber}
                  </h3>
                </div>

                <div className="py-2">
                  <span className="inline-block px-8 py-3 bg-secondary-500 text-slate-950 rounded-2xl font-black text-3xl sm:text-4xl shadow-xl tracking-wide uppercase">
                    {activeCall.counter?.number || t('መስኮት', 'Counter')}
                  </span>
                </div>

                <div className="space-y-1">
                  <p className="text-xl font-bold text-white">
                    {t(activeCall.service?.nameAm || activeCall.service?.nameEn || '', activeCall.service?.nameEn || activeCall.service?.nameAm || '')}
                  </p>
                  <p className="text-sm text-blue-200">
                    {t(activeCall.service?.institution?.nameAm || activeCall.service?.institution?.nameEn || '', activeCall.service?.institution?.nameEn || activeCall.service?.institution?.nameAm || '')}
                  </p>
                </div>
              </>
            ) : (
              <div className="py-10 space-y-2">
                <p className="text-3xl font-bold text-slate-300">
                  {t('በአሁኑ ሰዓት የተጠራ ቲኬት የለም', 'Standby — No Ticket Currently Called')}
                </p>
                <p className="text-xs text-slate-400">
                  {t('ቀጣይ ቲኬት ሲጠራ ወዲያውኑ እዚህ ይታያል።', 'The next called ticket will appear here immediately.')}
                </p>
              </div>
            )}
          </div>

          <div className="bg-slate-900/80 rounded-2xl p-4 border border-slate-800 text-center">
            <p className="text-xs text-slate-400">
              {t('እባክዎ ከሚያስፈልጉ ሰነዶችዎ ጋር ወደተመደበው መስኮት ወዲያውኑ ይሂዱ።', 'Please proceed immediately to the assigned counter with your supporting documents.')}
            </p>
          </div>
        </div>

        {/* Counter Status Matrix (Right 5 cols) */}
        <div className="lg:col-span-5 bg-slate-900 rounded-3xl border border-slate-800 p-6 flex flex-col justify-between shadow-xl">
          <div>
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4 pb-2 border-b border-slate-800 flex items-center justify-between">
              <span>{t('መስኮቶች', 'COUNTERS')}</span>
              <span>{t('ቲኬት', 'TICKET')}</span>
            </h3>

            <div className="space-y-3">
              {activeCounters.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400 border border-dashed border-slate-800 rounded-2xl">
                  {t('ንቁ መስኮቶች አልተገኙም', 'No active counters available')}
                </div>
              ) : (
                activeCounters.map((c) => (
                  <div
                    key={c.counterId}
                    className="p-3.5 bg-slate-950 border border-slate-800 rounded-2xl flex items-center justify-between hover:border-slate-700 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-primary-800 rounded-xl flex items-center justify-center font-black text-xs text-secondary-300">
                        {String(c.counterNumber).replace(/[^0-9A-Za-z]/g, '').slice(-2) || '•'}
                      </div>
                      <div>
                        <p className="text-xs font-bold text-white">{t(c.counterNameAm || c.counterNumber, c.counterNameEn || c.counterNumber)}</p>
                        <p className="text-[11px] text-slate-400 truncate max-w-[160px]">
                          {c.serviceNameEn || c.serviceNameAm
                            ? t(c.serviceNameAm || c.serviceNameEn, c.serviceNameEn || c.serviceNameAm)
                            : t(c.institutionNameAm || 'ዝግጁ', c.institutionNameEn || 'Ready')}
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="font-mono font-bold text-sm text-amber-300">{c.ticketNumber || '—'}</p>
                      <span
                        className={`text-[9px] uppercase font-bold px-2 py-0.5 rounded-full ${
                          c.status === 'CALLED'
                            ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                            : c.status === 'IN_SERVICE'
                            ? 'bg-green-500/20 text-green-400'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {c.status === 'CALLED'
                          ? t('ተጠርቷል', 'CALLED')
                          : c.status === 'IN_SERVICE'
                          ? t('በአገልግሎት ላይ', 'IN SERVICE')
                          : t('ዝግጁ', 'IDLE')}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Waiting stats box */}
          <div className="mt-4 pt-4 border-t border-slate-800 grid grid-cols-2 gap-3 text-center">
            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
              <span className="text-[10px] text-slate-400 uppercase font-bold block">{t('በአዳራሹ የሚጠብቁ', 'Waiting in Hall')}</span>
              <span className="text-xl font-mono font-bold text-white">
                {waitingCount}
              </span>
            </div>
            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
              <span className="text-[10px] text-slate-400 uppercase font-bold block">{t('አማካይ የመጠበቂያ ጊዜ', 'Avg Wait Time')}</span>
              <span className="text-xl font-mono font-bold text-secondary-400">{t(`${avgWaitMinutes} ደቂቃ`, `${avgWaitMinutes} min`)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Ticker */}
      <footer className="bg-primary-950 border-t border-primary-900/60 py-2.5 px-6 flex items-center gap-4 text-xs">
        <span className="bg-secondary-500 text-slate-950 font-black px-2.5 py-1 rounded-md text-[10px] uppercase flex-shrink-0">
          {t('ማስታወቂያ', 'ANNOUNCEMENT')}
        </span>
        <div className="overflow-hidden whitespace-nowrap flex-1">
          <p className="ticker-animation text-slate-300 font-medium">
            {t('ወደ ወልቂጤ MESOB አንድ ቤት አገልግሎት ማዕከል በደህና መጡ። እባክዎ ቲኬትዎን ይዘው በአዳራሹ ይጠብቁ። የተጠራው ቲኬት በመስኮት ስክሪን ላይ ይታያል።', 'Welcome to Wolkite MESOB One-Stop Service Center. Please wait in the hall until your ticket number is called.')}
          </p>
        </div>
      </footer>
    </div>
  );
}
