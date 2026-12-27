import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@hooks/useAuth';
import MainLogo from '@components/common/MainLogo';
import FloatingInput from '@components/common/FloatingInput';
import AuthLayout from '@components/layout/AuthLayout';
import { motion } from 'framer-motion';
import { COUNTRY_CURRENCY_OPTIONS, resolveCurrencyFromPhone } from '@utils/formatCurrency';

const DB_CURRENCIES = ['INR', 'USD', 'GBP', 'EUR', 'AED'];
const UNIQUE_CURRENCY_OPTIONS = Array.from(
  new Map(COUNTRY_CURRENCY_OPTIONS.map((opt) => [opt.currency, opt])).values(),
);

const Register = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { register, isLoading: loading, error, clearError } = useAuth();
  
  useEffect(() => {
    if (error) clearError();
  }, [clearError, error]);
  
  const [formData, setFormData] = useState({ 
    name: '', email: '', password: '', 
    mobile: '', countryCode: '+91', currency: 'INR' 
  });
  const [formError, setFormError] = useState('');

  const handleChange = (e) => {
    const { id, value } = e.target;
    setFormData((prev) => {
      const next = { ...prev, [id]: value };
      if (id === 'mobile') {
        next.currency = resolveCurrencyFromPhone(next.countryCode, value, next.currency);
      }
      return next;
    });
    if (formError) setFormError('');
  };

  const handleCountryChange = (e) => {
    const code = e.target.value;
    setFormData((prev) => ({
      ...prev,
      countryCode: code,
      currency: resolveCurrencyFromPhone(code, prev.mobile, 'INR'),
    }));
    if (formError) setFormError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.password) {
      setFormError('Please fill in all fields');
      return;
    }
    if (formData.password.length < 8) {
      setFormError('Password must be at least 8 characters long');
      return;
    }

    try {
      const result = await register({ 
        name: formData.name, 
        email: formData.email, 
        password: formData.password,
        mobile: formData.mobile,
        countryCode: formData.countryCode,
        currency: DB_CURRENCIES.includes(formData.currency) ? formData.currency : 'USD',
      });
      if (result && result.success) {
        const from = location.state?.from?.pathname || '/';
        navigate(from, { replace: true });
      } else {
        setFormError(result?.message || 'Registration failed');
      }
    } catch (err) {
      setFormError('An unexpected error occurred');
      console.error('Registration failed', err);
    }
  };

  return (
    <AuthLayout>
      <div className="bg-[#FFF9EF] dark:bg-[#211713] border border-[#AC8870]/25 dark:border-[#DDBFA5]/20 rounded-[28px] p-6 sm:p-8 md:p-10 shadow-[0_24px_56px_rgba(80,9,8,0.10)]">
        
        <div className="flex flex-col items-center text-center mb-10">
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.2, duration: 0.5 }}>
            <MainLogo className="w-14 h-14" showText={true} textClassName="text-xl font-bold" />
          </motion.div>
          <h1 className="font-playfair text-4xl font-medium text-[#0E0605] dark:text-[#FCF3E6] mt-6">Create account</h1>
          <p className="text-[#5C5B5A] dark:text-[#D8C7B4] mt-2 text-sm">Join the curated ecosystem</p>
        </div>

        {(error || formError) && (
          <div className="mb-6 p-4 bg-red-50/50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 text-red-600 dark:text-red-400 text-sm rounded-[20px] text-center">
            {error || formError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-2">
          <FloatingInput 
            label="Full Name" 
            type="text" 
            id="name" 
            value={formData.name} 
            onChange={handleChange} 
            required 
          />

          <FloatingInput 
            label="Email Address" 
            type="email" 
            id="email" 
            value={formData.email} 
            onChange={handleChange} 
            required 
          />
          
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="w-full sm:w-1/3">
              <label className="mb-1 block px-1 text-[10px] font-bold uppercase tracking-widest text-[#5C5B5A] dark:text-[#D8C7B4]">Country</label>
              <select 
                id="countryCode" 
                value={formData.countryCode} 
                onChange={handleCountryChange}
                className="w-full min-h-[52px] px-4 py-3.5 rounded-[16px] bg-[#FFF9EF] dark:bg-white/5 border border-[#AC8870]/35 dark:border-[#DDBFA5]/25 text-[#0E0605] dark:text-[#FCF3E6] transition-all duration-300 focus:outline-none focus:border-[#500908] focus:ring-2 focus:ring-[#500908]/20"
              >
                {COUNTRY_CURRENCY_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code} className="bg-[#FFF9EF] dark:bg-[#211713]">
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="w-full sm:w-2/3 sm:mt-[18px]">
              <FloatingInput 
                label="Mobile Number" 
                type="tel" 
                id="mobile" 
                value={formData.mobile} 
                onChange={handleChange} 
                required 
              />
            </div>
          </div>

          <div className="w-full">
            <label className="mb-1 block px-1 text-[10px] font-bold uppercase tracking-widest text-[#5C5B5A] dark:text-[#D8C7B4]">Store Currency (Auto from phone country)</label>
            <select 
              id="currency" 
              value={formData.currency} 
              onChange={handleChange}
              disabled
              className="w-full min-h-[52px] px-5 py-3 rounded-[16px] bg-[#F7EAD8] dark:bg-white/5 border border-[#AC8870]/30 dark:border-[#DDBFA5]/20 text-[#0E0605] dark:text-[#FCF3E6] transition-all duration-300 opacity-90 cursor-not-allowed"
            >
              {UNIQUE_CURRENCY_OPTIONS.map((opt) => (
                <option key={opt.currency} value={opt.currency} className="bg-[#FFF9EF] dark:bg-[#211713]">
                  {opt.currency} ({opt.symbol})
                </option>
              ))}
            </select>
          </div>

          <FloatingInput 
            label="Password (min. 8 characters)" 
            type="password" 
            id="password" 
            value={formData.password} 
            onChange={handleChange} 
            required 
          />

          <motion.button 
            whileHover={{ scale: 1.02, y: -2 }}
            whileTap={{ scale: 0.98 }}
            type="submit" 
            disabled={loading}
            className="w-full mt-4 min-h-[56px] py-4 rounded-full bg-[#0E0605] text-[#FCF3E6] hover:bg-[#500908] font-bold tracking-wide shadow-[0_16px_32px_rgba(80,9,8,0.18)] transition-all duration-300 disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {loading ? 'Creating...' : 'Join NEXORA'}
          </motion.button>
        </form>

        <div className="mt-8 text-center">
          <p className="text-[#5C5B5A] dark:text-[#D8C7B4] text-sm">
            Already have an account?{' '}
            <Link to="/login" className="inline-flex min-h-[44px] items-center font-semibold text-[#500908] dark:text-[#DDBFA5] underline-offset-4 hover:underline transition-colors">
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </AuthLayout>
  );
};

export default Register;
