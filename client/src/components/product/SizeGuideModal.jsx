import { motion, MotionConfig } from 'framer-motion';
import { X, Ruler, RefreshCcw } from 'lucide-react';
import DOMPurify from 'dompurify';
import useModalA11y from '@hooks/useModalA11y';

export default function SizeGuideModal({ isOpen, onClose, sizeChart }) {
  const dialogRef = useModalA11y(isOpen, onClose);

  if (!isOpen) return null;

  // Fallback if no sizeChart object provided (e.g. legacy HTML)
  if (!sizeChart || typeof sizeChart !== 'object') {
    const sanitizedHtml = DOMPurify.sanitize(sizeChart || 'Size chart unavailable.');
    return (
      <MotionConfig reducedMotion="user">
      <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="absolute inset-0 bg-[#0E0605]/70 backdrop-blur-sm" />
        <motion.div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="size-guide-title-legacy"
          tabIndex={-1}
          initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
          className="relative w-full max-w-2xl rounded-t-[28px] sm:rounded-[28px] overflow-hidden p-7 sm:p-10 max-h-[92dvh] overflow-y-auto bg-[#FCF3E6] dark:bg-[#211713] outline-none"
        >
          <button onClick={onClose} aria-label="Close size guide" className="absolute top-4 right-4 w-11 h-11 flex items-center justify-center rounded-full bg-white dark:bg-[#2A1D17] shadow-sm hover:scale-105 active:scale-95 transition-transform z-10">
            <X size={16} />
          </button>
          <h2 id="size-guide-title-legacy" className="font-playfair font-medium text-3xl mb-8 text-center text-[#0E0605] dark:text-[#FCF3E6]">Size Guide</h2>
          <div className="prose prose-sm max-w-none dark:prose-invert" dangerouslySetInnerHTML={{ __html: sanitizedHtml }} />
        </motion.div>
      </div>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 md:p-8">
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-[#0E0605]/60 backdrop-blur-md"
      />
      <motion.div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="size-guide-title"
        tabIndex={-1}
        initial={{ opacity: 0, y: 50, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 50, scale: 0.95 }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="relative w-full max-w-3xl rounded-t-[28px] sm:rounded-[28px] overflow-hidden bg-[#FCF3E6] dark:bg-[#211713] flex flex-col max-h-[92dvh] outline-none"
      >
        {/* Header */}
        <div className="px-6 sm:px-8 py-5 flex items-center justify-between gap-4 sticky top-0 bg-[#FCF3E6]/90 dark:bg-[#211713]/90 backdrop-blur-xl z-20">
          <div>
            <h2 id="size-guide-title" className="font-playfair font-medium text-2xl text-[#0E0605] dark:text-[#FCF3E6]">Size Guide</h2>
            {sizeChart.brand && <p className="text-[10px] uppercase tracking-widest text-[#5C5B5A] dark:text-[#C9B096] mt-1">{sizeChart.brand} • {sizeChart.name}</p>}
          </div>
          <button onClick={onClose} aria-label="Close size guide" className="w-11 h-11 shrink-0 flex items-center justify-center rounded-full bg-white dark:bg-[#2A1D17] shadow-sm hover:scale-105 active:scale-95 transition-transform text-[#0E0605] dark:text-[#FCF3E6]">
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="px-6 sm:px-8 pb-8 overflow-y-auto" style={{ scrollbarWidth: 'thin' }}>

          {/* Measurement Table */}
          {sizeChart.columns && sizeChart.rows && (
            <div className="mb-12">
              <h3 className="text-[12px] font-bold uppercase tracking-widest text-[#500908] dark:text-[#DDBFA5] mb-5 flex items-center gap-2">
                <Ruler size={16} /> Measurements
              </h3>
              <div className="overflow-x-auto -mx-1 px-1">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#AC8870]/40">
                      {sizeChart.columns.map((col, i) => (
                        <th key={i} className="py-3.5 px-4 font-playfair text-sm text-[#5C5B5A] dark:text-[#C9B096] whitespace-nowrap">{col}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {sizeChart.rows.map((row, i) => (
                      <tr key={i} className="border-b border-[#AC8870]/20 hover:bg-[#F3E4CC]/70 dark:hover:bg-[#2A1D17] transition-colors">
                        <td className="py-3.5 px-4 font-semibold text-[#0E0605] dark:text-[#FCF3E6] whitespace-nowrap">{row.label}</td>
                        {sizeChart.columns.slice(1).map((col, j) => (
                          <td key={j} className="py-3.5 px-4 text-sm text-[#5C5B5A] dark:text-[#C9B096] whitespace-nowrap">
                            {row.measurements[col] || '-'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* How To Measure & Fit Notes */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
            <div className="p-6 rounded-[24px] tile-cream dark:bg-[#2A1D17]">
              <h4 className="font-playfair font-medium text-lg text-[#0E0605] dark:text-[#FCF3E6] mb-3">How to Measure</h4>
              <p className="text-sm leading-relaxed text-[#5C5B5A] dark:text-[#C9B096]">{sizeChart.howToMeasure}</p>
            </div>
            <div className="p-6 rounded-[24px] tile-clay dark:bg-[#2A1D17]">
              <h4 className="font-playfair font-medium text-lg text-[#500908] dark:text-[#DDBFA5] mb-3">Fit Recommendation</h4>
              <p className="text-sm leading-relaxed text-[#500908] dark:text-[#DDBFA5]">{sizeChart.fitRecommendation}</p>
            </div>
          </div>

          {/* Model & Returns */}
          <div className="flex flex-col md:flex-row gap-8 pt-8 border-t border-[#AC8870]/25">
            {sizeChart.modelInfo && (
              <div className="flex-1">
                <span className="text-[10px] uppercase tracking-widest text-[#5C5B5A] dark:text-[#C9B096] block mb-1">Model Information</span>
                <p className="text-[13px] text-[#0E0605] dark:text-[#FCF3E6]">{sizeChart.modelInfo}</p>
              </div>
            )}
            {sizeChart.returnPolicy && (
              <div className="flex-1 flex items-start gap-3">
                <RefreshCcw size={16} className="text-[#AC8870] shrink-0 mt-0.5" />
                <div>
                  <span className="text-[10px] uppercase tracking-widest text-[#5C5B5A] dark:text-[#C9B096] block mb-1">Returns</span>
                  <p className="text-[13px] text-[#0E0605] dark:text-[#FCF3E6]">{sizeChart.returnPolicy}</p>
                </div>
              </div>
            )}
          </div>

        </div>
      </motion.div>
    </div>
    </MotionConfig>
  );
}