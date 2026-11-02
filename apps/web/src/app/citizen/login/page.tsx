'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock, Phone, Mail, ArrowRight, ShieldCheck, UserCheck } from 'lucide-react';
import { useAuth } from '@/contexts/auth-context';
import { useLanguage } from '@/contexts/language-context';
import { toast } from 'sonner';

export default function CitizenLoginPage() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const { t } = useLanguage();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier || !password) {
      toast.error(t('እባክዎ ስልክ/ኢሜይል እና የይለፍ ቃል ያስገቡ', 'Please enter identifier and password'));
      return;
    }

    setLoading(true);
    try {
      await login(identifier, password);
      router.push('/citizen/dashboard');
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
                  placeholder="+2519... or citizen@test.et"
                  className="block w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none text-sm text-gray-900"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-sm font-semibold text-gray-700">
                  {t('የይለፍ ቃል', 'Password')}
                </label>
                <a href="#" className="text-xs font-medium text-primary-600 hover:text-primary-500">
                  {t('ረሱት?', 'Forgot?')}
                </a>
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
                    <span>{t('ይግቡ', 'Sign In')}</span>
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
              <Link href="/staff/login" className="text-xs font-medium text-gray-500 hover:text-primary-600 inline-flex items-center gap-1">
                <ShieldCheck size={14} />
                {t('የሰራተኞች መግቢያ (Staff Portal)', 'Staff & Officer Login')}
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-6 text-center">
          <p className="text-xs text-blue-200/80">
            Demo Credentials: <span className="font-mono text-white">citizen@test.et</span> / <span className="font-mono text-white">Citizen@Test2024!</span>
          </p>
        </div>
      </div>
    </div>
  );
}
