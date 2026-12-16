'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock, Phone, Mail, ArrowRight, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/contexts/auth-context';
import { useLanguage } from '@/contexts/language-context';
import { toast } from 'sonner';

export default function CitizenLoginPage() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [mfaChallengeToken, setMfaChallengeToken] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, verifyMfaLogin } = useAuth();
  const { t } = useLanguage();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mfaChallengeToken && (!identifier || !password)) {
      toast.error(t('እባክዎ ስልክ/ኢሜይል እና የይለፍ ቃል ያስገቡ', 'Please enter identifier and password'));
      return;
    }

    setLoading(true);
    try {
      if (mfaChallengeToken) {
        await verifyMfaLogin(mfaChallengeToken, mfaCode.trim());
        router.push('/citizen/dashboard');
      } else {
        const res = await login(identifier, password);
        if (res.mfaRequired && res.mfaChallengeToken) {
          setMfaChallengeToken(res.mfaChallengeToken);
          toast.info(t('ባለ 6-አሃዝ የማረጋገጫ ኮድ ያስገቡ።', 'Enter your 6-digit authenticator code to finish signing in.'));
        } else {
          router.push('/citizen/dashboard');
        }
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-900 via-primary-800 to-primary-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center px-4">
        <Link href="/" className="inline-flex items-center gap-2 mb-4">
          <div className="w-12 h-12 bg-secondary-500 rounded-full flex items-center justify-center text-white font-black text-xl shadow-lg">
            M
          </div>
        </Link>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          {t('ወደ ዜጎች ፖርታል ይግቡ', 'Sign in to Citizen Portal')}
        </h2>
        <p className="mt-2 text-sm text-blue-200">
          {t('ወልቂጤ MESOB አንድ ቤት አገልግሎት ማዕከል', 'Wolkite MESOB One-Stop Service Center')}
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="bg-white py-8 px-6 shadow-2xl rounded-2xl sm:px-10 border border-gray-100">
          <form className="space-y-5" onSubmit={handleSubmit}>
            {!mfaChallengeToken ? (
              <>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    {t('ስልክ ቁጥር ወይም ኢሜይል', 'Phone Number or Email')}
                  </label>
                  <div className="relative rounded-lg shadow-sm">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                      <Phone size={18} />
                    </div>
                    <input
                      type="text"
                      required
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="+2519... or citizen@example.test"
                      className="block w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none text-sm text-gray-900"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-sm font-semibold text-gray-700">
                      {t('የይለፍ ቃል', 'Password')}
                    </label>
                    <Link href="/citizen/forgot-password" className="text-xs font-medium text-primary-600 hover:text-primary-500">
                      {t('ረሱት?', 'Forgot?')}
                    </Link>
                  </div>
                  <div className="relative rounded-lg shadow-sm">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                      <Lock size={18} />
                    </div>
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="block w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none text-sm text-gray-900"
                    />
                  </div>
                </div>
              </>
            ) : (
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">
                  {t('ባለ 6-አሃዝ የማረጋገጫ ኮድ (MFA)', '6-Digit Authenticator Code')}
                </label>
                <div className="relative rounded-lg shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                    <ShieldCheck size={18} />
                  </div>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="\d{6}"
                    maxLength={6}
                    required
                    value={mfaCode}
                    onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="000000"
                    className="block w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none text-sm tracking-widest text-gray-900"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMfaChallengeToken(null);
                    setMfaCode('');
                  }}
                  className="mt-2 text-xs text-primary-600 hover:underline"
                >
                  ← {t('ወደ መግቢያ ይመለሱ', 'Use another account')}
                </button>
              </div>
            )}

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center items-center gap-2 py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-bold text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 transition-colors disabled:opacity-70"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <span>{mfaChallengeToken ? t('ኮዱን አረጋግጥ', 'Verify Code') : t('ይግቡ', 'Sign In')}</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </div>
          </form>

          <div className="mt-6 border-t border-gray-200 pt-6 text-center text-sm">
            <p className="text-gray-600">
              {t('መለያ የለዎትም?', "Don't have an account?")}{' '}
              <Link href="/citizen/register" className="font-semibold text-secondary-600 hover:text-secondary-700">
                {t('አሁን ይመዝገቡ', 'Register here')}
              </Link>
            </p>
            <div className="mt-4 pt-4 border-t border-dashed border-gray-200">
              <Link href="/admin/login" className="text-xs font-semibold text-primary-700 hover:text-primary-800 inline-flex items-center gap-1">
                <ShieldCheck size={14} />
                {t('የአስተዳደር / ሠራተኞች መግቢያ', 'Admin / Staff Login')}
              </Link>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
