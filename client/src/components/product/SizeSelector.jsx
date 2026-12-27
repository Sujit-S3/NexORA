import React, { useState } from 'react';
import { motion, MotionConfig, AnimatePresence } from 'framer-motion';
import { Ruler, AlertTriangle, CheckCircle2 } from 'lucide-react';

export default function SizeSelector({ 
  variants = [], 
  selectedSize, 
  setSelectedSize, 
  sizeError, 
  setSizeError, 
  setShowSizeGuide,
  fitRecommendation // From AI
}) {
  const [isMobileSheetOpen, setIsMobileSheetOpen] = useState(false);

  // Group by size (ignoring color for the size selector itself if color is handled separately)
  const uniqueSizes = Array.from(new Set(variants.map(v => v.size)));

  const handleSelect = (size) => {
    setSelectedSize(size);
    setSizeError(false);
    setIsMobileSheetOpen(false);
  };

  const recommendedSize = fitRecommendation?.recommendedSize;
  const confidence = fitRecommendation?.confidence;
  const fitWarnings = fitRecommendation?.fitWarnings || [];
  const reasoning = fitRecommendation?.reasoning || [];

  const DesktopSelector = () => (
    <div className="w-full">
      <div className="flex items-center justify-between mb-3">
        <span className="text-[12px] font-bold tracking-widest uppercase text-[#5C5B5A] dark:text-[#C9B096]">Select Size</span>
        <button onClick={() => setShowSizeGuide(true)} className="inline-flex items-center gap-1 min-h-[44px] px-2 -mr-2 text-[12px] font-semibold uppercase tracking-widest hover:underline text-[#500908] dark:text-[#DDBFA5]">
          <Ruler size={12} /> Size Guide
        </button>
      </div>

      {recommendedSize && (
        <div className="mb-4 p-4 rounded-[20px] tile-clay dark:bg-[#2A1D17] relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-[#500908] dark:bg-[#DDBFA5]" />
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-[12px] font-bold uppercase tracking-widest text-[#500908] dark:text-[#DDBFA5] flex items-center gap-2">
              <CheckCircle2 size={14} /> Recommended Size: {recommendedSize}
            </h4>
            <span className="text-[12px] font-bold text-[#500908] dark:text-[#DDBFA5]">{confidence}% Match</span>
          </div>
          <ul className="text-[12px] text-[#5C5B5A] dark:text-[#C9B096] space-y-1 ml-5 list-disc">
            {reasoning.map((r, i) => <li key={i}>{r}</li>)}
          </ul>
        </div>
      )}

      {fitWarnings.length > 0 && (
        <div className="mb-4 p-4 rounded-[20px] bg-[#E7CFC4]/70 dark:bg-[#2A1D17] text-[#500908] dark:text-[#DDBFA5] text-[12px] flex items-start gap-2">
          <AlertTriangle size={14} className="shrink-0 mt-0.5" />
          <div className="flex flex-col gap-1">
            {fitWarnings.map((w, i) => <span key={i}>{w}</span>)}
          </div>
        </div>
      )}

      <div className={`grid grid-cols-3 sm:grid-cols-4 gap-2.5 transition-colors duration-300 ${sizeError ? 'p-2 -m-2 rounded-[24px] bg-[#E7CFC4]/60 dark:bg-[#2A1D17]' : ''}`}>
        {uniqueSizes.map(size => {
          // Find stock across colors for this size (simplified for now)
          const stock = variants.filter(v => v.size === size).reduce((a, b) => a + b.stock, 0);
          const isSelected = selectedSize === size;
          const isRecommended = size === recommendedSize;

          return (
            <button 
              key={size}
              disabled={stock === 0}
              onClick={() => handleSelect(size)}
              aria-pressed={isSelected}
              className={`relative min-h-[52px] px-3 flex flex-col items-center justify-center rounded-full transition-all active:scale-95
                ${stock === 0 ? 'opacity-40 cursor-not-allowed bg-[#DDBFA5]/40 dark:bg-[#2A1D17] line-through' :
                  isSelected ? 'bg-[#0E0605] text-[#FCF3E6] dark:bg-[#FCF3E6] dark:text-[#0E0605] z-10' :
                  isRecommended ? 'bg-[#FFF9EF] dark:bg-[#2A1D17] ring-2 ring-[#500908] dark:ring-[#DDBFA5] hover:bg-[#F3E4CC] dark:hover:bg-[#3A2A22]' :
                  'bg-[#FFF9EF] dark:bg-[#2A1D17] hover:bg-[#F3E4CC] dark:hover:bg-[#3A2A22]'}`}
            >
              <span className="text-[13px] font-bold">{size}</span>
              {isRecommended && !isSelected && <span className="absolute -top-2 bg-[#500908] text-[#FCF3E6] text-[9px] font-bold px-1.5 py-0.5 rounded-full">✓</span>}
              {stock > 0 && stock <= 3 && !isSelected && <span className="text-[10px] text-[#500908] dark:text-[#DDBFA5] font-bold leading-tight">{stock} left</span>}
            </button>
          );
        })}
      </div>
      {sizeError && <p role="alert" className="text-[#500908] dark:text-[#DDBFA5] text-[13px] mt-3 font-semibold">Please select a size.</p>}
    </div>
  );

  return (
    <MotionConfig reducedMotion="user">
    <>
      {/* Desktop (Hidden on mobile) */}
      <div className="hidden md:block w-full">
        <DesktopSelector />
      </div>

      {/* Mobile (Hidden on desktop) */}
      <div className="block md:hidden w-full">
        <div className="flex items-center justify-between mb-3">
          <span className="text-[12px] font-bold tracking-widest uppercase text-[#5C5B5A] dark:text-[#C9B096]">Size</span>
          <button onClick={() => setShowSizeGuide(true)} className="inline-flex items-center min-h-[44px] px-2 -mr-2 text-[12px] font-semibold uppercase tracking-widest text-[#500908] dark:text-[#DDBFA5]">Size Guide</button>
        </div>
        <button 
          onClick={() => setIsMobileSheetOpen(true)}
          className={`w-full min-h-[56px] px-5 rounded-full flex items-center justify-between gap-3 bg-[#FFF9EF] dark:bg-[#2A1D17] ${sizeError ? 'ring-2 ring-[#500908] dark:ring-[#DDBFA5]' : ''}`}
        >
          <span className={selectedSize ? "font-semibold text-sm" : "text-[#5C5B5A] dark:text-[#C9B096] text-sm"}>
            {selectedSize ? `Size: ${selectedSize}` : 'Select Size'}
          </span>
          <span className="text-[#500908] dark:text-[#DDBFA5] text-sm font-semibold shrink-0">{recommendedSize && !selectedSize ? `Recommended: ${recommendedSize}` : 'Change'}</span>
        </button>
        {sizeError && <p role="alert" className="text-[#500908] dark:text-[#DDBFA5] text-[13px] mt-2 font-semibold">Please select a size.</p>}
      </div>

      {/* Mobile Bottom Sheet */}
      <AnimatePresence>
        {isMobileSheetOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setIsMobileSheetOpen(false)}
              className="fixed inset-0 bg-[#0E0605]/60 backdrop-blur-sm z-[100] md:hidden"
            />
            <motion.div 
              initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="fixed bottom-0 left-0 right-0 bg-[#FCF3E6] dark:bg-[#211713] rounded-t-[28px] z-[101] p-6 pt-4 shadow-2xl md:hidden max-h-[88dvh] overflow-y-auto" style={{ paddingBottom: 'calc(2rem + env(safe-area-inset-bottom))' }}
            >
              <div className="w-12 h-1.5 bg-[#DDBFA5] dark:bg-[#3A2A22] rounded-full mx-auto mb-6" aria-hidden="true" />
              <DesktopSelector />
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
    </MotionConfig>
  );
}