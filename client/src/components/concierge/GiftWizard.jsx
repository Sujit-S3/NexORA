import { memo } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Gift, X } from 'lucide-react';
import { WIZARD_STEPS } from './constants';

function GiftWizard({
  onClose,
  onSelect,
  stepIndex = 0,
  wizardData = {},
}) {
  const step = WIZARD_STEPS[stepIndex];

  return (
    <div className="flex min-h-screen w-full max-w-full overflow-x-clip bg-[#FCF3E6] dark:bg-[#17100D] items-center justify-center px-4 pb-16 pt-24 font-jakarta text-[#0E0605] dark:text-white">
      <section className="w-full max-w-2xl">
        <div className="mb-8 flex items-start justify-between gap-6">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#AC8870]/25 bg-[#DDBFA5]/10 px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.24em] text-[#500908]">
              <Gift size={12} />
              Gift Concierge
            </div>
            <h1 className="font-playfair text-4xl leading-tight md:text-5xl">{step.title}</h1>
            <p className="mt-3 text-[13px] text-[#5C5B5A]">
              Step {stepIndex + 1} of {WIZARD_STEPS.length}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 rounded-full border border-[#DDBFA5]/60 px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-[#5C5B5A] transition-colors hover:border-[#AC8870]/50 hover:text-[#500908] dark:border-[#DDBFA5]/20 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none"
          >
            <X size={12} />
            Close
          </button>
        </div>

        <div className="mb-8 grid grid-cols-4 gap-2">
          {WIZARD_STEPS.map((item, index) => (
            <div key={item.id}>
              <div className={index <= stepIndex ? 'h-1 rounded-full bg-[#0E0605]' : 'h-1 rounded-full bg-[#DDBFA5]/50 dark:bg-[#17100D]'} />
              <p className={index === stepIndex ? 'mt-2 text-[8px] font-bold uppercase tracking-widest text-[#500908]' : 'mt-2 text-[8px] font-bold uppercase tracking-widest text-[#5C5B5A]'}>
                {item.id}
              </p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {step.options.map((option, index) => (
            <motion.button
              key={option}
              type="button"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.04 }}
              onClick={() => onSelect(option)}
              className={[
                'group min-h-[44px] rounded-[24px] border bg-white p-5 text-left shadow-sm transition-colors hover:border-[#AC8870] hover:bg-[#FCF3E6] dark:bg-[#17100D]/80 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none',
                wizardData[step.id] === option ? 'border-[#AC8870]/60' : 'border-[#DDBFA5]/60 dark:border-[#DDBFA5]/20',
              ].join(' ')}
            >
              <div className="flex items-center justify-between gap-4">
                <span className="text-[15px] font-medium text-[#0E0605] dark:text-white">{option}</span>
                <ArrowRight size={16} className="text-[#500908] opacity-0 transition-opacity group-hover:opacity-100 motion-reduce:transition-none" />
              </div>
            </motion.button>
          ))}
        </div>
      </section>
    </div>
  );
}

export default memo(GiftWizard);
