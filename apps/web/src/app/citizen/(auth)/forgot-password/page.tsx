'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, KeyRound, Lock, Phone, AlertCircle, CheckCircle2 } from 'lucide-react';
import { api } from '@/lib/api';
import { useLanguage } from '@/contexts/language-context';
import { toast } from 'sonner';

export default function CitizenForgotPasswordPage() {
  const { t } = useLanguage();
  const router = useRouter();
  const [step, setStep] = useState<'request' | 'reset' | 'done'>('request');
  const [identifier, setIdentifier] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    try {
      await api.post('/auth/forgot-password', { identifier: identifier.trim() });
      toast.success(t('የማረጋገጫ ኮድ ተልኳል።', 'If eligible, a reset code has been dispatched.'));
      setStep('reset');
    } catch (err: any) {
      const msg =
        err.response?.data?.message ||
        t(
          'የይለፍ ቃል መልሶ ማግኛ SMS/ኢሜይል አገልግሎት ገና አልተዋቀረም። እባክዎ የመረጃ ማዕከልን ያግኙ።',
          'Password reset delivery is currently unavailable until the SMS/email gateway is configured.',
        );
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (newPassword !== confirmPassword) {
      setErrorMsg(t('አዲሶቹ የይለፍ ቃላት አይመሳሰሉም።', 'Passwords do not match.'));
      return;
    }
    setLoading(true);
    try {
      await api.post('/auth/reset-password', {
        identifier: identifier.trim(),
        code: code.trim(),
        newPassword,
      });
      setStep('done');
      toast.success(t('የይለፍ ቃሉ በተሳካ ሁኔታ ተቀይሯል።', 'Password has been reset successfully.'));
    } catch (err: any) {
      const msg = err.response?.data?.message || t('ኮዱ ልክ አይደለም ወይም ጊዜው አልፏል።', 'Invalid or expired reset code.');
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-900 via-primary-800 to-primary-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="bg-white py-8 px-6 shadow-2xl rounded-2xl sm:px-10 border border-gray-100 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary-100 text-primary-700 rounded-xl flex items-center justify-center">
              <KeyRound size={20} />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900">
                {t('የይለፍ ቃል መልሶ ማግኛ', 'Reset Account Password')}
              </h1>
              <p className="text-xs text-gray-500">
                {t('በተመዘገበው ስልክ ቁጥርዎ ኮድ ይቀበሉ', 'Receive a time-bound code via your registered delivery channel')}
              </p>
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 flex items-start gap-2">
              <AlertCircle size={16} className="shrink-0 mt-0.5 text-amber-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {step === 'request' && (
            <form onSubmit={handleRequestCode} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">
                  {t('ስልክ ቁጥር ወይም ኢሜይል', 'Phone Number or Email')}
                </label>
                <div className="relative">
                  <Phone size={16} className="absolute left-3 top-3 text-gray-400" />
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="+2519... or citizen@example.test"
                    className="w-full pl-9 pr-3 py-2.5 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-primary-600 hover:bg-primary-700 text-white font-bold rounded-lg text-sm disabled:opacity-60"
              >
                {loading ? t('በመላክ ላይ...', 'Requesting...') : t('የማረጋገጫ ኮድ ላክ', 'Send Reset Code')}
              </button>
            </form>
          )}

          {step === 'reset' && (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  {t('ባለ 6-አሃዝ ኮድ', '6-Digit Reset Code')}
                </label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  pattern="\d{6}"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm tracking-widest outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  {t('አዲስ የይለፍ ቃል', 'New Password')}
                </label>
                <div className="relative">
                  <Lock size={15} className="absolute left-3 top-3 text-gray-400" />
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  {t('አዲሱን የይለፍ ቃል ያረጋግጡ', 'Confirm New Password')}
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-primary-600 hover:bg-primary-700 text-white font-bold rounded-lg text-sm disabled:opacity-60"
              >
                {loading ? t('በማስቀመጥ ላይ...', 'Updating...') : t('የይለፍ ቃል ቀይር', 'Update Password')}
              </button>
            </form>
          )}

          {step === 'done' && (
            <div className="text-center space-y-4 py-2">
              <CheckCircle2 size={36} className="mx-auto text-green-600" />
              <p className="text-sm font-medium text-gray-800">
                {t('የይለፍ ቃልዎ ተቀይሯል። በአዲሱ የይለፍ ቃል መግባት ይችላሉ።', 'Your password has been updated. Please sign in with your new password.')}
              </p>
              <button
                type="button"
                onClick={() => router.push('/citizen/login')}
                className="w-full py-2.5 bg-primary-600 hover:bg-primary-700 text-white font-bold rounded-lg text-sm"
              >
                {t('ወደ መግቢያ ሂድ', 'Proceed to Sign In')}
              </button>
            </div>
          )}

          <div className="pt-3 border-t border-gray-100 text-center">
            <Link href="/citizen/login" className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary-700 hover:underline">
              <ArrowLeft size={14} /> {t('ወደ መግቢያ ተመለስ', 'Back to Citizen Sign In')}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
