// NexORA — Account Settings
import { useState, useRef } from 'react';
import { useAuth } from '@context/AuthContext';
import { userService } from '@services/userService';
import { authService } from '@services/authService';
import FloatingInput from '@components/common/FloatingInput';
import MainLogo from '@components/common/MainLogo';
import { Camera, Loader2 } from 'lucide-react';
import { COUNTRY_CURRENCY_OPTIONS, resolveCurrencyFromPhone } from '@utils/formatCurrency';

const DB_CURRENCIES = ['INR', 'USD', 'GBP', 'EUR', 'AED'];
const UNIQUE_CURRENCY_OPTIONS = Array.from(
  new Map(COUNTRY_CURRENCY_OPTIONS.map((opt) => [opt.currency, opt])).values(),
);

const AccountSettings = () => {
  const { user, updateUser } = useAuth();
  const fileInputRef = useRef(null);

  const initialCode = user?.countryCode || '+91';
  const [form, setForm] = useState({
    name: user?.name || '',
    mobile: user?.mobile || '',
    countryCode: initialCode,
    currency: resolveCurrencyFromPhone(initialCode, user?.mobile, user?.currency || 'INR'),
  });
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [message, setMessage] = useState(null); // { type: 'success' | 'error', text }
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [changingPassword, setChangingPassword] = useState(false);

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setMessage(null);
    if (passwordForm.newPassword.length < 8) {
      setMessage({ type: 'error', text: 'New password must be at least 8 characters.' });
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setMessage({ type: 'error', text: 'New passwords do not match.' });
      return;
    }
    setChangingPassword(true);
    try {
      await authService.changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setMessage({ type: 'success', text: 'Password changed. Other sessions have been signed out.' });
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to change password.' });
    } finally {
      setChangingPassword(false);
    }
  };

  const handleChange = (field) => (e) => {
    const val = e.target.value;
    setForm((f) => {
      const next = { ...f, [field]: val };
      if (field === 'countryCode' || field === 'mobile') {
        next.currency = resolveCurrencyFromPhone(next.countryCode, next.mobile, next.currency);
      }
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage(null);
    setSaving(true);
    try {
      const payload = {
        ...form,
        currency: DB_CURRENCIES.includes(form.currency) ? form.currency : 'USD',
      };
      const { data } = await userService.updateProfile(payload);
      updateUser(data.data);
      setMessage({ type: 'success', text: 'Profile updated.' });
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to update profile.' });
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMessage(null);
    setUploadingAvatar(true);
    try {
      const { data } = await userService.uploadAvatar(file);
      updateUser(data.data);
      setMessage({ type: 'success', text: 'Avatar updated.' });
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to upload avatar.' });
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  };

  return (
    <div className="min-h-screen bg-[#FCF3E6] pb-28 pt-28 dark:bg-[#17100D] md:pt-32 lg:pb-20">
      <div className="container-app max-w-3xl">
        <h1 className="font-playfair mb-8 text-4xl font-medium text-[#0E0605] dark:text-[#FCF3E6] lg:text-5xl">Account Settings</h1>

        <div className="rounded-[28px] border border-[#AC8870]/25 bg-[#FFF9EF] p-6 dark:border-[#DDBFA5]/20 dark:bg-[#211713] sm:p-10">
          {/* Avatar */}
          <div className="mb-10 flex flex-wrap items-center gap-5">
            <div className="tile-sand flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#AC8870]/30 dark:bg-white/5">
              {user?.avatar?.url ? (
                <img src={user.avatar.url} alt="Your avatar" loading="lazy" decoding="async" className="h-full w-full object-cover" />
              ) : (
                <MainLogo className="w-10 h-10" />
              )}
            </div>
            <div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingAvatar}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#0E0605]/20 bg-[#FCF3E6] px-5 py-2.5 text-sm font-semibold text-[#0E0605] transition-colors hover:bg-[#F7EAD8] disabled:opacity-50 dark:border-[#DDBFA5]/30 dark:bg-white/5 dark:text-[#FCF3E6] dark:hover:bg-white/10"
              >
                {uploadingAvatar ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
                {uploadingAvatar ? 'Uploading…' : 'Change Avatar'}
              </button>
              <input ref={fileInputRef} type="file" accept="image/jpeg,image/jpg,image/png,image/webp" onChange={handleAvatarSelect} className="hidden" />
              <p className="text-xs text-[#5C5B5A] dark:text-[#D8C7B4] mt-2">JPEG, PNG or WebP. Max 5MB.</p>
            </div>
          </div>

          {message && (
            <div
              role="alert"
              className={`mb-6 rounded-[20px] px-4 py-3 text-sm ${message.type === 'success' ? 'bg-green-500/10 text-green-600 border border-green-500/20' : 'bg-red-500/10 text-red-500 border border-red-500/20'}`}
            >
              {message.text}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <FloatingInput id="settings-name" label="Full Name" value={form.name} onChange={handleChange('name')} required minLength={2} maxLength={50} />
            <div className="mb-2 grid grid-cols-1 items-end gap-4 sm:grid-cols-2">
              <div className="mb-4">
                <label htmlFor="settings-country-code" className="block text-xs text-[#5C5B5A] dark:text-[#D8C7B4] mb-2">Country Dial Code</label>
                <select
                  id="settings-country-code"
                  value={form.countryCode}
                  onChange={handleChange('countryCode')}
                  className="min-h-[52px] w-full rounded-[16px] border border-[#AC8870]/35 bg-[#FFF9EF] px-4 py-3.5 text-[#0E0605] outline-none transition-all focus:border-[#500908] focus:ring-2 focus:ring-[#500908]/15 dark:border-[#DDBFA5]/25 dark:bg-white/5 dark:text-[#FCF3E6]"
                >
                  {COUNTRY_CURRENCY_OPTIONS.map((opt) => (
                    <option key={opt.code} value={opt.code} className="bg-[#FFF9EF] dark:bg-[#211713]">
                      {opt.label}
                    </option>
                  ))}
                  {!COUNTRY_CURRENCY_OPTIONS.some((opt) => opt.code === form.countryCode) && (
                    <option value={form.countryCode} className="bg-[#FFF9EF] dark:bg-[#211713]">
                      {form.countryCode}
                    </option>
                  )}
                </select>
              </div>
              <FloatingInput id="settings-mobile" label="Mobile Number" value={form.mobile} onChange={handleChange('mobile')} />
            </div>

            <div className="mb-6">
              <label htmlFor="settings-currency" className="block text-xs text-[#5C5B5A] dark:text-[#D8C7B4] mb-2">Store Currency (Auto from phone country)</label>
              <select
                id="settings-currency"
                value={form.currency}
                onChange={handleChange('currency')}
                disabled
                className="min-h-[52px] w-full cursor-not-allowed rounded-[16px] border border-[#AC8870]/30 bg-[#F7EAD8] px-4 py-3 text-[#0E0605] opacity-90 outline-none dark:border-[#DDBFA5]/20 dark:bg-white/5 dark:text-[#FCF3E6]"
              >
                {UNIQUE_CURRENCY_OPTIONS.map((opt) => (
                  <option key={opt.currency} value={opt.currency} className="bg-[#FFF9EF] dark:bg-[#211713]">
                    {opt.currency} ({opt.symbol})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="min-h-[56px] w-full rounded-full bg-[#0E0605] py-4 text-[12px] font-bold uppercase tracking-widest text-[#FCF3E6] transition-colors hover:bg-[#500908] disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Save Changes'}
            </button>
          </form>

          <form onSubmit={handlePasswordSubmit} className="mt-10 border-t border-[#AC8870]/25 pt-8 dark:border-[#DDBFA5]/20">
            <h2 className="font-playfair mb-6 text-2xl font-medium text-[#0E0605] dark:text-[#FCF3E6]">Change Password</h2>
            <FloatingInput id="settings-current-password" label="Current Password" type="password" autoComplete="current-password" value={passwordForm.currentPassword} onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })} required />
            <FloatingInput id="settings-new-password" label="New Password (min. 8 characters)" type="password" autoComplete="new-password" value={passwordForm.newPassword} onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })} required minLength={8} maxLength={128} />
            <FloatingInput id="settings-confirm-password" label="Confirm New Password" type="password" autoComplete="new-password" value={passwordForm.confirmPassword} onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })} required minLength={8} maxLength={128} />
            <button
              type="submit"
              disabled={changingPassword}
              className="min-h-[56px] w-full rounded-full border border-[#500908] py-4 text-[12px] font-bold uppercase tracking-widest text-[#500908] transition-colors hover:bg-[#500908] hover:text-[#FCF3E6] disabled:opacity-50 dark:border-[#DDBFA5] dark:text-[#DDBFA5] dark:hover:bg-[#DDBFA5] dark:hover:text-[#0E0605]"
            >
              {changingPassword ? 'Changing…' : 'Change Password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AccountSettings;
