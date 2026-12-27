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
    <div className="bg-transparent min-h-screen pt-32 pb-20">
      <div className="container-app max-w-2xl">
        <h1 className="text-3xl font-display font-bold text-[#111827] dark:text-[#F5F5F5] tracking-tight mb-8">Account Settings</h1>

        <div className="glass-panel p-10">
          {/* Avatar */}
          <div className="flex items-center gap-6 mb-10">
            <div className="w-20 h-20 rounded-full bg-white/10 dark:bg-[#0B1220]/60 backdrop-blur-md border border-gray-200/50 dark:border-[rgba(212,175,55,0.2)] flex items-center justify-center overflow-hidden shrink-0">
              {user?.avatar?.url ? (
                <img src={user.avatar.url} alt="Your avatar" className="w-full h-full object-cover" />
              ) : (
                <MainLogo className="w-10 h-10" />
              )}
            </div>
            <div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingAvatar}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-white/5 dark:bg-[#0B1220]/60 border border-gray-200/50 dark:border-[rgba(212,175,55,0.15)] text-[#111827] dark:text-[#F5F5F5] rounded-full hover:border-[#D4AF37]/50 transition-all font-medium text-sm disabled:opacity-50"
              >
                {uploadingAvatar ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
                {uploadingAvatar ? 'Uploading…' : 'Change Avatar'}
              </button>
              <input ref={fileInputRef} type="file" accept="image/jpeg,image/jpg,image/png,image/webp" onChange={handleAvatarSelect} className="hidden" />
              <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-2">JPEG, PNG or WebP. Max 5MB.</p>
            </div>
          </div>

          {message && (
            <div
              role="alert"
              className={`mb-6 px-4 py-3 rounded-lg text-sm ${message.type === 'success' ? 'bg-green-500/10 text-green-600 border border-green-500/20' : 'bg-red-500/10 text-red-500 border border-red-500/20'}`}
            >
              {message.text}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <FloatingInput id="settings-name" label="Full Name" value={form.name} onChange={handleChange('name')} required minLength={2} maxLength={50} />
            <div className="grid grid-cols-2 gap-4 items-end mb-2">
              <div className="mb-4">
                <label htmlFor="settings-country-code" className="block text-xs text-gray-500 dark:text-gray-400 mb-2">Country Dial Code</label>
                <select
                  id="settings-country-code"
                  value={form.countryCode}
                  onChange={handleChange('countryCode')}
                  className="w-full bg-white/40 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-xl px-4 py-3.5 text-gray-900 dark:text-white backdrop-blur-md outline-none focus:border-[#D4AF37] transition-all"
                >
                  {COUNTRY_CURRENCY_OPTIONS.map((opt) => (
                    <option key={opt.code} value={opt.code} className="bg-white dark:bg-[#111]">
                      {opt.label}
                    </option>
                  ))}
                  {!COUNTRY_CURRENCY_OPTIONS.some((opt) => opt.code === form.countryCode) && (
                    <option value={form.countryCode} className="bg-white dark:bg-[#111]">
                      {form.countryCode}
                    </option>
                  )}
                </select>
              </div>
              <FloatingInput id="settings-mobile" label="Mobile Number" value={form.mobile} onChange={handleChange('mobile')} />
            </div>

            <div className="mb-6">
              <label htmlFor="settings-currency" className="block text-xs text-gray-500 dark:text-gray-400 mb-2">Store Currency (Auto from phone country)</label>
              <select
                id="settings-currency"
                value={form.currency}
                onChange={handleChange('currency')}
                disabled
                className="w-full bg-white/40 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-xl px-4 py-3 text-gray-900 dark:text-white backdrop-blur-md outline-none opacity-90 cursor-not-allowed"
              >
                {UNIQUE_CURRENCY_OPTIONS.map((opt) => (
                  <option key={opt.currency} value={opt.currency} className="bg-white dark:bg-[#111]">
                    {opt.currency} ({opt.symbol})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-4 text-[12px] font-bold tracking-widest uppercase bg-[#D4AF37] text-black rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Save Changes'}
            </button>
          </form>

          <form onSubmit={handlePasswordSubmit} className="mt-10 border-t border-gray-200/50 dark:border-white/10 pt-8">
            <h2 className="text-lg font-bold text-[#111827] dark:text-[#F5F5F5] mb-6">Change Password</h2>
            <FloatingInput id="settings-current-password" label="Current Password" type="password" autoComplete="current-password" value={passwordForm.currentPassword} onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })} required />
            <FloatingInput id="settings-new-password" label="New Password (min. 8 characters)" type="password" autoComplete="new-password" value={passwordForm.newPassword} onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })} required minLength={8} maxLength={128} />
            <FloatingInput id="settings-confirm-password" label="Confirm New Password" type="password" autoComplete="new-password" value={passwordForm.confirmPassword} onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })} required minLength={8} maxLength={128} />
            <button
              type="submit"
              disabled={changingPassword}
              className="w-full py-4 text-[12px] font-bold tracking-widest uppercase border border-[#D4AF37] text-[#B38945] dark:text-[#D4AF37] rounded-lg hover:bg-[#D4AF37]/10 transition-colors disabled:opacity-50"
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
