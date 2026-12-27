import React from 'react';
import { motion, useMotionValue, useSpring, useTransform, useReducedMotion } from 'framer-motion';
import { useTheme } from '@context/ThemeContext';
import { Sun, Moon } from 'lucide-react';

// Theme toggle for auth pages (light is the house theme; dark is opt-in)
const AuthThemeToggle = () => {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      className="absolute top-[max(1.25rem,env(safe-area-inset-top))] right-5 z-50 flex h-11 w-16 items-center justify-center overflow-hidden rounded-full border border-[#AC8870]/40 bg-[#FCF3E6]/90 p-1 shadow-[0_10px_28px_rgba(80,9,8,0.16)] backdrop-blur-xl dark:border-[#DDBFA5]/25 dark:bg-[#211713]/90"
    >
      <div className="relative flex h-full w-full items-center justify-between px-1.5">
        <Sun className={`h-4 w-4 transition-colors ${isDark ? 'text-[#AC8870]' : 'text-[#500908]'}`} />
        <Moon className={`h-4 w-4 transition-colors ${isDark ? 'text-[#DDBFA5]' : 'text-[#AC8870]'}`} />
        <motion.div
          initial={false}
          animate={{ x: isDark ? 28 : 0 }}
          transition={{ type: 'spring', stiffness: 400, damping: 25 }}
          className="absolute left-0 flex h-8 w-8 items-center justify-center rounded-full border border-[#AC8870]/30 bg-[#0E0605] shadow-sm dark:bg-[#FCF3E6]"
        >
          {isDark ? <Moon className="h-3.5 w-3.5 text-[#500908]" /> : <Sun className="h-3.5 w-3.5 text-[#FCF3E6]" />}
        </motion.div>
      </div>
    </button>
  );
};

const AuthLayout = ({ children }) => {
  const prefersReducedMotion = useReducedMotion();
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const springConfig = { damping: 50, stiffness: 400 };
  const smoothX = useSpring(mouseX, springConfig);
  const smoothY = useSpring(mouseY, springConfig);

  const handleMouseMove = (e) => {
    if (prefersReducedMotion) return;
    const { clientX, clientY } = e;
    const { innerWidth, innerHeight } = window;
    mouseX.set((clientX / innerWidth) * 2 - 1);
    mouseY.set((clientY / innerHeight) * 2 - 1);
  };

  const imgX = useTransform(smoothX, [-1, 1], [12, -12]);
  const imgY = useTransform(smoothY, [-1, 1], [12, -12]);
  const badgeX = useTransform(smoothX, [-1, 1], [-18, 18]);
  const badgeY = useTransform(smoothY, [-1, 1], [-18, 18]);

  return (
    <div
      className="relative flex min-h-dvh w-full flex-col overflow-x-clip bg-[#FCF3E6] text-[#0E0605] transition-colors duration-500 dark:bg-[#17100D] dark:text-[#FCF3E6] lg:grid lg:grid-cols-2"
      onMouseMove={handleMouseMove}
    >
      <AuthThemeToggle />

      {/* Deep clay editorial panel: top half on mobile, left column on desktop */}
      <section className="relative min-h-[38dvh] overflow-hidden bg-[#500908]" aria-hidden="true">
        <motion.div style={prefersReducedMotion ? undefined : { x: imgX, y: imgY }} className="absolute -inset-6">
          <img
            src="/assets/luxury/watches/omega_speedmaster.png"
            alt=""
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover opacity-70"
          />
        </motion.div>
        <div className="absolute inset-0 bg-gradient-to-t from-[#500908] via-[#500908]/45 to-transparent lg:bg-gradient-to-r lg:from-transparent lg:via-[#500908]/25 lg:to-[#500908]/70" />
        <img
          src="/assets/luxury/electronics/sony_xm6.png"
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute -left-8 top-10 hidden w-44 rotate-6 rounded-[28px] object-cover opacity-80 shadow-[0_24px_50px_rgba(14,6,5,0.35)] md:block lg:w-56"
        />
        <motion.div
          style={prefersReducedMotion ? undefined : { x: badgeX, y: badgeY }}
          className="absolute bottom-12 left-5 right-5 flex flex-wrap items-end justify-between gap-4 sm:left-8 sm:right-8 lg:bottom-14 lg:left-12 lg:right-12"
        >
          <div>
            <p className="font-playfair text-4xl font-medium tracking-wide text-[#FCF3E6] lg:text-5xl">NEXORA</p>
            <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.32em] text-[#DDBFA5]">Curated Collection</p>
          </div>
          <div className="hidden items-center gap-3 rounded-[20px] border border-[#FCF3E6]/25 bg-[#FCF3E6]/95 p-3.5 pr-5 shadow-[0_18px_40px_rgba(14,6,5,0.28)] md:flex">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0E0605]">
              <svg className="h-5 w-5 text-[#FCF3E6]" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
            </div>
            <div>
              <p className="text-xs font-medium text-[#5C5B5A]">Authenticity</p>
              <p className="text-sm font-bold text-[#0E0605]">100% Guaranteed</p>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Cream sheet overlapping the clay panel on mobile */}
      <main className="relative z-10 -mt-8 flex flex-1 items-start justify-center rounded-t-[28px] bg-[#FCF3E6] px-5 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-8 dark:bg-[#17100D] sm:px-8 lg:mt-0 lg:items-center lg:rounded-none lg:px-12 lg:py-16 xl:px-20">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-md"
        >
          {children}
        </motion.div>
      </main>
    </div>
  );
};

export default AuthLayout;
