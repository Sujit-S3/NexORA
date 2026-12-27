import { memo } from 'react';
import { JOURNEY_STAGES } from './constants';
import { formatStageLabel } from './utils';

function JourneyTimeline({ currentStage }) {
  const activeIndex = JOURNEY_STAGES.findIndex(stage => stage.id === currentStage);

  return (
    <nav aria-label="Shopping journey" className="w-full overflow-x-auto scrollbar-hide">
      <div className="flex min-w-max items-center gap-0 px-1">
        {JOURNEY_STAGES.map((stage, index) => {
          const Icon = stage.icon;
          const isActive = stage.id === currentStage;
          const isPast = activeIndex >= 0 && index < activeIndex;

          return (
            <div key={stage.id} className="flex items-center">
              <div
                className={[
                  'flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[8px] font-bold uppercase tracking-widest transition-colors',
                  isActive
                    ? 'border-[#AC8870]/40 bg-[#DDBFA5]/10 text-[#500908]'
                    : isPast
                      ? 'border-[#AC8870]/20 text-[#500908]/60'
                      : 'border-transparent text-[#5C5B5A] dark:text-[#5C5B5A]',
                ].join(' ')}
                title={formatStageLabel(stage.id)}
              >
                <Icon size={10} />
                <span>{stage.label}</span>
              </div>
              {index < JOURNEY_STAGES.length - 1 && (
                <div
                  className={[
                    'h-px w-5 transition-colors',
                    isPast || isActive ? 'bg-[#DDBFA5]/30' : 'bg-[#DDBFA5]/50 dark:bg-white/10',
                  ].join(' ')}
                />
              )}
            </div>
          );
        })}
      </div>
    </nav>
  );
}

export default memo(JourneyTimeline);
