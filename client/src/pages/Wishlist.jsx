// NexORA — Premium Wishlist Component

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, MotionConfig, AnimatePresence } from 'framer-motion';
import { Heart, Trash2, ShoppingBag } from 'lucide-react';
import { useWishlist } from '@context/WishlistContext';
import { useCart } from '@context/CartContext';
import { formatPrice } from '../utils/formatPrice';
import { useCurrency } from '@hooks/useCurrency';
import { getLuxuryFallback } from '../utils/getLuxuryFallback';
import { productPhotos } from '../utils/productImages';

const TILES = ['tile-sand', 'tile-clay', 'tile-tan', 'tile-blue', 'tile-rose', 'tile-cream'];

const Wishlist = () => {
  useCurrency();
  const { wishlistItems, removeFromWishlist, clearWishlist, syncWishlist, loading, error } = useWishlist();
  const { addToCart, transferSavedItem } = useCart();
  const navigate = useNavigate();
  const [moveError, setMoveError] = useState('');
  const [movingProductId, setMovingProductId] = useState('');
  const [choices, setChoices] = useState({});

  const handleAddToCart = async (product) => {
    setMoveError('');
    const selected = product.variants?.find(v => v._id === choices[product.wishlistItemId || product._id]);
    if (product.variants?.length && !selected && !product.size) {
      setMoveError('Choose a size and color before moving this item.');
      return;
    }
    setMovingProductId(product._id);
    if (transferSavedItem) {
      const result = await transferSavedItem(product.wishlistItemId, 'cart', selected?._id);
      syncWishlist();
      setMovingProductId('');
      if (result.success) navigate('/cart');
      else if (result.message?.includes('select a size')) navigate(`/product/${product.slug || product._id}`);
      else setMoveError(result.message);
      return;
    }
    // 1. Add to Cart with preferred size if exists
    const result = await addToCart(product, 1, selected?.size || product.size || '', selected?.color ?? (product.color || ''));
    
    // 2. Confirm success
    if (result && result.success) {
      // 3. Remove from Wishlist
      const removeResult = await removeFromWishlist(product._id, product.wishlistItemId);
      if (!removeResult?.success) {
        setMoveError('The item was added to your cart but could not be removed from the wishlist.');
        setMovingProductId('');
        return;
      }
      // 4. Navigate to cart or let UI naturally refresh
      navigate('/cart');
    } else {
      if (result?.message?.includes('select a size')) {
        // Redirect to product page to select size
        navigate(`/product/${product.slug || product._id}`);
      } else {
        setMoveError(result?.message || 'Could not move this item to your cart. Your wishlist was not changed.');
      }
    }
    setMovingProductId('');
  };

  if (wishlistItems.length === 0) {
    if (loading) return <p role="status" className="container-app pt-32 pb-20 min-h-screen text-[#5C5B5A] dark:text-[#C9B096]">Loading your wishlist…</p>;
    if (error) return (
      <div className="container-app pt-32 pb-20 min-h-screen">
        <div className="max-w-lg mx-auto text-center rounded-[28px] bg-[#FFF9EF] dark:bg-[#211713] p-8 sm:p-12">
          <p role="alert" className="text-[#500908] dark:text-[#DDBFA5] mb-6">{error}</p>
          <button onClick={syncWishlist} className="btn-primary">Retry</button>
        </div>
      </div>
    );
    return (
      <div className="min-h-screen pt-28 md:pt-36 pb-24 container-app flex items-start sm:items-center justify-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="text-center px-7 py-12 sm:p-14 rounded-[28px] bg-[#FFF9EF] dark:bg-[#211713] max-w-lg w-full mx-auto"
        >
          <div className="w-20 h-20 tile-clay dark:bg-[#2A1D17] rounded-full flex items-center justify-center mx-auto mb-7">
            <Heart className="w-9 h-9 text-[#500908] dark:text-[#DDBFA5]" />
          </div>
          <h2 className="text-3xl sm:text-4xl font-playfair font-medium text-[#0E0605] dark:text-[#FCF3E6] mb-4">Your wishlist is empty</h2>
          <p className="text-[#5C5B5A] dark:text-[#C9B096] leading-relaxed mb-9">Save items you love and buy them when you&apos;re ready.</p>
          <Link to="/products" className="btn-primary w-full sm:w-auto">Explore Collections</Link>
        </motion.div>
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
    <div className="container-app pt-28 md:pt-36 pb-24 min-h-screen overflow-x-clip">
      <div className="flex flex-wrap justify-between items-end gap-4 mb-9 md:mb-12">
        <div>
          <p className="eyebrow mb-3">Saved for later</p>
          <h1 className="text-4xl md:text-5xl font-playfair font-medium text-[#0E0605] dark:text-[#FCF3E6] mb-2">My Wishlist</h1>
          <p className="text-[#5C5B5A] dark:text-[#C9B096]">{wishlistItems.length} curated {wishlistItems.length === 1 ? 'item' : 'items'}</p>
        </div>
        <button
          onClick={clearWishlist}
          className="inline-flex items-center min-h-[44px] px-5 rounded-full text-sm font-semibold text-[#500908] dark:text-[#DDBFA5] bg-[#FFF9EF] dark:bg-[#211713] transition-colors hover:bg-[#E7CFC4] dark:hover:bg-[#2A1D17]"
        >
          Clear All
        </button>
      </div>

      {moveError && (
        <div role="alert" className="mb-7 rounded-[20px] bg-[#E7CFC4]/70 dark:bg-[#2A1D17] px-5 py-4 text-sm text-[#500908] dark:text-[#DDBFA5]">
          {moveError}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-10 md:gap-x-6">
        <AnimatePresence>
          {wishlistItems.map((product, i) => (
            <motion.div
              key={product.wishlistItemId || product._id}
              layout
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="group relative flex flex-col min-w-0"
            >
              <div className={`relative aspect-[4/5] rounded-[24px] md:rounded-[28px] overflow-hidden dark:bg-[#2A1D17] ${TILES[i % TILES.length]}`}>
                <button
                  aria-label={'Remove ' + product.name + ' from wishlist'}
                  onClick={() => removeFromWishlist(product._id, product.wishlistItemId)}
                  className="absolute top-3 right-3 z-10 w-11 h-11 rounded-full bg-white flex items-center justify-center shadow-sm text-[#500908] transition-transform hover:scale-105 active:scale-95"
                >
                  <Trash2 className="w-[17px] h-[17px]" />
                </button>
                <Link to={`/product/${product.slug || product._id}`} className="absolute inset-0 flex items-center justify-center p-5 md:p-7" aria-label={product.name}>
                  <img loading="lazy" decoding="async"
                    src={productPhotos(product)[0]?.url || getLuxuryFallback(product.category?.name || product.category)}
                    alt={product.name}
                    className="max-w-full max-h-full object-contain group-hover:scale-105 transition-transform duration-500 mix-blend-multiply dark:mix-blend-normal"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = getLuxuryFallback(product.category?.name || product.category || 'default');
                    }} />
                </Link>
              </div>

              <div className="flex flex-col flex-1 pt-3.5 px-1 min-w-0">
                <h3 className="font-playfair font-medium text-[15px] md:text-base text-[#0E0605] dark:text-[#FCF3E6] truncate mb-1">
                  {product.name} {product.size ? `(Size: ${product.size})` : ''}
                </h3>
                <span className="text-sm font-semibold text-[#500908] dark:text-[#DDBFA5] mb-4">{formatPrice(product.discountPrice ?? product.price ?? 0)}</span>
                {!!product.variants?.length && <label className="mb-3 text-[13px] font-medium text-[#5C5B5A] dark:text-[#C9B096]">Size and color
                  <select className="input-premium !min-h-[52px] !px-4 mt-2 text-sm w-full" value={choices[product.wishlistItemId || product._id] ||
                    product.variants.find(v => v.size === product.size && v.color === product.color)?._id || ''}
                    onChange={e => setChoices({ ...choices, [product.wishlistItemId || product._id]: e.target.value })}>
                    <option value="">Select an option</option>
                    {product.variants.map(v => <option key={v._id} value={v._id} disabled={!v.stock || v.availability === false}>
                      {[v.size, v.color].filter(Boolean).join(' / ')}
                    </option>)}
                  </select>
                </label>}

                {product.stock === 0 || product.isActive === false ? (
                  <button
                    disabled
                    className="mt-auto w-full min-h-[52px] px-5 rounded-full bg-[#DDBFA5]/60 dark:bg-[#2A1D17] text-[#5C5B5A] dark:text-[#A18483] text-sm font-semibold flex items-center justify-center gap-2 cursor-not-allowed"
                  >
                    <span>Currently Unavailable</span>
                  </button>
                ) : (
                  <button
                    onClick={() => handleAddToCart(product)}
                    disabled={movingProductId === product._id}
                    className="mt-auto w-full min-h-[52px] px-5 rounded-full bg-[#0E0605] text-[#FCF3E6] text-sm font-semibold flex items-center justify-center gap-2 transition-all hover:bg-[#500908] active:scale-[0.98] disabled:opacity-60 dark:bg-[#FCF3E6] dark:text-[#0E0605] dark:hover:bg-[#DDBFA5]"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>{movingProductId === product._id ? 'Moving...' : 'Add to Cart'}</span>
                  </button>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
    </MotionConfig>
  );
};

export default Wishlist;
