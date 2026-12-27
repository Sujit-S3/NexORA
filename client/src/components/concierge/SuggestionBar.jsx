import { memo } from 'react';
import { Sparkles } from 'lucide-react';
import { QUICK_SUGGESTIONS } from './constants';

function SuggestionBar({ disabled = false, onSelect, suggestions = QUICK_SUGGESTIONS }) {
  return (
    <div className="flex max-w-full gap-2 overflow-x-auto pb-1 scrollbar-hide">
      {suggestions.map(suggestion => (
        <button
          key={suggestion}
          type="button"
          onClick={() => onSelect?.(suggestion)}
          disabled={disabled}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#DDBFA5]/70 bg-[#FCF3E6] px-4 py-2 hover:bg-[#DDBFA5]/35 text-[10px] font-semibold text-[#5C5B5A] transition-colors hover:border-[#AC8870]/40 hover:text-[#500908] disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#DDBFA5]/20 dark:bg-[#17100D] dark:text-[#DDBFA5] min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none"
        >
          <Sparkles size={10} className="text-[#500908]" />
          {suggestion}
        </button>
      ))}
    </div>
  );
}

export default memo(SuggestionBar);
