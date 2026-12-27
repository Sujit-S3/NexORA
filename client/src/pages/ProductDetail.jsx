// NexORA V13 — Luxury Product Detail Experience

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion, MotionConfig, AnimatePresence } from 'framer-motion';
import { ShoppingBag, Heart, Star, Shield, Truck, Package, RotateCcw, ChevronDown, ChevronUp, Sparkles, Plus, Minus, ArrowRight, CheckCircle2, Activity, Zap, GitCompare, Award } from 'lucide-react';
import { productService } from '@services/productService';
import { useCart } from '@context/CartContext';
import { useWishlist } from '@context/WishlistContext';
import ProductReviews from '@components/product/ProductReviews';
import SizeSelector from '@components/product/SizeSelector';
import SizeGuideModal from '@components/product/SizeGuideModal';
import aiService from '@services/aiService';
import api from '@services/api';
import usePreferenceTracking, { getSessionId } from '../hooks/usePreferenceTracking';
import { getLuxuryFallback } from '../utils/getLuxuryFallback';
import { productPhotos } from '../utils/productImages';
import { formatPrice } from '../utils/formatPrice';
import { useCurrency } from '@hooks/useCurrency';
import SEO from '../components/common/SEO';

const TILES = ['tile-sand', 'tile-clay', 'tile-tan', 'tile-blue', 'tile-rose', 'tile-cream'];

