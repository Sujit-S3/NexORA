import { memo } from 'react';
import {
  CreditCard,
  GitCompare,
  RotateCcw,
  Save,
  Search,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';

function ActionCenter({
  cartCount = 0,
  compareCount = 0,
  compareLoading = false,
  onCheckout,
  onCompare,
  onContinueShopping,
  onExploreCollection,
  onFindSimilar,
  onSaveSession,
}) {
  const actions = [
    {
      label: compareLoading ? 'Comparing' : 'Compare',
      icon: GitCompare,
      onClick: onCompare,
      disabled: compareCount < 2 || compareLoading,
      meta: `${compareCount}/3`,
    },
    {
      label: 'Find Similar',
      icon: Search,
      onClick: onFindSimilar,
    },
    {
      label: 'Explore Collection',
      icon: Sparkles,
      onClick: onExploreCollection,
    },
    {
      label: 'Checkout',
      icon: CreditCard,
      onClick: onCheckout,
      disabled: cartCount < 1,
      meta: `${cartCount}`,
    },
    {
      label: 'Continue Shopping',
      icon: ShoppingBag,
      onClick: onContinueShopping,
    },
    {
      label: 'Save Session',
      icon: Save,
      onClick: onSaveSession,
    },
  ];

  return (
    <section className="overflow-hidden rounded-[24px] border border-[#DDBFA5]/60 bg-white/75 backdrop-blur-xl dark:border-[#DDBFA5]/20 dark:bg-[#17100D]/80">
      <div className="flex items-center justify-between border-b border-[#DDBFA5]/60 px-4 py-3 dark:border-[#DDBFA5]/20">
        <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-[#500908]">Action Center</p>
        <RotateCcw size={12} className="text-[#5C5B5A]" />
      </div>
      <div className="grid grid-cols-2 gap-2 p-3">
        {actions.map(action => {
          const Icon = action.icon;
          return (
            <button
              key={action.label}
              type="button"
              onClick={action.onClick}
              disabled={action.disabled}
              className="flex min-h-[64px] flex-col justify-between rounded-[20px] border border-[#DDBFA5]/60 bg-white px-3 py-2.5 text-left transition-colors hover:border-[#AC8870]/50 hover:text-[#500908] disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#DDBFA5]/20 dark:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none"
            >
              <div className="flex items-center justify-between">
                <Icon size={14} className="text-[#500908]" />
                {action.meta && <span className="text-[9px] text-[#5C5B5A]">{action.meta}</span>}
              </div>
              <span className="text-[10px] font-semibold uppercase tracking-widest text-[#0E0605] dark:text-[#DDBFA5]">
                {action.label}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export default memo(ActionCenter);
