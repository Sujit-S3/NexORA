import { memo } from 'react';
import { Gem, Sparkles } from 'lucide-react';
import SuggestionBar from './SuggestionBar';

function EmptyState({ disabled = false, onSelectSuggestion }) {
  return (
    <section className="rounded-[28px] border border-[#DDBFA5]/60 bg-white/75 p-8 text-center shadow-sm backdrop-blur-xl dark:border-[#DDBFA5]/20 dark:bg-[#17100D]/80">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-[#AC8870]/25 bg-[#DDBFA5]/10">
        <Gem size={20} className="text-[#500908]" />
      </div>
      <p className="text-[9px] font-bold uppercase tracking-[0.24em] text-[#500908]">Concierge Workspace</p>
      <h2 className="mt-2 font-playfair text-3xl text-[#0E0605] dark:text-white">Start with a goal.</h2>
      <p className="mx-auto mt-3 max-w-xl text-[14px] leading-relaxed text-[#5C5B5A]">
        NexORA will turn your request into a shopping profile, ranked products, and next best actions.
      </p>
      <div className="mx-auto mt-6 max-w-3xl">
        <SuggestionBar disabled={disabled} onSelect={onSelectSuggestion} />
      </div>
      <Sparkles size={16} className="mx-auto mt-6 text-[#500908]" />
    </section>
  );
}

export default memo(EmptyState);
