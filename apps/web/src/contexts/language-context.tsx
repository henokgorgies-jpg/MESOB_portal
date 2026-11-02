'use client';

import {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from 'react';

type Language = 'am' | 'en';

interface LanguageContextType {
  lang: Language;
  setLang: (lang: Language) => void;
  t: (amharic: string, english: string) => string;
}

const LanguageContext = createContext<LanguageContextType | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  // Always start with 'am' (matches SSR). We'll sync from localStorage
  // after mount so the first render is identical on server and client.
  const [lang, setLangState] = useState<Language>('am');
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    // Read persisted preference only after the first client render so that
    // the hydrated HTML matches what the server sent.
    const stored = localStorage.getItem('mesob_lang') as Language;
    if (stored === 'am' || stored === 'en') {
      setLangState(stored);
      document.documentElement.lang = stored;
    }
    setHydrated(true);
  }, []);

  const setLang = (l: Language) => {
    setLangState(l);
    localStorage.setItem('mesob_lang', l);
    document.documentElement.lang = l;
  };

  // Before hydration, always return Amharic so SSR and client first-render
  // produce identical markup and React can reconcile without errors.
  const t = (amharic: string, english: string) => {
    if (!hydrated) return amharic;
    return lang === 'am' ? amharic : english;
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export const useLanguage = () => {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
};
