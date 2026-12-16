'use client';

import { useEffect, useState } from 'react';
import useSWR from 'swr';
import { User, Lock, ShieldCheck, AlertCircle, CheckCircle2 } from 'lucide-react';
import { api, fetcher } from '@/lib/api';
import { useAuth } from '@/contexts/auth-context';
import { useLanguage } from '@/contexts/language-context';
import { toast } from 'sonner';

export default function CitizenProfilePage() {
  const { user, refreshUser, logout } = useAuth();
  const { t } = useLanguage();
  const { data, error, isLoading, mutate } = useSWR('/auth/profile', fetcher);
  const profileUser = data?.user;

  const [profileForm, setProfileForm] = useState({
    firstName: '',
    lastName: '',
    middleName: '',
    preferredLanguage: 'am',
    address: '',
    city: '',
    kebele: '',
    zone: '',
    region: '',
    occupation: '',
    nationalIdNo: '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [pwdForm, setPwdForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPwd, setSavingPwd] = useState(false);

  const [mfaSetup, setMfaSetup] = useState<{ qrCodeDataUrl: string; manualEntryKey: string } | null>(null);
  const [mfaCode, setMfaCode] = useState('');
  const [disablePassword, setDisablePassword] = useState('');
  const [disableCode, setDisableCode] = useState('');
  const [mfaBusy, setMfaBusy] = useState(false);

  useEffect(() => {
    if (!profileUser) return;
    setProfileForm({
      firstName: profileUser.firstName || '',
      lastName: profileUser.lastName || '',
      middleName: profileUser.middleName || '',
      preferredLanguage: profileUser.preferredLanguage || 'am',
      address: profileUser.citizenProfile?.address || '',
      city: profileUser.citizenProfile?.city || '',
      kebele: profileUser.citizenProfile?.kebele || '',
      zone: profileUser.citizenProfile?.zone || '',
      region: profileUser.citizenProfile?.region || '',
      occupation: profileUser.citizenProfile?.occupation || '',
      nationalIdNo: profileUser.citizenProfile?.nationalIdNo || '',
    });
  }, [profileUser]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await api.put('/auth/profile', {
        firstName: profileForm.firstName.trim(),
        lastName: profileForm.lastName.trim(),
        middleName: profileForm.middleName.trim() || undefined,
        preferredLanguage: profileForm.preferredLanguage,
        address: profileForm.address.trim() || undefined,
        city: profileForm.city.trim() || undefined,
        kebele: profileForm.kebele.trim() || undefined,
        zone: profileForm.zone.trim() || undefined,
        region: profileForm.region.trim() || undefined,
        occupation: profileForm.occupation.trim() || undefined,
        nationalIdNo: profileForm.nationalIdNo.trim() || undefined,
      });
      toast.success(t('መረጃዎ በተሳካ ሁኔታ ተዘምኗል።', 'Profile details updated successfully.'));
      await mutate();
      await refreshUser();
    } catch (err: any) {
      toast.error(err.response?.data?.message || t('መረጃውን ማዘመን አልተቻለም።', 'Failed to update profile.'));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      toast.error(t('አዲሶቹ የይለፍ ቃላት አይመሳሰሉም።', 'New password confirmation does not match.'));
      return;
    }
    setSavingPwd(true);
    try {
      await api.post('/auth/change-password', {
        currentPassword: pwdForm.currentPassword,
        newPassword: pwdForm.newPassword,
      });
      toast.success(t('የይለፍ ቃል ተቀይሯል። እባክዎ እንደገና ይግቡ።', 'Password updated. All sessions revoked — please sign in again.'));
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      logout();
    } catch (err: any) {
      toast.error(err.response?.data?.message || t('የይለፍ ቃሉን መቀየር አልተቻለም።', 'Failed to change password.'));
    } finally {
      setSavingPwd(false);
    }
  };

  const handleStartMfa = async () => {
    setMfaBusy(true);
    try {
      const res = await api.post('/auth/mfa/setup', {});
      const payload = res.data?.data ?? res.data;
      setMfaSetup({
        qrCodeDataUrl: payload.qrCodeDataUrl,
        manualEntryKey: payload.manualEntryKey,
      });
    } catch (err: any) {
      toast.error(err.response?.data?.message || t('MFA ማዘጋጀት አልተቻለም።', 'Failed to initialize MFA setup.'));
    } finally {
      setMfaBusy(false);
    }
  };

  const handleEnableMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    setMfaBusy(true);
    try {
      await api.post('/auth/mfa/enable', { code: mfaCode.trim() });
      toast.success(t('ባለ ሁለት-ደረጃ ማረጋገጫ (MFA) ነቅቷል።', 'Two-factor authentication is now enabled.'));
      setMfaSetup(null);
      setMfaCode('');
      await mutate();
      await refreshUser();
    } catch (err: any) {
      toast.error(err.response?.data?.message || t('የMFA ኮዱ ልክ አይደለም።', 'Invalid MFA verification code.'));
    } finally {
      setMfaBusy(false);
    }
  };

  const handleDisableMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    setMfaBusy(true);
    try {
      await api.post('/auth/mfa/disable', {
        password: disablePassword,
        code: disableCode.trim(),
      });
      toast.success(t('ባለ ሁለት-ደረጃ ማረጋገጫ (MFA) ተሰናክሏል።', 'Two-factor authentication disabled.'));
      setDisablePassword('');
      setDisableCode('');
      await mutate();
      await refreshUser();
    } catch (err: any) {
      toast.error(err.response?.data?.message || t('MFA ማጥፋት አልተቻለም።', 'Failed to disable MFA.'));
    } finally {
      setMfaBusy(false);
    }
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-8 text-center text-sm text-gray-500">
        {t('የመለያ መረጃ በመጫን ላይ...', 'Loading profile and security settings...')}
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl p-6 flex items-center justify-between text-sm text-red-800">
        <div className="flex items-center gap-2">
          <AlertCircle size={18} />
          <span>{t('የመለያ መረጃን መጫን አልተቻለም።', 'Failed to load account profile.')}</span>
        </div>
        <button onClick={() => mutate()} className="font-semibold underline">
          {t('እንደገና ሞክር', 'Retry')}
        </button>
      </div>
    );
  }

  const mfaEnabled = Boolean(profileUser?.mfaEnabled ?? user?.mfaEnabled);

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          {t('የግል መረጃና የመለያ ደህንነት', 'Profile & Account Security')}
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          {t('የግል አድራሻዎን ያዘምኑ፣ የይለፍ ቃልዎን ይቀይሩ እና ባለ ሁለት-ደረጃ ማረጋገጫን ያስተዳድሩ።', 'Manage your demographic profile, password, and TOTP two-factor authentication.')}
        </p>
      </div>

      {/* Demographic Profile */}
      <form onSubmit={handleSaveProfile} className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-5">
        <div className="flex items-center gap-2 border-b pb-3">
          <User size={18} className="text-primary-600" />
          <h2 className="font-bold text-gray-900">{t('የዜጋ መረጃ', 'Personal & Address Details')}</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">{t('ስም *', 'First Name *')}</label>
            <input
              required
              type="text"
              value={profileForm.firstName}
              onChange={(e) => setProfileForm({ ...profileForm, firstName: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">{t('የአባት ስም *', 'Last Name *')}</label>
            <input
              required
              type="text"
              value={profileForm.lastName}
              onChange={(e) => setProfileForm({ ...profileForm, lastName: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">{t('የአያት ስም', 'Middle Name')}</label>
            <input
              type="text"
              value={profileForm.middleName}
              onChange={(e) => setProfileForm({ ...profileForm, middleName: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">{t('ከተማ', 'City')}</label>
            <input
              type="text"
              value={profileForm.city}
              onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">{t('ቀበሌ', 'Kebele')}</label>
            <input
              type="text"
              value={profileForm.kebele}
              onChange={(e) => setProfileForm({ ...profileForm, kebele: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">{t('ዞን / ክልል', 'Zone')}</label>
            <input
              type="text"
              value={profileForm.zone}
              onChange={(e) => setProfileForm({ ...profileForm, zone: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-gray-700 mb-1">{t('አድራሻ', 'Street / Address')}</label>
            <input
              type="text"
              value={profileForm.address}
              onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">{t('ተመራጭ ቋንቋ', 'Preferred Language')}</label>
            <select
              value={profileForm.preferredLanguage}
              onChange={(e) => setProfileForm({ ...profileForm, preferredLanguage: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="am">አማርኛ (am)</option>
              <option value="en">English (en)</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingProfile}
            className="px-5 py-2.5 bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold rounded-lg disabled:opacity-60"
          >
            {savingProfile ? t('በማስቀመጥ ላይ...', 'Saving...') : t('መረጃውን አዘምን', 'Save Profile')}
          </button>
        </div>
      </form>

      {/* Change Password */}
      <form onSubmit={handleChangePassword} className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-4">
        <div className="flex items-center gap-2 border-b pb-3">
          <Lock size={18} className="text-primary-600" />
          <h2 className="font-bold text-gray-900">{t('የይለፍ ቃል ቀይር', 'Change Password')}</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">{t('የአሁኑ የይለፍ ቃል *', 'Current Password *')}</label>
            <input
              required
              type="password"
              value={pwdForm.currentPassword}
              onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">{t('አዲስ የይለፍ ቃል *', 'New Password *')}</label>
            <input
              required
              minLength={8}
              type="password"
              value={pwdForm.newPassword}
              onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">{t('አዲሱን ያረጋግጡ *', 'Confirm New Password *')}</label>
            <input
              required
              minLength={8}
              type="password"
              value={pwdForm.confirmPassword}
              onChange={(e) => setPwdForm({ ...pwdForm, confirmPassword: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
        </div>
        <p className="text-[11px] text-gray-500">
          {t('ቢያንስ 8 ፊደላት፣ አንድ ትልቅ ፊደል፣ አንድ ትንሽ ፊደል እና ቁጥር ያካትቱ። የይለፍ ቃል ሲቀየር ሁሉም ንቁ መግቢያዎች ይቋረጣሉ።', 'Minimum 8 characters with uppercase, lowercase, and a number. Changing password revokes all active sessions.')}
        </p>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingPwd}
            className="px-5 py-2.5 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-lg disabled:opacity-60"
          >
            {savingPwd ? t('በመቀየር ላይ...', 'Updating...') : t('የይለፍ ቃል ቀይር', 'Update Password')}
          </button>
        </div>
      </form>

      {/* TOTP MFA */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between border-b pb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck size={18} className="text-primary-600" />
            <h2 className="font-bold text-gray-900">{t('ባለ ሁለት-ደረጃ ማረጋገጫ (TOTP MFA)', 'Two-Factor Authentication (TOTP MFA)')}</h2>
          </div>
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${
              mfaEnabled ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-700'
            }`}
          >
            {mfaEnabled && <CheckCircle2 size={14} />}
            {mfaEnabled ? t('ነቅቷል', 'Enabled') : t('አልነቃም', 'Not Enabled')}
          </span>
        </div>

        {!mfaEnabled && !mfaSetup && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-xs text-gray-600">
              {t('መለያዎን በAuthenticator መተግበሪያ (Google Authenticator ወይም Authy) የበለጠ ደህንነቱ የተጠበቀ ያድርጉ።', 'Protect your account with time-based one-time passwords using any standard TOTP authenticator app.')}
            </p>
            <button
              type="button"
              disabled={mfaBusy}
              onClick={handleStartMfa}
              className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold rounded-lg shrink-0"
            >
              {t('MFA አዘጋጅ', 'Configure MFA')}
            </button>
          </div>
        )}

        {!mfaEnabled && mfaSetup && (
          <form onSubmit={handleEnableMfa} className="space-y-4 bg-gray-50 p-4 rounded-xl border border-gray-200">
            <div className="flex flex-col sm:flex-row gap-4 items-center">
              <img
                src={mfaSetup.qrCodeDataUrl}
                alt="TOTP QR Code"
                className="w-36 h-36 bg-white p-2 rounded-lg border border-gray-200"
              />
              <div className="space-y-2 text-xs text-gray-700 flex-1">
                <p className="font-semibold text-gray-900">
                  {t('1. QR ኮዱን በAuthenticator መተግበሪያዎ ይቃኙ', '1. Scan the QR code with your authenticator app')}
                </p>
                <p className="text-gray-500">
                  {t('ወይም ይህን ቁልፍ በእጅ ያስገቡ፡', 'Or enter this manual key:')}
                </p>
                <code className="block bg-white px-3 py-2 rounded border border-gray-200 font-mono text-xs break-all">
                  {mfaSetup.manualEntryKey}
                </code>
                <p className="font-semibold text-gray-900 pt-1">
                  {t('2. ለማንቃት ባለ 6-አሃዝ ኮዱን ያስገቡ', '2. Enter the generated 6-digit code to activate')}
                </p>
                <div className="flex items-center gap-2">
                  <input
                    required
                    maxLength={6}
                    pattern="\d{6}"
                    value={mfaCode}
                    onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="000000"
                    className="w-36 px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm tracking-widest outline-none focus:ring-2 focus:ring-primary-500"
                  />
                  <button
                    type="submit"
                    disabled={mfaBusy}
                    className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-xs font-bold rounded-lg"
                  >
                    {t('አንቃ', 'Verify & Enable')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMfaSetup(null)}
                    className="px-3 py-2 text-xs text-gray-600 hover:underline"
                  >
                    {t('ተው', 'Cancel')}
                  </button>
                </div>
              </div>
            </div>
          </form>
        )}

        {mfaEnabled && (
          <form onSubmit={handleDisableMfa} className="space-y-3 bg-gray-50 p-4 rounded-xl border border-gray-200">
            <p className="text-xs font-semibold text-gray-700">
              {t('MFA ለማጥፋት የአሁኑን የይለፍ ቃል እና ባለ 6-አሃዝ ኮድ ያስገቡ', 'Confirm your password and current 6-digit TOTP code to disable MFA')}
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                required
                type="password"
                value={disablePassword}
                onChange={(e) => setDisablePassword(e.target.value)}
                placeholder={t('የይለፍ ቃል', 'Current password')}
                className="flex-1 px-3 py-2 bg-white border border-gray-300 rounded-lg text-xs outline-none focus:ring-2 focus:ring-primary-500"
              />
              <input
                required
                maxLength={6}
                pattern="\d{6}"
                value={disableCode}
                onChange={(e) => setDisableCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                className="w-36 px-3 py-2 bg-white border border-gray-300 rounded-lg text-xs tracking-widest outline-none focus:ring-2 focus:ring-primary-500"
              />
              <button
                type="submit"
                disabled={mfaBusy}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg"
              >
                {t('MFA አጥፋ', 'Disable MFA')}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
