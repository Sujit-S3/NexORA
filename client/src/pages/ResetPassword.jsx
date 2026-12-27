import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Lock, CheckCircle, Eye, EyeOff, ArrowLeft } from 'lucide-react';
import AuthLayout from '@components/layout/AuthLayout';
import MainLogo from '@components/common/MainLogo';
import { authService } from '@services/authService';
import { useAuth } from '@hooks/useAuth';

export default function ResetPassword() {
  const { token }         = useParams();
  const navigate          = useNavigate();
  const { loginWithData } = useAuth();

  const [password, setPassword]     = useState('');
  const [confirm, setConfirm]       = useState('');
  const [showPw, setShowPw]         = useState(false);
  const [loading, setLoading]       = useState(false);
  const [error, setError]           = useState('');
  const [success, setSuccess]       = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!password || password.length < 8) { setError('Password must be at least 8 characters'); return; }
    if (password !== confirm) { setError('Passwords do not match'); return; }
    setLoading(true); setError('');

    try {
      const { data } = await authService.resetPassword(token, password);
      if (data?.success) {
        setSuccess(true);
        // Auto-login with returned user data — the server already set the
        // session cookie, so there's nothing else to persist client-side.
        if (data.data?.user) {
          loginWithData?.(data.data.user);
        }
        setTimeout(() => navigate('/'), 2000);
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Invalid or expired reset link. Please request a new one.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div className="bg-[#FFF9EF] dark:bg-[#211713] border border-[#AC8870]/25 dark:border-[#DDBFA5]/20 rounded-[28px] p-6 sm:p-8 md:p-10 shadow-[0_24px_56px_rgba(80,9,8,0.10)]">

        <div className="flex flex-col items-center text-center mb-10">
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.2 }}>
            <MainLogo className="w-14 h-14" showText={true} textClassName="text-xl font-bold" />
          </motion.div>
          <h1 className="font-playfair text-4xl font-medium text-[#0E0605] dark:text-[#FCF3E6] mt-6">
            New Password
          </h1>
          <p className="text-[#5C5B5A] dark:text-[#D8C7B4] mt-2 text-sm">
            Create a strong new password for your account
          </p>
        </div>

        {!success ? (
          <>
            {error && (
              <div className="mb-6 p-4 bg-red-50/50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 text-red-600 dark:text-red-400 text-sm rounded-[20px] text-center">
                {error}
                {error.includes('expired') && (
                  <div className="mt-2">
                    <Link to="/forgot-password" className="inline-flex min-h-[44px] items-center text-[#500908] dark:text-[#DDBFA5] underline underline-offset-4 text-xs font-semibold">Request a new link</Link>
                  </div>
                )}
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {/* Password field with show/hide */}
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  id="new-password"
                  placeholder="New Password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  className="w-full min-h-[56px] bg-[#FFF9EF] dark:bg-white/5 border border-[#AC8870]/35 dark:border-[#DDBFA5]/25 focus:border-[#500908] dark:focus:border-[#DDBFA5] focus:ring-2 focus:ring-[#500908]/15 rounded-[16px] py-4 pl-5 pr-14 text-[#0E0605] dark:text-[#FCF3E6] outline-none transition-all"
                />
                <button type="button" onClick={() => setShowPw(v => !v)}
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                  className="absolute right-1 top-1/2 -translate-y-1/2 grid h-11 w-11 place-items-center rounded-full text-[#5C5B5A] dark:text-[#D8C7B4] hover:text-[#500908] dark:hover:text-[#DDBFA5] transition-colors">
                  {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              <input
                type={showPw ? 'text' : 'password'}
                id="confirm-password"
                placeholder="Confirm New Password"
                value={confirm}
                onChange={e => setConfirm(e.target.value)}
                required
                className="w-full min-h-[56px] bg-[#FFF9EF] dark:bg-white/5 border border-[#AC8870]/35 dark:border-[#DDBFA5]/25 focus:border-[#500908] dark:focus:border-[#DDBFA5] focus:ring-2 focus:ring-[#500908]/15 rounded-[16px] py-4 pl-5 pr-5 text-[#0E0605] dark:text-[#FCF3E6] outline-none transition-all"
              />

              {/* Password strength bar */}
              <div className="flex gap-1">
                {[1,2,3,4].map(i => (
                  <div key={i} className={`h-1 flex-1 rounded-full transition-all ${
                    password.length === 0 ? 'bg-[#DDBFA5]/50 dark:bg-white/10' :
                    password.length < 8  ? (i <= 1 ? 'bg-red-400' : 'bg-[#DDBFA5]/50 dark:bg-white/10') :
                    password.length < 10 ? (i <= 2 ? 'bg-amber-400' : 'bg-[#DDBFA5]/50 dark:bg-white/10') :
                    password.length < 14 ? (i <= 3 ? 'bg-[#500908]' : 'bg-[#DDBFA5]/50 dark:bg-white/10') :
                    'bg-emerald-400'
                  }`} />
                ))}
              </div>

              <motion.button
                whileHover={{ scale: 1.02, y: -2 }}
                whileTap={{ scale: 0.98 }}
                type="submit"
                disabled={loading}
                className="w-full min-h-[56px] py-4 rounded-full bg-[#0E0605] text-[#FCF3E6] hover:bg-[#500908] font-bold tracking-wide shadow-[0_16px_32px_rgba(80,9,8,0.18)] transition-all duration-300 disabled:opacity-70 flex items-center justify-center gap-2 mt-2"
              >
                <Lock size={16} />
                {loading ? 'Resetting…' : 'Reset Password'}
              </motion.button>
            </form>
          </>
        ) : (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-center py-4">
            <div className="w-16 h-16 bg-[#EAD9C2] dark:bg-white/5 border border-[#AC8870]/30 rounded-full flex items-center justify-center mx-auto mb-5">
              <CheckCircle size={32} className="text-[#500908] dark:text-[#DDBFA5]" />
            </div>
            <h2 className="text-xl font-semibold text-[#0E0605] dark:text-[#FCF3E6] mb-2">Password Reset!</h2>
            <p className="text-[#5C5B5A] dark:text-[#D8C7B4] text-sm">
              Your password has been updated. Signing you in…
            </p>
          </motion.div>
        )}

        <div className="mt-8 text-center">
          <Link to="/login" className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-[#5C5B5A] dark:text-[#D8C7B4] hover:text-[#500908] dark:hover:text-[#DDBFA5] transition-colors">
            <ArrowLeft size={14} /> Back to sign in
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}
