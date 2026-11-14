'use client';

import { useEffect, useState } from 'react';
import { Globe } from 'lucide-react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [lang, setLang] = useState<'am' | 'en'>('am');

  useEffect(() => {
    const saved = window.localStorage.getItem('mesob_lang');
    if (saved === 'am' || saved === 'en') setLang(saved);
  }, []);

  const t = (amharic: string, english: string) => lang === 'am' ? amharic : english;

  return (
    <html lang={lang}>
      <body style={{ fontFamily: 'sans-serif', padding: '2rem', textAlign: 'center', backgroundColor: '#f9fafb' }}>
        <div style={{ maxWidth: '420px', margin: '4rem auto', backgroundColor: '#fff', padding: '2rem', borderRadius: '1rem', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
          <button
            onClick={() => {
              const next = lang === 'am' ? 'en' : 'am';
              setLang(next);
              window.localStorage.setItem('mesob_lang', next);
            }}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', marginBottom: '1rem', border: 0, background: 'transparent', color: '#1B4B8A', cursor: 'pointer' }}
          >
            <Globe size={16} />{lang === 'am' ? 'English' : 'አማርኛ'}
          </button>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#111827', marginBottom: '0.5rem' }}>
            {t('ስርዓቱ ላይ ችግር ተፈጥሯል', 'A system error occurred')}
          </h2>
          <p style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '1.5rem' }}>
            {t('እባክዎ ገጹን እንደገና ይጫኑ።', 'Please reload the page.')}
          </p>
          <button
            onClick={() => reset()}
            style={{
              backgroundColor: '#1B4B8A',
              color: '#fff',
              border: 'none',
              padding: '0.625rem 1.25rem',
              borderRadius: '0.5rem',
              fontWeight: 600,
              fontSize: '0.875rem',
              cursor: 'pointer',
            }}
          >
            {t('እንደገና ይጫኑ', 'Reload')}
          </button>
        </div>
      </body>
    </html>
  );
}
