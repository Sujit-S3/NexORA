import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@hooks/useAuth';
import MainLogo from '@components/common/MainLogo';
import FloatingInput from '@components/common/FloatingInput';
import AuthLayout from '@components/layout/AuthLayout';
import { motion } from 'framer-motion';

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isLoading: loading, error, clearError } = useAuth();
  
  useEffect(() => {
    if (error) clearError();
  }, [clearError, error]);
  
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [formError, setFormError] = useState('');

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.id]: e.target.value });
    if (formError) setFormError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.email || !formData.password) {
      setFormError('Please fill in all fields');
      return;
    }

    try {
      const result = await login({ email: formData.email, password: formData.password });
      if (result && result.success) {
        const fallbackPath = result.user?.role === 'admin' ? '/admin' : '/';
        const from = location.state?.from?.pathname || fallbackPath;
        navigate(from, { replace: true });
      } else {
        setFormError(result?.message || 'Invalid credentials');
      }
    } catch (err) {
      setFormError('An unexpected error occurred');
      console.error('Login failed', err);
    }
  };

  return (
    <AuthLayout>
      <div className="bg-[#FFF9EF] dark:bg-[#211713] border border-[#AC8870]/25 dark:border-[#DDBFA5]/20 rounded-[28px] p-6 sm:p-8 md:p-10 shadow-[0_24px_56px_rgba(80,9,8,0.10)]">
        
        <div className="flex flex-col items-center text-center mb-10">
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.2, duration: 0.5 }}>
            <MainLogo className="w-14 h-14" showText={true} textClassName="text-xl font-bold" />
          </motion.div>
          <h1 className="font-playfair text-4xl font-medium text-[#0E0605] dark:text-[#FCF3E6] mt-6">Welcome back</h1>
          <p className="text-[#5C5B5A] dark:text-[#D8C7B4] mt-2 text-sm">Sign in to your premium account</p>
        </div>

        {(error || formError) && (
          <div className="mb-6 p-4 bg-red-50/50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 text-red-600 dark:text-red-400 text-sm rounded-[20px] text-center">
            {error || formError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-2">
          <FloatingInput 
            label="Email Address" 
            type="email" 
            id="email" 
            value={formData.email} 
            onChange={handleChange} 
            required 
          />
          
          <FloatingInput 
            label="Password" 
            type="password" 
            id="password" 
            value={formData.password} 
            onChange={handleChange} 
            required 
          />

          <div className="flex justify-end mb-6 -mt-2">
            <Link to="/forgot-password" className="inline-flex min-h-[44px] items-center text-sm font-semibold text-[#500908] dark:text-[#DDBFA5] underline-offset-4 hover:underline transition-colors">
              Forgot password?
            </Link>
          </div>

          <motion.button 
            whileHover={{ scale: 1.02, y: -2 }}
            whileTap={{ scale: 0.98 }}
            type="submit" 
            disabled={loading}
            className="w-full min-h-[56px] py-4 rounded-full bg-[#0E0605] text-[#FCF3E6] hover:bg-[#500908] font-bold tracking-wide shadow-[0_16px_32px_rgba(80,9,8,0.18)] transition-all duration-300 disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {loading ? 'Authenticating...' : 'Sign In To NEXORA'}
          </motion.button>
        </form>

        <div className="mt-8 text-center">
          <p className="text-[#5C5B5A] dark:text-[#D8C7B4] text-sm">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="inline-flex min-h-[44px] items-center font-semibold text-[#500908] dark:text-[#DDBFA5] underline-offset-4 hover:underline transition-colors">
              Join NEXORA
            </Link>
          </p>
        </div>
      </div>
    </AuthLayout>
  );
};

export default Login;
