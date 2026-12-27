import { memo } from 'react';

function LoadingState({ label = 'Preparing concierge workspace' }) {
  return (
    <div className="flex min-h-[360px] items-center justify-center px-6 py-12">
      <div className="text-center">
        <div className="mx-auto mb-4 h-11 w-11 animate-pulse rounded-full border border-[#AC8870]/30 bg-[#DDBFA5]/10 motion-reduce:animate-none" />
        <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#500908]">{label}</p>
      </div>
    </div>
  );
}

export default memo(LoadingState);
