import { NavLink } from 'react-router-dom';
import { Home, Heart, ShoppingBag, Package, Sparkles } from 'lucide-react';
import { useCart } from '@context/CartContext';
import { useWishlist } from '@context/WishlistContext';

const itemClass = ({ isActive }) =>
  `relative flex min-h-[52px] flex-1 items-center justify-center rounded-full transition-colors ${
    isActive ? 'text-[#500908] dark:text-[#DDBFA5]' : 'text-[#5C5B5A] dark:text-[#CBB9A6]'
  }`;

export default function MobileBottomNav() {
  const { itemCount } = useCart();
  const { wishlistCount } = useWishlist();
  const badge = (count) =>
    count > 0 ? (
      <span className="absolute right-[calc(50%-18px)] top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#500908] px-1 text-[9px] font-bold text-[#FCF3E6]">
        {count}
      </span>
    ) : null;

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-[#AC8870]/25 bg-[#FCF3E6]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden dark:border-[#DDBFA5]/15 dark:bg-[#17100D]/95"
    >
      <div className="mx-auto flex max-w-xl items-stretch px-3 pt-1">
        <NavLink to="/" end className={itemClass} aria-label="Home"><Home size={22} strokeWidth={1.7} /></NavLink>
        <NavLink to="/wishlist" className={itemClass} aria-label="Wishlist"><Heart size={22} strokeWidth={1.7} />{badge(wishlistCount)}</NavLink>
        <NavLink to="/cart" className={itemClass} aria-label="Shopping bag"><ShoppingBag size={22} strokeWidth={1.7} />{badge(itemCount)}</NavLink>
        <NavLink to="/orders" className={itemClass} aria-label="Orders"><Package size={22} strokeWidth={1.7} /></NavLink>
        <NavLink to="/concierge" className={itemClass} aria-label="Concierge"><Sparkles size={22} strokeWidth={1.7} /></NavLink>
      </div>
    </nav>
  );
}
