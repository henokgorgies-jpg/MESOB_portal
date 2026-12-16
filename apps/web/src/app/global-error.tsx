'use client';

import { useEffect, useState } from 'react';
import { Globe } from 'lucide-react';
import './globals.css';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  void error;
  const [lang, setLang] = useState<'am' | 'en'>('am');

  useEffect(() => {
    const saved = window.localStorage.getItem('mesob_lang');
    if (saved === 'am' || saved === 'en') setLang(saved);
  }, []);

  const t = (amharic: string, english: string) => lang === 'am' ? amharic : english;

  return (
    <html lang={lang}>
      <body className="min-h-screen bg-gray-50 p-8 text-center font-sans antialiased">
        <div className="mx-auto my-16 max-w-[420px] rounded-2xl border border-gray-100 bg-white p-8 shadow-sm">
          <button
            type="button"
            onClick={() => {
              const next = lang === 'am' ? 'en' : 'am';
              setLang(next);
              window.localStorage.setItem('mesob_lang', next);
            }}
            className="mb-4 inline-flex cursor-pointer items-center gap-1.5 border-0 bg-transparent text-sm font-medium text-primary-500 hover:text-primary-700"
          >
            <Globe size={16} />{lang === 'am' ? 'English' : 'አማርኛ'}
          </button>
          <h2 className="mb-2 text-xl font-bold text-gray-900">
            {t('ስርዓቱ ላይ ችግር ተፈጥሯል', 'A system error occurred')}
          </h2>
          <p className="mb-6 text-sm text-gray-500">
            {t('እባክዎ ገጹን እንደገና ይጫኑ።', 'Please reload the page.')}
          </p>
          <button
            type="button"
            onClick={() => reset()}
            className="cursor-pointer rounded-lg border-0 bg-primary-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-600"
          >
            {t('እንደገና ይጫኑ', 'Reload')}
          </button>
        </div>
      </body>
    </html>
  );
}
