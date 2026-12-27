import { memo } from 'react';
import { motion } from 'framer-motion';
import { Award, CheckCircle, Minus, ShoppingBag, X } from 'lucide-react';
import { getLuxuryFallback } from '../../utils/getLuxuryFallback';
import { formatPrice } from '../../utils/formatPrice';
import { useCurrency } from '@hooks/useCurrency';
import { getProductImage } from './utils';

function CompareTable({ data, onAddCart, onClose }) {
  useCurrency();
  if (!data) return null;

  const { cons, products = [], pros, rows = [], verdict } = data;
  const winner = products.find(product => product.name === verdict?.winner);

  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      className="overflow-hidden rounded-[28px] border border-[#AC8870]/30 bg-white/90 shadow-[0_22px_70px_rgba(15,15,15,0.08)] backdrop-blur-xl dark:border-[#DDBFA5]/20 dark:bg-[#17100D]/90"
    >
      <div className="flex items-center justify-between border-b border-[#DDBFA5]/60 px-5 py-4 dark:border-[#DDBFA5]/20">
        <div>
          <p className="text-[9px] font-bold uppercase tracking-[0.24em] text-[#500908]">Product Comparison</p>
          <h2 className="mt-1 font-playfair text-xl text-[#0E0605] dark:text-white">{products.length} pieces compared</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-[#DDBFA5]/60 text-[#5C5B5A] transition-colors hover:border-[#AC8870]/50 hover:text-[#500908] dark:border-[#DDBFA5]/20 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none"
          title="Close comparison"
        >
          <X size={14} />
        </button>
      </div>

      <div className="overflow-x-auto max-w-full">
        <table className="w-full min-w-[760px]">
          <thead>
            <tr>
              <th className="w-40 px-5 py-4 text-left text-[9px] uppercase tracking-widest text-[#5C5B5A]">Attribute</th>
              {products.map(product => (
                <th key={product._id || product.name} className="border-l border-[#DDBFA5]/60 px-5 py-4 text-left dark:border-[#17100D]">
                  <div className="mb-3 flex h-20 items-center justify-center rounded-[20px] bg-[#DDBFA5]/40 dark:bg-white/5">
                    <img loading="lazy" decoding="async"
                      src={getProductImage(product, getLuxuryFallback)}
                      alt={product.name}
                      className="h-full w-full object-contain p-2"
                      onError={event => {
                        event.currentTarget.src = getLuxuryFallback(product?.category?.name);
                      }}
                    />
                  </div>
                  <p className="text-[8px] font-bold uppercase tracking-widest text-[#5C5B5A]">{product.brand}</p>
                  <p className="mt-1 font-playfair text-[14px] font-normal text-[#0E0605] dark:text-white">{product.name}</p>
                  <p className="mt-1 text-[12px] text-[#500908] dark:text-[#DDBFA5]">{formatPrice(product.discountPrice || product.price || 0)}</p>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIndex) => (
              <tr key={`${row.field}-${rowIndex}`} className={rowIndex % 2 === 0 ? 'bg-[#FCF3E6] dark:bg-[#17100D]' : 'bg-white/60 dark:bg-[#17100D]'}>
                <td className="px-5 py-3 text-[11px] font-semibold text-[#5C5B5A]">{row.field}</td>
                {row.values?.map((value, valueIndex) => (
                  <td key={`${row.field}-${valueIndex}`} className="border-l border-[#DDBFA5]/60 px-5 py-3 text-[12px] leading-relaxed text-[#0E0605] dark:border-[#17100D] dark:text-[#DDBFA5]">
                    {value}
                  </td>
                ))}
              </tr>
            ))}
            {(pros || cons) && (
              <tr className="border-t border-[#DDBFA5]/60 dark:border-[#DDBFA5]/20">
                <td className="px-5 py-4 align-top text-[11px] font-semibold text-[#5C5B5A]">Pros / Cons</td>
                {products.map(product => (
                  <td key={product._id || product.name} className="border-l border-[#DDBFA5]/60 px-5 py-4 align-top dark:border-[#17100D]">
                    {pros?.[product._id]?.map(item => (
                      <p key={item} className="mb-2 flex items-start gap-1.5 text-[11px] text-emerald-500">
                        <CheckCircle size={12} className="mt-0.5 shrink-0" />
                        {item}
                      </p>
                    ))}
                    {cons?.[product._id]?.map(item => (
                      <p key={item} className="mb-2 flex items-start gap-1.5 text-[11px] text-red-400">
                        <Minus size={12} className="mt-0.5 shrink-0" />
                        {item}
                      </p>
                    ))}
                  </td>
                ))}
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {verdict && (
        <div className="flex flex-col gap-3 border-t border-[#AC8870]/20 bg-[#DDBFA5]/10 px-5 py-4 md:flex-row md:items-center">
          <Award size={18} className="text-[#500908]" />
          <div className="min-w-0 flex-1">
            <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-[#500908]">Concierge Verdict</p>
            <p className="mt-1 text-[13px] leading-relaxed text-[#0E0605] dark:text-white">
              <strong>{verdict.winner}</strong>: {verdict.reason}
            </p>
          </div>
          {winner && (
            <button
              type="button"
              onClick={() => onAddCart?.(winner, 1, winner?.variants?.length > 0 ? winner.variants[0].size : '')}
              className="inline-flex items-center justify-center gap-2 rounded-[20px] bg-[#0E0605] px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-[#FCF3E6] transition-colors hover:bg-[#500908] hover:text-white dark:hover:bg-white dark:hover:text-black motion-reduce:transition-none"
            >
              <ShoppingBag size={13} />
              Add Winner
            </button>
          )}
        </div>
      )}
    </motion.section>
  );
}

export default memo(CompareTable);
