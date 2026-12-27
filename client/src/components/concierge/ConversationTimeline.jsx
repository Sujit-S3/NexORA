import { memo } from 'react';
import {
  Clock,
  CreditCard,
  GitCompare,
  Heart,
  Package,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';

const ICONS = {
  cart: ShoppingBag,
  checkout: CreditCard,
  compare: GitCompare,
  message: Sparkles,
  products: Package,
  wishlist: Heart,
};

function ConversationTimeline({ events = [] }) {
  const visibleEvents = events.slice(-8).reverse();

  return (
    <section className="overflow-hidden rounded-[24px] border border-[#DDBFA5]/60 bg-white/70 backdrop-blur-xl dark:border-[#DDBFA5]/20 dark:bg-[#17100D]/80">
      <div className="border-b border-[#DDBFA5]/60 px-4 py-3 dark:border-[#DDBFA5]/20">
        <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-[#500908]">Conversation Timeline</p>
      </div>
      <div role="log" aria-live="polite" className="max-h-64 space-y-1 overflow-y-auto p-3 scrollbar-hide">
        {visibleEvents.length === 0 ? (
          <p className="px-2 py-4 text-[12px] leading-relaxed text-[#5C5B5A]">
            Actions, comparisons, carts, and checkout steps will appear here as backend events arrive.
          </p>
        ) : (
          visibleEvents.map((event, index) => {
            const Icon = ICONS[event.type] || Clock;
            return (
              <div key={`${event.ts || index}-${event.label}`} className="flex items-start gap-2.5 rounded-[20px] px-2 py-2">
                <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#AC8870]/25 bg-[#DDBFA5]/10">
                  <Icon size={11} className="text-[#500908]" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] leading-snug text-[#0E0605] dark:text-[#FCF3E6]">{event.label}</p>
                  {event.ts && (
                    <p className="mt-1 text-[8px] uppercase tracking-widest text-[#5C5B5A]">
                      {new Date(event.ts).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}

export default memo(ConversationTimeline);
