// NexORA V7 — Luxury Products Page

import { useState, useEffect } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import { motion, MotionConfig, AnimatePresence } from 'framer-motion';
import { Search, Star, X, Eye, Heart, ShoppingBag, SlidersHorizontal, ArrowRight, AlertCircle } from 'lucide-react';
import { productService } from '@services/productService';
import { categoryService } from '@services/categoryService';
import { useCart } from '@context/CartContext';
import { useWishlist } from '@context/WishlistContext';
import { getLuxuryFallback } from '../utils/getLuxuryFallback';
import { productPhotos } from '../utils/productImages';
import { formatPrice } from '../utils/formatPrice';
import { getOptimizedImageUrl } from '../utils/cloudinary';
import useModalA11y from '@hooks/useModalA11y';
import { useCurrency } from '@hooks/useCurrency';
import '../styles/shop-pages.css';

const TILES = ['tile-sand', 'tile-clay', 'tile-tan', 'tile-blue', 'tile-rose', 'tile-cream'];

/* ─── HELPER COMPONENTS ────────────────────────────────────── */

/* ─── MAIN COMPONENT ───────────────────────────────────────── */

export default function Products() {
  useCurrency();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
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

  // Data State
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);
  const [cartError, setCartError] = useState('');
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(parseInt(searchParams.get('page')) || 1);

  // Filter State
  const [keyword, setKeyword] = useState(searchParams.get('keyword') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || '');
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [isFeatured, setIsFeatured] = useState(searchParams.get('isFeatured') === 'true');
  const [isNewArrival, setIsNewArrival] = useState(searchParams.get('isNewArrival') === 'true');

  const [showFiltersMobile, setShowFiltersMobile] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const quickViewDialogRef = useModalA11y(Boolean(quickViewProduct), () => setQuickViewProduct(null));

  // Colors
  const BG   = isDark ? '#17100D' : 'transparent';
  const SURF = isDark ? '#211713' : '#FFF9EF';
  const BORD = isDark ? 'rgba(221,191,165,0.18)' : 'rgba(172,136,112,0.25)';
  const TEXT = isDark ? '#FCF3E6' : '#0E0605';
  const SUB  = isDark ? '#C9B096' : '#5C5B5A';
  const ACC  = isDark ? '#DDBFA5' : '#500908';

  // Fetch Logic
  useEffect(() => {
    categoryService.getAll().then(res => setCategories(res.data.data)).catch(console.error);
  }, []);

  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);
        setFetchError(null);
        const params = Object.fromEntries([...searchParams]);
        const res = await productService.getAll(params);
        setProducts(res.data.data.products || []);
        setPages(res.data.data.pagination?.pages || 1);
        setPage(res.data.data.pagination?.page || 1);
      } catch (err) {
        console.error(err);
        // A failed request (cold-start timeout, network error, 5xx) must not
        // render as "No results found" — that's reserved for a successful
        // response with a genuinely empty product array.
        setProducts([]);
        setFetchError(err?.message || 'Something went wrong loading products.');
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, [searchParams, retryCount]);

  const retryFetch = () => setRetryCount((n) => n + 1);

  const updateParams = (newParams) => {
    const current = Object.fromEntries([...searchParams]);
    const merged = { ...current, ...newParams };
    Object.keys(merged).forEach(k => { if (!merged[k]) delete merged[k]; });
    setSearchParams(merged);
  };

  const handleApplyFilters = () => {
    updateParams({ keyword, category, sort, minPrice, maxPrice, isFeatured, isNewArrival, page: 1 });
    setShowFiltersMobile(false);
  };

  const clearFilters = () => {
    setKeyword(''); setCategory(''); setMinPrice(''); setMaxPrice(''); setIsFeatured(false); setIsNewArrival(false);
    updateParams({ keyword: '', category: '', sort: '', minPrice: '', maxPrice: '', isFeatured: '', isNewArrival: '', page: 1 });
  };

  return (
    <MotionConfig reducedMotion="user">
    <div className="nexora-shop min-h-screen font-jakarta pb-24 overflow-x-clip" style={{ background: BG, color: TEXT }}>
      
      <style>{`
        @keyframes orbSpin   { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes warmPulse { 0%,100% { opacity:.3; transform:scale(1); } 50% { opacity:.6; transform:scale(1.06); } }
        .lux-scroll::-webkit-scrollbar { width: 4px; }
        .lux-scroll::-webkit-scrollbar-track { background: transparent; }
        .lux-scroll::-webkit-scrollbar-thumb { background: ${BORD}; border-radius: 4px; }
      `}</style>

      {/* ══════════════════════════════
          1 · HERO BANNER
      ══════════════════════════════ */}
      <section className="container-app pt-28 md:pt-36 pb-2 md:pb-6">
        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="max-w-3xl">
          <p className="eyebrow mb-4">The Collection</p>
          <h1 className="font-playfair leading-[1.08] tracking-tight mb-4" style={{ fontSize: 'clamp(36px, 4.5vw, 64px)', fontWeight: 500, color: TEXT }}>
            Curated Luxury.<br />
            Selected For Modern Living.
          </h1>
          <p className="text-[15px] leading-relaxed max-w-[560px]" style={{ color: SUB }}>
            Explore premium fashion, watches, electronics, accessories, lifestyle products and luxury gifts.
          </p>
        </motion.div>
      </section>

      {/* ══════════════════════════════
          2 · MAIN LAYOUT (SIDEBAR + GRID)
      ══════════════════════════════ */}
      <section className="container-app flex flex-col lg:flex-row gap-8 lg:gap-12 mt-6 md:mt-10 relative">
        
        {/* Mobile Filter Toggle */}
        <div className="lg:hidden flex items-center justify-between gap-4">
          <span className="text-base font-playfair font-medium">{products.length} Products</span>
          <button onClick={() => setShowFiltersMobile(true)} className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-full text-[13px] font-semibold transition-colors hover:bg-[#EAD9C2] dark:hover:bg-[#2A1D17]" style={{ background: SURF, color: TEXT }}>
            <SlidersHorizontal size={15} /> Filters
          </button>
        </div>

        {/* ── SIDEBAR ── */}
        <aside className={`fixed inset-0 z-50 lg:static lg:block lg:w-1/4 shrink-0 transition-opacity duration-300 ${showFiltersMobile ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none lg:opacity-100 lg:pointer-events-auto'}`}>
          {/* Mobile backdrop */}
          <div className="absolute inset-0 bg-[#0E0605]/60 lg:hidden" onClick={() => setShowFiltersMobile(false)} />
          
          <div className="relative w-[min(88vw,340px)] lg:w-full h-full lg:h-auto max-h-[100dvh] lg:max-h-[calc(100vh-120px)] overflow-y-auto lux-scroll lg:sticky lg:top-24 p-6 lg:p-8 rounded-r-[28px] lg:rounded-[28px]"
            style={{ background: isDark ? '#211713' : '#FFF9EF' }}
          >
            <div className="flex items-center justify-between lg:hidden mb-6">
              <h3 className="font-playfair text-xl">Filters</h3>
              <button onClick={() => setShowFiltersMobile(false)} aria-label="Close filters" className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-[#EAD9C2] dark:hover:bg-[#2A1D17] transition-colors"><X size={20} /></button>
            </div>

            {/* Keyword Search */}
            <div className="mb-8">
              <h4 className="text-[10px] font-bold tracking-[0.2em] uppercase mb-4" style={{ color: SUB }}>Search</h4>
              <div className="relative">
                <input 
                  type="text" value={keyword} onChange={e => setKeyword(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') updateParams({ keyword, page: 1 }); }}
                  placeholder="Find products..." 
                  className="input-premium pl-11 !min-h-[52px] text-sm"
                />
                <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: SUB }} />
              </div>
            </div>

            {/* Categories */}
            <div className="mb-8">
              <h4 className="text-[10px] font-bold tracking-[0.2em] uppercase mb-4" style={{ color: SUB }}>Category</h4>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => { setCategory(''); updateParams({ category: '', page: 1 }); }} aria-pressed={!category} className={`chip ${!category ? '!bg-[#0E0605] !text-[#FCF3E6] dark:!bg-[#FCF3E6] dark:!text-[#0E0605]' : ''}`}>
                  All Collections
                </button>
                {categories.map(c => (
                  <button key={c._id} onClick={() => { setCategory(c.slug); updateParams({ category: c.slug, page: 1 }); }} aria-pressed={category === c.slug} className={`chip ${category === c.slug ? '!bg-[#0E0605] !text-[#FCF3E6] dark:!bg-[#FCF3E6] dark:!text-[#0E0605]' : ''}`}>
                    {c.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Price */}
            <div className="mb-8">
              <h4 className="text-[10px] font-bold tracking-[0.2em] uppercase mb-4" style={{ color: SUB }}>Price Range</h4>
              <div className="flex items-center gap-3">
                <input type="number" aria-label="Minimum price" placeholder="Min" value={minPrice} onChange={e => setMinPrice(e.target.value)}
                  className="input-premium !min-h-[52px] !px-4 text-sm min-w-0" />
                <span style={{ color: SUB }}>-</span>
                <input type="number" aria-label="Maximum price" placeholder="Max" value={maxPrice} onChange={e => setMaxPrice(e.target.value)}
                  className="input-premium !min-h-[52px] !px-4 text-sm min-w-0" />
              </div>
            </div>

            {/* Flags */}
            <div className="mb-8">
              <h4 className="text-[10px] font-bold tracking-[0.2em] uppercase mb-4" style={{ color: SUB }}>Availability</h4>
              <div className="flex flex-col gap-3">
                <label className="flex items-center gap-3 cursor-pointer group min-h-[44px]">
                  <input type="checkbox" className="peer sr-only" checked={isFeatured} onChange={e => setIsFeatured(e.target.checked)} />
                  <div className="w-5 h-5 shrink-0 flex items-center justify-center transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-[#500908] dark:peer-focus-visible:ring-[#DDBFA5]" style={{ border: `1.5px solid ${isFeatured ? ACC : BORD}`, background: isFeatured ? ACC : 'transparent', borderRadius: 6 }}>
                    {isFeatured && <div className="w-2 h-2 rounded-[2px] bg-[#FCF3E6] dark:bg-[#0E0605]" />}
                  </div>
                  <span className="text-[13px]" style={{ color: isFeatured ? TEXT : SUB }}>Featured</span>
                </label>
                <label className="flex items-center gap-3 cursor-pointer group min-h-[44px]">
                  <input type="checkbox" className="peer sr-only" checked={isNewArrival} onChange={e => setIsNewArrival(e.target.checked)} />
                  <div className="w-5 h-5 shrink-0 flex items-center justify-center transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-[#500908] dark:peer-focus-visible:ring-[#DDBFA5]" style={{ border: `1.5px solid ${isNewArrival ? ACC : BORD}`, background: isNewArrival ? ACC : 'transparent', borderRadius: 6 }}>
                    {isNewArrival && <div className="w-2 h-2 rounded-[2px] bg-[#FCF3E6] dark:bg-[#0E0605]" />}
                  </div>
                  <span className="text-[13px]" style={{ color: isNewArrival ? TEXT : SUB }}>New Arrivals</span>
                </label>
              </div>
            </div>

            {/* Sort */}
            <div className="mb-8">
              <h4 className="text-[10px] font-bold tracking-[0.2em] uppercase mb-4" style={{ color: SUB }}>Sort By</h4>
              <select aria-label="Sort by" value={sort} onChange={e => setSort(e.target.value)} className="input-premium !min-h-[52px] !px-4 text-sm cursor-pointer">
                <option value="" className="bg-[#FCF3E6] text-[#0E0605]">Newest Arrivals</option>
                <option value="price_asc" className="bg-[#FCF3E6] text-[#0E0605]">Price: Low to High</option>
                <option value="price_desc" className="bg-[#FCF3E6] text-[#0E0605]">Price: High to Low</option>
                <option value="top_rated" className="bg-[#FCF3E6] text-[#0E0605]">Top Rated</option>
              </select>
            </div>

            {/* Actions */}
            <div className="flex flex-col gap-3 pt-4" style={{ borderTop: `1px solid ${BORD}` }}>
              <button onClick={handleApplyFilters} className="btn-primary w-full">
                Apply Filters
              </button>
              <button onClick={clearFilters} className="btn-outline-dark w-full">
                Clear All
              </button>
            </div>
          </div>
        </aside>

        {/* ── PRODUCT GRID ── */}
        <div className="flex-1 w-full lg:w-3/4">
          {cartError && <p role="alert" className="mb-4 text-sm text-red-500">{cartError}</p>}
          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8 md:gap-x-6" aria-hidden="true">
              {[...Array(8)].map((_, i) => (
                <div key={i}>
                  <div className={`animate-pulse aspect-[4/5] rounded-[24px] md:rounded-[28px] ${isDark ? 'bg-[#2A1D17]' : TILES[i % TILES.length]}`} />
                  <div className="animate-pulse h-4 rounded-full mt-4 w-3/4" style={{ background: SURF }} />
                  <div className="animate-pulse h-4 rounded-full mt-2 w-1/3" style={{ background: SURF }} />
                </div>
              ))}
            </div>
          ) : fetchError ? (
            <div className="flex flex-col items-center justify-center px-6 py-24 md:py-32 text-center rounded-[28px]" style={{ background: SURF }}>
              <div className="w-16 h-16 mb-6 flex items-center justify-center rounded-full" style={{ background: 'rgba(239,68,68,0.1)' }}>
                <AlertCircle size={24} style={{ color: '#EF4444' }} />
              </div>
              <h3 className="font-playfair text-2xl mb-3">Couldn&apos;t load the collection</h3>
              <p className="text-[14px] max-w-sm mb-6" style={{ color: SUB }}>Our store took too long to respond — this can happen right after a period of inactivity. Please try again.</p>
              <button onClick={retryFetch} className="btn-primary">
                Retry
              </button>
            </div>
          ) : products.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-24 md:py-32 text-center rounded-[28px]" style={{ background: SURF }}>
              <div className="w-16 h-16 mb-6 flex items-center justify-center rounded-full" style={{ background: 'rgba(172,136,112,0.18)' }}>
                <Search size={24} style={{ color: ACC }} />
              </div>
              <h3 className="font-playfair text-2xl mb-3">No results found</h3>
              <p className="text-[14px] max-w-sm mb-6" style={{ color: SUB }}>We couldn&apos;t find any products matching your current filters. Try adjusting your search criteria.</p>
              <button onClick={clearFilters} className="btn-primary">
                Clear Filters
              </button>
            </div>
          ) : (
            <>
              {/* Top Bar Desktop */}
              <div className="hidden lg:flex justify-between items-end mb-8">
                <p className="text-sm" style={{ color: SUB }}>Showing <span className="font-semibold" style={{ color: TEXT }}>{products.length}</span> results</p>
              </div>

              {/* Grid */}
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-9 md:gap-x-6">
                <AnimatePresence>
                  {products.map((product, i) => (
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.5, delay: Math.min(i, 8) * 0.05 }}
                      key={product._id}
                      className="group relative flex flex-col min-w-0"
                    >
                      {/* Colour-blocked tile */}
                      <div className={`relative aspect-[4/5] rounded-[24px] md:rounded-[28px] overflow-hidden ${isDark ? 'bg-[#2A1D17]' : TILES[i % TILES.length]}`}>
                        <div className="absolute top-3 left-3 z-20 flex flex-col gap-2 items-start">
                          {product.isNewArrival && (
                            <span className="text-[9px] font-bold tracking-[0.18em] uppercase px-2.5 py-1 rounded-full bg-[#FCF3E6]/90 text-[#500908]">NEW</span>
                          )}
                          {product.stock === 0 && (
                            <span className="text-[9px] font-bold tracking-[0.18em] uppercase px-2.5 py-1 rounded-full bg-[#0E0605]/85 text-[#FCF3E6]">SOLD OUT</span>
                          )}
                        </div>

                        <button
                          onClick={(e) => { e.preventDefault(); toggleWishlist(product); }}
                          aria-label={isInWishlist(product._id) ? 'Remove from wishlist' : 'Add to wishlist'}
                          aria-pressed={isInWishlist(product._id)}
                          className="absolute top-3 right-3 z-20 w-11 h-11 rounded-full bg-white flex items-center justify-center shadow-sm transition-transform hover:scale-105 active:scale-95"
                        >
                          <Heart size={17} className="text-[#500908]" fill={isInWishlist(product._id) ? '#500908' : 'none'} />
                        </button>

                        <Link to={`/product/${product.slug}`} className="absolute inset-0 block p-5 md:p-7" aria-label={product.name}>
                          <img loading="lazy" decoding="async"
                            src={getOptimizedImageUrl(productPhotos(product)[0]?.url || getLuxuryFallback(), { width: 400 })}
                            alt={product.name}
                            className="absolute inset-0 w-full h-full object-contain p-5 md:p-7 transition-all duration-500 ease-out group-hover:scale-105"
                            style={{ mixBlendMode: isDark ? 'normal' : 'multiply' }}
                            onError={(e) => {
                              const cat = product?.category?.name || product?.category || 'default';
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = getLuxuryFallback(cat);
                            }}
                          />
                          {(productPhotos(product)[1]?.url) && (
                            <img loading="lazy" decoding="async"
                              src={getOptimizedImageUrl(productPhotos(product)[1]?.url, { width: 400 })}
                              alt={`${product.name} alternate view`}
                              className="absolute inset-0 w-full h-full object-contain p-5 md:p-7 transition-all duration-500 ease-out opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 group-hover:scale-105"
                              style={{ mixBlendMode: isDark ? 'normal' : 'multiply' }}
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                            />
                          )}
                        </Link>

                        {/* Quick sizes (desktop hover / focus) */}
                        {product.variants && product.variants.length > 0 && (
                          <div className="absolute left-3 bottom-3 z-10 hidden md:flex gap-1 flex-wrap max-w-[60%] opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-300 pointer-events-none">
                            {Array.from(new Set(product.variants.map(v => v.size))).map(size => {
                              const stock = product.variants.filter(v => v.size === size).reduce((a, b) => a + b.stock, 0);
                              return (
                                <span key={size} className={`text-[10px] font-bold tracking-wider px-2 py-1 rounded-full ${stock === 0 ? 'bg-[#FCF3E6]/60 text-[#5C5B5A] line-through' : 'bg-[#FCF3E6]/90 text-[#0E0605]'}`}>
                                  {size}
                                </span>
                              );
                            })}
                          </div>
                        )}

                        <div className="absolute right-3 bottom-3 z-20 flex items-center gap-2">
                          <button
                            onClick={(e) => { e.preventDefault(); setQuickViewProduct(product); }}
                            aria-label="Quick view"
                            className="w-11 h-11 rounded-full bg-white flex items-center justify-center shadow-sm text-[#0E0605] transition-transform hover:scale-105 active:scale-95"
                          >
                            <Eye size={17} />
                          </button>
                          <button
                            onClick={(e) => {
                              e.preventDefault();
                              if (product.variants && product.variants.length > 0) {
                                // Navigate to PDP for size selection
                                navigate(`/product/${product.slug}`);
                              } else if (product.stock > 0 && product.isActive) {
                                addToCart(product, 1).then((result) => {
                                  if (result?.success === false) setCartError(result.message || 'Could not add to cart.');
                                });
                              }
                            }}
                            className={`w-11 h-11 rounded-full flex items-center justify-center shadow-sm transition-transform hover:scale-105 active:scale-95 ${(product.stock === 0 || !product.isActive) ? 'bg-[#DDBFA5] text-[#5C5B5A] cursor-not-allowed' : 'bg-[#0E0605] text-[#FCF3E6] hover:bg-[#500908]'}`}
                            disabled={product.stock === 0 || !product.isActive}
                            title={product.stock === 0 ? "Out of Stock" : !product.isActive ? "Currently Unavailable" : product.variants?.length > 0 ? "Select Size" : "Add to Cart"}
                            aria-label={product.stock === 0 ? "Out of stock" : !product.isActive ? "Currently unavailable" : product.variants?.length > 0 ? "Select size" : "Add to cart"}
                          >
                            <ShoppingBag size={17} />
                          </button>
                        </div>
                      </div>

                      {/* Name + price below tile */}
                      <Link to={`/product/${product.slug}`} className="pt-3.5 px-1 min-w-0">
                        <p className="text-[10px] font-bold tracking-[0.2em] uppercase mb-1" style={{ color: SUB }}>{product.brand}</p>
                        <h3 className="text-[15px] md:text-base font-playfair font-medium leading-snug truncate group-hover:text-[#500908] dark:group-hover:text-[#DDBFA5] transition-colors">{product.name}</h3>
                        <div className="flex items-center justify-between gap-2 mt-1.5">
                          {product.discountPrice ? (
                            <span className="flex items-baseline gap-2 min-w-0">
                              <span className="text-sm font-semibold" style={{ color: ACC }}>{formatPrice(product.discountPrice)}</span>
                              <span className="text-xs line-through" style={{ color: SUB }}>{formatPrice(product.price)}</span>
                            </span>
                          ) : (
                            <span className="text-sm font-semibold">{formatPrice(product.price)}</span>
                          )}
                          <span className="flex items-center gap-1 shrink-0">
                            <Star size={11} className="text-[#AC8870] fill-[#AC8870]" />
                            <span className="text-[11px] font-medium">{product.ratings?.average || '0.0'}</span>
                          </span>
                        </div>
                      </Link>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>

              {/* Pagination */}
              {pages > 1 && (
                <div className="flex justify-center mt-16 gap-2">
                  {[...Array(pages)].map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => updateParams({ page: idx + 1 })}
                      aria-label={`Page ${idx + 1}`}
                      aria-current={page === idx + 1 ? 'page' : undefined}
                      className="w-11 h-11 rounded-full flex items-center justify-center text-sm font-semibold transition-colors hover:bg-[#EAD9C2] dark:hover:bg-[#2A1D17]"
                      style={{
                        background: page === idx + 1 ? (isDark ? '#FCF3E6' : '#0E0605') : SURF,
                        color: page === idx + 1 ? (isDark ? '#0E0605' : '#FCF3E6') : TEXT,
                      }}
                    >
                      {idx + 1}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}

        </div>
      </section>

      {/* ══════════════════════════════
          3 · COLLECTION CALLOUT
      ══════════════════════════════ */}
      <section className="container-app mt-20 md:mt-28">
        <div 
          className="relative w-full rounded-[24px] overflow-hidden flex flex-col md:flex-row items-center justify-between p-10 md:p-16 lg:p-20"
          style={{ background: '#0E0605', border: '1px solid #1A1A1A' }}
        >
          <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse at 80% 50%, rgba(172,136,112,0.32) 0%, transparent 60%)' }} />
          
          <div className="relative z-10 md:w-1/2 mb-10 md:mb-0 text-center md:text-left">
            <h2 className="font-playfair text-[#FCF3E6] leading-[1.1] mb-5" style={{ fontSize: 'clamp(28px, 3.5vw, 44px)' }}>
              Need Something Extraordinary?
            </h2>
            <p className="text-[15px] leading-relaxed text-[#FCF3E6]/75 max-w-md mx-auto md:mx-0">
              Discover exclusive collections curated by our AI Concierge based on your personal aesthetic and preferences.
            </p>
          </div>

          <div className="relative z-10 flex flex-col sm:flex-row items-center gap-4">
            <button onClick={() => navigate('/concierge')} className="inline-flex items-center justify-center min-h-[52px] px-8 rounded-full bg-[#FCF3E6] text-[#0E0605] text-sm font-semibold transition-all hover:bg-[#DDBFA5] active:scale-[0.98] w-full sm:w-auto">
              Talk To Concierge
            </button>
            <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="inline-flex items-center justify-center min-h-[52px] px-8 rounded-full border border-[#DDBFA5]/50 text-[#FCF3E6] text-sm font-semibold transition-colors hover:bg-[#FCF3E6]/10 active:scale-[0.98] w-full sm:w-auto">
              Browse Collections
            </button>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════
          4 · QUICK VIEW MODAL
      ══════════════════════════════ */}
      <AnimatePresence>
        {quickViewProduct && (
          <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 lg:p-10">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-[#0E0605]/70 backdrop-blur-sm" onClick={() => setQuickViewProduct(null)} />
            
            <motion.div
              ref={quickViewDialogRef}
              role="dialog"
              aria-modal="true"
              aria-label={`Quick view: ${quickViewProduct.name}`}
              tabIndex={-1}
              initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-4xl max-h-[92dvh] overflow-y-auto lux-scroll flex flex-col md:flex-row outline-none rounded-t-[28px] sm:rounded-[28px]"
              style={{ background: isDark ? '#211713' : '#FCF3E6' }}
            >
              <button onClick={() => setQuickViewProduct(null)} aria-label="Close quick view" className="absolute top-4 right-4 z-20 w-11 h-11 rounded-full bg-white dark:bg-[#2A1D17] shadow-sm flex items-center justify-center hover:scale-105 active:scale-95 transition-transform">
                <X size={20} />
              </button>

              {/* Image */}
              <div className={`w-full md:w-1/2 aspect-[4/3] md:aspect-auto md:min-h-[480px] p-8 lg:p-12 flex items-center justify-center ${isDark ? 'bg-[#2A1D17]' : 'tile-sand'}`}>
                <img loading="lazy" decoding="async" src={getOptimizedImageUrl(productPhotos(quickViewProduct)[0]?.url || getLuxuryFallback(), { width: 800 })} alt={quickViewProduct.name} className="w-full h-auto object-contain max-h-[400px]" style={{ mixBlendMode: isDark ? 'normal' : 'multiply' }}  onError={(e) => {
                  const cat = quickViewProduct?.category?.name || quickViewProduct?.category || 'default';
                  e.currentTarget.src = getLuxuryFallback(cat);
                }} />
              </div>

              {/* Details */}
              <div className="w-full md:w-1/2 p-7 sm:p-10 lg:p-12 flex flex-col justify-center">
                <p className="text-[10px] font-bold tracking-[0.2em] uppercase mb-2" style={{ color: ACC }}>{quickViewProduct.brand}</p>
                <h2 className="font-playfair text-2xl lg:text-3xl mb-4 leading-tight">{quickViewProduct.name}</h2>
                <div className="flex items-center gap-3 mb-6">
                  {quickViewProduct.discountPrice ? (
                    <div className="flex items-end gap-4 mb-8">
                      <span className="text-2xl font-semibold" style={{ color: ACC }}>{formatPrice(quickViewProduct.discountPrice)}</span>
                      <span className="text-sm line-through" style={{ color: SUB }}>{formatPrice(quickViewProduct.price)}</span>
                    </div>
                  ) : (
                    <span className="text-2xl font-semibold mb-8 block">{formatPrice(quickViewProduct.price)}</span>
                  )}
                </div>
                <p className="text-sm leading-relaxed mb-8" style={{ color: SUB }}>
                  {quickViewProduct.description?.substring(0, 150)}...
                </p>
                
                <div className="flex gap-4 mt-auto">
                  <button 
                    onClick={async () => {
                      if (quickViewProduct.variants?.length > 0) {
                        // Variant products need a size choice on the PDP.
                        setQuickViewProduct(null);
                        navigate(`/product/${quickViewProduct.slug}`);
                        return;
                      }
                      if (quickViewProduct.stock > 0 && quickViewProduct.isActive) {
                        const result = await addToCart(quickViewProduct, 1);
                        if (result?.success === false) {
                          setCartError(result.message || 'Could not add to cart.');
                          return;
                        }
                        setQuickViewProduct(null);
                      }
                    }}
                    disabled={quickViewProduct.stock === 0 || !quickViewProduct.isActive}
                    className={`flex-1 min-h-[56px] px-6 rounded-full text-sm font-semibold transition-all flex items-center justify-center gap-3 ${quickViewProduct.stock === 0 || !quickViewProduct.isActive ? 'bg-[#DDBFA5] text-[#5C5B5A] cursor-not-allowed' : 'bg-[#0E0605] text-[#FCF3E6] hover:bg-[#500908] active:scale-[0.98] dark:bg-[#FCF3E6] dark:text-[#0E0605] dark:hover:bg-[#DDBFA5]'}`}
                  >
                    {quickViewProduct.stock === 0 ? 'Out of Stock' : !quickViewProduct.isActive ? 'Currently Unavailable' : (
                      <>
                        Add To Cart <ShoppingBag size={16} />
                      </>
                    )}
                  </button>
                  <button onClick={() => navigate(`/product/${quickViewProduct.slug}`)} aria-label="View product details" className="w-14 min-h-[56px] shrink-0 rounded-full flex items-center justify-center transition-colors hover:bg-[#EAD9C2] dark:hover:bg-[#2A1D17]" style={{ background: SURF, color: TEXT }}>
                    <ArrowRight size={18} />
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
    </MotionConfig>
  );
}
