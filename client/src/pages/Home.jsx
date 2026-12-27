// NexORA V7 — Luxury Commerce Homepage (AI Personalized)

import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, MotionConfig, useReducedMotion, useScroll, useTransform, useSpring, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Star, Heart, Package, ShieldCheck, Headphones, Gift, ArrowRight, Sparkles } from 'lucide-react';
import MainLogo from '../components/common/MainLogo';
import api from '../services/api';

import { formatPrice } from '../utils/formatPrice';
import { useCurrency } from '@hooks/useCurrency';
import { getSessionId } from '../hooks/usePreferenceTracking';
import { getLuxuryFallback } from '../utils/getLuxuryFallback';
import { productPhotos } from '../utils/productImages';
import { useWishlist } from '@context/WishlistContext';

const TILES = ['tile-sand', 'tile-clay', 'tile-tan', 'tile-blue', 'tile-rose', 'tile-cream'];

/* ─── STATIC DATA ─────────────────────────────────────────── */
const CATEGORIES = [
  { id: 'fashion',      name: 'Fashion',      img: '/assets/luxury/fashion/gucci_jacket.png' },
  { id: 'watches',      name: 'Watches',      img: '/assets/luxury/watches/rolex_daytona.png' },
  { id: 'electronics',  name: 'Electronics',  img: '/assets/luxury/electronics/macbook_pro.png' },
  { id: 'accessories',  name: 'Accessories',  img: '/assets/luxury/bags/light_bag_1.png' },
  { id: 'lifestyle',    name: 'Lifestyle',    img: '/assets/luxury/lifestyle/luxury_interior.png' },
  { id: 'luxury-gifts', name: 'Luxury Gifts', img: '/assets/luxury/lifestyle/executive_office.png' },
];

const BENEFITS = [
  { Icon: Package,    title: 'Free Shipping',    desc: 'Worldwide' },
  { Icon: ShieldCheck, title: 'Secure Payment',  desc: '100% Safe' },
  { Icon: Headphones, title: 'Premium Support',  desc: '24/7 Concierge' },
  { Icon: Gift,       title: 'Luxury Packaging', desc: 'Signature Experience' },
];

const TESTIMONIALS = [
  { name: 'James Anderson',   rating: 5, text: '"NexORA is more than a store. It\'s a luxury experience curated for those who expect the finest."' },
  { name: 'Priya Malhotra',   rating: 5, text: '"The AI Concierge helped me find the perfect anniversary gift. Impeccable service and delivery."' },
  { name: 'Alexander Reeves', rating: 5, text: '"An extraordinary platform. Nothing compares to the NexORA curation and presentation."' },
];

/* ─── ORBS ─────────────────────────────────────────────────── */
const NOrb = ({ size = 100, isDark }) => (
  <div className="relative flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
    <div className="absolute inset-0 rounded-full" style={{ background: 'radial-gradient(circle, rgba(221,191,165,0.45) 0%, transparent 70%)', animation: 'warmPulse 3s ease-in-out infinite' }} />
    <div className="absolute rounded-full border border-[#DDBFA5]/50" style={{ inset: -8, animation: 'orbSpin 8s linear infinite' }} />
    <div className="absolute rounded-full border-[0.5px] border-[#DDBFA5]/25" style={{ inset: -18, animation: 'orbSpin 14s linear infinite reverse' }} />
    <div
      className="relative rounded-full flex items-center justify-center"
      style={{
        width: size * 0.72, height: size * 0.72,
        background: isDark 
          ? 'linear-gradient(145deg, rgba(172,136,112,0.25) 0%, rgba(14,6,5,0.95) 100%)'
          : 'linear-gradient(145deg, #500908 0%, #0E0605 100%)',
        border: '1.5px solid rgba(221,191,165,0.65)',
        backdropFilter: 'blur(14px)',
        boxShadow: '0 14px 34px rgba(80,9,8,0.28)',
      }}
    >
      <MainLogo className="w-1/2 h-1/2 relative z-10" showText={false} forceDarkMode={!isDark} />
    </div>
  </div>
);

