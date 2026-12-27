import { memo, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Eye,
  GitCompare,
  Heart,
  PackageCheck,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Zap,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { getLuxuryFallback } from '../../utils/getLuxuryFallback';
import { formatPrice } from '../../utils/formatPrice';
import { useCurrency } from '@hooks/useCurrency';
import { getProductImage } from './utils';

function LuxuryProductCard({
  index = 0,
  inCompare = false,
  isWishlisted = false,
  onAddCart,
  onCompare,
  onFindSimilar,
  onQuickView,
  onToggleWishlist,
  product,
}) {
  useCurrency();
  const matchScore = Math.round(product?.matchScore || product?.score || product?.match || 0);
  const image = getProductImage(product, getLuxuryFallback);
  const availability = product?.availability || ((product?.stock || 0) > 0 ? 'In stock' : 'Sold out');
  const collection = product?.collection || product?.category?.name || 'Luxury collection';
  const rating = Number(product?.ratings?.average || product?.rating || 5);
  const luxuryNotes = useMemo(() => {
    const notes = [
      product?.reasonBadge,
      product?.luxuryNotes,
      product?.material ? `${product.material} finish` : null,
      product?.isBestSeller ? 'Best seller' : null,
      product?.isNewArrival ? 'New arrival' : null,
    ].filter(Boolean);

    return notes.slice(0, 3);
  }, [product]);

  const [cartError, setCartError] = useState('');
  const addToCart = async () => {
    const variant = product?.variants?.[0];
    const result = await onAddCart?.(product, 1, variant?.size || '', variant?.color || '');
    setCartError(result?.success === false ? (result.message || 'Could not add to cart.') : '');
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04, duration: 0.32, ease: 'easeOut' }}
      className="group flex min-h-[520px] w-[292px] max-w-[85vw] shrink-0 snap-start flex-col overflow-hidden rounded-[24px] border border-[#DDBFA5]/60 bg-white shadow-[0_18px_55px_rgba(15,15,15,0.08)] transition-all hover:-translate-y-0.5 hover:border-[#AC8870]/50 hover:shadow-[0_22px_65px_rgba(15,15,15,0.12)] dark:border-[#DDBFA5]/20 dark:bg-[#17100D] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
    >
      <div className="relative flex h-56 items-center justify-center overflow-hidden border-b border-[#DDBFA5]/60 bg-[#DDBFA5]/50 dark:border-[#DDBFA5]/20 dark:bg-white/5">
        {matchScore > 0 && (
          <div className="absolute left-3 top-3 z-10 inline-flex items-center gap-1 rounded-full border border-[#AC8870]/30 bg-black/75 px-2.5 py-1 text-[10px] font-bold text-[#500908] backdrop-blur">
            <Sparkles size={10} />
            {matchScore}% match
          </div>
        )}
        <button
          type="button"
          onClick={() => onToggleWishlist?.(product)}
          className="absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-[#0E0605]/10 bg-white text-[#500908] shadow-sm transition-colors hover:border-[#AC8870]/40 hover:text-[#500908] dark:border-white/10 dark:bg-white min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none"
          title={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
        >
          <Heart size={14} fill={isWishlisted ? '#500908' : 'none'} className={isWishlisted ? 'text-[#500908]' : ''} />
        </button>
        <motion.img
          src={image}
          alt={product?.name}
          loading="lazy"
          className="h-full w-full object-contain p-5"
          whileHover={{ scale: 1.045 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          onError={event => {
            event.currentTarget.onerror = null;
            const catName = typeof product?.category === 'object' ? product?.category?.name : product?.category;
            event.currentTarget.src = getLuxuryFallback(catName);
          }}
        />
        {(product?.stock || 0) <= 0 && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/60">
            <span className="rounded-full border border-red-300/30 bg-black/70 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-red-300">
              Sold out
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="mb-2 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-[9px] font-bold uppercase tracking-[0.2em] text-[#5C5B5A]">{product?.brand || 'NexORA'}</p>
            <h3 className="mt-1 line-clamp-2 font-playfair text-[17px] leading-tight text-[#0E0605] transition-colors group-hover:text-[#500908] dark:text-white motion-reduce:transition-none">
              {product?.name}
            </h3>
          </div>
          <div className="flex shrink-0 items-center gap-1 rounded-full border border-[#AC8870]/20 px-2 py-1 text-[10px] text-[#500908]">
            <Star size={10} fill="#500908" />
            {Number.isFinite(rating) ? rating.toFixed(1) : '5.0'}
          </div>
        </div>

        <p className="text-[9px] font-bold uppercase tracking-widest text-[#500908]/80">{collection}</p>

        <div className="my-3 flex items-end justify-between gap-3">
          <div>
            <p className="text-[20px] font-light text-[#0E0605] dark:text-white">{formatPrice(product?.discountPrice || product?.price || 0)}</p>
            {product?.discountPrice && product?.price && product.discountPrice < product.price && (
              <p className="text-[10px] text-[#5C5B5A] line-through">{formatPrice(product.price)}</p>
            )}
          </div>
          <span className={(product?.stock || 0) > 0 ? 'text-[10px] font-semibold text-emerald-500' : 'text-[10px] font-semibold text-red-400'}>
            {availability}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 text-[10px] text-[#5C5B5A]">
          <div className="rounded-[20px] border border-[#DDBFA5]/60 px-2.5 py-2 dark:border-[#DDBFA5]/20">
            <ShieldCheck size={12} className="mb-1 text-[#500908]" />
            {product?.warranty || 'Authenticity verified'}
          </div>
          <div className="rounded-[20px] border border-[#DDBFA5]/60 px-2.5 py-2 dark:border-[#DDBFA5]/20">
            <PackageCheck size={12} className="mb-1 text-[#500908]" />
            {product?.delivery || product?.deliveryEstimate || 'Priority delivery'}
          </div>
        </div>

        {luxuryNotes.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {luxuryNotes.map(note => (
              <span key={note} className="rounded-full border border-[#AC8870]/20 bg-[#DDBFA5]/10 px-2 py-1 text-[9px] text-[#500908] dark:text-[#DDBFA5]">
                {note}
              </span>
            ))}
          </div>
        )}

        {(product?.aiExplanation || product?.recommendationReason) && (
          <p className="mt-3 line-clamp-3 text-[11px] leading-relaxed text-[#5C5B5A] dark:text-[#DDBFA5]">
            {product.aiExplanation || product.recommendationReason}
          </p>
        )}

        <div className="mt-auto grid grid-cols-6 gap-1.5 pt-4">
          <Link
            to={`/product/${product?.slug}`}
            className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-[20px] border border-[#DDBFA5]/60 py-2 text-[9px] font-bold uppercase tracking-widest text-[#5C5B5A] transition-colors hover:border-[#AC8870] hover:text-[#500908] dark:border-[#DDBFA5]/20 dark:text-[#DDBFA5] min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none"
          >
            <Eye size={11} />
            View
          </Link>
          <button
            type="button"
            onClick={() => onQuickView?.(product)}
            className="inline-flex items-center justify-center rounded-[20px] border border-[#DDBFA5]/60 text-[#5C5B5A] transition-colors hover:border-[#AC8870]/50 hover:text-[#500908] dark:border-[#DDBFA5]/20 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none"
            title="Quick view"
          >
            <Zap size={12} />
          </button>
          <button
            type="button"
            onClick={() => onCompare?.(product)}
            className={[
              'inline-flex min-h-[44px] items-center justify-center rounded-[20px] border transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none',
              inCompare
                ? 'border-[#AC8870]/50 bg-[#DDBFA5]/10 text-[#500908]'
                : 'border-[#DDBFA5]/60 text-[#5C5B5A] hover:border-[#AC8870]/50 hover:text-[#500908] dark:border-[#DDBFA5]/20',
            ].join(' ')}
            title="Compare"
          >
            <GitCompare size={12} />
          </button>
          <button
            type="button"
            onClick={() => onFindSimilar?.(product)}
            className="inline-flex items-center justify-center rounded-[20px] border border-[#DDBFA5]/60 text-[#5C5B5A] transition-colors hover:border-[#AC8870]/50 hover:text-[#500908] dark:border-[#DDBFA5]/20 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none"
            title="Find similar"
          >
            <Search size={12} />
          </button>
          <button
            type="button"
            onClick={addToCart}
            disabled={(product?.stock || 0) <= 0}
            className="inline-flex items-center justify-center rounded-[20px] bg-[#0E0605] text-[#FCF3E6] transition-colors hover:bg-[#500908] hover:text-white disabled:cursor-not-allowed disabled:opacity-35 dark:hover:bg-white dark:hover:text-black min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none"
            title="Add to cart"
          >
            <ShoppingBag size={12} />
          </button>
        </div>
      </div>
      {cartError && <p role="alert" className="px-4 pb-3 text-xs text-red-500">{cartError}</p>}
    </motion.article>
  );
}

// buildRecommendationSessions() rebuilds session/product objects from scratch
// on every streamed token, so reference equality alone would re-render every
// card on every chunk. Compare by product identity instead of object identity.
function arePropsEqual(prevProps, nextProps) {
  const productKey = (p) => p?._id || p?.slug || p?.name;
  return (
    productKey(prevProps.product) === productKey(nextProps.product) &&
    prevProps.index === nextProps.index &&
    prevProps.inCompare === nextProps.inCompare &&
    prevProps.isWishlisted === nextProps.isWishlisted &&
    prevProps.onAddCart === nextProps.onAddCart &&
    prevProps.onCompare === nextProps.onCompare &&
    prevProps.onFindSimilar === nextProps.onFindSimilar &&
    prevProps.onQuickView === nextProps.onQuickView &&
    prevProps.onToggleWishlist === nextProps.onToggleWishlist
  );
}

export default memo(LuxuryProductCard, arePropsEqual);