export default function ProductDetail() {
  useCurrency();
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  
  const [isDark, setIsDark] = useState(false);
  useEffect(() => {
    const sync = () => setIsDark(document.documentElement.classList.contains('dark'));
    sync();
    const ob = new MutationObserver(sync);
    ob.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => ob.disconnect();
  }, []);

  const [product, setProduct] = useState(null);
  const [recs, setRecs] = useState({
    frequentlyBoughtTogether: [],
    premiumUpgrade: [],
    similarStyle: [],
    luxuryAlternatives: []
  });
  const [loading, setLoading] = useState(true);
  const [missingProduct, setMissingProduct] = useState(false);
  const [activeImage, setActiveImage] = useState(0);
  const [qty, setQty] = useState(1);
  const [activeSpec, setActiveSpec] = useState('materials');
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const [sizeError, setSizeError] = useState(false);
  const [cartError, setCartError] = useState('');

  const hasVariants = product?.variants && product.variants.length > 0;
  
  // Extract unique colors
  const uniqueColors = useMemo(
    () => hasVariants ? Array.from(new Set(product.variants.filter(v => v.color).map(v => v.color))) : [],
    [hasVariants, product],
  );
  
  // When variants load or color is missing but exists, set default color
  useEffect(() => {
    if (uniqueColors.length > 0 && !selectedColor) {
      setSelectedColor(uniqueColors[0]);
    }
  }, [uniqueColors, selectedColor]);

  // Determine available variants based on color
  const filteredVariants = useMemo(
    () => (hasVariants && selectedColor
      ? product.variants.filter(v => v.color === selectedColor)
      : (product?.variants || [])),
    [hasVariants, selectedColor, product],
  );

  // Auto-select single available size so single-variant products are immediately purchasable.
  useEffect(() => {
    if (!hasVariants || selectedSize || filteredVariants.length !== 1) return;
    if ((filteredVariants[0]?.stock || 0) > 0) {
      setSelectedSize(filteredVariants[0].size);
    }
  }, [hasVariants, selectedSize, filteredVariants]);

  const currentVariant = hasVariants ? product.variants.find(v => v.size === selectedSize && (selectedColor ? v.color === selectedColor : true)) : null;
  const availableStock = hasVariants 
    ? (selectedSize ? (currentVariant?.stock || 0) : product.variants.reduce((sum, v) => sum + (v.stock || 0), 0)) 
    : product?.stock || 0;

  // Swappable Gallery
  const displayImages = productPhotos(product || {}, [currentVariant?.image, ...(currentVariant?.images || [])]);

  // AI States
  const [aiReviewSummary, setAiReviewSummary] = useState('');
  const [aiReviewLoading, setAiReviewLoading] = useState(false);
  const [conciergeHovered, setConciergeHovered] = useState(null);

  // V13: Navigate to concierge with product pre-loaded
  const openConcierge = useCallback((prompt) => {
    if (!product) return;
    // Store product context in sessionStorage so Concierge picks it up
    sessionStorage.setItem('nexora_concierge_prompt', prompt || `Tell me about the ${product.name} by ${product.brand}`);
    sessionStorage.setItem('nexora_concierge_product', JSON.stringify({
      _id: product._id, name: product.name, brand: product.brand,
      slug: product.slug, price: product.price, discountPrice: product.discountPrice,
      category: product.category, images: product.images,
    }));
    navigate('/concierge');
  }, [product, navigate]);

  // Preference Tracking
  usePreferenceTracking('view_product', { productId: product?._id, brand: product?.brand }, !!product);

  // Colors
  const BG   = isDark ? '#17100D' : 'transparent';
  const SURF = isDark ? '#211713' : '#FFF9EF';
  const BORD = isDark ? 'rgba(221,191,165,0.18)' : 'rgba(172,136,112,0.25)';
  const TEXT = isDark ? '#FCF3E6' : '#0E0605';
  const SUB  = isDark ? '#C9B096' : '#5C5B5A';
  const ACC  = isDark ? '#DDBFA5' : '#500908';

  useEffect(() => {
    const fetchProduct = async () => {
      let fetchedProduct = false;
      try {
        setLoading(true);
        setProduct(null);
        setMissingProduct(false);
        window.scrollTo(0, 0);
        const { data } = await productService.getBySlug(slug);
        const p = data.data;
        fetchedProduct = true;
        setProduct(p);
        if (!p) {
          setMissingProduct(true);
          return;
        }
        
        // Fetch Smart Recommendations
        if (p._id) {
          const res = await api.get(`/preferences/pdp/${p._id}`, {
            headers: { 'x-session-id': getSessionId() }
          });
          if (res.data.success) {
            setRecs(res.data.data);
          }
        }

        // Fetch AI Review Summary
        if (p.numReviews > 0) {
          setAiReviewLoading(true);
          aiService.analyzeReviews(p._id).then(res => {
            setAiReviewSummary(res.data.data.summary);
            setAiReviewLoading(false);
          }).catch(() => {
            setAiReviewSummary('AI insights are temporarily unavailable.');
            setAiReviewLoading(false);
          });
        }

      } catch (err) {
        if (!fetchedProduct && err.response?.status === 404) setMissingProduct(true);
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
  }, [slug]);

  const handleAddToCart = async (goToCart = false) => {
    if (hasVariants && !selectedSize) {
      setSizeError(true);
      setTimeout(() => setSizeError(false), 2000);
      return;
    }
    const result = await addToCart(product, Math.min(qty, availableStock), selectedSize, selectedColor);
    if (result?.success === false) {
      setCartError(result.message || 'Could not add to cart.');
      return;
    }
    setCartError('');
    if (goToCart) navigate('/cart');
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: BG }}>
      <div className="w-12 h-12 rounded-full border-2 border-[#DDBFA5] border-t-[#500908] dark:border-t-[#DDBFA5] animate-spin" role="status" aria-label="Loading product" />
    </div>
  );

  if (!product) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: BG, color: TEXT }}>
      <SEO title={missingProduct ? "Product Not Found | NexORA" : "Product Temporarily Unavailable | NexORA"} noIndex={missingProduct} />
      <h2 className="font-playfair text-3xl">{missingProduct ? "Product Not Found" : "Product temporarily unavailable"}</h2>
    </div>
  );

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen font-jakarta pb-44 lg:pb-20 overflow-x-clip" style={{ background: BG, color: TEXT }}>
      <SEO 
        title={`${product.name} | NexORA`}
        description={product.description?.substring(0, 160) || 'Explore this product from the NexORA collection.'}
        image={product.images?.[0]?.url}
        path={`/product/${encodeURIComponent(slug)}`}
      />
      {/* ══════════════════════════════
          1 · PRODUCT HERO
      ══════════════════════════════ */}
      <section className="container-app pt-24 md:pt-32 pb-14 md:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 relative">
          
          {/* LEFT: Gallery */}
          <div className="flex flex-col-reverse md:flex-row gap-4 md:gap-5 h-fit lg:sticky lg:top-28 min-w-0">
            {/* Thumbnails */}
            <div className="flex md:flex-col gap-3 md:w-20 shrink-0 overflow-x-auto md:overflow-visible no-scrollbar pb-1 md:pb-0">
              {displayImages.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setActiveImage(i)}
                  aria-label={`View image ${i + 1} of ${displayImages.length}`}
                  aria-current={activeImage === i}
                  className={`w-16 h-20 md:w-20 md:h-24 shrink-0 rounded-2xl overflow-hidden transition-all duration-300 ${isDark ? 'bg-[#2A1D17]' : TILES[i % TILES.length]}`}
                  style={{ boxShadow: activeImage === i ? `inset 0 0 0 2px ${ACC}` : 'none', opacity: activeImage === i ? 1 : 0.65 }}
                >
                  <img loading="lazy" decoding="async" src={img.url} className="w-full h-full object-contain p-1.5" style={{ mixBlendMode: isDark ? 'normal' : 'multiply' }} alt="" onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = getLuxuryFallback(product?.category?.name || product?.category || 'default');
                  }} />
                </button>
              ))}
            </div>

            {/* Main Image */}
            <div
              className={`flex-1 min-w-0 aspect-[4/5] sm:aspect-square lg:aspect-auto lg:min-h-[620px] rounded-[28px] overflow-hidden flex items-center justify-center p-8 md:p-12 relative group ${isDark ? 'bg-[#2A1D17]' : 'tile-sand'}`}
            >
              <button
                onClick={() => toggleWishlist(product, selectedSize, selectedColor)}
                aria-label={isInWishlist(product._id) ? 'Remove from wishlist' : 'Add to wishlist'}
                aria-pressed={isInWishlist(product._id)}
                className="absolute top-4 right-4 z-10 w-11 h-11 rounded-full bg-white flex items-center justify-center shadow-sm transition-transform hover:scale-105 active:scale-95"
              >
                <Heart size={17} className="text-[#500908]" fill={isInWishlist(product._id) ? '#500908' : 'none'} />
              </button>
              <AnimatePresence mode="wait">
                <motion.img 
                  key={activeImage}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.05 }}
                  transition={{ duration: 0.5 }}
                  decoding="async"
                  src={displayImages[activeImage]?.url || getLuxuryFallback(product?.category?.name || 'default')}
                  alt={product.name}
                  className="w-full h-full max-h-full object-contain transition-transform duration-700 group-hover:scale-105"
                  style={{ mixBlendMode: isDark ? 'normal' : 'multiply' }}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = getLuxuryFallback(product?.category?.name || 'default');
                  }}
                />
              </AnimatePresence>
            </div>
          </div>

          {/* RIGHT: Purchase Panel */}
          <div className="flex flex-col">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
              <p className="text-[11px] font-bold tracking-[0.25em] uppercase mb-4" style={{ color: ACC }}>
                {product.brand} {product.gender && product.gender !== 'Unisex' && `• ${product.gender}`}
              </p>
              <h1 className="font-playfair leading-[1.1] mb-6" style={{ fontSize: 'clamp(36px, 4vw, 56px)' }}>{product.name}</h1>
              
              <div className="flex items-center gap-4 mb-6">
                <div className="flex items-center gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} size={14} fill={i < Math.floor(product.ratings?.average || 0) ? '#AC8870' : 'transparent'} style={{ color: '#AC8870' }} />
                  ))}
                </div>
                <span className="text-[13px] font-medium mt-0.5">{product.ratings?.average || 0} Average</span>
                <span style={{ color: BORD }}>|</span>
                <span className="text-[13px] hover:underline cursor-pointer" style={{ color: SUB }}>{product.ratings?.count || 0} Reviews</span>
              </div>

              <div className="flex items-end gap-4 mb-8">
                {product.discountPrice ? (
                  <div className="flex items-end gap-4 mb-8">
                    <span className="text-4xl lg:text-5xl font-jakarta font-semibold tracking-tight" style={{ color: TEXT }}>{formatPrice(product.discountPrice)}</span>
                    <span className="text-xl line-through mb-1" style={{ color: SUB }}>{formatPrice(product.price)}</span>
                  </div>
                ) : (
                  <span className="text-4xl lg:text-5xl font-jakarta font-semibold tracking-tight mb-8 block" style={{ color: TEXT }}>{formatPrice(product.price)}</span>
                )}
              </div>

              {product.stock > 0 && product.stock < 5 && (
                <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-[11px] font-bold tracking-wider uppercase mb-6 bg-[#E7CFC4] text-[#500908] dark:bg-[#2A1D17] dark:text-[#DDBFA5]">
                  Only {product.stock} Left In Stock
                </div>
              )}
            </motion.div>

            {/* Controls */}
            <div id="purchase-controls" className="p-6 sm:p-8 rounded-[28px] mb-10 scroll-mt-28" style={{ background: SURF }}>
              {product.isActive && (hasVariants || product.stock > 0) ? (
                <>
                  {hasVariants && uniqueColors.length > 0 && (
                    <div className="mb-6">
                      <span className="text-[12px] font-bold tracking-widest uppercase mb-3 block" style={{ color: SUB }}>Select Color: {selectedColor}</span>
                      <div className="flex flex-wrap gap-3">
                        {uniqueColors.map(color => (
                          <button
                            key={color}
                            onClick={() => { setSelectedColor(color); setActiveImage(0); setQty(1); setSelectedSize(''); }}
                            aria-label={`Select color ${color}`}
                            aria-pressed={selectedColor === color}
                            className={`w-11 h-11 rounded-full transition-all active:scale-95 ${selectedColor === color ? 'ring-2 ring-[#500908] dark:ring-[#DDBFA5] ring-offset-2 ring-offset-[#FFF9EF] dark:ring-offset-[#211713] scale-105' : 'ring-1 ring-black/10 hover:scale-105'}`}
                            style={{ backgroundColor: color.toLowerCase() }}
                            title={color}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {hasVariants && (
                    <div className="mb-8">
                      <SizeSelector 
                        variants={filteredVariants}
                        selectedSize={selectedSize}
                        setSelectedSize={setSelectedSize}
                        sizeError={sizeError}
                        setSizeError={setSizeError}
                        setShowSizeGuide={setShowSizeGuide}
                        fitRecommendation={product.fitRecommendation} // Comes from AI injection in recommendationService
                      />
                    </div>
                  )}

                  <div className="flex items-center justify-between mb-8">
                    <span className="text-[13px] font-medium uppercase tracking-widest" style={{ color: SUB }}>Quantity</span>
                    <div className="flex items-center rounded-full overflow-hidden" style={{ background: isDark ? '#2A1D17' : '#F3E4CC' }}>
                      <button disabled={!availableStock} onClick={() => setQty(q => Math.max(1, q - 1))} className="w-11 h-11 flex items-center justify-center hover:bg-[#EAD9C2] dark:hover:bg-[#3A2A22] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"><Minus size={16} /></button>
                      <span className="w-10 text-center text-sm font-semibold">{Math.min(qty, availableStock || 1)}</span>
                      <button disabled={!availableStock || qty >= availableStock} onClick={() => setQty(q => Math.min(availableStock, q + 1))} className="w-11 h-11 flex items-center justify-center hover:bg-[#EAD9C2] dark:hover:bg-[#3A2A22] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"><Plus size={16} /></button>
                    </div>
                  </div>

                  {cartError && <p role="alert" className="mb-4 text-sm text-red-500">{cartError}</p>}
                  {availableStock > 0 ? (
                    <div className="flex flex-col gap-3">
                      <button onClick={() => handleAddToCart(false)} className="w-full min-h-[56px] px-8 rounded-full bg-[#0E0605] text-[#FCF3E6] text-sm font-semibold transition-all hover:bg-[#500908] active:scale-[0.98] flex items-center justify-center gap-3 dark:bg-[#FCF3E6] dark:text-[#0E0605] dark:hover:bg-[#DDBFA5]">
                        <ShoppingBag size={17} /> Add To Cart
                      </button>
                      <div className="flex gap-3">
                        <button onClick={() => handleAddToCart(true)} className="flex-1 min-h-[56px] px-8 rounded-full border-[1.5px] border-[#500908] text-[#500908] text-sm font-semibold transition-colors flex items-center justify-center gap-3 hover:bg-[#500908] hover:text-[#FCF3E6] active:scale-[0.98] dark:border-[#DDBFA5] dark:text-[#DDBFA5] dark:hover:bg-[#DDBFA5] dark:hover:text-[#0E0605]">
                          Buy Now
                        </button>
                        <button onClick={() => toggleWishlist(product, selectedSize, selectedColor)} aria-label={isInWishlist(product._id) ? 'Remove from wishlist' : 'Add to wishlist'} aria-pressed={isInWishlist(product._id)} className="w-14 min-h-[56px] shrink-0 rounded-full bg-white dark:bg-[#2A1D17] flex items-center justify-center transition-transform hover:scale-105 active:scale-95">
                          <Heart size={19} className="text-[#500908] dark:text-[#DDBFA5]" fill={isInWishlist(product._id) ? '#500908' : 'none'} />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="py-6 px-4 text-center rounded-[20px] bg-[#E7CFC4]/60 dark:bg-[#2A1D17]">
                      <span className="text-[#500908] dark:text-[#DDBFA5] font-bold tracking-widest uppercase text-sm">
                        {hasVariants && selectedSize ? 'Size Out of Stock' : 'Out of Stock'}
                      </span>
                    </div>
                  )}
                </>
              ) : (
                <div className="py-6 px-4 text-center rounded-[20px] bg-[#E7CFC4]/60 dark:bg-[#2A1D17]">
                  <span className="text-[#500908] dark:text-[#DDBFA5] font-bold tracking-widest uppercase text-sm">
                    {!product.isActive ? 'Currently Unavailable' : 'Out of Stock'}
                  </span>
                </div>
              )}
            </div>

            {/* Trust Indicators */}
            <div className="grid grid-cols-2 gap-y-6 gap-x-4">
              {[
                { i: Truck, t: 'Complimentary Shipping' },
                { i: RotateCcw, t: '14-Day Free Returns' },
                { i: Shield, t: '2-Year VIP Warranty' },
                { i: Package, t: 'Signature Packaging' },
              ].map((item, idx) => (
                <div key={idx} className="flex items-center gap-3">
                  <span className="w-10 h-10 shrink-0 rounded-full bg-[#F3E4CC] dark:bg-[#2A1D17] flex items-center justify-center">
                    <item.i size={17} className="text-[#500908] dark:text-[#DDBFA5]" />
                  </span>
                  <span className="text-[13px] font-medium" style={{ color: SUB }}>{item.t}</span>
                </div>
              ))}
            </div>

          </div>
        </div>
      </section>

      {/* ══════════════════════════════
          2 · PRODUCT STORY
      ══════════════════════════════ */}
      <section className="py-20 md:py-28" style={{ background: SURF }}>
        <div className="container-app max-w-4xl text-center">
          <p className="eyebrow mb-8">The Story</p>
          <h2 className="font-playfair leading-tight mb-12" style={{ fontSize: 'clamp(28px, 3.5vw, 48px)' }}>
            Uncompromising Excellence. <br /> Crafted for the extraordinary.
          </h2>
          <p className="text-[16px] leading-[1.8] font-light" style={{ color: SUB }}>
            {product.description}
          </p>
        </div>
      </section>

      {/* ══════════════════════════════
          3 · FEATURES SHOWCASE
      ══════════════════════════════ */}
      <section className="py-16 md:py-24">
        <div className="container-app">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 md:gap-6">
            {[
              { i: Shield, t: 'Master Craftsmanship', d: 'Engineered with precision using the finest materials available globally.' },
              { i: Sparkles, t: 'Timeless Aesthetic', d: 'Designed to outlast trends, becoming a signature piece of your collection.' },
              { i: CheckCircle2, t: 'Authenticated Quality', d: 'Every item passes rigorous multi-point inspection before delivery.' },
            ].map((f, i) => (
              <div key={i} className={`p-8 md:p-10 rounded-[28px] flex flex-col items-center text-center transition-transform duration-500 hover:-translate-y-1.5 ${isDark ? 'bg-[#211713]' : TILES[i % TILES.length]}`}>
                <span className="w-14 h-14 rounded-full bg-white/80 dark:bg-[#2A1D17] flex items-center justify-center mb-6">
                  <f.i size={24} strokeWidth={1.5} className="text-[#500908] dark:text-[#DDBFA5]" />
                </span>
                <h4 className="font-playfair text-xl mb-4">{f.t}</h4>
                <p className="text-[13px] leading-relaxed" style={{ color: SUB }}>{f.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════
          4 · SPECIFICATIONS
      ══════════════════════════════ */}
      <section className="py-16 md:py-24" style={{ background: SURF }}>
        <div className="container-app max-w-3xl">
          <h2 className="font-playfair text-3xl mb-12 text-center">Specifications</h2>
          <div className="flex flex-col gap-4">
            {[
              { id: 'materials', title: 'Materials & Finish', content: 'Premium grade materials meticulously sourced and finished by master artisans. Designed for durability and timeless elegance.' },
              { id: 'dimensions', title: 'Dimensions & Fit', content: 'Precision engineered to perfect proportions. Please refer to our size guide or consult the AI Concierge for specific measurements.' },
              { id: 'care', title: 'Care Instructions', content: 'Maintain the pristine condition using the included microfiber cloth. Avoid direct contact with harsh chemicals or extreme temperatures.' },
              { id: 'shipping', title: 'Shipping & Returns', content: 'Complimentary expedited shipping worldwide. Includes signature luxury packaging. Returns accepted within 14 days of delivery.' },
            ].map(s => (
              <div key={s.id} className="border-b" style={{ borderColor: BORD }}>
                <button onClick={() => setActiveSpec(activeSpec === s.id ? '' : s.id)} aria-expanded={activeSpec === s.id} className="w-full min-h-[56px] py-5 flex items-center justify-between gap-4 text-left transition-colors hover:text-[#500908] dark:hover:text-[#DDBFA5]">
                  <span className="font-playfair text-xl">{s.title}</span>
                  {activeSpec === s.id ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                </button>
                <AnimatePresence>
                  {activeSpec === s.id && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                      <p className="pb-8 text-[14px] leading-relaxed" style={{ color: SUB }}>{s.content}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════
          7 · AI PRODUCT CONCIERGE V13
      ══════════════════════════════ */}
      <section className="py-16 md:py-24">
        <div className="container-app max-w-6xl">
          <div className="rounded-[28px] relative overflow-hidden bg-[#0E0605]">
            {/* Ambient glow */}
            <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse 60% 70% at 80% 50%, rgba(172,136,112,0.30) 0%, transparent 70%)' }} />
            <div className="absolute top-0 left-0 right-0 h-px" style={{ background: 'linear-gradient(to right, transparent, rgba(221,191,165,0.45), transparent)' }} />

            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-0">
              {/* LEFT: Header + quick prompts */}
              <div className="p-7 sm:p-12 lg:p-16 lg:border-r border-[#DDBFA5]/15">
                <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-[10px] font-bold tracking-[0.22em] uppercase mb-8 bg-[#FCF3E6]/10 text-[#DDBFA5] border border-[#DDBFA5]/30">
                  <Sparkles size={9} /> Private AI Concierge
                </div>
                <h2 className="font-playfair text-[#FCF3E6] text-4xl lg:text-5xl mb-5 leading-tight">Ask our<br />Concierge.</h2>
                <p className="text-[15px] text-[#FCF3E6]/75 leading-relaxed mb-10 max-w-sm">
                  Not sure if this is right for you? Our private advisor compares alternatives, explains craftsmanship, and curates a personalised recommendation — in real time.
                </p>

                {/* Quick question chips */}
                <div className="flex flex-col gap-3">
                  {[
                    { label: 'Compare with similar pieces',  prompt: `Compare the ${product?.name} with similar ${product?.category?.name || 'luxury'} alternatives in the same price range.` },
                    { label: 'Is this a good gift?',         prompt: `Is the ${product?.name} by ${product?.brand} a good luxury gift? Who would appreciate it most?` },
                    { label: 'Tell me about craftsmanship',  prompt: `Explain the craftsmanship, materials, and heritage behind the ${product?.name} by ${product?.brand}.` },
                    { label: 'Find me something similar',   prompt: `Find me luxury products similar to the ${product?.name} by ${product?.brand}.` },
                  ].map((item, i) => (
                    <motion.button
                      key={i}
                      onMouseEnter={() => setConciergeHovered(i)}
                      onMouseLeave={() => setConciergeHovered(null)}
                      onClick={() => openConcierge(item.prompt)}
                      className="group relative text-left min-h-[56px] px-5 py-4 rounded-full transition-all duration-300 overflow-hidden"
                      style={{ background: conciergeHovered === i ? 'rgba(221,191,165,0.16)' : 'rgba(252,243,230,0.06)', border: `1px solid ${conciergeHovered === i ? 'rgba(221,191,165,0.55)' : 'rgba(221,191,165,0.18)'}` }}
                      whileHover={{ x: 4 }}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-[#FCF3E6]/85 group-hover:text-[#FCF3E6] transition-colors font-medium">{item.label}</span>
                        <ArrowRight size={15} className="text-[#DDBFA5] shrink-0 opacity-0 group-hover:opacity-100 transition-all" />
                      </div>
                    </motion.button>
                  ))}
                </div>
              </div>

              {/* RIGHT: CTA + Product card */}
              <div className="p-7 sm:p-12 lg:p-16 flex flex-col">
                {/* Product mini card */}
                {product && (
                  <div className="mb-8 p-5 rounded-[24px] flex items-center gap-5 bg-[#FCF3E6]/[0.06] border border-[#DDBFA5]/15">
                    <div className="w-20 h-20 rounded-2xl overflow-hidden flex items-center justify-center shrink-0 tile-sand">
                      <img loading="lazy" decoding="async"
                        src={productPhotos(product)[0]?.url || getLuxuryFallback()}
                        alt={product.name}
                        className="w-full h-full object-contain p-2"
                        onError={e => { e.currentTarget.src = getLuxuryFallback(product?.category?.name); }}
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] uppercase tracking-widest text-[#DDBFA5]/80 mb-0.5">{product.brand}</p>
                      <h4 className="font-playfair text-[#FCF3E6] text-base leading-tight truncate">{product.name}</h4>
                      <p className="text-[#DDBFA5] text-sm font-semibold mt-1">{formatPrice(product.discountPrice || product.price)}</p>
                    </div>
                    <div className="ml-auto shrink-0">
                      <div className="flex flex-col items-center">
                        <Star size={13} className="text-[#DDBFA5] fill-[#DDBFA5]" />
                        <span className="text-[11px] text-[#FCF3E6]/70 mt-0.5">{(product.ratings?.average || 5).toFixed(1)}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Main CTA */}
                <motion.button
                  onClick={() => openConcierge()}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full min-h-[56px] px-8 rounded-full bg-[#FCF3E6] text-[#0E0605] font-semibold text-sm flex items-center justify-center gap-3 mb-5 relative overflow-hidden transition-colors hover:bg-[#DDBFA5]"
                >
                  <Sparkles size={15} />
                  Open in Concierge
                </motion.button>

                {/* Stat grid */}
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { icon: Zap, label: 'Real-time', sub: 'Inventory' },
                    { icon: GitCompare, label: 'Smart', sub: 'Compare' },
                    { icon: Award, label: 'Expert', sub: 'Advisory' },
                  ].map(({ icon: Icon, label, sub }, i) => (
                    <div key={i} className="p-4 rounded-[20px] text-center bg-[#FCF3E6]/[0.06] border border-[#DDBFA5]/15">
                      <Icon size={17} className="text-[#DDBFA5] mx-auto mb-2" />
                      <p className="text-[12px] text-[#FCF3E6] font-semibold">{label}</p>
                      <p className="text-[10px] text-[#FCF3E6]/60 uppercase tracking-widest">{sub}</p>
                    </div>
                  ))}
                </div>

                {/* Trust line */}
                <p className="mt-6 text-center text-[10px] text-[#FCF3E6]/50 uppercase tracking-widest">
                  Powered by Gemini · Verified MongoDB Inventory
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════
          5 · REVIEWS & AI SUMMARY
      ══════════════════════════════ */}
      <section id="reviews" className="py-16 md:py-24" style={{ background: SURF }}>
        <div className="container-app max-w-5xl">
          <h2 className="font-playfair text-3xl mb-12 text-center">Client Reviews</h2>
          
          {/* AI Sentiment Summary */}
          {product.numReviews > 0 && (
            <div className={`mb-14 p-6 sm:p-8 rounded-[28px] flex flex-col sm:flex-row gap-5 items-start ${isDark ? 'bg-[#2A1D17]' : 'tile-clay'}`}>
              <div className="w-12 h-12 rounded-full flex items-center justify-center shrink-0 bg-[#500908]">
                <Sparkles size={20} color="#FCF3E6" />
              </div>
              <div>
                <h4 className="font-playfair text-xl mb-3">AI Sentiment Summary</h4>
                <p className="text-[14px] leading-relaxed" style={{ color: SUB }}>
                  {aiReviewLoading ? <span className="flex items-center gap-2"><Activity className="animate-spin text-[#500908] dark:text-[#DDBFA5]" size={15} /> Distilling reviews...</span> : aiReviewSummary}
                </p>
              </div>
            </div>
          )}

          <ProductReviews productId={product._id} />
        </div>
      </section>

      {/* ══════════════════════════════
          6 · SMART RECOMMENDATIONS
      ══════════════════════════════ */}
      {[
        { title: 'Frequently Bought Together', data: recs.frequentlyBoughtTogether },
        { title: 'Premium Upgrade', data: recs.premiumUpgrade },
        { title: 'Similar Style', data: recs.similarStyle },
        { title: 'Luxury Alternatives', data: recs.luxuryAlternatives },
      ].map((block, i) => block.data?.length > 0 && (
        <section key={i} className="py-12 md:py-16">
          <div className="container-app">
            <div className="flex items-end justify-between gap-4 mb-7 md:mb-9">
              <h2 className="font-playfair font-medium leading-tight" style={{ fontSize: 'clamp(24px,3vw,36px)', color: TEXT }}>{block.title}</h2>
              <Link to="/products" className="inline-flex items-center min-h-[44px] px-2 text-[13px] font-semibold hover:underline shrink-0" style={{ color: ACC }}>View all &gt;</Link>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-9 md:gap-x-6">
              {block.data.map((r, ri) => (
                <div key={r._id} className="group relative flex flex-col min-w-0">
                  <div className={`relative aspect-[4/5] rounded-[24px] md:rounded-[28px] overflow-hidden ${isDark ? 'bg-[#2A1D17]' : TILES[ri % TILES.length]}`}>
                    {r.matchScore > 50 && (
                      <span className="absolute top-3 left-3 z-10 px-2.5 py-1 rounded-full bg-[#FCF3E6]/90 text-[#500908] text-[9px] uppercase tracking-widest font-bold">
                        {r.matchScore}% Match
                      </span>
                    )}
                    <button
                      onClick={(e) => { e.preventDefault(); toggleWishlist(r); }}
                      aria-label={isInWishlist(r._id) ? 'Remove from wishlist' : 'Add to wishlist'}
                      aria-pressed={isInWishlist(r._id)}
                      className="absolute top-3 right-3 z-20 w-11 h-11 rounded-full bg-white flex items-center justify-center shadow-sm transition-transform hover:scale-105 active:scale-95"
                    >
                      <Heart size={17} className="text-[#500908]" fill={isInWishlist(r._id) ? '#500908' : 'none'} />
                    </button>
                    <Link to={`/product/${r.slug}`} className="absolute inset-0 flex items-center justify-center p-5 md:p-7" aria-label={r.name}>
                      <img loading="lazy" decoding="async" src={productPhotos(r)[0]?.url || getLuxuryFallback()} alt={r.name} className="max-w-full max-h-full object-contain group-hover:scale-105 transition-transform duration-500" style={{ mixBlendMode: isDark ? 'normal' : 'multiply' }} onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = getLuxuryFallback(r.category?.name || r.category || 'default');
                      }} />
                    </Link>
                  </div>
                  <Link to={`/product/${r.slug}`} className="pt-3.5 px-1 min-w-0">
                    <p className="text-[10px] font-bold tracking-[0.2em] uppercase mb-1" style={{ color: SUB }}>{r.brand}</p>
                    <h3 className="font-playfair text-[15px] md:text-base font-medium truncate group-hover:text-[#500908] dark:group-hover:text-[#DDBFA5] transition-colors">{r.name}</h3>
                    <div className="flex items-center justify-between gap-2 mt-1.5">
                      <span className="text-sm font-semibold">{formatPrice(r.discountPrice || r.price)}</span>
                      <span className="flex items-center gap-1 shrink-0">
                        <Star size={11} className="text-[#AC8870] fill-[#AC8870]" />
                        <span className="text-[11px] font-medium">{r.ratings?.average || 0}</span>
                      </span>
                    </div>
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>
      ))}

      {/* Sticky mobile add-to-cart bar (above bottom nav; normal flow on lg) */}
      {product.isActive && availableStock > 0 && (
        <div className="fixed inset-x-4 z-40 lg:hidden" style={{ bottom: 'calc(76px + env(safe-area-inset-bottom))' }}>
          <div className="flex items-center gap-3 rounded-full p-2 pl-5 shadow-[0_18px_45px_rgba(80,9,8,0.22)]" style={{ background: isDark ? '#FCF3E6' : '#0E0605' }}>
            <div className="min-w-0 flex-1">
              <p className={`text-[11px] truncate ${isDark ? 'text-[#5C5B5A]' : 'text-[#DDBFA5]'}`}>{product.name}</p>
              <p className={`text-base font-semibold leading-tight ${isDark ? 'text-[#0E0605]' : 'text-[#FCF3E6]'}`}>{formatPrice(product.discountPrice || product.price)}</p>
            </div>
            <button
              onClick={() => {
                if (hasVariants && !selectedSize) {
                  setSizeError(true);
                  setTimeout(() => setSizeError(false), 2000);
                  document.getElementById('purchase-controls')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  return;
                }
                handleAddToCart(false);
              }}
              className={`inline-flex items-center justify-center gap-2 min-h-[52px] px-6 rounded-full text-sm font-semibold shrink-0 transition-all active:scale-[0.98] ${isDark ? 'bg-[#0E0605] text-[#FCF3E6] hover:bg-[#500908]' : 'bg-[#FCF3E6] text-[#0E0605] hover:bg-[#DDBFA5]'}`}
            >
              <ShoppingBag size={16} /> Add To Cart
            </button>
          </div>
        </div>
      )}

      {/* ══════════════════════════════
          8 · SIZE CHART MODAL
      ══════════════════════════════ */}
      <SizeGuideModal 
        isOpen={showSizeGuide} 
        onClose={() => setShowSizeGuide(false)} 
        sizeChart={product.sizeChart || product.sizeChartHtml} 
      />

    </div>
    </MotionConfig>
  );
}
