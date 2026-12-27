// NexORA V9 — Luxury Order Success & Ownership Hub

import { useState, useEffect } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Check, Package, Sparkles, Shield, Wrench, Star,
  MapPin, Clock, ChevronRight, MessageCircle, Heart
} from 'lucide-react';
import aiService from '@services/aiService';
import { orderService } from '@services/orderService';
import { formatPrice } from '../utils/formatPrice';
import { useCurrency } from '@hooks/useCurrency';
import { getLuxuryFallback } from '../utils/getLuxuryFallback';
import { productPhotos } from '../utils/productImages';

const TIMELINE = [
  { label: 'Order Confirmed',  icon: Check,    done: true },
  { label: 'Being Dispatched', icon: Package,  done: false },
  { label: 'Out for Delivery', icon: MapPin,   done: false },
];

export default function OrderSuccess() {
  useCurrency();
  const [searchParams] = useSearchParams();
  const orderId  = searchParams.get('orderId');
  const navigate = useNavigate();

  const [isDark, setIsDark] = useState(false);
  const [postPurchase, setPostPurchase] = useState(null);
  const [confirmedId, setConfirmedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('care');

  useEffect(() => {
    let active = true;
    if (!/^[a-f0-9]{24}$/i.test(orderId || '')) {navigate('/orders', { replace: true }); return;}
    orderService.getById(orderId).then(({ data }) => {
      if (!active) return;
      const order = data.data;
      if (order.status !== 'cancelled' && (order.paymentInfo.method === 'cod' || order.paymentInfo.status === 'paid')) {
        setConfirmedId(order._id);
      } else navigate('/orders/' + orderId, { replace: true });
    }).catch(() => { if (active) navigate('/orders/' + orderId, { replace: true }); });
    return () => { active = false; };
  }, [orderId, navigate]);

  useEffect(() => {
    const sync = () => setIsDark(document.documentElement.classList.contains('dark'));
    sync();
    const ob = new MutationObserver(sync);
    ob.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    // Fetch AI post-purchase package
    if (confirmedId && confirmedId === orderId) {
      aiService.getPostPurchase(orderId)
        .then(r => { if (r.data?.success) setPostPurchase(r.data.data); })
        .catch(() => setPostPurchase(null))
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }

    return () => { ob.disconnect(); };
  }, [orderId, confirmedId]);

  const BG   = isDark ? '#17100D' : '#FCF3E6';
  const SURF = isDark ? '#211713' : '#FFF9EF';
  const BORD = isDark ? 'rgba(221,191,165,0.18)' : 'rgba(172,136,112,0.28)';
  const TEXT = isDark ? '#FCF3E6' : '#0E0605';
  const SUB  = isDark ? '#D8C7B4' : '#5C5B5A';
  const ACC  = isDark ? '#DDBFA5' : '#500908';

  const hubTabs = [
    { id: 'care',     label: 'Care Guide',      icon: Heart },
    { id: 'warranty', label: 'Warranty',         icon: Shield },
    { id: 'service',  label: 'Service',          icon: Wrench },
    { id: 'track',    label: 'Track Order',      icon: MapPin },
    { id: 'concierge',label: 'Contact Concierge',icon: MessageCircle },
  ];

  if (!confirmedId || confirmedId !== orderId) return <p role="status" className="container-app pb-28 pt-36 text-[#5C5B5A] dark:text-[#D8C7B4]">Checking your order…</p>;
  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip pb-28 pt-28 font-jakarta lg:pb-20" style={{ background: BG, color: TEXT }}>
      {/* Pure CSS confetti burst — no external lib */}
      <style>{`
        @keyframes confettiFall {
          0%   { transform: translateY(-60px) rotate(0deg); opacity: 1; }
          100% { transform: translateY(110vh) rotate(720deg); opacity: 0; }
        }
        .confetti-piece {
          position: fixed; top: 0; width: 8px; height: 14px; border-radius: 2px;
          animation: confettiFall linear forwards; pointer-events: none; z-index: 999;
        }
        @keyframes orbSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
      {[...Array(30)].map((_, i) => (
        <div key={i} className="confetti-piece" style={{
          left: `${Math.random() * 100}%`,
          background: ['#500908','#AC8870','#DDBFA5','#0E0605','#EAD9C2'][i % 5],
          animationDuration: `${2 + Math.random() * 3}s`,
          animationDelay:    `${Math.random() * 2}s`,
          opacity: 0,
        }} />
      ))}

      <div className="absolute inset-0 z-0 pointer-events-none" style={{ background: `radial-gradient(circle at 50% 20%, ${isDark ? 'rgba(221,191,165,0.10)' : 'rgba(221,191,165,0.55)'} 0%, transparent 60%)` }} />

      <div className="container-app relative z-10 flex-1 flex flex-col items-center">

        {/* ── SUCCESS HEADER ──────────────────────────────────────────────── */}
        <motion.div initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8, ease: 'easeOut' }}
          className="text-center max-w-2xl mx-auto mb-16">

          {/* Animated Check */}
          <div className="w-28 h-28 mx-auto mb-10 relative flex items-center justify-center">
            <div className="absolute inset-0 rounded-full border border-[#AC8870]/50" style={{ animation: 'orbSpin 10s linear infinite' }} />
            <div className="absolute inset-2 rounded-full border border-[#DDBFA5]/70" style={{ animation: 'orbSpin 7s linear infinite reverse' }} />
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#0E0605] shadow-[0_18px_40px_rgba(80,9,8,0.22)]">
              <Check size={30} color="#FCF3E6" strokeWidth={3} />
            </div>
          </div>

          <p className="text-[9px] font-bold tracking-[0.32em] uppercase mb-5" style={{ color: ACC }}>Order Confirmed</p>
          <h1 className="font-playfair mb-5 text-4xl font-medium leading-tight lg:text-6xl">Thank you for your purchase.</h1>
          <p className="text-[14px] leading-relaxed max-w-md mx-auto mb-10" style={{ color: SUB }}>
            Your luxury order is being prepared with our complimentary signature packaging and will be dispatched shortly.
          </p>

          {/* Order Number */}
          <div className="mb-10 inline-flex max-w-full flex-col items-center gap-0 rounded-[24px] p-2 sm:flex-row" style={{ background: SURF, border: `1px solid ${BORD}` }}>
            <span className="px-5 py-2 text-[11px] font-medium" style={{ color: SUB }}>Order Reference</span>
            <span className="max-w-full break-all rounded-[16px] px-5 py-2 font-mono text-[12px] font-bold tracking-[0.14em]" style={{ background: isDark ? 'rgba(252,243,230,0.08)' : '#EAD9C2' }}>
              #{orderId || 'NXR-PENDING'}
            </span>
          </div>

          {/* Delivery Timeline */}
          <div className="mb-10 flex flex-wrap items-start justify-center gap-0">
            {TIMELINE.map((step, i) => (
              <div key={i} className="flex items-center">
                <div className="flex flex-col items-center">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-full border-2 ${step.done ? 'border-[#500908] bg-[#EAD9C2] dark:border-[#DDBFA5] dark:bg-white/10' : 'border-[#AC8870]/50 bg-transparent'}`}>
                    <step.icon size={14} style={{ color: step.done ? ACC : SUB }} />
                  </div>
                  <p className="text-[9px] uppercase tracking-widest mt-1.5 w-20 text-center" style={{ color: step.done ? ACC : SUB }}>{step.label}</p>
                </div>
                {i < TIMELINE.length - 1 && (
                  <div className="mx-1 mb-5 h-px w-10 sm:w-16" style={{ background: isDark ? 'rgba(221,191,165,0.3)' : '#DDBFA5' }} />
                )}
              </div>
            ))}
          </div>

          {postPurchase?.estimatedDelivery && (
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full mb-10" style={{ background: isDark ? 'rgba(252,243,230,0.06)' : '#F7EAD8', border: `1px solid ${BORD}` }}>
              <Clock size={12} style={{ color: ACC }} />
              <span className="text-[11px]" style={{ color: TEXT }}>
                Estimated Delivery: <strong>{postPurchase.estimatedDelivery}</strong>
              </span>
            </div>
          )}

          {/* V13: Post-purchase Concierge CTA */}
          <div className="relative mx-auto mb-10 w-full max-w-xl overflow-hidden rounded-[28px] p-6 sm:p-8" style={{ background: '#500908', border: '1px solid rgba(221,191,165,0.25)' }}>
            <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse at center, rgba(221,191,165,0.22) 0%, transparent 70%)' }} />
            <div className="relative z-10 flex flex-col items-center text-center">
              <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-full border border-[#DDBFA5]/40 bg-[#FCF3E6]/10">
                <Sparkles size={14} className="text-[#DDBFA5]" />
              </div>
              <h3 className="font-playfair mb-2 text-2xl font-medium text-[#FCF3E6]">Have a question about your order?</h3>
              <p className="mb-5 text-[13px] leading-relaxed text-[#EAD9C2]">
                Ask our AI Concierge about expected delivery dates, care instructions, or warranty details for your new purchase.
              </p>
              <button
                onClick={() => {
                  sessionStorage.setItem('nexora_concierge_prompt', `I just placed order #${orderId || 'PENDING'}. Can you tell me when it will arrive and how I should care for it?`);
                  navigate('/concierge');
                }}
                className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full py-3 text-[10px] font-bold uppercase tracking-widest transition-colors hover:bg-[#FCF3E6] hover:text-[#500908]"
                style={{ border: '1px solid rgba(221,191,165,0.55)', color: '#FCF3E6', background: 'transparent' }}
              >
                <MessageCircle size={12} />
                Ask Concierge
              </button>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col justify-center gap-3 sm:flex-row">
            <button onClick={() => navigate('/orders')} className="min-h-[52px] px-7 py-3.5 text-[10px] font-bold uppercase tracking-widest transition-colors hover:bg-[#500908]" style={{ background: '#0E0605', color: '#FCF3E6', borderRadius: 999 }}>
              Track Order
            </button>
            <button onClick={() => navigate('/products')} className="min-h-[52px] px-7 py-3.5 text-[10px] font-bold uppercase tracking-widest transition-colors" style={{ background: 'transparent', border: `1px solid ${BORD}`, color: TEXT, borderRadius: 999 }}>
              Continue Shopping
            </button>
          </div>
        </motion.div>

        {/* ── LUXURY OWNERSHIP HUB ────────────────────────────────────────── */}
        <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6, duration: 0.8 }}
          className="mx-auto mb-20 w-full max-w-3xl overflow-hidden rounded-[28px]" style={{ border: `1px solid ${BORD}`, background: SURF, boxShadow: isDark ? '0 18px 44px rgba(0,0,0,0.28)' : '0 18px 44px rgba(80,9,8,0.07)' }}>

          {/* Hub Header */}
          <div className="flex items-center gap-3 border-b px-6 py-6 sm:px-8" style={{ borderColor: BORD, background: isDark ? 'rgba(252,243,230,0.04)' : '#F7EAD8' }}>
            <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: isDark ? 'rgba(221,191,165,0.16)' : '#EAD9C2' }}>
              <Sparkles size={14} style={{ color: ACC }} />
            </div>
            <div>
              <h2 className="font-playfair text-2xl font-medium">Luxury Ownership Hub</h2>
              <p className="text-[10px] uppercase tracking-widest mt-0.5" style={{ color: SUB }}>Everything you need for your new purchase</p>
            </div>
          </div>

          {/* Tab Nav */}
          <div className="flex border-b overflow-x-auto" style={{ borderColor: BORD }}>
            {hubTabs.map(tab => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                className={`flex min-h-[52px] items-center gap-1.5 whitespace-nowrap border-b-2 px-5 py-3.5 text-[10px] font-bold uppercase tracking-widest transition-colors ${
                  activeTab === tab.id ? 'border-[#500908] text-[#500908] dark:border-[#DDBFA5] dark:text-[#DDBFA5]' : 'border-transparent text-[#5C5B5A] hover:text-[#0E0605] dark:text-[#D8C7B4] dark:hover:text-[#FCF3E6]'
                }`}>
                <tab.icon size={12} /> {tab.label}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="p-6 sm:p-8">
            <AnimatePresence mode="wait">
              {activeTab === 'care' && (
                <motion.div key="care" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <h3 className="font-playfair mb-4 text-2xl font-medium">Care Instructions</h3>
                  {loading ? (
                    <div className="h-20 rounded-[20px] animate-pulse" style={{ background: isDark ? 'rgba(252,243,230,0.08)' : '#EAD9C2' }} />
                  ) : (
                    <p className="text-[14px] leading-relaxed" style={{ color: SUB }}>
                      {postPurchase?.careText || 'Store your item in a cool, dry place away from direct sunlight and humidity.'}
                    </p>
                  )}
                  <div className="mt-6 grid grid-cols-1 gap-3 min-[420px]:grid-cols-3 sm:gap-4">
                    {[{ label: 'Avoid Humidity', icon: '💧' }, { label: 'Keep Cool', icon: '❄️' }, { label: 'Store Properly', icon: '📦' }].map(tip => (
                      <div key={tip.label} className="tile-cream rounded-[20px] p-4 text-center dark:bg-white/5" style={{ border: `1px solid ${BORD}` }}>
                        <div className="text-2xl mb-2">{tip.icon}</div>
                        <p className="text-[10px] uppercase tracking-widest" style={{ color: SUB }}>{tip.label}</p>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
              {activeTab === 'warranty' && (
                <motion.div key="warranty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <h3 className="font-playfair mb-4 text-2xl font-medium">Warranty & Authenticity</h3>
                  <div className="space-y-4">
                    <div className="flex items-start gap-4 rounded-[24px] p-5" style={{ border: `1px solid ${BORD}` }}>
                      <Shield size={20} style={{ color: ACC }} />
                      <div>
                        <p className="font-semibold text-[13px] mb-1">NexORA Authenticity Guarantee</p>
                        <p className="text-[12px]" style={{ color: SUB }}>All products are 100% authentic and verified. Your certificate of authenticity will be included in your package.</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-4 rounded-[24px] p-5" style={{ border: `1px solid ${BORD}` }}>
                      <Check size={20} style={{ color: ACC }} />
                      <div>
                        <p className="font-semibold text-[13px] mb-1">12-Month Manufacturer Warranty</p>
                        <p className="text-[12px]" style={{ color: SUB }}>Covers manufacturing defects. Register your product within 30 days of purchase to activate.</p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
              {activeTab === 'service' && (
                <motion.div key="service" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <h3 className="font-playfair mb-4 text-2xl font-medium">Service Schedule</h3>
                  <div className="space-y-3">
                    {[
                      { period: '30 Days', action: 'Initial wear assessment & adjustment' },
                      { period: '6 Months', action: 'Complimentary cleaning & polish' },
                      { period: '12 Months', action: 'Full manufacturer service check' },
                      { period: '3–5 Years', action: 'Professional overhaul (brand recommended)' },
                    ].map(item => (
                      <div key={item.period} className="flex flex-wrap items-center gap-3 rounded-[20px] p-4 sm:gap-4" style={{ border: `1px solid ${BORD}` }}>
                        <span className="text-[10px] font-bold uppercase tracking-widest w-20 shrink-0" style={{ color: ACC }}>{item.period}</span>
                        <span className="text-[12px]" style={{ color: SUB }}>{item.action}</span>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
              {activeTab === 'track' && (
                <motion.div key="track" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <h3 className="font-playfair mb-4 text-2xl font-medium">Order Tracking</h3>
                  <p className="text-[14px] mb-6" style={{ color: SUB }}>
                    Your order <strong style={{ color: TEXT }}>#{orderId || 'pending'}</strong> is confirmed and being prepared for dispatch.
                  </p>
                  <button onClick={() => navigate('/orders')} className="inline-flex min-h-[52px] items-center gap-2 px-6 py-3 text-[11px] font-bold uppercase tracking-widest transition-colors hover:bg-[#500908]" style={{ background: '#0E0605', color: '#FCF3E6', borderRadius: 999 }}>
                    View Full Tracking <ChevronRight size={14} />
                  </button>
                </motion.div>
              )}
              {activeTab === 'concierge' && (
                <motion.div key="concierge" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <h3 className="font-playfair mb-4 text-2xl font-medium">Your Personal Concierge</h3>
                  <p className="text-[14px] mb-6" style={{ color: SUB }}>
                    Have questions about your order, care, or styling? Your personal concierge is available.
                  </p>
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <Link to="/concierge" className="inline-flex min-h-[52px] items-center gap-2 px-6 py-3 text-[11px] font-bold uppercase tracking-widest transition-colors hover:bg-[#500908]" style={{ background: '#0E0605', color: '#FCF3E6', borderRadius: 999 }}>
                      <Sparkles size={13} /> Open Concierge
                    </Link>
                    <Link to="/contact" className="inline-flex min-h-[52px] items-center gap-2 px-6 py-3 text-[11px] font-bold uppercase tracking-widest transition-colors" style={{ background: 'transparent', border: `1px solid ${BORD}`, color: TEXT, borderRadius: 999 }}>
                      Contact Support
                    </Link>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>

        {/* ── CONCIERGE RECOMMENDATIONS ────────────────────────────────────── */}
        {!loading && postPurchase?.recommendations?.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.0, duration: 0.8 }}
            className="w-full max-w-5xl mx-auto border-t pt-16" style={{ borderColor: BORD }}>

            <div className="flex flex-col md:flex-row justify-between items-end mb-10 gap-4">
              <div>
                <div className="mb-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[8px] font-bold uppercase tracking-[0.22em]"
                  style={{ background: isDark ? 'rgba(221,191,165,0.14)' : '#EAD9C2', color: ACC, border: `1px solid ${BORD}` }}>
                  <Sparkles size={9} /> Your Concierge Recommends
                </div>
                <h2 className="font-playfair text-4xl font-medium">Complete Your Collection</h2>
              </div>
              <p className="max-w-xs text-[12px] md:text-right" style={{ color: SUB }}>
                Pieces selected to complement your recent purchase.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 lg:grid-cols-4 lg:gap-5">
              {postPurchase.recommendations.map(r => (
                <Link key={r._id} to={`/product/${r.slug}`}
                  className="group flex min-h-[44px] flex-col overflow-hidden rounded-[24px] transition-transform hover:-translate-y-1.5"
                  style={{ background: SURF, border: `1px solid ${BORD}` }}>
                  <div className="flex h-[220px] items-center justify-center p-6" style={{ background: isDark ? '#2A1D17' : '#EAD9C2' }}>
                    <img loading="lazy" decoding="async" src={productPhotos(r)[0]?.url || getLuxuryFallback()} alt={r.name}
                      className="w-full h-full object-contain mix-blend-multiply dark:mix-blend-lighten group-hover:scale-105 transition-transform duration-500"
                      onError={e => { e.currentTarget.src = getLuxuryFallback(r.category?.name); }} />
                  </div>
                  <div className="p-5">
                    <p className="text-[8px] font-bold tracking-[0.2em] uppercase mb-1" style={{ color: SUB }}>{r.brand}</p>
                    <h3 className="font-playfair mb-1 truncate text-[17px] font-medium transition-colors group-hover:text-[#500908] dark:group-hover:text-[#DDBFA5]">{r.name}</h3>
                    {r.reasonBadge && (
                      <p className="text-[9px] mb-2" style={{ color: ACC }}>{r.reasonBadge}</p>
                    )}
                    <div className="flex items-center justify-between">
                      <span className="text-[13px] font-medium">{formatPrice(r.discountPrice || r.price)}</span>
                      <div className="flex items-center gap-1 text-[10px]" style={{ color: SUB }}>
                        <Star size={11} className="fill-[#AC8870] text-[#AC8870]" />
                        {r.ratings?.average?.toFixed(1) || '5.0'}
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </motion.div>
        )}
      </div>

      <style>{`@keyframes orbSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
