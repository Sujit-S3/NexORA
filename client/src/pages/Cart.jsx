// NexORA V13 — Luxury Cart Experience

import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Trash2, ArrowRight, Plus, Minus, Heart, Sparkles, ShieldCheck, ShoppingCart, MessageSquare } from 'lucide-react';
import { useCart } from '@context/CartContext';
import { useWishlist } from '@context/WishlistContext';
import { discountService } from '@services/discountService';
import api from '@services/api';
import { getSessionId } from '../hooks/usePreferenceTracking';
import { Activity } from 'lucide-react';
import { getLuxuryFallback } from '../utils/getLuxuryFallback';
import { productPhotos } from '../utils/productImages';
import { formatPrice } from '../utils/formatPrice';
import { useCurrency } from '@hooks/useCurrency';
import { useTaxRate } from '@hooks/useTaxRate';
import '../styles/shop-pages.css';

export default function Cart() {
  useCurrency();
  const taxRate = useTaxRate();
  const { 
    items: cartItems = [], 
    removeItem: removeFromCart, 
    transferSavedItem,
    hydrating, error: cartError, fetchCart,
    updateItem: updateQuantity, 
    totalPrice: cartTotal = 0
  } = useCart();
  const { addToWishlist, syncWishlist } = useWishlist();
  const [transferError, setTransferError] = useState('');

  const navigate = useNavigate();

  // V13: Open concierge with cart context pre-loaded
  const openConciergeWithCart = useCallback(() => {
    const cartSummary = cartItems.map(i => `${i.name} (x${i.quantity})`).join(', ');
    sessionStorage.setItem('nexora_concierge_prompt',
      `I have ${cartItems.length} item(s) in my cart: ${cartSummary}. Total: ${formatPrice(cartTotal)}. Can you help me complete my purchase, find a discount, or suggest complementary pieces?`
    );
    navigate('/concierge');
  }, [cartItems, cartTotal, navigate]);

  const handleMoveToWishlist = async (item) => {
    setTransferError('');
    if (transferSavedItem) {
      const result = await transferSavedItem(item.cartItemId, 'wishlist');
      syncWishlist();
      if (!result.success) setTransferError(result.message);
      return;
    }
    const wishlistResult = await addToWishlist(item, item.size || '', item.color || '');
    if (!wishlistResult?.success) {
      setTransferError(wishlistResult?.message || 'Could not move this item to your wishlist. Your cart was not changed.');
      return;
    }

    const cartResult = await removeFromCart(
      item._id,
      item.size || '',
      item.color || '',
      item.cartItemId || '',
    );
    if (!cartResult?.success) {
      setTransferError('The item was saved to your wishlist but could not be removed from the cart. Please try again.');
    }
  };

  // Discount code
  const [discountCodeInput, setDiscountCodeInput] = useState('');
  const [appliedDiscountCode, setAppliedDiscountCode] = useState('');
  const [discountAmount, setDiscountAmount] = useState(0);
  const [discountError, setDiscountError] = useState('');
  const [discountLoading, setDiscountLoading] = useState(false);

  const handleApplyDiscount = async () => {
    if (!discountCodeInput.trim()) return;
    setDiscountLoading(true);
    setDiscountError('');
    try {
      const { data } = await discountService.validate(discountCodeInput.trim(), cartTotal);
      setDiscountAmount(data.data.discountAmount);
      setAppliedDiscountCode(discountCodeInput.trim().toUpperCase());
      // Carried forward so Checkout doesn't make the user re-enter it.
      sessionStorage.setItem('nexora_discount_code', discountCodeInput.trim().toUpperCase());
      setDiscountCodeInput('');
    } catch (err) {
      setDiscountError(err.response?.data?.message || 'Invalid discount code');
      setDiscountAmount(0);
      setAppliedDiscountCode('');
    } finally {
      setDiscountLoading(false);
    }
  };

  // Revalidate the applied discount whenever the cart total changes, so
  // the displayed saving never goes stale after quantity/item changes.
  useEffect(() => {
    if (!appliedDiscountCode || !cartTotal) return undefined;
    const timer = setTimeout(() => {
      discountService.validate(appliedDiscountCode, cartTotal)
        .then(({ data }) => setDiscountAmount(data.data.discountAmount))
        .catch((err) => {
          setDiscountAmount(0);
          setAppliedDiscountCode('');
          sessionStorage.removeItem('nexora_discount_code');
          setDiscountError(err.response?.data?.message || 'Discount code is no longer valid for this cart');
        });
    }, 400);
    return () => clearTimeout(timer);
  }, [appliedDiscountCode, cartTotal]);

  const handleRemoveDiscount = () => {
    setDiscountAmount(0);
    setAppliedDiscountCode('');
    setDiscountCodeInput('');
    setDiscountError('');
    sessionStorage.removeItem('nexora_discount_code');
  };

  const [isDark, setIsDark] = useState(false);
  useEffect(() => {
    const sync = () => setIsDark(document.documentElement.classList.contains('dark'));
    sync();
    const ob = new MutationObserver(sync);
    ob.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => ob.disconnect();
  }, []);

  // Recommendations
  const [recommendations, setRecommendations] = useState([]);
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    if (cartItems.length > 0) {
      setAiLoading(true);
      api.post('/preferences/cart', { cartItems }, {
        headers: { 'x-session-id': getSessionId() }
      })
      .then(res => {
        setRecommendations(res.data.data || []);
        setAiLoading(false);
      })
      .catch(err => {
        console.error('Cart Recommendation Error:', err);
        setAiLoading(false);
      });
    }
  }, [cartItems]);

  const BG   = isDark ? '#17100D' : '#FCF3E6';
  const SURF = isDark ? '#211713' : '#FFF9EF';
  const BORD = isDark ? 'rgba(221,191,165,0.18)' : 'rgba(172,136,112,0.28)';
  const TEXT = isDark ? '#FCF3E6' : '#0E0605';
  const SUB  = isDark ? '#D8C7B4' : '#5C5B5A';
  const ACC  = isDark ? '#DDBFA5' : '#500908';

  // ── EMPTY STATE ──
  if (hydrating) return <p role="status" className="container-app pb-28 pt-36 text-[#5C5B5A] dark:text-[#D8C7B4]">Loading your cart…</p>;
  if (cartError && !cartItems.length) return <div className="container-app pb-28 pt-36"><p role="alert" className="mb-5 rounded-[20px] border border-red-500/25 bg-red-500/10 p-5 text-red-700 dark:text-red-300">{cartError}</p><button onClick={fetchCart} className="btn-primary">Retry</button></div>;
  if (cartItems.length === 0) {
    return (
      <div className="nexora-shop relative flex min-h-dvh items-center justify-center overflow-x-clip px-5 pb-20 pt-28" style={{ background: BG }}>
        <div className="absolute inset-0 z-0 pointer-events-none" style={{ background: `radial-gradient(circle at 50% 40%, ${isDark ? 'rgba(221,191,165,0.10)' : 'rgba(221,191,165,0.55)'} 0%, transparent 60%)` }} />
        
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="relative z-10 text-center flex flex-col items-center">
          <div className="w-32 h-32 rounded-full mb-8 flex items-center justify-center relative">
            <div className="absolute inset-0 rounded-full border border-[#AC8870]/40" style={{ animation: 'orbSpin 8s linear infinite' }} />
            <div className="w-24 h-24 rounded-full flex items-center justify-center overflow-hidden" style={{ background: SURF, border: `1px solid ${BORD}` }}>
              <ShoppingCart size={48} className="text-[#500908] dark:text-[#DDBFA5]" strokeWidth={1.5} />
            </div>
          </div>
          <h2 className="font-playfair text-4xl lg:text-5xl mb-4" style={{ color: TEXT }}>Your Collection Awaits</h2>
          <p className="text-[14px] max-w-sm mb-10 leading-relaxed" style={{ color: SUB }}>
            Your shopping bag is currently empty. Discover our curated selection of extraordinary items to begin your collection.
          </p>
          <button onClick={() => navigate('/products')} className="min-h-[56px] rounded-full bg-[#0E0605] px-10 py-4 text-[12px] font-bold uppercase tracking-widest text-[#FCF3E6] shadow-[0_18px_38px_rgba(80,9,8,0.20)] transition-colors hover:bg-[#500908]">
            Explore Luxury Collection
          </button>
        </motion.div>

        <style>{`@keyframes orbSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  const shipping = cartTotal > 0 ? 0 : 0;
  const tax = cartTotal * (taxRate / 100); // Admin-configured rate, matches server
  const finalTotal = cartTotal + shipping + tax - discountAmount;

  return (
    <div className="nexora-shop min-h-screen overflow-x-clip pb-24 pt-28 font-jakarta lg:pb-32 lg:pt-32" style={{ background: BG, color: TEXT }}>
      <div className="container-app">
        
        <h1 className="font-playfair mb-8 text-4xl font-medium lg:mb-12 lg:text-6xl">Shopping Bag</h1>

        {transferError && (
          <div role="alert" className="mb-6 rounded-[20px] border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300">
            {transferError}
          </div>
        )}

        <div className="flex flex-col gap-8 lg:flex-row lg:gap-12">
          
          {/* ══════════════════════════════
              LEFT: CART ITEMS (70%)
          ══════════════════════════════ */}
          <div className="flex-1 lg:w-[70%]">
            <div className="flex flex-col gap-4 sm:gap-5">
              <AnimatePresence>
                {cartItems.map((item) => (
                  <motion.div
                    key={item.cartItemId || `${item._id}-${item.size || ''}-${item.color || ''}`} layout initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
                    className="group relative flex flex-col gap-5 p-5 transition-all hover:-translate-y-1 sm:flex-row sm:gap-6 sm:p-6"
                    style={{ background: SURF, border: `1px solid ${BORD}`, borderRadius: 28, boxShadow: isDark ? '0 18px 44px rgba(0,0,0,0.28)' : '0 18px 44px rgba(80,9,8,0.07)' }}
                  >
                    {/* Hover Glow */}
                    <div className="absolute inset-0 opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity duration-500" style={{ boxShadow: 'inset 0 0 30px rgba(172,136,112,0.10)', borderRadius: 28 }} />

                    {/* Image */}
                    <Link to={`/product/${item.slug || item._id}`} className="flex h-48 w-full shrink-0 items-center justify-center overflow-hidden rounded-[24px] sm:h-44 sm:w-40" style={{ background: isDark ? '#2A1D17' : '#EAD9C2' }}>
                      <img loading="lazy" src={productPhotos(item, [item.image])[0]?.url || getLuxuryFallback()} alt={item.name} className="w-full h-full object-contain p-4 mix-blend-multiply dark:mix-blend-normal group-hover:scale-110 transition-transform duration-700" onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = getLuxuryFallback(item.category?.name || item.category || 'default');
                      }} />
                    </Link>

                    {/* Details */}
                    <div className="flex-1 flex flex-col relative z-10">
                      <div className="mb-2 flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-[10px] font-bold tracking-[0.2em] uppercase mb-1.5" style={{ color: SUB }}>
                            {item.brand || 'Luxury'}
                            {item.size && ` • Size: ${item.size}`}
                            {item.color && ` • ${item.color}`}
                          </p>
                          <Link to={`/product/${item.slug || item._id}`} className="font-playfair inline-flex min-h-[44px] items-center text-2xl font-medium transition-colors hover:text-[#500908] dark:hover:text-[#DDBFA5]">{item.name}</Link>
                          
                          {/* Fit Intelligence Tags */}
                          {(item.fitType || item.fitWarning) && (
                            <div className="flex flex-wrap gap-2 mt-2 mb-1">
                              {item.fitType && (
                                <span className="inline-flex items-center rounded-full border border-[#AC8870]/40 bg-[#F7EAD8] px-2.5 py-1 text-[9px] font-bold uppercase tracking-widest text-[#500908] dark:bg-white/10 dark:text-[#DDBFA5]">
                                  Fit: {item.fitType}
                                </span>
                              )}
                              {item.confidence && (
                                <span className="inline-flex items-center rounded-full border border-[#AC8870]/30 bg-[#F7EAD8] px-2.5 py-1 text-[9px] font-bold uppercase tracking-widest text-[#5C5B5A] dark:bg-white/10 dark:text-[#D8C7B4]">
                                  {item.confidence}% Confidence
                                </span>
                              )}
                              {item.fitWarning && (
                                <span className="inline-flex items-center rounded-full border border-red-500/30 bg-red-500/10 px-2.5 py-1 text-[9px] font-bold uppercase tracking-widest text-red-600 dark:text-red-300">
                                  {item.fitWarning}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                        <span className="text-xl font-medium tracking-tight">{formatPrice(item.price)}</span>
                      </div>

                      {item.stock === 0 || item.isActive === false ? (
                        <div className="mb-6 inline-flex w-fit items-center gap-2 rounded-full px-3 py-1.5 text-[9px] font-bold tracking-widest uppercase" style={{ background: 'rgba(255,0,0,0.1)', color: '#EF4444' }}>
                          {!item.isActive ? 'Currently Unavailable' : 'Out of Stock'}
                        </div>
                      ) : item.stock > 0 && item.stock < 5 ? (
                        <div className="mb-6 inline-flex w-fit items-center gap-2 rounded-full px-3 py-1.5 text-[9px] font-bold tracking-widest uppercase" style={{ background: isDark ? 'rgba(221,191,165,0.14)' : '#EAD9C2', color: ACC }}>
                          Only {item.stock} Left In Stock
                        </div>
                      ) : (
                        <div className="mb-6 inline-flex w-fit items-center gap-2 rounded-full px-3 py-1.5 text-[9px] font-bold tracking-widest uppercase" style={{ background: isDark ? 'rgba(221,191,165,0.14)' : '#EAD9C2', color: ACC }}>
                          In Stock
                        </div>
                      )}

                      <div className="mt-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        {/* Qty */}
                        <div className="flex w-fit items-center overflow-hidden rounded-full" style={{ border: `1px solid ${BORD}`, opacity: item.stock === 0 || item.isActive === false ? 0.5 : 1 }}>
                          <button aria-label="Decrease quantity" disabled={item.stock === 0 || item.isActive === false || item.quantity <= 1} onClick={() => updateQuantity(item._id, item.quantity - 1, item.size, item.color)} className="flex h-11 w-11 items-center justify-center transition-colors hover:bg-[#F7EAD8] disabled:cursor-not-allowed dark:hover:bg-white/10"><Minus size={12} /></button>
                          <span className="w-10 text-center text-[12px] font-medium">{item.quantity}</span>
                          <button aria-label="Increase quantity" disabled={item.stock === 0 || item.isActive === false || item.quantity >= item.stock} onClick={() => updateQuantity(item._id, item.quantity + 1, item.size, item.color)} className="flex h-11 w-11 items-center justify-center transition-colors hover:bg-[#F7EAD8] disabled:cursor-not-allowed dark:hover:bg-white/10"><Plus size={12} /></button>
                        </div>

                        {/* Actions */}
                        <div className="flex flex-wrap items-center gap-2">
                          <button onClick={() => handleMoveToWishlist(item)} className="flex min-h-[44px] items-center gap-1.5 px-2 text-[11px] font-bold uppercase tracking-widest transition-colors hover:text-[#500908] dark:hover:text-[#DDBFA5]" style={{ color: SUB }}>
                            <Heart size={14} /> Wishlist
                          </button>
                          <span style={{ color: BORD }}>|</span>
                          <button onClick={() => removeFromCart(item._id, item.size || '', item.color || '', item.cartItemId || '')} className="flex min-h-[44px] items-center gap-1.5 px-2 text-[11px] font-bold uppercase tracking-widest text-red-600 transition-colors hover:text-red-500 dark:text-red-300">
                            <Trash2 size={14} /> Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>

          {/* ══════════════════════════════
              RIGHT: ORDER SUMMARY (30%)
          ══════════════════════════════ */}
          <div className="w-full lg:w-[350px] shrink-0">
            <div className="flex flex-col gap-5 lg:sticky lg:top-32">
              
              {/* Summary Card */}
              <div className="rounded-[28px] p-6 sm:p-8" style={{ background: SURF, border: `1px solid ${BORD}`, boxShadow: isDark ? '0 18px 44px rgba(0,0,0,0.28)' : '0 18px 44px rgba(80,9,8,0.07)' }}>
                <h2 className="font-playfair mb-8 text-3xl font-medium">Order Summary</h2>
                
                <div className="flex flex-col gap-4 text-[13px] mb-8" style={{ color: SUB }}>
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span style={{ color: TEXT }}>{formatPrice(cartTotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Shipping</span>
                    <span style={{ color: ACC }}>Complimentary</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Estimated Tax</span>
                    <span style={{ color: TEXT }}>{formatPrice(tax)}</span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between" style={{ color: '#22C55E' }}>
                      <span>Discount ({appliedDiscountCode})</span>
                      <span>-{formatPrice(discountAmount)}</span>
                    </div>
                  )}
                </div>

                <div className="flex justify-between items-end pt-6 mb-8" style={{ borderTop: `1px solid ${BORD}` }}>
                  <span className="text-[14px] font-medium">Total</span>
                  <span className="text-3xl font-medium tracking-tight">{formatPrice(finalTotal)}</span>
                </div>

                {/* Discount */}
                {appliedDiscountCode ? (
                  <div className="mb-8 flex flex-wrap items-center justify-between gap-2 rounded-[20px] px-4 py-3" style={{ background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.3)' }}>
                    <div className="flex items-center gap-2">
                      <Sparkles size={14} className="text-green-500" />
                      <span className="text-[12px] font-bold tracking-widest text-green-500 uppercase">{appliedDiscountCode}</span>
                      <span className="text-[11px] text-green-400">saving {formatPrice(discountAmount)}</span>
                    </div>
                    <button type="button" onClick={handleRemoveDiscount} className="inline-flex min-h-[44px] items-center px-2 text-[11px] font-semibold text-[#5C5B5A] transition-colors hover:text-red-600 dark:text-[#D8C7B4]">Remove</button>
                  </div>
                ) : (
                  <div className="mb-2">
                    <div className="relative mb-2">
                      <input
                        type="text"
                        aria-label="Gift card or discount code"
                        placeholder="Gift card or discount code"
                        value={discountCodeInput}
                        onChange={(e) => setDiscountCodeInput(e.target.value.toUpperCase())}
                        onKeyDown={(e) => e.key === 'Enter' && handleApplyDiscount()}
                        className="min-h-[56px] w-full px-5 py-3.5 pr-24 outline-none transition-colors focus:ring-2 focus:ring-[#500908]/20"
                        style={{ background: isDark ? 'rgba(252,243,230,0.06)' : '#FCF3E6', border: `1px solid ${BORD}`, borderRadius: 999, color: TEXT }}
                      />
                      <button
                        type="button"
                        onClick={handleApplyDiscount}
                        disabled={discountLoading || !discountCodeInput.trim()}
                        className="absolute right-1.5 top-1/2 min-h-[44px] -translate-y-1/2 rounded-full px-4 text-[10px] font-bold uppercase tracking-widest disabled:opacity-50"
                        style={{ background: isDark ? '#FCF3E6' : '#0E0605', color: isDark ? '#0E0605' : '#FCF3E6' }}
                      >
                        {discountLoading ? '...' : 'Apply'}
                      </button>
                    </div>
                    {discountError && <p className="text-red-500 text-[11px] mb-6">{discountError}</p>}
                  </div>
                )}

                {/* V13: Ask Concierge CTA */}
                <div className="relative mb-6 overflow-hidden rounded-[24px] p-5" style={{ background: '#500908', border: '1px solid rgba(221,191,165,0.25)' }}>
                  <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(circle at 100% 50%, rgba(221,191,165,0.22) 0%, transparent 60%)' }} />
                  <div className="absolute top-0 left-0 right-0 h-px" style={{ background: 'linear-gradient(to right, transparent, rgba(221,191,165,0.55), transparent)' }} />
                  <div className="relative z-10">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full border border-[#DDBFA5]/40 bg-[#FCF3E6]/10">
                        <Sparkles size={12} className="text-[#DDBFA5]" />
                      </div>
                      <p className="text-[9px] font-bold uppercase tracking-widest text-[#DDBFA5]">Private Concierge</p>
                    </div>
                    <p className="mb-4 text-[12px] leading-relaxed text-[#EAD9C2]">
                      Ask our AI advisor to find a discount code, suggest complementary pieces, or help you decide.
                    </p>
                    <div className="flex flex-col gap-2">
                      {[
                        { label: 'Find a discount code',      prompt: `I have ${cartItems.length} items in my cart. Do you have any discount codes or offers for me?` },
                        { label: 'Suggest complementary pieces', prompt: `I have these items in my cart: ${cartItems.map(i => i.name).join(', ')}. What luxury pieces would complement them?` },
                        { label: 'Help me decide',             prompt: `I have ${cartItems.length} items in my cart totalling ${formatPrice(cartTotal)}. Is this a good buy? Should I reconsider anything?` },
                      ].map((item, i) => (
                        <button
                          key={i}
                          onClick={() => {
                            sessionStorage.setItem('nexora_concierge_prompt', item.prompt);
                            navigate('/concierge');
                          }}
                          className="group flex min-h-[44px] w-full items-center justify-between rounded-[16px] px-3.5 py-2.5 text-left text-[11px] text-[#FCF3E6] transition-colors hover:bg-[#FCF3E6]/15"
                          style={{ background: 'rgba(252,243,230,0.08)', border: '1px solid rgba(221,191,165,0.25)' }}
                        >
                          {item.label}
                          <ArrowRight size={12} className="text-[#DDBFA5] opacity-0 transition-all group-hover:opacity-100" />
                        </button>
                      ))}
                    </div>
                    <button
                      onClick={openConciergeWithCart}
                      className="mt-3 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full py-3 text-[10px] font-bold uppercase tracking-widest transition-colors hover:bg-[#FCF3E6] hover:text-[#500908]"
                      style={{ border: '1px solid rgba(221,191,165,0.55)', color: '#FCF3E6', background: 'transparent' }}
                    >
                      <MessageSquare size={10} /> Open Full Concierge
                    </button>
                  </div>
                </div>

                <button 
                  onClick={() => navigate('/checkout')} 
                  className={`mb-4 hidden min-h-[56px] w-full items-center justify-center gap-3 rounded-full py-4 text-[12px] font-bold uppercase tracking-widest transition-colors lg:flex ${cartItems.some(i => i.stock === 0 || i.isActive === false || i.quantity > i.stock) ? 'cursor-not-allowed bg-[#DDBFA5]/50 text-[#5C5B5A]' : 'bg-[#0E0605] text-[#FCF3E6] shadow-[0_18px_38px_rgba(80,9,8,0.20)] hover:bg-[#500908]'}`}
                  disabled={cartItems.some(i => i.stock === 0 || i.isActive === false || i.quantity > i.stock)}
                >
                  {cartItems.some(i => i.stock === 0 || i.isActive === false || i.quantity > i.stock) ? 'Update Invalid Items to Checkout' : (
                    <>Secure Checkout <ShieldCheck size={16} /></>
                  )}
                </button>
                <p className="text-center text-[10px] uppercase tracking-widest" style={{ color: SUB }}>256-bit SSL Encrypted</p>
              </div>

              {/* AI Cart Intelligence */}
              {recommendations.length > 0 && (
                <div className="relative overflow-hidden rounded-[28px] p-6" style={{ background: isDark ? '#211713' : '#EAD9C2', border: `1px solid ${BORD}` }}>
                  <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(circle at top right, rgba(172,136,112,0.25) 0%, transparent 70%)' }} />
                  
                  <div className="relative z-10">
                    <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded text-[8px] font-bold tracking-[0.2em] uppercase mb-4" style={{ background: isDark ? 'rgba(221,191,165,0.14)' : '#FCF3E6', color: ACC, border: `1px solid ${BORD}` }}>
                      <Sparkles size={10} /> AI Recommendations
                    </div>
                    <h3 className="font-playfair mb-6 text-2xl font-medium" style={{ color: TEXT }}>Complete Your Collection</h3>
                    
                    <div className="flex flex-col gap-4">
                      {aiLoading ? (
                        <div className="flex flex-col items-center justify-center py-6" style={{ color: SUB }}>
                          <Activity className="mb-3 animate-spin text-[#500908] dark:text-[#DDBFA5]" size={24} />
                          <span className="text-xs">Curating your collection...</span>
                        </div>
                      ) : (
                        recommendations.map(r => (
                          <Link key={r._id} to={`/product/${r.slug}`} className="group flex min-h-[44px] items-center gap-4">
                            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[20px] border border-[#AC8870]/25 bg-[#FCF3E6] transition-colors group-hover:border-[#500908]/50 dark:bg-white/5">
                              <img loading="lazy" src={productPhotos(r)[0]?.url || getLuxuryFallback(r.category?.name || r.category || 'default')} alt="" className="w-10 h-10 object-contain" onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = getLuxuryFallback(r.category?.name || r.category || 'default');
                              }} />
                            </div>
                            <div>
                              <h4 className="text-[13px] font-medium leading-snug transition-colors group-hover:text-[#500908] dark:group-hover:text-[#DDBFA5]" style={{ color: TEXT }}>{r.name}</h4>
                              <p className="mt-1 text-[11px]" style={{ color: SUB }}>{formatPrice(r.price || r.discountPrice)}</p>
                            </div>
                          </Link>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}

            </div>
          </div>

        </div>
      </div>

      {/* Mobile sticky checkout CTA — sits above the bottom nav */}
      <div className="fixed inset-x-0 bottom-[calc(16px+env(safe-area-inset-bottom))] z-40 px-5 lg:hidden">
        <div className="mx-auto flex max-w-xl items-center gap-4 rounded-[24px] border p-3 pl-5 shadow-[0_24px_50px_rgba(80,9,8,0.22)]" style={{ background: SURF, borderColor: BORD }}>
          <div className="min-w-0 shrink-0">
            <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: SUB }}>Total</p>
            <p className="truncate text-lg font-semibold leading-tight" style={{ color: TEXT }}>{formatPrice(finalTotal)}</p>
          </div>
          <button
            onClick={() => navigate('/checkout')}
            disabled={cartItems.some(i => i.stock === 0 || i.isActive === false || i.quantity > i.stock)}
            className={`flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-full px-4 text-[11px] font-bold uppercase tracking-widest transition-colors ${cartItems.some(i => i.stock === 0 || i.isActive === false || i.quantity > i.stock) ? 'cursor-not-allowed bg-[#DDBFA5]/50 text-[#5C5B5A]' : 'bg-[#0E0605] text-[#FCF3E6] hover:bg-[#500908]'}`}
          >
            {cartItems.some(i => i.stock === 0 || i.isActive === false || i.quantity > i.stock) ? 'Update Invalid Items to Checkout' : (
              <>Secure Checkout <ShieldCheck size={16} /></>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
