import { memo } from 'react';
import { Download, RotateCcw, Sparkles } from 'lucide-react';
import JourneyTimeline from './JourneyTimeline';
import { formatStageLabel } from './utils';

function Header({
  aiHealth,
  cartCount = 0,
  currentStage,
  onExportMemory,
  onStartOver,
  sessionGoal,
}) {
  const available = aiHealth?.available !== false;

  return (
    <header className="sticky top-16 z-30 border-b border-[#DDBFA5]/60 bg-[#FCF3E6]/90 px-4 py-3 backdrop-blur-xl dark:border-[#DDBFA5]/20 dark:bg-[#17100D]/90 md:px-6">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="font-playfair text-xl text-[#0E0605] dark:text-white">Private Concierge</h1>
            <span
              className={[
                'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[8px] font-bold uppercase tracking-widest',
                available
                  ? 'border-[#AC8870]/30 bg-[#DDBFA5]/10 text-[#500908]'
                  : 'border-red-400/25 bg-red-500/10 text-red-400',
              ].join(' ')}
            >
              <span className={available ? 'h-1.5 w-1.5 rounded-full bg-[#0E0605]' : 'h-1.5 w-1.5 rounded-full bg-red-400'} />
              {available ? 'Live AI' : 'Offline'}
            </span>
          </div>
          <p className="mt-1 truncate text-[11px] text-[#5C5B5A] dark:text-[#5C5B5A]">
            {sessionGoal || `${formatStageLabel(currentStage)} luxury shopping workspace`}
          </p>
        </div>

        <div className="min-w-0 flex-1 xl:max-w-3xl">
          <JourneyTimeline currentStage={currentStage} />
        </div>

        <div className="flex items-center justify-between gap-2 xl:justify-end">
          <div className="hidden items-center gap-2 rounded-full border border-[#DDBFA5]/60 px-3 py-1.5 text-[9px] uppercase tracking-widest text-[#5C5B5A] dark:border-[#DDBFA5]/20 dark:text-[#5C5B5A] sm:flex">
            <Sparkles size={11} className="text-[#500908]" />
            {cartCount} cart
          </div>
          <button
            type="button"
            onClick={onExportMemory}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#DDBFA5]/60 text-[#5C5B5A] transition-colors hover:border-[#AC8870]/50 hover:text-[#500908] dark:border-[#DDBFA5]/20 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none"
            title="Save concierge session"
          >
            <Download size={15} />
          </button>
          <button
            type="button"
            onClick={onStartOver}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#DDBFA5]/60 text-[#5C5B5A] transition-colors hover:border-[#AC8870]/50 hover:text-[#500908] dark:border-[#DDBFA5]/20 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none"
            title="Start over"
          >
            <RotateCcw size={15} />
          </button>
        </div>
      </div>
    </header>
  );
}

export default memo(Header);
