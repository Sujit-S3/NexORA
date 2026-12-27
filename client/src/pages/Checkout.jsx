// NexORA V7 — Luxury Checkout Experience

import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, ArrowRight, Truck, CreditCard, CheckCircle2, Package, Sparkles } from 'lucide-react';
import { useCart } from '@context/CartContext';
import { useAuth } from '@context/AuthContext';
import { orderService } from '@services/orderService';
import { paymentService } from '@services/paymentService';
import { discountService } from '@services/discountService';
import { userService } from '@services/userService';
import { getLuxuryFallback } from '../utils/getLuxuryFallback';
import { productPhotos } from '../utils/productImages';
import { formatPrice } from '../utils/formatPrice';
import { openRazorpayCheckout } from '../utils/razorpay';
import { useCurrency } from '@hooks/useCurrency';
import { useTaxRate } from '@hooks/useTaxRate';
import api from '@services/api';
import '../styles/shop-pages.css';

export default function Checkout() {
  const activeCurrency = useCurrency();
  const taxRate = useTaxRate();
  const { items: cartItems, totalPrice: cartTotal, clearCart, fetchCart, addToCart, hydrating, error: cartError } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);
  const [error, setError] = useState('');

  // Local State
  const [address, setAddress] = useState({ street: '', city: '', state: '', zip: '', country: '' });
  const [guestContact, setGuestContact] = useState({ name: '', phone: '', email: '' });
  const [delivery, setDelivery] = useState('standard');
  const [payment, setPayment] = useState('card');
  const [paymentConfig, setPaymentConfig] = useState({ loading: true, onlinePaymentsAvailable: false });

  useEffect(() => {
    let cancelled = false;
    paymentService.getConfig()
      .then(({ data }) => {
        if (!cancelled) {
          setPaymentConfig({ loading: false, onlinePaymentsAvailable: Boolean(data.data?.onlinePaymentsAvailable) });
        }
      })
      .catch(() => {
        if (!cancelled) setPaymentConfig({ loading: false, onlinePaymentsAvailable: false });
      });
    return () => { cancelled = true; };
  }, []);

  const canUseOnlinePayment = Boolean(user && paymentConfig.onlinePaymentsAvailable);

  useEffect(() => {
    if (!paymentConfig.loading && !canUseOnlinePayment && payment !== 'cod') {
      setPayment('cod');
    }
  }, [canUseOnlinePayment, payment, paymentConfig.loading]);

  // Saved addresses — offered as a shortcut so a returning shopper doesn't
  // have to retype an address they've already saved on their account.
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);

  useEffect(() => {
    if (!user) return;
    userService.getAddresses()
      .then(({ data }) => {
        const addresses = data.data || [];
        setSavedAddresses(addresses);
        const defaultAddress = addresses.find((a) => a.isDefault) || addresses[0];
        if (defaultAddress) {
          setSelectedAddressId(defaultAddress._id);
          setAddress({ street: defaultAddress.street, city: defaultAddress.city, state: defaultAddress.state, zip: defaultAddress.zip, country: defaultAddress.country });
        }
      })
      .catch(() => {});
  }, [user]);

  const handleSelectSavedAddress = (addr) => {
    setSelectedAddressId(addr._id);
    setAddress({ street: addr.street, city: addr.city, state: addr.state, zip: addr.zip, country: addr.country });
  };

  // Discount State
  const [discountCodeInput, setDiscountCodeInput] = useState('');
  const [appliedDiscountCode, setAppliedDiscountCode] = useState('');
  const [discountAmount, setDiscountAmount] = useState(0);
  const [discountError, setDiscountError] = useState('');
  const [discountLoading, setDiscountLoading] = useState(false);

  // Auto-apply a code carried over from the Cart page, so the user doesn't
  // have to re-enter what they already validated one step ago.
  useEffect(() => {
    const carriedCode = sessionStorage.getItem('nexora_discount_code');
    if (carriedCode && !appliedDiscountCode) setAppliedDiscountCode(carriedCode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Validate/revalidate the applied code whenever the cart total changes.
  useEffect(() => {
    if (!appliedDiscountCode || !cartTotal) return undefined;
    const timer = setTimeout(() => {
      discountService.validate(appliedDiscountCode, cartTotal)
        .then(({ data }) => setDiscountAmount(data.data.discountAmount))
        .catch(() => {
          setDiscountAmount(0);
          setAppliedDiscountCode('');
          sessionStorage.removeItem('nexora_discount_code');
        });
    }, 400);
    return () => clearTimeout(timer);
  }, [appliedDiscountCode, cartTotal]);

  const [aiSuggestions, setAiSuggestions] = useState([]);
  const [aiSuggestLoading, setAiSuggestLoading] = useState(false);
  const [suggestPanelOpen, setSuggestPanelOpen] = useState(true);


  const [isDark, setIsDark] = useState(false);
  useEffect(() => {
    const sync = () => setIsDark(document.documentElement.classList.contains('dark'));
    sync();
    const ob = new MutationObserver(sync);
    ob.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => ob.disconnect();
  }, []);

  const BG   = isDark ? '#17100D' : '#FCF3E6';
  const SURF = isDark ? '#211713' : '#FFF9EF';
  const BORD = isDark ? 'rgba(221,191,165,0.18)' : 'rgba(172,136,112,0.28)';
  const TEXT = isDark ? '#FCF3E6' : '#0E0605';
  const SUB  = isDark ? '#D8C7B4' : '#5C5B5A';
  const ACC  = isDark ? '#DDBFA5' : '#500908';

  // Guards the empty-cart redirect below from firing during the moment
  // between clearCart() resolving (which empties cartItems) and the
  // explicit navigate to /order-success — clearCart is awaited, so that
  // state update can land, and this effect re-run, before the success
  // handler's own navigate() call executes. Without this, a completed
  // order can bounce the user to an empty cart instead of the
  // confirmation page.
  const orderCompletedRef = useRef(false);

  useEffect(() => {
    if (orderCompletedRef.current || hydrating || cartError) return;
    if (!cartItems || cartItems.length === 0) {
      navigate('/cart');
    }
  }, [cartItems, navigate, hydrating, cartError]);

  // Fetch AI checkout suggestions when entering Step 2
  useEffect(() => {
    if (step === 2 && aiSuggestions.length === 0 && cartItems?.length > 0) {
      setAiSuggestLoading(true);
      const cartProductIds = cartItems.map(i => i.product?._id || i._id).filter(Boolean);
      api.post('/ai/checkout-suggest', { cartProductIds })
        .then(({ data }) => { if (data.success) setAiSuggestions(data.data || []); })
        .catch(() => {})
        .finally(() => setAiSuggestLoading(false));
    }
  }, [aiSuggestions.length, cartItems, step]);

  if (!cartItems || cartItems.length === 0) {
    return <p className="nexora-shop container-app pb-24 pt-36 text-[#5C5B5A] dark:text-[#D8C7B4]" role="status">{cartError || (orderCompletedRef.current ? 'Finishing checkout…' : 'Loading your cart…')}</p>;
  }

  // Delivery Options
  const deliveryOptions = [
    { id: 'standard', name: 'Standard Delivery', desc: '3-5 Business Days', price: 0, icon: Truck },
    { id: 'express', name: 'Express Delivery', desc: '1-2 Business Days', price: 25, icon: Package },
    { id: 'priority', name: 'Priority Courier', desc: 'Same Day Delivery', price: 50, icon: ShieldCheck },
  ];

  // Payment Options — 'card' opens the Razorpay widget (card/UPI/netbanking/wallet)
  const paymentOptions = [
    { id: 'card', name: 'Card / UPI / Netbanking', icon: CreditCard },
    { id: 'cod', name: 'Cash on Delivery', icon: CheckCircle2 },
  ];

  const shippingPrice = deliveryOptions.find(d => d.id === delivery)?.price || 0;
  const taxPrice = cartTotal * (taxRate / 100);
  const finalTotal = cartTotal + shippingPrice + taxPrice - discountAmount;

  const handleApplyDiscount = async () => {
    if (!discountCodeInput.trim()) return;
    setDiscountLoading(true);
    setDiscountError('');
    try {
      const { data } = await discountService.validate(discountCodeInput.trim(), cartTotal);
      setDiscountAmount(data.data.discountAmount);
      setAppliedDiscountCode(discountCodeInput.trim().toUpperCase());
      setDiscountCodeInput(''); // clear input after success
    } catch (err) {
      setDiscountError(err.response?.data?.message || 'Invalid discount code');
      setDiscountAmount(0);
      setAppliedDiscountCode('');
    } finally {
      setDiscountLoading(false);
    }
  };

  const handleRemoveDiscount = () => {
    setDiscountAmount(0);
    setAppliedDiscountCode('');
    setDiscountCodeInput('');
    setDiscountError('');
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (step < 4) return setStep(step + 1);

    if (payment !== 'cod' && !canUseOnlinePayment) {
      setError(user
        ? 'Online payments are temporarily unavailable. Please select Cash on Delivery.'
        : 'Sign in to use Razorpay, or select Cash on Delivery for guest checkout.');
      setStep(3);
      return;
    }

    setError('');
    setLoading(true);

    try {
      const orderPayload = {
        orderItems: cartItems.map(item => ({
          product: item.product?._id || item.product || item._id,
          name: item.name,
          image: item.image,
          price: item.price,
          quantity: item.quantity,
          size: item.size,
          color: item.color,
          fitType: item.fitType,
          fitWarning: item.fitWarning,
          confidence: item.confidence
        })),
        shippingAddress: address,
        ...(!user ? { guestContact } : {}),
        paymentMethod: payment,
        deliveryMethod: delivery,
        discountCode: appliedDiscountCode || undefined,
        // Totals are recomputed server-side from DB prices; the values
        // below are display estimates only and are not sent.
      };

      const { data: orderData } = await orderService.placeOrder(orderPayload);
      const orderId = orderData.data._id;

      orderCompletedRef.current = true;
      // Server order placement already cleared the signed-in cart atomically.
      // A second DELETE here could remove items added in another tab.
      if (user) await fetchCart();
      else await clearCart();
      sessionStorage.removeItem('nexora_discount_code');
      if (payment === 'cod') {
        setLoading(false);
        if (user) navigate(`/order-success?orderId=${orderId}`);
        else navigate('/guest-receipt', { replace: true, state: { reference: orderData.data.orderNumber, total: orderData.data.totalPrice } });
        return;
      }

      let initData;
      try {
        ({ data: initData } = await paymentService.initiate({ orderId }));
      } catch (paymentError) {
        const reason = paymentError.response?.data?.message || paymentError.message || 'Payment initiation failed';
        setLoading(false);
        navigate(`/payment-failure?orderId=${orderId}&reason=${encodeURIComponent(reason)}`);
        return;
      }

      const { _id: paymentId, razorpayOrderId, razorpayKeyId, amount, currency } = initData.data;
      openRazorpayCheckout({
        razorpayKeyId,
        razorpayOrderId,
        amount,
        currency,
        prefill: { name: user?.name, email: user?.email },
        onSuccess: async (response) => {
          try {
            await paymentService.verify({
              paymentId,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            navigate(`/order-success?orderId=${orderId}`);
          } catch {
            navigate(`/payment-failure?orderId=${orderId}&paymentId=${paymentId}`);
          }
        },
        onFailure: (reason) => {
          navigate(`/payment-failure?orderId=${orderId}&paymentId=${paymentId}&reason=${encodeURIComponent(reason || 'Payment was not completed')}`);
        },
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Checkout failed. Please try again.');
      setLoading(false);
    }
  };

  const steps = ['Shipping', 'Delivery', 'Payment', 'Review'];

  return (
    <div className="nexora-shop min-h-screen overflow-x-clip pb-24 pt-28 font-jakarta lg:pb-32 lg:pt-32" style={{ background: BG, color: TEXT }}>
      <div className="container-app max-w-6xl">
        
        {/* ── HEADER ── */}
        <div className="mb-10 text-center lg:mb-12 lg:text-left">
          <h1 className="font-playfair mb-4 flex items-center justify-center gap-3 text-4xl font-medium lg:justify-start lg:text-6xl">
            <ShieldCheck size={32} style={{ color: ACC }} /> Secure Checkout
          </h1>
        </div>

        {/* ── PROGRESS BAR ── */}
        <div className="relative mx-auto mb-12 max-w-3xl lg:mx-0 lg:mb-16">
          <div className="absolute top-1/2 left-0 right-0 h-[1px] -translate-y-1/2" style={{ background: BORD }} />
          <div className="absolute top-1/2 left-0 h-[2px] -translate-y-1/2 transition-all duration-500" style={{ background: ACC, width: `${((step - 1) / (steps.length - 1)) * 100}%` }} />
          
          <div className="flex justify-between relative z-10">
            {steps.map((s, i) => (
              <div key={i} className="flex flex-col items-center gap-3">
                <div 
                  className="flex h-11 w-11 items-center justify-center rounded-full text-[14px] font-semibold transition-all duration-500"
                  style={{ 
                    background: step > i ? ACC : SURF,
                    color: step > i ? (isDark ? '#0E0605' : '#FCF3E6') : SUB,
                    border: `1px solid ${step > i ? ACC : BORD}`,
                    boxShadow: step === i + 1 ? '0 10px 26px rgba(80,9,8,0.25)' : 'none'
                  }}
                >
                  {step > i + 1 ? <CheckCircle2 size={16} /> : i + 1}
                </div>
                <span className="hidden sm:block text-[11px] font-bold tracking-widest uppercase" style={{ color: step >= i + 1 ? TEXT : SUB }}>{s}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-10">
          
          {/* ── MAIN CONTENT ── */}
          <div className="lg:col-span-7">
            <div className="rounded-[28px] p-5 sm:p-8 md:p-10" style={{ background: SURF, border: `1px solid ${BORD}`, boxShadow: isDark ? '0 18px 44px rgba(0,0,0,0.28)' : '0 18px 44px rgba(80,9,8,0.07)' }}>
              
              {error && <div className="mb-6 rounded-[20px] border border-red-500/25 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300">{error}</div>}

              <form id="checkout-form" onSubmit={handleCheckout}>
                <AnimatePresence mode="wait">
                  
                  {/* STEP 1: SHIPPING */}
                  {step === 1 && (
                    <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                      <h2 className="font-playfair mb-8 text-3xl font-medium">Shipping Information</h2>

                      {savedAddresses.length > 0 && (
                        <div className="mb-8">
                          <p className="text-[11px] font-bold tracking-widest uppercase mb-3" style={{ color: SUB }}>Use a Saved Address</p>
                          <div className="flex flex-wrap gap-3">
                            {savedAddresses.map((addr) => (
                              <button
                                key={addr._id}
                                type="button"
                                onClick={() => handleSelectSavedAddress(addr)}
                                className="min-h-[44px] rounded-[20px] px-4 py-3 text-left text-[12px] transition-all"
                                style={{
                                  border: `1px solid ${selectedAddressId === addr._id ? ACC : BORD}`,
                                  background: selectedAddressId === addr._id ? (isDark ? 'rgba(221,191,165,0.14)' : '#EAD9C2') : 'transparent',
                                  color: TEXT,
                                }}
                              >
                                <span className="font-bold uppercase tracking-wider" style={{ color: selectedAddressId === addr._id ? ACC : SUB }}>{addr.label || 'Address'}</span>
                                <br />
                                {addr.street}, {addr.city}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="grid gap-6">
                        {!user && (
                          <>
                            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6">
                              <div>
                                <label htmlFor="checkout-guest-name" className="block text-[11px] font-bold tracking-widest uppercase mb-2" style={{ color: SUB }}>Full Name</label>
                                <input id="checkout-guest-name" required minLength={2} type="text" autoComplete="name" value={guestContact.name} onChange={(e) => setGuestContact({ ...guestContact, name: e.target.value })} className="min-h-[52px] w-full rounded-[16px] px-4 py-3.5 outline-none transition-colors focus:ring-2 focus:ring-[#500908]/20" style={{ background: isDark ? 'rgba(252,243,230,0.06)' : '#FCF3E6', border: `1px solid ${BORD}`, color: TEXT }} placeholder="Your name" />
                              </div>
                              <div>
                                <label htmlFor="checkout-guest-phone" className="block text-[11px] font-bold tracking-widest uppercase mb-2" style={{ color: SUB }}>Phone</label>
                                <input id="checkout-guest-phone" required type="tel" autoComplete="tel" pattern="[+0-9][0-9 \-]{6,}" value={guestContact.phone} onChange={(e) => setGuestContact({ ...guestContact, phone: e.target.value })} className="min-h-[52px] w-full rounded-[16px] px-4 py-3.5 outline-none transition-colors focus:ring-2 focus:ring-[#500908]/20" style={{ background: isDark ? 'rgba(252,243,230,0.06)' : '#FCF3E6', border: `1px solid ${BORD}`, color: TEXT }} placeholder="+91 98765 43210" />
                              </div>
                            </div>
                            <div>
                              <label htmlFor="checkout-guest-email" className="block text-[11px] font-bold tracking-widest uppercase mb-2" style={{ color: SUB }}>Email (for order confirmation)</label>
                              <input id="checkout-guest-email" type="email" autoComplete="email" value={guestContact.email} onChange={(e) => setGuestContact({ ...guestContact, email: e.target.value })} className="min-h-[52px] w-full rounded-[16px] px-4 py-3.5 outline-none transition-colors focus:ring-2 focus:ring-[#500908]/20" style={{ background: isDark ? 'rgba(252,243,230,0.06)' : '#FCF3E6', border: `1px solid ${BORD}`, color: TEXT }} placeholder="you@example.com" />
                            </div>
                          </>
                        )}
                        <div>
                          <label htmlFor="checkout-street" className="block text-[11px] font-bold tracking-widest uppercase mb-2" style={{ color: SUB }}>Street Address</label>
                          <input id="checkout-street" required type="text" name="street" value={address.street} onChange={(e) => setAddress({...address, street: e.target.value})} className="min-h-[52px] w-full rounded-[16px] px-4 py-3.5 outline-none transition-colors focus:ring-2 focus:ring-[#500908]/20" style={{ background: isDark ? 'rgba(252,243,230,0.06)' : '#FCF3E6', border: `1px solid ${BORD}`, color: TEXT }} placeholder="123 Luxury Ave" />
                        </div>
                        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6">
                          <div>
                            <label htmlFor="checkout-city" className="block text-[11px] font-bold tracking-widest uppercase mb-2" style={{ color: SUB }}>City</label>
                            <input id="checkout-city" required type="text" name="city" value={address.city} onChange={(e) => setAddress({...address, city: e.target.value})} className="min-h-[52px] w-full rounded-[16px] px-4 py-3.5 outline-none transition-colors focus:ring-2 focus:ring-[#500908]/20" style={{ background: isDark ? 'rgba(252,243,230,0.06)' : '#FCF3E6', border: `1px solid ${BORD}`, color: TEXT }} />
                          </div>
                          <div>
                            <label htmlFor="checkout-state" className="block text-[11px] font-bold tracking-widest uppercase mb-2" style={{ color: SUB }}>State / Province</label>
                            <input id="checkout-state" required type="text" name="state" value={address.state} onChange={(e) => setAddress({...address, state: e.target.value})} className="min-h-[52px] w-full rounded-[16px] px-4 py-3.5 outline-none transition-colors focus:ring-2 focus:ring-[#500908]/20" style={{ background: isDark ? 'rgba(252,243,230,0.06)' : '#FCF3E6', border: `1px solid ${BORD}`, color: TEXT }} />
                          </div>
                        </div>
                        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6">
                          <div>
                            <label htmlFor="checkout-zip" className="block text-[11px] font-bold tracking-widest uppercase mb-2" style={{ color: SUB }}>Zip Code</label>
                            <input id="checkout-zip" required type="text" name="zip" value={address.zip} onChange={(e) => setAddress({...address, zip: e.target.value})} className="min-h-[52px] w-full rounded-[16px] px-4 py-3.5 outline-none transition-colors focus:ring-2 focus:ring-[#500908]/20" style={{ background: isDark ? 'rgba(252,243,230,0.06)' : '#FCF3E6', border: `1px solid ${BORD}`, color: TEXT }} />
                          </div>
                          <div>
                            <label htmlFor="checkout-country" className="block text-[11px] font-bold tracking-widest uppercase mb-2" style={{ color: SUB }}>Country</label>
                            <input id="checkout-country" required type="text" name="country" value={address.country} onChange={(e) => setAddress({...address, country: e.target.value})} className="min-h-[52px] w-full rounded-[16px] px-4 py-3.5 outline-none transition-colors focus:ring-2 focus:ring-[#500908]/20" style={{ background: isDark ? 'rgba(252,243,230,0.06)' : '#FCF3E6', border: `1px solid ${BORD}`, color: TEXT }} />
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {/* STEP 2: DELIVERY */}
                  {step === 2 && (
                    <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                      <h2 className="font-playfair mb-8 text-3xl font-medium">Delivery Method</h2>
                      <div className="flex flex-col gap-4" role="radiogroup" aria-label="Delivery method">
                        {deliveryOptions.map(opt => (
                          <div
                            key={opt.id}
                            role="radio"
                            aria-checked={delivery === opt.id}
                            tabIndex={0}
                            onClick={() => setDelivery(opt.id)}
                            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setDelivery(opt.id); } }}
                            className="flex min-h-[44px] cursor-pointer flex-wrap items-center gap-2 rounded-[24px] p-5 transition-all sm:flex-nowrap sm:p-6"
                            style={{
                              border: `1px solid ${delivery === opt.id ? ACC : BORD}`,
                              background: delivery === opt.id ? (isDark ? 'rgba(221,191,165,0.12)' : '#F7EAD8') : 'transparent'
                            }}
                          >
                            <div className="w-12 h-12 rounded-full flex items-center justify-center shrink-0 mr-4" style={{ background: delivery === opt.id ? ACC : BORD }}>
                              <opt.icon size={20} style={{ color: delivery === opt.id ? (isDark ? '#0E0605' : '#FCF3E6') : SUB }} />
                            </div>
                            <div className="flex-1">
                              <h4 className="font-medium text-[15px] mb-1">{opt.name}</h4>
                              <p className="text-[12px]" style={{ color: SUB }}>{opt.desc}</p>
                            </div>
                            <span className="font-medium">{opt.price === 0 ? 'Complimentary' : `+${formatPrice(opt.price)}`}</span>
                          </div>
                        ))}
                      </div>
                      
                      {/* Luxury Packaging Toggle */}
                      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-[24px] p-5 sm:p-6" style={{ background: isDark ? 'rgba(221,191,165,0.10)' : '#EAD9C2', border: `1px solid ${BORD}` }}>
                        <div className="flex items-center gap-4">
                          <Sparkles size={24} style={{ color: ACC }} />
                          <div>
                            <h4 className="font-medium text-[14px]">Signature Luxury Packaging</h4>
                            <p className="text-[12px]" style={{ color: SUB }}>Included complimentary with all orders.</p>
                          </div>
                        </div>
                        <CheckCircle2 size={20} style={{ color: ACC }} />
                      </div>
                      {/* AI: Complete the Collection panel */}
                      {(aiSuggestions.length > 0 || aiSuggestLoading) && (
                        <div className="mt-8 overflow-hidden rounded-[24px]" style={{ border: `1px solid ${BORD}`, background: isDark ? '#2A1D17' : '#F7EAD8' }}>
                          <button
                            onClick={() => setSuggestPanelOpen(o => !o)}
                            className="flex min-h-[52px] w-full items-center justify-between px-5 py-4"
                          >
                            <div className="flex items-center gap-2.5">
                              <Sparkles size={14} style={{ color: ACC }} />
                              <span className="text-[11px] font-bold uppercase tracking-widest" style={{ color: ACC }}>Complete the Collection</span>
                            </div>
                            <span className="text-[10px] uppercase tracking-widest" style={{ color: SUB }}>
                              {suggestPanelOpen ? 'Hide' : 'Show'}
                            </span>
                          </button>

                          {suggestPanelOpen && (
                            <div className="px-5 pb-5">
                              {aiSuggestLoading ? (
                                <div className="flex gap-3">
                                  {[0,1,2].map(i => <div key={i} className="h-24 flex-1 rounded-[20px] animate-pulse" style={{ background: isDark ? 'rgba(252,243,230,0.08)' : '#EAD9C2' }} />)}
                                </div>
                              ) : (
                                <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-1">
                                  {aiSuggestions.map(p => (
                                    <div key={p._id} className="w-[180px] shrink-0 overflow-hidden rounded-[20px]" style={{ border: `1px solid ${BORD}`, background: SURF }}>
                                      <div className="flex h-28 items-center justify-center p-3" style={{ background: isDark ? '#2A1D17' : '#EAD9C2' }}>
                                        <img loading="lazy" decoding="async" src={productPhotos(p)[0]?.url || getLuxuryFallback(p.category?.name || p.category || 'default')} alt={p.name} className="max-h-full max-w-full object-contain mix-blend-multiply dark:mix-blend-normal" onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = getLuxuryFallback(p.category?.name || p.category || 'default'); }} />
                                      </div>
                                      <div className="p-3">
                                        <p className="text-[8px] uppercase tracking-widest mb-0.5" style={{ color: SUB }}>{p.brand}</p>
                                        <p className="text-[11px] font-playfair truncate mb-1" style={{ color: TEXT }}>{p.name}</p>
                                        <div className="flex items-center justify-between">
                                          <span className="text-[10px] font-medium" style={{ color: TEXT }}>{formatPrice(p.discountPrice || p.price)}</span>
                                          <button
                                            type="button"
                                            onClick={async () => {
                                              const result = await addToCart(p, 1, p.variants?.[0]?.size || '', p.variants?.[0]?.color || '');
                                              if (result?.success === false) setError(result.message || 'Could not add the suggested item.');
                                            }}
                                            disabled={!p.stock}
                                            className="min-h-[44px] rounded-full px-4 text-[9px] font-bold uppercase tracking-wider transition-colors disabled:opacity-30"
                                            style={{ background: '#0E0605', color: '#FCF3E6' }}
                                          >
                                            Add
                                          </button>
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                              <p className="text-[9px] mt-3 uppercase tracking-widest" style={{ color: SUB }}>
                                You qualify for complimentary signature packaging with this order.
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </motion.div>
                  )}

                  {/* STEP 3: PAYMENT */}
                  {step === 3 && (
                    <motion.div key="step3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                      <h2 className="font-playfair mb-8 text-3xl font-medium">Payment Method</h2>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8" role="radiogroup" aria-label="Payment method">
                        {paymentOptions.map(opt => {
                          const disabled = opt.id === 'card' && !canUseOnlinePayment;
                          return (
                          <div
                            key={opt.id}
                            role="radio"
                            aria-checked={payment === opt.id}
                            aria-disabled={disabled}
                            tabIndex={disabled ? -1 : 0}
                            onClick={() => { if (!disabled) setPayment(opt.id); }}
                            onKeyDown={(e) => { if (!disabled && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); setPayment(opt.id); } }}
                            className={`flex min-h-[44px] flex-col items-center justify-center gap-4 rounded-[24px] p-6 text-center transition-all ${disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
                            style={{
                              border: `1px solid ${payment === opt.id ? ACC : BORD}`,
                              background: payment === opt.id ? (isDark ? 'rgba(221,191,165,0.12)' : '#F7EAD8') : 'transparent'
                            }}
                          >
                            <opt.icon size={24} style={{ color: payment === opt.id ? ACC : SUB }} />
                            <span className="text-[12px] font-medium">{opt.name}</span>
                            {disabled && (
                              <span className="text-[10px]" style={{ color: SUB }}>
                                {user ? 'Temporarily unavailable' : 'Sign in required'}
                              </span>
                            )}
                          </div>
                          );
                        })}
                      </div>
                      <div className="rounded-[24px] p-6" style={{ border: `1px solid ${BORD}`, background: isDark ? 'rgba(252,243,230,0.04)' : '#F7EAD8' }}>
                        <p className="text-center text-[12px] leading-relaxed" style={{ color: SUB }}>
                          {payment === 'cod'
                            ? 'Pay securely when your order is delivered. No online payment is required now.'
                            : 'Razorpay opens securely in the final step. NexORA never stores your card, UPI, or banking details.'}
                        </p>
                      </div>
                    </motion.div>
                  )}

                  {/* STEP 4: REVIEW */}
                  {step === 4 && (
                    <motion.div key="step4" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                      <h2 className="font-playfair mb-8 text-3xl font-medium">Review Order</h2>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10">
                        <div>
                          <h4 className="text-[10px] font-bold tracking-widest uppercase mb-4" style={{ color: SUB }}>Shipping To</h4>
                          <p className="text-[14px] leading-relaxed">
                            {address.street}<br/>
                            {address.city}, {address.state} {address.zip}<br/>
                            {address.country}
                          </p>
                          <button type="button" onClick={() => setStep(1)} className="mt-2 inline-flex min-h-[44px] items-center text-[11px] font-bold uppercase underline-offset-4 hover:underline" style={{ color: ACC }}>Edit</button>
                        </div>
                        <div>
                          <h4 className="text-[10px] font-bold tracking-widest uppercase mb-4" style={{ color: SUB }}>Delivery & Payment</h4>
                          <p className="text-[14px] leading-relaxed capitalize">
                            {deliveryOptions.find(d=>d.id===delivery)?.name}<br/>
                            {paymentOptions.find(p=>p.id===payment)?.name}
                          </p>
                          <button type="button" onClick={() => setStep(2)} className="mt-2 inline-flex min-h-[44px] items-center text-[11px] font-bold uppercase underline-offset-4 hover:underline" style={{ color: ACC }}>Edit</button>
                        </div>
                      </div>

                      <div className="border-t pt-8" style={{ borderColor: BORD }}>
                        <h4 className="text-[10px] font-bold tracking-widest uppercase mb-6" style={{ color: SUB }}>Order Items</h4>
                        <div className="flex flex-col gap-4">
                          {cartItems.map(item => (
                            <div key={item._id} className="flex items-center gap-4">
                              <img loading="lazy" src={productPhotos(item, [item.image])[0]?.url || getLuxuryFallback()} alt={item.name} className="h-16 w-16 shrink-0 rounded-[20px] object-contain p-1.5" style={{ background: isDark ? '#2A1D17' : '#EAD9C2' }} onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = getLuxuryFallback(item.category?.name || item.category || 'default');
                              }} />
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-[13px] font-medium">{item.name}</p>
                                <p className="text-[11px]" style={{ color: SUB }}>
                                  Qty: {item.quantity} 
                                  {item.size && ` • Size: ${item.size}`}
                                  {item.color && ` • ${item.color}`}
                                </p>
                                
                                {/* Fit Intelligence Tags */}
                                {(item.fitType || item.fitWarning) && (
                                  <div className="flex flex-wrap gap-2 mt-1">
                                    {item.fitType && (
                                      <span className="inline-flex items-center rounded-full border border-[#AC8870]/40 bg-[#F7EAD8] px-2 py-0.5 text-[8px] font-bold uppercase tracking-widest text-[#500908] dark:bg-white/10 dark:text-[#DDBFA5]">
                                        Fit: {item.fitType}
                                      </span>
                                    )}
                                    {item.confidence && (
                                      <span className="inline-flex items-center rounded-full border border-[#AC8870]/30 bg-[#F7EAD8] px-2 py-0.5 text-[8px] font-bold uppercase tracking-widest text-[#5C5B5A] dark:bg-white/10 dark:text-[#D8C7B4]">
                                        {item.confidence}%
                                      </span>
                                    )}
                                    {item.fitWarning && (
                                      <span className="inline-flex items-center rounded-full border border-red-500/30 bg-red-500/10 px-2 py-0.5 text-[8px] font-bold uppercase tracking-widest text-red-600 dark:text-red-300">
                                        {item.fitWarning}
                                      </span>
                                    )}
                                  </div>
                                )}
                              </div>
                              <span className="text-[14px] font-medium">{formatPrice(item.price * item.quantity)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </form>
            </div>
          </div>

          {/* ── ORDER SUMMARY ── */}
          <div className="lg:col-span-5">
            <div className="rounded-[28px] p-6 sm:p-8 lg:sticky lg:top-32" style={{ background: SURF, border: `1px solid ${BORD}`, boxShadow: isDark ? '0 18px 44px rgba(0,0,0,0.28)' : '0 18px 44px rgba(80,9,8,0.07)' }}>
              <h2 className="font-playfair mb-8 text-3xl font-medium">Summary</h2>
              
              <div className="flex flex-col gap-4 text-[13px] mb-8 pb-8" style={{ color: SUB, borderBottom: `1px solid ${BORD}` }}>
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span style={{ color: TEXT }}>{formatPrice(cartTotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Shipping</span>
                  <span style={{ color: shippingPrice === 0 ? ACC : TEXT }}>
                    {shippingPrice === 0 ? 'Complimentary' : formatPrice(shippingPrice)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Tax (15%)</span>
                  <span style={{ color: TEXT }}>{formatPrice(taxPrice)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-green-500">
                    <span>Discount ({appliedDiscountCode})</span>
                    <span>-{formatPrice(discountAmount)}</span>
                  </div>
                )}
              </div>

              {/* Discount Input */}
              <div className="mb-8">
                {appliedDiscountCode ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-[20px] px-4 py-3" style={{ background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.3)' }}>
                    <div className="flex items-center gap-2">
                      <Sparkles size={14} className="text-green-500" />
                      <span className="text-[12px] font-bold tracking-widest text-green-500 uppercase">{appliedDiscountCode}</span>
                      <span className="text-[11px] text-green-400">applied — saving {formatPrice(discountAmount)}</span>
                    </div>
                    <button type="button" onClick={handleRemoveDiscount} className="inline-flex min-h-[44px] items-center px-2 text-[11px] font-semibold text-[#5C5B5A] transition-colors hover:text-red-600 dark:text-[#D8C7B4]">Remove</button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      aria-label="Gift card or discount code"
                      value={discountCodeInput}
                      onChange={(e) => setDiscountCodeInput(e.target.value.toUpperCase())}
                      onKeyDown={(e) => e.key === 'Enter' && handleApplyDiscount()}
                      placeholder="Gift card or discount code"
                      className="min-h-[52px] min-w-0 flex-1 rounded-full px-5 py-3 outline-none transition-colors focus:ring-2 focus:ring-[#500908]/20"
                      style={{ background: isDark ? 'rgba(252,243,230,0.06)' : '#FCF3E6', border: `1px solid ${BORD}`, color: TEXT }}
                    />
                    <button 
                      type="button" 
                      onClick={handleApplyDiscount} 
                      disabled={discountLoading || !discountCodeInput.trim()}
                      className="min-h-[52px] rounded-full px-6 py-3 text-[12px] font-bold uppercase transition-colors disabled:opacity-50"
                      style={{ background: isDark ? '#FCF3E6' : '#0E0605', color: isDark ? '#0E0605' : '#FCF3E6' }}
                    >
                      {discountLoading ? '...' : 'Apply'}
                    </button>
                  </div>
                )}
                {discountError && <p className="text-red-500 text-[11px] mt-2">{discountError}</p>}
              </div>

              <div className="flex justify-between items-end mb-2">
                <span className="text-[14px] font-medium">Total</span>
                <span className="text-3xl font-medium tracking-tight">{formatPrice(finalTotal)}</span>
              </div>
              {activeCurrency !== 'INR' && (
                <p className="text-[11px] mb-6 text-right" style={{ color: SUB }}>
                  Estimated in {activeCurrency}. Final charge settles at {formatPrice(finalTotal, 'INR')}.
                </p>
              )}
              {activeCurrency === 'INR' && <div className="mb-6" />}

              <button 
                type="submit" form="checkout-form" disabled={loading}
                className="hidden min-h-[56px] w-full items-center justify-center gap-3 rounded-full bg-[#0E0605] py-4 text-[12px] font-bold uppercase tracking-widest text-[#FCF3E6] shadow-[0_18px_38px_rgba(80,9,8,0.20)] transition-colors hover:bg-[#500908] disabled:opacity-50 lg:flex" 
              >
                {loading ? 'Processing...' : step === 4 ? 'Confirm Payment' : 'Continue'} 
                {!loading && <ArrowRight size={16} />}
              </button>

              {step > 1 && (
                <button type="button" onClick={() => setStep(step - 1)} className="mt-2 min-h-[48px] w-full py-3 text-[11px] font-bold uppercase tracking-widest underline-offset-4 hover:underline" style={{ color: SUB }}>
                  Back
                </button>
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
            type="submit" form="checkout-form" disabled={loading}
            className="flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-full bg-[#0E0605] px-4 text-[11px] font-bold uppercase tracking-widest text-[#FCF3E6] transition-colors hover:bg-[#500908] disabled:opacity-50"
          >
            {loading ? 'Processing...' : step === 4 ? 'Confirm Payment' : 'Continue'}
            {!loading && <ArrowRight size={16} />}
          </button>
        </div>
      </div>
    </div>
  );
}
