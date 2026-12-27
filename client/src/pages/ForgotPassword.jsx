import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, ArrowLeft, CheckCircle } from 'lucide-react';
import AuthLayout from '@components/layout/AuthLayout';
import MainLogo from '@components/common/MainLogo';
import FloatingInput from '@components/common/FloatingInput';
import { authService } from '@services/authService';

export default function ForgotPassword() {
  const [email, setEmail]         = useState('');
  const [loading, setLoading]     = useState(false);
  const [sent, setSent]           = useState(false);
  const [error, setError]         = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) { setError('Please enter your email address'); return; }
    setLoading(true); setError('');
    try {
      await authService.forgotPassword(email);
      setSent(true);
    } catch (err) {
      const msg = err.response?.data?.message || 'Something went wrong. Please try again.';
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
            Reset Password
          </h1>
          <p className="text-[#5C5B5A] dark:text-[#D8C7B4] mt-2 text-sm">
            Enter your email and we&apos;ll send a reset link
          </p>
        </div>

        {!sent ? (
          <>
            {error && (
              <div className="mb-6 p-4 bg-red-50/50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 text-red-600 dark:text-red-400 text-sm rounded-[20px] text-center">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <FloatingInput
                label="Email Address"
                type="email"
                id="forgot-email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
              />

              <motion.button
                whileHover={{ scale: 1.02, y: -2 }}
                whileTap={{ scale: 0.98 }}
                type="submit"
                disabled={loading}
                className="w-full min-h-[56px] py-4 rounded-full bg-[#0E0605] text-[#FCF3E6] hover:bg-[#500908] font-bold tracking-wide shadow-[0_16px_32px_rgba(80,9,8,0.18)] transition-all duration-300 disabled:opacity-70 flex items-center justify-center gap-2"
              >
                <Mail size={16} />
                {loading ? 'Sending…' : 'Send Reset Link'}
              </motion.button>
            </form>
          </>
        ) : (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-center">
            <div className="w-16 h-16 bg-[#EAD9C2] dark:bg-white/5 border border-[#AC8870]/30 rounded-full flex items-center justify-center mx-auto mb-5">
              <CheckCircle size={32} className="text-[#500908] dark:text-[#DDBFA5]" />
            </div>
            <h2 className="text-xl font-semibold text-[#0E0605] dark:text-[#FCF3E6] mb-2">Check your email</h2>
            <p className="text-[#5C5B5A] dark:text-[#D8C7B4] text-sm mb-6">
              If an account exists for <span className="text-[#500908] dark:text-[#DDBFA5] font-semibold break-all">{email}</span>, a password reset link has been sent to your email inbox.
            </p>

            <button onClick={() => { setSent(false); setEmail(''); }}
              className="inline-flex min-h-[44px] items-center text-sm font-semibold text-[#500908] dark:text-[#DDBFA5] underline-offset-4 hover:underline transition-colors">
              Try a different email
            </button>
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
