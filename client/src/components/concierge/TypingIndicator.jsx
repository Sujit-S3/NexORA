import { memo } from 'react';

function TypingIndicator() {
  return (
    <div role="status" aria-live="polite" className="inline-flex items-center gap-2 rounded-full border border-[#AC8870]/20 bg-[#DDBFA5]/10 px-3 py-2">
      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#0E0605] motion-reduce:animate-none" />
      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#0E0605] motion-reduce:animate-none" style={{ animationDelay: '120ms' }} />
      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#0E0605] motion-reduce:animate-none" style={{ animationDelay: '240ms' }} />
      <span className="text-[10px] font-bold uppercase tracking-widest text-[#500908]">Curating</span>
    </div>
  );
}

export default memo(TypingIndicator);
