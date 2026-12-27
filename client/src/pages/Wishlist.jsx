// NexORA — Premium Wishlist Component

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, Trash2, ShoppingBag } from 'lucide-react';
import { useWishlist } from '@context/WishlistContext';
import { useCart } from '@context/CartContext';
import { formatPrice } from '../utils/formatPrice';
import { useCurrency } from '@hooks/useCurrency';
import { getLuxuryFallback } from '../utils/getLuxuryFallback';
import { productPhotos } from '../utils/productImages';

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
    if (loading) return <p role="status" className="section container-app">Loading your wishlist…</p>;
    if (error) return <div className="section container-app"><p role="alert">{error}</p><button onClick={syncWishlist}>Retry</button></div>;
    return (
      <div className="bg-transparent min-h-screen pt-32 pb-20 flex items-center justify-center">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center p-10 glass-panel max-w-lg mx-auto"
        >
          <div className="w-20 h-20 bg-gray-100 dark:bg-white/5 rounded-full flex items-center justify-center mx-auto mb-6">
            <Heart className="w-10 h-10 text-gray-400" />
          </div>
          <h2 className="text-3xl font-display font-bold text-[#111827] dark:text-[#F5F5F5] mb-4 tracking-tight">Your wishlist is empty</h2>
          <p className="text-[#6B7280] dark:text-[#9CA3AF] mb-8">Save items you love and buy them when you&apos;re ready.</p>
          <Link to="/products" className="btn-premium bg-gradient-to-r from-[#D4AF37] to-[#B38945] border-none text-white">Explore Collections</Link>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="section container-app pt-32 pb-20 min-h-screen">
      <div className="flex justify-between items-end mb-12">
        <div>
          <h1 className="text-4xl md:text-5xl font-display font-bold text-[#111827] dark:text-[#F5F5F5] tracking-tight mb-2">My Wishlist</h1>
          <p className="text-[#6B7280] dark:text-[#9CA3AF]">{wishlistItems.length} curated {wishlistItems.length === 1 ? 'item' : 'items'}</p>
        </div>
        <button 
          onClick={clearWishlist}
          className="text-sm font-medium text-red-500 hover:text-red-600 transition-colors"
        >
          Clear All
        </button>
      </div>

      {moveError && (
        <div role="alert" className="mb-6 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-500">
          {moveError}
        </div>
      )}
        
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <AnimatePresence>
          {wishlistItems.map((product) => (
            <motion.div
              key={product.wishlistItemId || product._id}
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.3 }}
              className="glass-panel p-4 flex flex-col group relative overflow-hidden rounded-[2rem] hover:border-[#D4AF37]/50 transition-colors duration-300"
            >
              <button 
                aria-label={'Remove ' + product.name + ' from wishlist'}
                onClick={() => removeFromWishlist(product._id, product.wishlistItemId)}
                className="absolute top-6 right-6 z-10 w-8 h-8 rounded-full bg-white/80 dark:bg-black/50 backdrop-blur-md flex items-center justify-center text-gray-500 hover:text-red-500 hover:bg-white transition-all opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
              >
                <Trash2 className="w-4 h-4" />
              </button>

              <Link to={`/product/${product.slug || product._id}`} className="relative h-64 mb-4 rounded-[1.5rem] overflow-hidden bg-white dark:bg-[#05070A]">
                <img loading="lazy"
                  src={productPhotos(product)[0]?.url || getLuxuryFallback(product.category?.name || product.category)}
                  alt={product.name}
                  className="w-full h-full object-contain p-4 group-hover:scale-110 transition-transform duration-700 mix-blend-multiply dark:mix-blend-normal" 
                 onError={(e) => {
                   e.currentTarget.onerror = null;
                   e.currentTarget.src = getLuxuryFallback(product.category?.name || product.category || 'default');
                 }} />
              </Link>
              
              <div className="flex flex-col flex-1 justify-end">
                <h3 className="font-semibold text-lg text-[#111827] dark:text-[#F5F5F5] truncate mb-1">
                  {product.name} {product.size ? `(Size: ${product.size})` : ''}
                </h3>
                <span className="text-[#D4AF37] font-bold text-xl mb-4">{formatPrice(product.discountPrice ?? product.price ?? 0)}</span>
                {!!product.variants?.length && <label className="mb-3">Size and color
                  <select className="block w-full" value={choices[product.wishlistItemId || product._id] ||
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
                    className="w-full btn-glass py-3 flex items-center justify-center gap-2 group/btn opacity-50 cursor-not-allowed"
                  >
                    <span>Currently Unavailable</span>
                  </button>
                ) : (
                  <button 
                    onClick={() => handleAddToCart(product)}
                    disabled={movingProductId === product._id}
                    className="w-full btn-glass py-3 flex items-center justify-center gap-2 group/btn"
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
  );
};

export default Wishlist;
