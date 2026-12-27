import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion, AnimatePresence } from 'framer-motion';
import { ArrowRight } from 'lucide-react';

/* NexORA onboarding — deep clay image top half, cream overlapping sheet.
   Self-contained (no get-started.css): cream #FCF3E6, ink #0E0605,
   clay #500908, tan #AC8870, sand #DDBFA5, warm grey #5C5B5A. */

function ParticleLayer({ disableParticles }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (disableParticles) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d', { alpha: true });
    let w = (canvas.width = canvas.offsetWidth);
    let h = (canvas.height = canvas.offsetHeight);
    let raf;

    const particles = Array.from({ length: 36 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 1.6 + 0.5,
      vy: -(Math.random() * 0.18 + 0.05),
      a: Math.random() * 0.35 + 0.08,
      da: (Math.random() - 0.5) * 0.003,
    }));

    const resize = () => {
      w = canvas.width = canvas.offsetWidth;
      h = canvas.height = canvas.offsetHeight;
    };
    window.addEventListener('resize', resize);

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      particles.forEach((p) => {
        p.a += p.da;
        if (p.a > 0.45 || p.a < 0.04) p.da *= -1;
        p.y += p.vy;
        if (p.y < -10) p.y = h + 10;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(221, 191, 165, ${p.a})`;
        ctx.fill();
      });
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [disableParticles]);

  if (disableParticles) return null;
  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />;
}

function BrandLoader() {
  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#FCF3E6]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      role="status"
      aria-label="Entering NexORA"
    >
      <div className="relative flex items-center justify-center">
        <motion.img
          src="/logo-nexora.png"
          alt="NexORA"
          className="h-24 w-24 object-contain"
          animate={{ y: [-4, 4, -4] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute h-32 w-32 rounded-full border border-[#AC8870]/30 border-t-[#500908]"
          animate={{ rotate: 360 }}
          transition={{ duration: 1.4, repeat: Infinity, ease: 'linear' }}
        />
      </div>
    </motion.div>
  );
}

export default function GetStarted() {
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const [isTransitioning, setIsTransitioning] = useState(false);

  useEffect(() => {
    const isPreview = new URLSearchParams(window.location.search).get('preview') === '1';
    if (!isPreview && localStorage.getItem('nexora_intro_seen') === 'true') {
      navigate('/', { replace: true });
    }
  }, [navigate]);

  const handleEnter = () => {
    if (isTransitioning) return;
    setIsTransitioning(true);
    localStorage.setItem('nexora_intro_seen', 'true');
    setTimeout(() => {
      navigate('/');
    }, prefersReducedMotion ? 150 : 1200);
  };

  return (
    <div className="flex min-h-dvh w-full flex-col overflow-x-clip bg-[#FCF3E6] text-[#0E0605] lg:grid lg:grid-cols-2">
      <AnimatePresence>{isTransitioning && !prefersReducedMotion && <BrandLoader />}</AnimatePresence>

      {/* Deep clay / red image top half (left column on desktop) */}
      <section className="relative min-h-[46dvh] overflow-hidden bg-[#500908] lg:min-h-dvh">
        <motion.img
          src="/assets/luxury/watches/omega_speedmaster.png"
          alt=""
          loading="lazy"
          decoding="async"
          initial={prefersReducedMotion ? false : { scale: 1.08, opacity: 0.6 }}
          animate={{ scale: 1, opacity: 0.75 }}
          transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#500908] via-[#500908]/40 to-[#500908]/10 lg:bg-gradient-to-r lg:from-[#500908]/10 lg:via-transparent lg:to-[#500908]/60" />
        <ParticleLayer disableParticles={prefersReducedMotion} />
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="absolute inset-x-0 bottom-12 flex flex-col items-center px-6 lg:bottom-16"
        >
          <img
            src="/logo-nexora.png"
            alt="NexORA Logo"
            loading="lazy"
            decoding="async"
            className="h-24 w-24 object-contain drop-shadow-[0_18px_36px_rgba(14,6,5,0.45)] sm:h-28 sm:w-28 lg:h-36 lg:w-36"
          />
        </motion.div>
      </section>

      {/* Cream overlapping sheet */}
      <main className="relative z-10 -mt-8 flex flex-1 flex-col items-center justify-center rounded-t-[28px] bg-[#FCF3E6] px-6 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-10 text-center sm:px-10 lg:mt-0 lg:rounded-none lg:px-16 lg:py-16 xl:px-24">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
          className="flex w-full max-w-md flex-col items-center"
        >
          <div className="mb-8 flex items-center gap-2" aria-hidden="true">
            <span className="h-2 w-7 rounded-full bg-[#500908]" />
            <span className="h-2 w-2 rounded-full bg-[#DDBFA5]" />
            <span className="h-2 w-2 rounded-full bg-[#DDBFA5]" />
          </div>

          <div className="mb-5 flex items-center gap-3 text-[#500908]">
            <span className="h-px w-8 bg-[#AC8870]/60" aria-hidden="true" />
            <span aria-hidden="true">◇</span>
            <span className="text-[11px] font-bold uppercase tracking-[0.32em]">CURATED FOR YOU</span>
            <span aria-hidden="true">◇</span>
            <span className="h-px w-8 bg-[#AC8870]/60" aria-hidden="true" />
          </div>

          <h1 className="font-playfair text-5xl font-medium leading-none tracking-wide text-[#0E0605] sm:text-6xl lg:text-7xl">
            NEXORA
          </h1>

          <p className="mt-6 max-w-sm text-[15px] leading-relaxed text-[#5C5B5A]">
            Step into a world of luxury. Discover, compare and own
            extraordinary products, curated just for you.
          </p>

          <motion.button
            type="button"
            onClick={handleEnter}
            whileHover={prefersReducedMotion ? undefined : { scale: 1.015 }}
            whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
            aria-label="Enter NexORA"
            className="mt-10 flex min-h-[56px] w-full items-center justify-center gap-3 rounded-full bg-[#0E0605] px-8 text-[13px] font-bold uppercase tracking-[0.22em] text-[#FCF3E6] shadow-[0_18px_38px_rgba(80,9,8,0.22)] transition-colors hover:bg-[#500908]"
          >
            GET STARTED
            <ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" />
          </motion.button>
        </motion.div>
      </main>
    </div>
  );
}
