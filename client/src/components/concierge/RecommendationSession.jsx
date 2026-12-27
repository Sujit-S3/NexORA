import { memo } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, CheckCircle, RotateCcw, Sparkles } from 'lucide-react';
import LuxuryProductCard from './LuxuryProductCard';
import { shouldShowRetry } from './utils';

function RecommendationSession({
  compareProducts = [],
  index = 0,
  isInWishlist,
  isLatest = false,
  loading = false,
  onAction,
  onAddCart,
  onCompare,
  onFindSimilar,
  onQuickView,
  onRetry,
  onToggleWishlist,
  session,
}) {
  const retryVisible = shouldShowRetry(session, isLatest, loading);

  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.32 }}
      className="overflow-hidden rounded-[28px] border border-[#DDBFA5]/60 bg-white/80 shadow-[0_22px_70px_rgba(15,15,15,0.08)] backdrop-blur-xl dark:border-[#DDBFA5]/20 dark:bg-[#17100D]/90"
    >
      <header className="border-b border-[#DDBFA5]/60 px-5 py-4 dark:border-[#DDBFA5]/20">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <p className="mb-1 text-[9px] font-bold uppercase tracking-[0.24em] text-[#500908]">Recommendation Session</p>
            <h2 className="font-playfair text-2xl leading-tight text-[#0E0605] dark:text-white">{session.goal}</h2>
          </div>
          <div className="grid shrink-0 grid-cols-3 gap-2 text-center">
            <div className="rounded-[20px] border border-[#DDBFA5]/60 px-3 py-2 dark:border-[#DDBFA5]/20">
              <p className="text-[8px] uppercase tracking-widest text-[#5C5B5A]">Intent</p>
              <p className="mt-1 max-w-[120px] truncate text-[11px] text-[#0E0605] dark:text-white">{session.detectedIntent}</p>
            </div>
            <div className="rounded-[20px] border border-[#DDBFA5]/60 px-3 py-2 dark:border-[#DDBFA5]/20">
              <p className="text-[8px] uppercase tracking-widest text-[#5C5B5A]">Filters</p>
              <p className="mt-1 text-[11px] text-[#0E0605] dark:text-white">{session.filters?.length || 0}</p>
            </div>
            <div className="rounded-[20px] border border-[#DDBFA5]/60 px-3 py-2 dark:border-[#DDBFA5]/20">
              <p className="text-[8px] uppercase tracking-widest text-[#5C5B5A]">Found</p>
              <p className="mt-1 text-[11px] text-[#0E0605] dark:text-white">{session.productsFound}</p>
            </div>
          </div>
        </div>

        {session.filters?.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {session.filters.slice(0, 8).map(filter => (
              <span key={`${filter.key}-${filter.value}`} className="rounded-full border border-[#AC8870]/20 bg-[#DDBFA5]/10 px-2.5 py-1 text-[9px] text-[#500908] dark:text-[#DDBFA5]">
                {filter.label}: {filter.value}
              </span>
            ))}
          </div>
        )}
      </header>

      {session.products?.length > 0 && (
        <div className="border-b border-[#DDBFA5]/60 px-5 py-5 dark:border-[#17100D]">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles size={14} className="text-[#500908]" />
              <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#5C5B5A]">Curated Products</p>
            </div>
            <p className="text-[10px] text-[#5C5B5A]">Products first, rationale next</p>
          </div>
          <div className="flex snap-x gap-4 overflow-x-auto pb-2 scrollbar-hide">
            {session.products.map((product, productIndex) => (
              <LuxuryProductCard
                key={product._id || product.slug || product.name}
                product={product}
                index={productIndex}
                onAddCart={onAddCart}
                onToggleWishlist={onToggleWishlist}
                isWishlisted={isInWishlist?.(product._id)}
                onCompare={onCompare}
                inCompare={compareProducts.some(item => item._id === product._id)}
                onFindSimilar={onFindSimilar}
                onQuickView={onQuickView}
              />
            ))}
          </div>
        </div>
      )}

      <div className="space-y-4 px-5 py-5">
        {session.explanation && (
          <div className="rounded-[24px] border border-[#DDBFA5]/60 bg-white/68 p-4 dark:border-[#DDBFA5]/20 dark:bg-white/5/66">
            <p className="mb-2 text-[9px] font-bold uppercase tracking-[0.22em] text-[#500908]">AI Explanation</p>
            <p className="whitespace-pre-wrap text-[14px] leading-relaxed text-[#0E0605] dark:text-[#DDBFA5]">{session.explanation}</p>
          </div>
        )}

        {session.actionConfirmed && (
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1.5 text-[11px] text-emerald-500">
            <CheckCircle size={12} />
            {session.actionProduct ? `Updated ${session.actionProduct}` : 'Action completed'}
          </div>
        )}

        {retryVisible && (
          <button
            type="button"
            onClick={() => onRetry?.(session.userPrompt)}
            className="inline-flex items-center gap-2 rounded-full border border-[#AC8870]/30 bg-[#DDBFA5]/10 px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-[#500908] transition-colors hover:bg-[#500908] hover:text-[#FCF3E6] min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none"
          >
            <RotateCcw size={12} />
            Retry request
          </button>
        )}

        {session.suggestedActions?.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {session.suggestedActions.map(action => (
              <button
                key={action}
                type="button"
                onClick={() => onAction?.(action)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#DDBFA5]/60 px-3 py-1.5 text-[10px] font-semibold text-[#5C5B5A] transition-colors hover:border-[#AC8870]/50 hover:text-[#500908] dark:border-[#DDBFA5]/20 dark:text-[#DDBFA5] min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none"
              >
                <AlertCircle size={11} />
                {action}
              </button>
            ))}
          </div>
        )}
      </div>
    </motion.article>
  );
}

// buildRecommendationSessions() rebuilds every session object from scratch on
// every streamed token, so reference equality would re-render the entire
// conversation history on each chunk. Bail out when the session's actual
// rendered content hasn't changed, even though its object reference has.
function sessionsContentEqual(a, b) {
  if (a === b) return true;
  if (!a || !b) return false;
  if (
    a.id !== b.id ||
    a.explanation !== b.explanation ||
    a.productsFound !== b.productsFound ||
    a.skill !== b.skill ||
    a.actionConfirmed !== b.actionConfirmed ||
    a.actionProduct !== b.actionProduct ||
    a.products.length !== b.products.length ||
    a.suggestedActions.length !== b.suggestedActions.length
  ) {
    return false;
  }
  const productKey = (p) => p?._id || p?.slug || p?.name;
  return a.products.every((p, i) => productKey(p) === productKey(b.products[i]));
}

function arePropsEqual(prevProps, nextProps) {
  return (
    prevProps.isLatest === nextProps.isLatest &&
    prevProps.loading === nextProps.loading &&
    prevProps.index === nextProps.index &&
    prevProps.isInWishlist === nextProps.isInWishlist &&
    prevProps.compareProducts === nextProps.compareProducts &&
    prevProps.onAction === nextProps.onAction &&
    prevProps.onAddCart === nextProps.onAddCart &&
    prevProps.onCompare === nextProps.onCompare &&
    prevProps.onFindSimilar === nextProps.onFindSimilar &&
    prevProps.onQuickView === nextProps.onQuickView &&
    prevProps.onRetry === nextProps.onRetry &&
    prevProps.onToggleWishlist === nextProps.onToggleWishlist &&
    sessionsContentEqual(prevProps.session, nextProps.session)
  );
}

export default memo(RecommendationSession, arePropsEqual);
