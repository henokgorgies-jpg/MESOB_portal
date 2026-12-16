'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShieldCheck, Lock, Mail, ArrowRight, Globe } from 'lucide-react';
import { useAuth } from '@/contexts/auth-context';
import { useLanguage } from '@/contexts/language-context';
import { toast } from 'sonner';

export default function StaffLoginPage() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [mfaChallengeToken, setMfaChallengeToken] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, verifyMfaLogin } = useAuth();
  const { lang, setLang, t } = useLanguage();
  const router = useRouter();

  const routeForRoles = (roles: string[] = []) => {
    if (roles.some((r) => ['super_admin', 'mesob_admin', 'mesob_manager', 'institution_admin', 'auditor'].includes(r))) {
      return '/admin/dashboard';
    }
    if (roles.includes('service_officer')) return '/admin/applications';
    if (roles.includes('content_editor')) return '/admin/cms';
    if (roles.includes('queue_officer')) return '/reception';
    return '/citizen/dashboard';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mfaChallengeToken) {
        const loggedUser = await verifyMfaLogin(mfaChallengeToken, mfaCode.trim());
        router.push(routeForRoles(loggedUser?.roles));
      } else {
        const res = await login(identifier, password);
        if (res.mfaRequired && res.mfaChallengeToken) {
          setMfaChallengeToken(res.mfaChallengeToken);
          toast.info(t('ባለ 6-አሃዝ የማረጋገጫ ኮድ ያስገቡ።', 'Enter your 6-digit authenticator code to continue.'));
        } else {
          router.push(routeForRoles(res.user?.roles));
        }
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || t('መግባት አልተቻለም። የባለሙያ መግቢያ መረጃዎችን ያረጋግጡ።', 'Login failed. Invalid officer credentials.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="fixed right-4 top-4">
        <button onClick={() => setLang(lang === 'am' ? 'en' : 'am')} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800" aria-label={t('ቋንቋ ቀይር', 'Change language')}>
          <Globe size={14} />{lang === 'am' ? 'English' : 'አማርኛ'}
        </button>
      </div>
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center px-4">
        <div className="w-12 h-12 bg-secondary-500 rounded-xl flex items-center justify-center font-bold text-white text-xl mx-auto mb-3 shadow-lg">
          M
        </div>
        <h2 className="text-2xl font-black text-white tracking-wide">
          {t('የወልቂጤ MESOB አስተዳደርና ሠራተኞች ፖርታል', 'Wolkite MESOB Admin & Staff Portal')}
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          {t('ለተፈቀደላቸው ሠራተኞችና አስተዳዳሪዎች ብቻ', 'Authorized personnel, center administrators & officers only')}
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="bg-slate-950 py-8 px-6 shadow-2xl rounded-2xl border border-slate-800">
          <form className="space-y-4" onSubmit={handleSubmit}>
            {!mfaChallengeToken ? (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    {t('ይፋዊ ኢሜይል / የሠራተኛ መለያ', 'Official Email / Officer ID')}
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                      <Mail size={16} />
                    </span>
                    <input
                      type="text"
                      required
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="officer@mesob.et"
                      className="w-full pl-9 pr-3 py-2.5 bg-slate-900 border border-slate-700 rounded-lg text-sm text-white focus:ring-2 focus:ring-secondary-500 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    {t('የይለፍ ቃል', 'Password')}
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                      <Lock size={16} />
                    </span>
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 bg-slate-900 border border-slate-700 rounded-lg text-sm text-white focus:ring-2 focus:ring-secondary-500 outline-none"
                    />
                  </div>
                </div>
              </>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  {t('ባለ 6-አሃዝ የMFA ኮድ', '6-Digit Authenticator Code')}
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                    <ShieldCheck size={16} />
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="\d{6}"
                    maxLength={6}
                    required
                    value={mfaCode}
                    onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="000000"
                    className="w-full pl-9 pr-3 py-2.5 bg-slate-900 border border-slate-700 rounded-lg text-sm tracking-widest text-white focus:ring-2 focus:ring-secondary-500 outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMfaChallengeToken(null);
                    setMfaCode('');
                  }}
                  className="mt-2 text-[11px] text-slate-400 hover:text-slate-200"
                >
                  ← {t('ወደ ቀዳሚው መግቢያ ይመለሱ', 'Back to credentials')}
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-4 flex items-center justify-center gap-2 py-3 bg-secondary-500 hover:bg-secondary-600 text-slate-950 font-black rounded-lg shadow-lg text-xs tracking-wider uppercase transition-colors"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <span>{mfaChallengeToken ? t('ኮዱን አረጋግጥ', 'Verify Code') : t('እንደ ሠራተኛ ይግቡ', 'Sign In as Officer')}</span>
                  <ArrowRight size={15} />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-800/80 pt-4 text-center">
            <Link href="/citizen/login" className="text-xs text-secondary-400 hover:underline">
              ← {t('ወደ ዜጎች ፖርታል ይመለሱ', 'Switch to Citizen Portal')}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