/* ─── DYNAMIC ROW COMPONENTS ───────────────────────────────── */
const DynamicProductRow = ({ title, products, isDark, TEXT, SUB }) => {
  useCurrency();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const [carIdx, setCarIdx] = useState(0);

  if (!products || products.length === 0) return null;

  return (
    <section className="py-8 md:py-12">
      <div className="container-app">
        <div className="flex items-end justify-between gap-4 mb-6 md:mb-8">
          <h2 className="font-playfair font-medium leading-tight" style={{ fontSize: 'clamp(24px,3vw,36px)', color: TEXT }}>{title}</h2>
          <div className="flex items-center gap-2 shrink-0">
            <Link to="/products" className="inline-flex items-center min-h-[44px] px-2 text-[13px] font-semibold hover:underline" style={{ color: isDark ? '#DDBFA5' : '#500908' }}>
              View all &gt;
            </Link>
            <button
              onClick={() => setCarIdx(i => Math.max(0, i - 1))}
              aria-label={`Previous ${title}`}
              className="hidden sm:flex w-11 h-11 rounded-full items-center justify-center transition-colors hover:bg-[#EAD9C2] dark:hover:bg-[#2A1D17]"
              style={{ background: isDark ? '#211713' : '#FFF9EF', color: TEXT }}
            >
              <ChevronLeft size={17} />
            </button>
            <button
              onClick={() => setCarIdx(i => Math.min(Math.max(0, products.length - 5), i + 1))}
              aria-label={`Next ${title}`}
              className="hidden sm:flex w-11 h-11 rounded-full items-center justify-center transition-colors hover:bg-[#EAD9C2] dark:hover:bg-[#2A1D17]"
              style={{ background: isDark ? '#211713' : '#FFF9EF', color: TEXT }}
            >
              <ChevronRight size={17} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-4 gap-y-8 md:gap-x-6">
          {products.slice(carIdx, carIdx + 5).map((p, i) => (
            <div key={p?._id || i} className="group relative flex flex-col min-w-0">
              <div className={`relative aspect-[4/5] rounded-[24px] md:rounded-[28px] overflow-hidden ${isDark ? 'bg-[#2A1D17]' : TILES[(carIdx + i) % TILES.length]}`}>
                {p?.matchScore > 50 && (
                  <span className="absolute top-3 left-3 z-10 px-2.5 py-1 rounded-full bg-[#FCF3E6]/90 text-[#500908] text-[9px] uppercase tracking-widest font-bold">
                    {p.matchScore}% Match
                  </span>
                )}
                <button
                  onClick={() => toggleWishlist(p)}
                  aria-label={isInWishlist(p._id) ? 'Remove from wishlist' : 'Add to wishlist'}
                  aria-pressed={isInWishlist(p._id)}
                  className="absolute top-3 right-3 z-10 w-11 h-11 rounded-full bg-white flex items-center justify-center shadow-sm transition-transform hover:scale-105 active:scale-95"
                >
                  <Heart size={17} className="text-[#500908]" fill={isInWishlist(p._id) ? '#500908' : 'none'} />
                </button>
                <Link to={p ? `/product/${p.slug}` : '#'} className="absolute inset-0 flex items-center justify-center p-5" aria-label={p.name}>
                  <img loading="lazy" decoding="async"
                    src={productPhotos(p)[0]?.url || getLuxuryFallback()} alt={p.name}
                    className="max-w-full max-h-full object-contain transition-transform duration-700 group-hover:scale-105"
                    style={{ mixBlendMode: isDark ? 'normal' : 'multiply' }}
                    onError={(e) => {
                      const cat = p?.category?.name || p?.category || 'default';
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = getLuxuryFallback(cat);
                    }} />
                </Link>
              </div>
              <Link to={p ? `/product/${p.slug}` : '#'} className="pt-3 px-1 min-w-0">
                <h4 className="font-playfair font-medium truncate text-[15px] md:text-base" style={{ color: TEXT }}>{p.name}</h4>
                <p className="text-[10px] font-bold tracking-widest uppercase mt-0.5" style={{ color: SUB }}>{p.brand}</p>
                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold" style={{ color: TEXT }}>{formatPrice(p.discountPrice || p.price)}</span>
                  <span className="flex items-center gap-1 text-[11px]" style={{ color: SUB }}><Star size={11} className="text-[#AC8870] fill-[#AC8870]" /> {p.ratings?.average || 5.0}</span>
                </div>
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

const HERO_WATCHES = [
  '/assets/luxury/watches/rolex.png',
  '/assets/luxury/watches/ap.png',
  '/assets/luxury/watches/patek.png',
];
const HERO_BAGS_LIGHT = [
  '/assets/luxury/bags/hermes.png',
  '/assets/luxury/bags/chanel.png',
  '/assets/luxury/bags/dior.png',
];

/* ═══════════════════════════════════════════════════════════════
   HOME
═══════════════════════════════════════════════════════════════ */
export default function Home() {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const [isDark, setIsDark]       = useState(false);
  const [tIdx, setTIdx]           = useState(0);
  const [heroIdx, setHeroIdx]     = useState(0);
  const [heroPrev, setHeroPrev]   = useState(null);
  const [, setHeroFading] = useState(false);
  const containerRef = useRef(null);

  const [recs, setRecs] = useState({
    recommendedForYou: [],
    continueExploring: [],
    executivePicks: [],
    trendingLuxury: [],
    newArrivals: [],
    luxuryGifts: []
  });

  useEffect(() => {
    const isPreview = new URLSearchParams(window.location.search).get('preview') === '1';
    if (!isPreview && localStorage.getItem('nexora_intro_seen') !== 'true') {
      navigate('/get-started', { replace: true });
    }
  }, [navigate]);

  useEffect(() => {
    const sync = () => setIsDark(document.documentElement.classList.contains('dark'));
    sync();
    const ob = new MutationObserver(sync);
    ob.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => ob.disconnect();
  }, []);

  // Hero image cross-fade — rotates every 4s
  useEffect(() => {
    const pool = isDark ? HERO_WATCHES : HERO_BAGS_LIGHT;
    const t = setInterval(() => {
      setHeroPrev(heroIdx);
      setHeroFading(true);
      setTimeout(() => {
        setHeroIdx(i => (i + 1) % pool.length);
        setHeroFading(false);
        setHeroPrev(null);
      }, 700);
    }, 4000);
    return () => clearInterval(t);
   
  }, [isDark, heroIdx]);

  // Reset index when theme changes
  useEffect(() => {
    setHeroIdx(0);
    setHeroPrev(null);
    setHeroFading(false);
  }, [isDark]);


  useEffect(() => {
    const t = setInterval(() => setTIdx(i => (i + 1) % TESTIMONIALS.length), 5500);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const fetchRecommendations = async () => {
      try {
        const res = await api.get('/preferences/homepage', {
          headers: { 'x-session-id': getSessionId() }
        });
        if (res.data.success) {
          setRecs(res.data.data);
        }
      } catch (err) {
        console.error("Failed to fetch personalized homepage", err);
      }
    };
    fetchRecommendations();
  }, []);

  const { scrollYProgress } = useScroll({ target: containerRef });
  const smoothY = useSpring(scrollYProgress, { stiffness: 60, damping: 22 });
  const productY = useTransform(smoothY, [0, 0.25], [0, -70]);

  const BG   = isDark ? '#17100D' : 'transparent';
  const TEXT = isDark ? '#FCF3E6' : '#0E0605';
  const SUB  = isDark ? '#C9B096' : '#5C5B5A';

  return (
    <MotionConfig reducedMotion="user">
    <div ref={containerRef} className="overflow-x-clip font-jakarta" style={{ background: BG, color: TEXT }}>

      {/* Global keyframes */}
      <style>{`
        @keyframes orbSpin   { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes warmPulse { 0%,100% { opacity:.3; transform:scale(1); } 50% { opacity:.6; transform:scale(1.06); } }
        @keyframes floatUD   { 0%,100% { transform:translateY(0); } 50% { transform:translateY(-18px); } }
        @keyframes heroGlow  { 0%,100% { opacity:0.35; transform:scale(1) translateX(-50%); } 50% { opacity:0.65; transform:scale(1.08) translateX(-50%); } }
        @keyframes shimmer1  { 0%,100% { opacity:0; transform:translate(-50%,-50%) scale(0); } 40%,60% { opacity:1; transform:translate(-50%,-50%) scale(1); } }
        @keyframes shimmer2  { 0%,100% { opacity:0; transform:translate(-50%,-50%) scale(0) rotate(45deg); } 45%,55% { opacity:0.8; transform:translate(-50%,-50%) scale(1) rotate(45deg); } }
        .float-hero { animation: floatUD 6s ease-in-out infinite; }
        /* Hero image cross-fade */
        .hero-img-enter { animation: heroImgIn  0.7s cubic-bezier(0.16,1,0.3,1) forwards; }
        .hero-img-exit  { animation: heroImgOut 0.7s cubic-bezier(0.16,1,0.3,1) forwards; }
        @keyframes heroImgIn  { from { opacity:0; transform:scale(0.93) translateY(12px); } to { opacity:1; transform:scale(1) translateY(0); } }
        @keyframes heroImgOut { from { opacity:1; transform:scale(1); }                    to { opacity:0; transform:scale(1.05); } }
        .hero-glow { animation: heroGlow 4s ease-in-out infinite; }
        .hero-shimmer-1 { position:absolute; width:8px; height:8px; border-radius:50%; background:radial-gradient(circle,#fff 10%,transparent 70%); box-shadow:0 0 8px 3px rgba(255,255,255,0.9); animation:shimmer1 6s ease-in-out 0s infinite; }
        .hero-shimmer-2 { position:absolute; width:5px; height:5px; border-radius:50%; background:radial-gradient(circle,#DDBFA5 10%,transparent 70%); box-shadow:0 0 6px 2px rgba(221,191,165,0.9); animation:shimmer2 8s ease-in-out 2s infinite; }
        .hero-shimmer-3 { position:absolute; width:6px; height:6px; border-radius:50%; background:radial-gradient(circle,#fff 10%,transparent 70%); box-shadow:0 0 8px 3px rgba(255,255,255,0.8); animation:shimmer1 7s ease-in-out 4s infinite; }
      `}</style>

      {/* ══════════════════════════════
          1 · HERO — dark ink card, cream pill CTA, product cropped right
      ══════════════════════════════ */}
      <section className="container-app pt-24 md:pt-32 pb-6 md:pb-10">
        <div className="relative overflow-hidden rounded-[28px] bg-[#0E0605] text-[#FCF3E6] grid lg:grid-cols-2">
          {/* warm ambient */}
          <div className="absolute inset-0 pointer-events-none" style={{
            background: 'radial-gradient(ellipse 60% 70% at 82% 45%, rgba(172,136,112,0.35) 0%, transparent 70%), radial-gradient(ellipse 45% 55% at 8% 90%, rgba(80,9,8,0.55) 0%, transparent 70%)',
          }} />

          {/* LEFT — Copy */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex flex-col justify-center gap-5 p-7 sm:p-10 lg:p-14 xl:p-16"
          >
            <p className="text-[11px] font-bold tracking-[0.3em] uppercase text-[#DDBFA5]">
              Curated Luxury
            </p>
            <h1
              className="font-playfair leading-[1.05] tracking-tight text-[#FCF3E6]"
              style={{ fontSize: 'clamp(38px,5vw,72px)', fontWeight: 500 }}
            >
              Curated Luxury.<br />
              Powered by<br />
              Intelligence.
            </h1>
            <p className="text-[15px] leading-[1.7] max-w-[420px] text-[#FCF3E6]/75">
              Discover, compare, and acquire extraordinary luxury — guided by an AI that knows your taste.
            </p>
            <div className="flex items-center gap-3 mt-2 flex-wrap">
              <button
                onClick={() => navigate('/products')}
                className="inline-flex items-center justify-center min-h-[52px] px-8 rounded-full bg-[#FCF3E6] text-[#0E0605] text-sm font-semibold transition-all duration-300 hover:bg-[#DDBFA5] active:scale-[0.98]"
              >
                Shop Collection
              </button>
              <button
                onClick={() => navigate('/concierge')}
                className="inline-flex items-center justify-center gap-2 min-h-[52px] px-7 rounded-full border border-[#DDBFA5]/50 text-[#FCF3E6] text-sm font-semibold transition-colors duration-300 hover:bg-[#FCF3E6]/10 active:scale-[0.98]"
              >
                <Sparkles size={15} className="text-[#DDBFA5]" />
                Ask AI Concierge
              </button>
            </div>
            <div className="flex items-center gap-3 mt-3">
              <span className="w-1.5 h-1.5 rounded-full bg-[#DDBFA5] animate-pulse shrink-0" />
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#DDBFA5]/80">
                AI-powered · Verified inventory · Real-time availability
              </p>
            </div>
          </motion.div>

          {/* RIGHT — Product image cropped to the card edge */}
          <div className="relative min-h-[300px] sm:min-h-[380px] lg:min-h-[580px]">
            <div className="absolute rounded-full border border-[#DDBFA5]/30 pointer-events-none" style={{
              width: '78%', aspectRatio: '1', top: '50%', left: '54%', transform: 'translate(-50%,-50%)',
            }} />
            <div className="absolute rounded-full pointer-events-none" style={{
              width: '62%', aspectRatio: '1', top: '50%', left: '54%', transform: 'translate(-50%,-50%)',
              background: 'radial-gradient(circle, rgba(221,191,165,0.28) 0%, transparent 70%)',
            }} />
            <motion.div style={{ y: reduceMotion ? 0 : productY }} className="absolute inset-0">
              {heroPrev !== null && (
                <img
                  key={`prev-${heroPrev}`}
                  src={(isDark ? HERO_WATCHES : HERO_BAGS_LIGHT)[heroPrev]}
                  alt=""
                  className="absolute inset-0 w-full h-full object-cover object-[70%_center] hero-img-exit"
                  onError={(e) => { e.currentTarget.style.display = 'none'; }}
                />
              )}
              <img
                key={`curr-${heroIdx}-${isDark}`}
                loading="eager"
                decoding="async"
                src={(isDark ? HERO_WATCHES : HERO_BAGS_LIGHT)[heroIdx]}
                alt={isDark ? 'Luxury Watch Dark' : 'Luxury Handbag Light'}
                className="absolute inset-0 w-full h-full object-cover object-[70%_center] hero-img-enter"
                onError={(e) => { e.currentTarget.style.display = 'none'; }}
              />
            </motion.div>

            {/* Concierge orb chip */}
            <button
              onClick={() => navigate('/concierge')}
              className="absolute z-10 left-5 bottom-5 lg:left-8 lg:bottom-8 flex items-center gap-3 rounded-full bg-[#FCF3E6]/10 backdrop-blur-md border border-[#DDBFA5]/30 pl-2 pr-5 py-2 text-left transition-colors hover:bg-[#FCF3E6]/20 min-h-[52px]"
            >
              <NOrb size={40} isDark />
              <span>
                <span className="block text-[10px] font-bold tracking-[0.22em] uppercase text-[#DDBFA5]">AI Concierge</span>
                <span className="block text-[11px] text-[#FCF3E6]/80">Your personal luxury shopping assistant</span>
              </span>
            </button>

            {/* Dot indicators */}
            <div className="absolute z-10 flex gap-1.5 items-center bottom-6 right-6" aria-hidden="true">
              {(isDark ? HERO_WATCHES : HERO_BAGS_LIGHT).map((_, i) => (
                <span key={i} style={{
                  width: i === heroIdx ? 18 : 5, height: 5, borderRadius: 999,
                  background: i === heroIdx ? '#FCF3E6' : 'rgba(221,191,165,0.4)',
                  transition: 'all 0.5s cubic-bezier(0.16,1,0.3,1)',
                }} />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════
          2 · DYNAMIC AI RECOMMENDATIONS
      ══════════════════════════════ */}
      <div className="py-8">
        <DynamicProductRow title="Recommended For You" products={recs.recommendedForYou} isDark={isDark} TEXT={TEXT} SUB={SUB} />
        <DynamicProductRow title="Continue Exploring" products={recs.continueExploring} isDark={isDark} TEXT={TEXT} SUB={SUB} />
        <DynamicProductRow title="Executive Picks" products={recs.executivePicks} isDark={isDark} TEXT={TEXT} SUB={SUB} />
        <DynamicProductRow title="Trending Luxury" products={recs.trendingLuxury} isDark={isDark} TEXT={TEXT} SUB={SUB} />
        <DynamicProductRow title="New Arrivals" products={recs.newArrivals} isDark={isDark} TEXT={TEXT} SUB={SUB} />
        <DynamicProductRow title="Luxury Gifts" products={recs.luxuryGifts} isDark={isDark} TEXT={TEXT} SUB={SUB} />
      </div>

      {/* ══════════════════════════════
          3 · SHOP BY CATEGORY
      ══════════════════════════════ */}
      <section className="py-12 md:py-20">
        <div className="container-app">
          <div className="flex items-end justify-between gap-4 mb-6 md:mb-8">
            <h2 className="font-playfair font-medium leading-tight" style={{ fontSize: 'clamp(24px,3vw,36px)', color: TEXT }}>Shop by Category</h2>
            <Link to="/products" className="inline-flex items-center min-h-[44px] px-2 text-[13px] font-semibold hover:underline shrink-0" style={{ color: isDark ? '#DDBFA5' : '#500908' }}>View all &gt;</Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 md:gap-5">
            {CATEGORIES.map(cat => (
              <Link
                key={cat.id}
                to={`/products?category=${cat.id}`}
                className="group relative overflow-hidden flex flex-col aspect-[4/5] lg:aspect-[3/4] rounded-[24px] tile-sand"
              >
                <img loading="lazy" decoding="async"
                  src={cat.img} alt={cat.name}
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                 onError={(e) => {
                   e.currentTarget.onerror = null;
                   e.currentTarget.src = getLuxuryFallback(cat.name);
                 }} />
                {/* Gradient overlay */}
                <div className="absolute inset-0 transition-opacity duration-500"
                  style={{ background: 'linear-gradient(to top, rgba(14,6,5,0.82) 0%, rgba(14,6,5,0.18) 55%, transparent 100%)' }} />
                {/* Text */}
                <div className="absolute bottom-0 left-0 right-0 p-5">
                  <h3 className="text-[#FCF3E6] font-playfair text-lg font-medium mb-1">{cat.name}</h3>
                  <span className="text-[12px] font-semibold flex items-center gap-1 text-[#DDBFA5]">
                    Explore Now <ArrowRight size={12} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════
          4 · AI CONCIERGE SECTION
      ══════════════════════════════ */}
      <section className="py-12 md:py-20">
        <div className="container-app">
          <div className="relative overflow-hidden flex flex-col md:flex-row items-center rounded-[28px] bg-[#0E0605]">
            {/* Ambient */}
            <div className="absolute pointer-events-none" style={{
              top: '-30%', left: '-5%', width: '55%', height: '160%',
              background: 'radial-gradient(ellipse, rgba(172,136,112,0.28) 0%, transparent 70%)',
            }} />

            {/* Left */}
            <div className="relative z-10 flex-1 p-8 sm:p-12 lg:p-16 w-full">
              <div
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full mb-7 text-[10px] font-bold tracking-[0.22em] uppercase bg-[#FCF3E6]/10 text-[#DDBFA5] border border-[#DDBFA5]/30"
              >
                <Sparkles size={10} /> NexORA Intelligence
              </div>
              <h2 className="font-playfair text-[#FCF3E6] mb-4 leading-[1.15]"
                style={{ fontSize: 'clamp(28px, 3.5vw, 44px)', fontWeight: 500 }}>
                AI Concierge
              </h2>
              <p className="text-[15px] leading-relaxed mb-9 text-[#FCF3E6]/75" style={{ maxWidth: 400 }}>
                Discover, compare and find the perfect luxury items with the power of AI.
              </p>
              <button
                onClick={() => navigate('/concierge')}
                className="inline-flex items-center justify-center min-h-[52px] px-8 rounded-full bg-[#FCF3E6] text-[#0E0605] text-sm font-semibold transition-all duration-300 hover:bg-[#DDBFA5] active:scale-[0.98]"
              >
                Chat with AI Concierge
              </button>
            </div>

            {/* Right — Big Orb */}
            <div className="relative z-10 flex items-center justify-center p-10 md:p-16 shrink-0">
              <NOrb size={200} isDark />
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════
          5 · BENEFITS STRIP
      ══════════════════════════════ */}
      <section className="py-6 md:py-10">
        <div className="container-app">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-5">
            {BENEFITS.map(({ Icon, title, desc }, i) => (
              <div
                key={i}
                className={`flex flex-col items-center text-center rounded-[24px] px-5 py-8 md:py-10 ${isDark ? 'bg-[#211713]' : TILES[i % TILES.length]}`}
              >
                <span className="w-12 h-12 rounded-full bg-white/80 dark:bg-[#2A1D17] flex items-center justify-center mb-4">
                  <Icon size={22} strokeWidth={1.6} className="text-[#500908] dark:text-[#DDBFA5]" />
                </span>
                <h4 className="text-[11px] font-bold tracking-[0.16em] uppercase mb-1" style={{ color: TEXT }}>{title}</h4>
                <p className="text-[13px]" style={{ color: SUB }}>{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════
          6 · TESTIMONIALS
      ══════════════════════════════ */}
      <section className="py-14 md:py-24">
        <div className="container-app">
          <div className="text-center mb-10 md:mb-14">
            <p className="eyebrow mb-3">Testimonials</p>
            <h2 className="font-playfair font-medium" style={{ fontSize: 'clamp(26px,3.5vw,40px)', color: TEXT }}>Loved by our clients</h2>
          </div>

          <div className="relative max-w-4xl mx-auto">
            <AnimatePresence mode="wait">
              <motion.div
                key={tIdx}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -18 }}
                transition={{ duration: 0.55 }}
                className={`text-center px-6 py-12 md:p-20 rounded-[28px] ${isDark ? 'bg-[#211713]' : 'tile-cream'}`}
              >
                <div className="flex justify-center gap-1 mb-8">
                  {Array(5).fill(0).map((_, i) => <Star key={i} size={15} fill="#AC8870" style={{ color: '#AC8870' }} />)}
                </div>
                <p className="font-playfair font-medium leading-relaxed mb-10"
                  style={{ fontSize: 'clamp(17px, 2.2vw, 24px)', color: TEXT }}>
                  {TESTIMONIALS[tIdx].text}
                </p>
                <div className="flex items-center justify-center gap-3">
                  <div className="h-px w-8 bg-[#AC8870]" />
                  <p className="text-[11px] font-bold tracking-widest uppercase" style={{ color: isDark ? '#DDBFA5' : '#500908' }}>
                    {TESTIMONIALS[tIdx].name}
                  </p>
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Dots */}
            <div className="flex justify-center mt-4">
              {TESTIMONIALS.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setTIdx(i)}
                  aria-label={`Show testimonial ${i + 1}`}
                  aria-current={i === tIdx}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center"
                >
                  <span className="rounded-full transition-all duration-500" style={{ width: i === tIdx ? 24 : 7, height: 7, background: i === tIdx ? (isDark ? '#DDBFA5' : '#500908') : (isDark ? '#3A2A22' : '#DDBFA5') }} />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

    </div>
    </MotionConfig>
  );
}
