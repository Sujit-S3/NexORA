import { memo, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Send, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { LUXURY_COLLECTIONS } from './constants';
import { getLuxuryFallback } from '../../utils/getLuxuryFallback';
import { productPhotos } from '../../utils/productImages';
import { formatPrice } from '../../utils/formatPrice';
import { useCurrency } from '@hooks/useCurrency';
import SuggestionBar from './SuggestionBar';

function DiscoveryProductRow({ products = [], title }) {
  useCurrency();
  const [start, setStart] = useState(0);
  if (!products.length) return null;

  const maxStart = Math.max(0, products.length - 4);

  return (
    <section className="w-full">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-playfair text-lg text-[#0E0605] dark:text-white">{title}</h2>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setStart(value => Math.max(0, value - 1))}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-[#DDBFA5]/60 text-[#5C5B5A] transition-colors hover:border-[#AC8870]/50 hover:text-[#500908] dark:border-[#DDBFA5]/20 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none"
            title="Previous"
          >
            <ChevronLeft size={14} />
          </button>
          <button
            type="button"
            onClick={() => setStart(value => Math.min(maxStart, value + 1))}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-[#DDBFA5]/60 text-[#5C5B5A] transition-colors hover:border-[#AC8870]/50 hover:text-[#500908] dark:border-[#DDBFA5]/20 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none"
            title="Next"
          >
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {products.slice(start, start + 4).map(product => (
          <Link
            key={product._id || product.slug || product.name}
            to={`/product/${product.slug}`}
            className="group rounded-[24px] border border-[#DDBFA5]/60 bg-white p-3 shadow-sm transition-colors hover:border-[#AC8870]/50 dark:border-[#DDBFA5]/20 dark:bg-[#17100D]/80 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none"
          >
            <div className="mb-3 flex h-32 items-center justify-center rounded-[20px] bg-[#DDBFA5]/50 dark:bg-white/5">
              <img
                loading="lazy"
                src={productPhotos(product)[0]?.url || getLuxuryFallback()}
                alt={product.name}
                className="h-full w-full object-contain p-3"
                onError={event => {
                  event.currentTarget.src = getLuxuryFallback(product.category?.name);
                }}
              />
            </div>
            <p className="truncate text-[8px] font-bold uppercase tracking-widest text-[#5C5B5A]">{product.brand}</p>
            <h3 className="mt-1 truncate font-playfair text-[14px] text-[#0E0605] transition-colors group-hover:text-[#500908] dark:text-white motion-reduce:transition-none">
              {product.name}
            </h3>
            <p className="mt-1 text-[12px] text-[#5C5B5A] dark:text-[#DDBFA5]">{formatPrice(product.discountPrice || product.price || 0)}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}

function DiscoveryHero({
  aiHealth,
  input,
  inputRef,
  onInputChange,
  onKeyDown,
  onSelectCollection,
  onSend,
  onStartWizard,
  placeholder,
  preChatRecs = {},
}) {
  const available = aiHealth?.available !== false;

  return (
    <div className="w-full max-w-full overflow-x-clip bg-[#FCF3E6] dark:bg-[#17100D] px-4 pb-16 pt-24 font-jakarta text-[#0E0605] dark:text-white md:px-6">
      <section className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <div className="min-w-0">
          <div className="max-w-4xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#AC8870]/25 bg-[#DDBFA5]/10 px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.24em] text-[#500908]">
              <Sparkles size={11} />
              {available ? 'NexORA Intelligence Active' : 'NexORA Intelligence Offline'}
            </div>
            <h1 className="font-playfair text-5xl leading-[1.02] text-[#0E0605] dark:text-white md:text-7xl">
              The private operating system for luxury shopping.
            </h1>
            <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-[#5C5B5A] dark:text-[#DDBFA5]">
              Tell NexORA what you need and it will build the profile, curate the products, compare tradeoffs, and move you toward checkout.
            </p>
          </div>

          <div className="mt-8 rounded-[28px] border border-[#DDBFA5]/60 bg-white/80 p-3 shadow-[0_22px_80px_rgba(15,15,15,0.08)] backdrop-blur-xl dark:border-[#DDBFA5]/20 dark:bg-[#17100D]/90">
            <div className="relative">
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={event => onInputChange(event.target.value)}
                onKeyDown={onKeyDown}
                disabled={!available}
                placeholder={available ? placeholder : 'Concierge is currently unavailable...'}
                className="h-14 w-full rounded-[24px] border border-[#DDBFA5]/60 bg-white pl-6 pr-16 text-[15px] text-[#0E0605] outline-none transition-colors focus:border-[#AC8870]/50 disabled:opacity-50 dark:border-[#DDBFA5]/20 dark:bg-[#17100D] dark:text-white motion-reduce:transition-none"
              />
              <button
                type="button"
                onClick={() => onSend()}
                disabled={!input.trim() || !available}
                className="absolute bottom-2 right-2 top-2 flex w-11 items-center justify-center rounded-full bg-[#0E0605] text-[#FCF3E6] transition-colors hover:bg-[#500908] hover:text-white disabled:cursor-not-allowed disabled:opacity-35 dark:hover:bg-white dark:hover:text-black min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none"
                title="Send"
              >
                <Send size={15} />
              </button>
            </div>
            <div className="mt-3">
              <SuggestionBar disabled={!available} onSelect={onSelectCollection} />
            </div>
          </div>
        </div>

        <aside className="rounded-[28px] border border-[#AC8870]/20 bg-[#DDBFA5]/10 p-5 backdrop-blur-xl dark:border-[#DDBFA5]/20 dark:bg-[#17100D]/90">
          <p className="text-[9px] font-bold uppercase tracking-[0.24em] text-[#500908]">Launch A Journey</p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {LUXURY_COLLECTIONS.map((collection, index) => {
              const Icon = collection.icon;
              return (
                <motion.button
                  key={collection.title}
                  type="button"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.04 }}
                  onClick={() => (collection.action === 'WIZARD' ? onStartWizard() : onSelectCollection(collection.prompt))}
                  className={[
                    'group min-h-[118px] rounded-[24px] border bg-white p-3 text-left shadow-sm transition-colors hover:border-[#AC8870] hover:bg-[#FCF3E6] dark:bg-[#17100D] min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none',
                    'border-[#DDBFA5]/60',
                  ].join(' ')}
                >
                  <Icon size={17} className="text-[#500908]" />
                  <p className="mt-5 font-playfair text-[14px] leading-tight text-[#0E0605] transition-colors group-hover:text-[#500908] dark:text-white motion-reduce:transition-none">
                    {collection.title}
                  </p>
                </motion.button>
              );
            })}
          </div>
        </aside>
      </section>

      <section className="mx-auto mt-12 grid max-w-7xl gap-8">
        <DiscoveryProductRow title="Executive Essentials" products={preChatRecs.executiveEssentials} />
        <DiscoveryProductRow title="Recommended Today" products={preChatRecs.recommendedToday} />
        <DiscoveryProductRow title="CEO Picks" products={preChatRecs.ceoPicks} />
        <DiscoveryProductRow title="New Arrivals" products={preChatRecs.newArrivals} />
      </section>
    </div>
  );
}

export default memo(DiscoveryHero);
