'use client';

import { useState } from 'react';
import useSWR from 'swr';
import { Shield, Lock, CheckCircle2 } from 'lucide-react';
import { api, fetcher } from '@/lib/api';
import { useAuth } from '@/contexts/auth-context';
import { useLanguage } from '@/contexts/language-context';
import { toast } from 'sonner';

export default function AdminSecurityPage() {
  const { user, refreshUser, logout } = useAuth();
  const { t } = useLanguage();
  const { data, mutate } = useSWR('/auth/profile', fetcher);
  const mfaEnabled = Boolean(data?.user?.mfaEnabled ?? user?.mfaEnabled);

  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [savingPwd, setSavingPwd] = useState(false);

  const [mfaSetup, setMfaSetup] = useState<{ qrCodeDataUrl: string; manualEntryKey: string } | null>(null);
  const [mfaCode, setMfaCode] = useState('');
  const [disablePassword, setDisablePassword] = useState('');
  const [disableCode, setDisableCode] = useState('');
  const [busy, setBusy] = useState(false);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      toast.error(t('አዲሶቹ የይለፍ ቃላት አይመሳሰሉም።', 'Passwords do not match.'));
      return;
    }
    setSavingPwd(true);
    try {
      await api.post('/auth/change-password', {
        currentPassword: pwdForm.currentPassword,
        newPassword: pwdForm.newPassword,
      });
      toast.success(t('የይለፍ ቃል ተቀይሯል። እባክዎ እንደገና ይግቡ።', 'Password updated. All active sessions revoked.'));
      logout();
    } catch (err: any) {
      toast.error(err.response?.data?.message || t('የይለፍ ቃሉን መቀየር አልተቻለም።', 'Failed to change password.'));
    } finally {
      setSavingPwd(false);
    }
  };

  const handleStartMfa = async () => {
    setBusy(true);
    try {
      const res = await api.post('/auth/mfa/setup', {});
      const payload = res.data?.data ?? res.data;
      setMfaSetup({ qrCodeDataUrl: payload.qrCodeDataUrl, manualEntryKey: payload.manualEntryKey });
    } catch (err: any) {
      toast.error(err.response?.data?.message || t('MFA ማዘጋጀት አልተቻለም።', 'Failed to initialize MFA.'));
    } finally {
      setBusy(false);
    }
  };

  const handleEnableMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post('/auth/mfa/enable', { code: mfaCode.trim() });
      toast.success(t('MFA በተሳካ ሁኔታ ነቅቷል።', 'TOTP MFA enabled for this officer account.'));
      setMfaSetup(null);
      setMfaCode('');
      await mutate();
      await refreshUser();
    } catch (err: any) {
      toast.error(err.response?.data?.message || t('የMFA ኮዱ ልክ አይደለም።', 'Invalid verification code.'));
    } finally {
      setBusy(false);
    }
  };

  const handleDisableMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post('/auth/mfa/disable', {
        password: disablePassword,
        code: disableCode.trim(),
      });
      toast.success(t('MFA ተሰናክሏል።', 'TOTP MFA disabled.'));
      setDisablePassword('');
      setDisableCode('');
      await mutate();
      await refreshUser();
    } catch (err: any) {
      toast.error(err.response?.data?.message || t('MFA ማጥፋት አልተቻለም።', 'Failed to disable MFA.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Shield size={22} className="text-primary-700" />
          {t('የሠራተኛ መለያ ደህንነት (MFA)', 'Officer Account Security')}
        </h1>
        <p className="text-xs text-gray-500 mt-1">
          {t('የአስተዳደርና የባለሙያ መለያዎችን በTOTP ባለ ሁለት-ደረጃ ማረጋገጫ እና በጠንካራ የይለፍ ቃል ይጠብቁ።', 'Manage your password and authenticator-based multi-factor authentication.')}
        </p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between border-b pb-3">
          <h2 className="font-bold text-sm text-gray-900">
            {t('ባለ ሁለት-ደረጃ ማረጋገጫ (TOTP MFA)', 'Two-Factor Authentication (TOTP)')}
          </h2>
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${
              mfaEnabled ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-700'
            }`}
          >
            {mfaEnabled && <CheckCircle2 size={13} />}
            {mfaEnabled ? t('ነቅቷል', 'Enabled') : t('አልነቃም', 'Not Enabled')}
          </span>
        </div>

        {!mfaEnabled && !mfaSetup && (
          <div className="flex items-center justify-between gap-4">
            <p className="text-xs text-gray-600">
              {t('ለአስተዳደርና ለሠራተኛ መለያዎች Authenticator MFA ማንቃት ይመከራል።', 'Enabling TOTP MFA is recommended for all officer and administrator accounts.')}
            </p>
            <button
              onClick={handleStartMfa}
              disabled={busy}
              className="px-4 py-2 bg-primary-700 hover:bg-primary-800 text-white text-xs font-bold rounded-lg shrink-0"
            >
              {t('MFA አዘጋጅ', 'Setup MFA')}
            </button>
          </div>
        )}

        {!mfaEnabled && mfaSetup && (
          <form onSubmit={handleEnableMfa} className="space-y-4 bg-gray-50 p-4 rounded-lg border border-gray-200">
            <div className="flex flex-col sm:flex-row gap-4 items-center">
              <img
                src={mfaSetup.qrCodeDataUrl}
                alt="Officer TOTP QR Code"
                className="w-32 h-32 bg-white p-1.5 rounded border border-gray-200"
              />
              <div className="space-y-2 text-xs text-gray-700 flex-1">
                <code className="block bg-white px-2.5 py-1.5 rounded border border-gray-200 font-mono break-all">
                  {mfaSetup.manualEntryKey}
                </code>
                <div className="flex items-center gap-2">
                  <input
                    required
                    maxLength={6}
                    pattern="\d{6}"
                    value={mfaCode}
                    onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="000000"
                    className="w-32 px-3 py-2 bg-white border border-gray-300 rounded-lg text-xs tracking-widest outline-none focus:ring-2 focus:ring-primary-500"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-xs font-bold rounded-lg"
                  >
                    {t('አንቃ', 'Enable MFA')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMfaSetup(null)}
                    className="px-2 py-2 text-xs text-gray-500 hover:underline"
                  >
                    {t('ተው', 'Cancel')}
                  </button>
                </div>
              </div>
            </div>
          </form>
        )}

        {mfaEnabled && (
          <form onSubmit={handleDisableMfa} className="flex flex-col sm:flex-row gap-3 bg-gray-50 p-4 rounded-lg border border-gray-200">
            <input
              required
              type="password"
              value={disablePassword}
              onChange={(e) => setDisablePassword(e.target.value)}
              placeholder={t('የይለፍ ቃል', 'Current password')}
              className="flex-1 px-3 py-2 bg-white border border-gray-300 rounded-lg text-xs outline-none"
            />
            <input
              required
              maxLength={6}
              pattern="\d{6}"
              value={disableCode}
              onChange={(e) => setDisableCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="000000"
              className="w-32 px-3 py-2 bg-white border border-gray-300 rounded-lg text-xs tracking-widest outline-none"
            />
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg"
            >
              {t('MFA አጥፋ', 'Disable MFA')}
            </button>
          </form>
        )}
      </div>

      <form onSubmit={handlePasswordChange} className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 space-y-4">
        <div className="flex items-center gap-2 border-b pb-3">
          <Lock size={16} className="text-primary-700" />
          <h2 className="font-bold text-sm text-gray-900">{t('የይለፍ ቃል ቀይር', 'Change Password')}</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            required
            type="password"
            placeholder={t('የአሁኑ የይለፍ ቃል', 'Current Password')}
            value={pwdForm.currentPassword}
            onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
            className="px-3 py-2 border border-gray-300 rounded-lg text-xs outline-none"
          />
          <input
            required
            minLength={8}
            type="password"
            placeholder={t('አዲስ የይለፍ ቃል', 'New Password')}
            value={pwdForm.newPassword}
            onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
            className="px-3 py-2 border border-gray-300 rounded-lg text-xs outline-none"
          />
          <input
            required
            minLength={8}
            type="password"
            placeholder={t('አዲሱን ያረጋግጡ', 'Confirm Password')}
            value={pwdForm.confirmPassword}
            onChange={(e) => setPwdForm({ ...pwdForm, confirmPassword: e.target.value })}
            className="px-3 py-2 border border-gray-300 rounded-lg text-xs outline-none"
          />
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingPwd}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg disabled:opacity-60"
          >
            {savingPwd ? t('በመቀየር ላይ...', 'Updating...') : t('የይለፍ ቃል ቀይር', 'Update Password')}
          </button>
        </div>
      </form>
    </div>
  );
}
