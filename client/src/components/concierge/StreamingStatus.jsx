import { memo } from 'react';
import { motion } from 'framer-motion';
import { STREAMING_STAGES } from './constants';

function StreamingStatus({ message, step = 1 }) {
  if (!message) return null;
  const activeIndex = Math.max(0, Math.min(STREAMING_STAGES.length - 1, Number(step || 1) - 1));

  return (
    <motion.section
      role="status"
      aria-live="polite"
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="rounded-[24px] border border-[#AC8870]/25 bg-white/75 px-4 py-4 shadow-sm backdrop-blur-xl dark:border-[#DDBFA5]/20 dark:bg-[#17100D]/80"
    >
      <div className="mb-4 flex items-center gap-2">
        <span className="h-1.5 w-1.5 rounded-full bg-[#0E0605]" />
        <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#500908]">
          {message || STREAMING_STAGES[activeIndex]}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-6">
        {STREAMING_STAGES.map((stage, index) => {
          const isActive = index === activeIndex;
          const isDone = index < activeIndex;

          return (
            <div key={stage} className="min-w-0">
              <div className="h-1 overflow-hidden rounded-full bg-[#DDBFA5]/50 dark:bg-[#17100D]">
                <motion.div
                  className="h-full rounded-full bg-[#0E0605]"
                  initial={false}
                  animate={{ width: isDone ? '100%' : isActive ? '62%' : '0%' }}
                  transition={{ duration: 0.45, ease: 'easeOut' }}
                />
              </div>
              <p className={['mt-1 truncate text-[7px] uppercase tracking-widest', isActive || isDone ? 'text-[#500908]' : 'text-[#5C5B5A]'].join(' ')}>
                {stage.replace('...', '')}
              </p>
            </div>
          );
        })}
      </div>
    </motion.section>
  );
}

export default memo(StreamingStatus);
