// NexORA — Premium User Profile Dashboard
import { useAuth } from '@context/AuthContext';
import { Link } from 'react-router-dom';
import MainLogo from '@components/common/MainLogo';
import { ShoppingBag, Heart, MapPin, CreditCard, Settings, LogOut } from 'lucide-react';

const Profile = () => {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-[#FCF3E6] pb-28 pt-28 dark:bg-[#17100D] md:pt-32 lg:pb-20">
      <div className="container-app max-w-6xl">
        
        {/* User Header */}
        <div className="tile-sand relative mb-6 flex flex-col items-center justify-between gap-6 overflow-hidden rounded-[28px] border border-[#AC8870]/25 p-6 dark:bg-[#211713] sm:p-10 md:flex-row">
          <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#500908]/10 blur-[70px]"></div>
          
          <div className="relative z-10 flex min-w-0 flex-col items-center gap-5 text-center sm:flex-row sm:text-left">
            <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#AC8870]/30 bg-[#FCF3E6] shadow-[0_16px_36px_rgba(80,9,8,0.14)] dark:bg-white/5">
              {user?.avatar?.url ? (
                <img src={user.avatar.url} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
              ) : (
                <MainLogo className="w-16 h-16" />
              )}
            </div>
            <div>
              <h1 className="font-playfair text-4xl font-medium text-[#0E0605] dark:text-[#FCF3E6]">{user?.name}</h1>
              <p className="mb-3 break-all text-[#5C5B5A] dark:text-[#D8C7B4]">{user?.email}</p>
              <div className="inline-flex items-center rounded-full bg-[#0E0605] px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-[#FCF3E6]">
                {user?.role === 'admin' ? 'Admin Executive' : 'VIP Member'}
              </div>
            </div>
          </div>

          <button 
            onClick={logout}
            className="group relative z-10 inline-flex min-h-[48px] items-center gap-2 rounded-full border border-[#0E0605]/20 bg-[#FCF3E6] px-6 py-3 text-sm font-semibold text-[#0E0605] transition-colors hover:bg-[#0E0605] hover:text-[#FCF3E6] dark:border-[#DDBFA5]/30 dark:bg-white/5 dark:text-[#FCF3E6] dark:hover:bg-[#FCF3E6] dark:hover:text-[#0E0605]"
          >
            <LogOut className="w-4 h-4 group-hover:scale-110 transition-transform" /> Sign Out
          </button>
        </div>

        {/* Dashboard Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
          <Link to="/orders" className="tile-cream group block min-h-[44px] rounded-[28px] border border-[#AC8870]/20 p-7 transition-all duration-500 hover:-translate-y-1 hover:shadow-[0_20px_44px_rgba(80,9,8,0.12)] dark:bg-[#211713] sm:p-8">
            <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-full bg-[#FCF3E6] transition-transform duration-500 group-hover:scale-110 dark:bg-white/10">
              <ShoppingBag className="h-6 w-6 text-[#500908] dark:text-[#DDBFA5]" />
            </div>
            <h3 className="font-playfair mb-2 text-2xl font-medium text-[#0E0605] dark:text-[#FCF3E6]">My Orders</h3>
            <p className="text-sm text-[#5C5B5A] dark:text-[#D8C7B4]">Track, return, or buy things again.</p>
          </Link>

          <Link to="/wishlist" className="tile-rose group block min-h-[44px] rounded-[28px] border border-[#AC8870]/20 p-7 transition-all duration-500 hover:-translate-y-1 hover:shadow-[0_20px_44px_rgba(80,9,8,0.12)] dark:bg-[#211713] sm:p-8">
            <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-full bg-[#FCF3E6] transition-transform duration-500 group-hover:scale-110 dark:bg-white/10">
              <Heart className="h-6 w-6 text-[#500908] dark:text-[#DDBFA5]" />
            </div>
            <h3 className="font-playfair mb-2 text-2xl font-medium text-[#0E0605] dark:text-[#FCF3E6]">Wishlist</h3>
            <p className="text-sm text-[#5C5B5A] dark:text-[#D8C7B4]">Curate your personal luxury collection.</p>
          </Link>

          <Link to="/addresses" className="tile-clay group block min-h-[44px] rounded-[28px] border border-[#AC8870]/20 p-7 transition-all duration-500 hover:-translate-y-1 hover:shadow-[0_20px_44px_rgba(80,9,8,0.12)] dark:bg-[#211713] sm:p-8">
            <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-full bg-[#FCF3E6] transition-transform duration-500 group-hover:scale-110 dark:bg-white/10">
              <MapPin className="h-6 w-6 text-[#500908] dark:text-[#DDBFA5]" />
            </div>
            <h3 className="font-playfair mb-2 text-2xl font-medium text-[#0E0605] dark:text-[#FCF3E6]">Addresses</h3>
            <p className="text-sm text-[#5C5B5A] dark:text-[#D8C7B4]">Manage delivery locations.</p>
          </Link>

          <div className="tile-blue cursor-not-allowed rounded-[28px] border border-dashed border-[#AC8870]/40 p-7 opacity-80 dark:bg-[#211713] sm:p-8">
            <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-full bg-[#FCF3E6] dark:bg-white/10">
              <CreditCard className="h-6 w-6 text-[#5C5B5A] dark:text-[#D8C7B4]" />
            </div>
            <h3 className="font-playfair mb-2 flex items-center justify-between gap-3 text-2xl font-medium text-[#0E0605] dark:text-[#FCF3E6]">
              Payment <span className="rounded-full bg-[#FCF3E6] px-2.5 py-1 text-xs font-semibold text-[#500908] dark:bg-white/10 dark:text-[#DDBFA5]">Soon</span>
            </h3>
            <p className="text-sm text-[#5C5B5A] dark:text-[#D8C7B4]">Manage saved cards and methods.</p>
          </div>

          <Link to="/account-settings" className="tile-tan group block min-h-[44px] rounded-[28px] border border-[#AC8870]/20 p-7 transition-all duration-500 hover:-translate-y-1 hover:shadow-[0_20px_44px_rgba(80,9,8,0.12)] dark:bg-[#211713] sm:p-8">
            <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-full bg-[#FCF3E6] transition-transform duration-500 group-hover:scale-110 dark:bg-white/10">
              <Settings className="h-6 w-6 text-[#500908] dark:text-[#DDBFA5]" />
            </div>
            <h3 className="font-playfair mb-2 text-2xl font-medium text-[#0E0605] dark:text-[#FCF3E6]">Settings</h3>
            <p className="text-sm text-[#5C5B5A] dark:text-[#D8C7B4]">Update your name, avatar, and preferences.</p>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Profile;
