import React, { useEffect } from 'react';
import { NavLink, Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  Home, Package, Folder, FileText, Users, MessageSquare, Ticket, BarChart2,
  Shield, Settings, CreditCard, Truck, LogOut, ChevronRight, Sparkles, BrainCircuit
} from 'lucide-react';
import MainLogo from '@components/common/MainLogo';
import { useAuth } from '@context/AuthContext';
import ThemeToggle from '@components/common/ThemeToggle';

const SIDEBAR_MAIN = [
  { label: 'Executive Board', path: '/admin', icon: Home, end: true },
  { label: 'Storefront', path: '/', icon: Sparkles, end: true },
  { label: 'Catalog', path: '/admin/products', icon: Package },
  { label: 'Categories', path: '/admin/categories', icon: Folder },
  { label: 'Size Charts', path: '/admin/sizes', icon: Folder },
  { label: 'Orders', path: '/admin/orders', icon: FileText },
  { label: 'Customers', path: '/admin/customers', icon: Users },
  { label: 'Reviews', path: '/admin/reviews', icon: MessageSquare },
  { label: 'Discounts', path: '/admin/discounts', icon: Ticket },
  { label: 'Analytics', path: '/admin/analytics', icon: BarChart2 },
  { label: 'Reports', path: '/admin/reports', icon: FileText },
];

const SIDEBAR_STORE = [
  { label: 'Staff & Users', path: '/admin/users', icon: Users },
  { label: 'Roles & Access', path: '/admin/roles', icon: Shield },
  { label: 'Payments', path: '/admin/payments', icon: CreditCard },
  { label: 'Shipping', path: '/admin/shipping', icon: Truck },
  { label: 'Store Settings', path: '/admin/settings', icon: Settings },
];

const SIDEBAR_AI = [
  { label: 'AI Studio', path: '/admin/ai-studio', icon: BrainCircuit, highlight: true },
  { label: 'AI Test', path: '/admin/ai-test', icon: Sparkles },
];

const AdminLayout = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  // Removed forced dark mode so global ThemeToggle can control the dashboard theme!

  const isActive = (path, end) => {
    if (end) return location.pathname === path;
    return location.pathname.startsWith(path);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.altKey && e.key.toLowerCase() === 'h') {
        navigate('/');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [navigate]);

  return (
    <div className="flex flex-col lg:flex-row min-h-screen w-full max-w-full overflow-x-clip bg-[#FCF3E6] dark:bg-[#17100D] text-[#0E0605] dark:text-white font-jakarta transition-colors duration-300 motion-reduce:transition-none">
      
      {/* ── Executive Sidebar ── */}
      <aside className="w-full lg:w-64 shrink-0 flex flex-col bg-[#FCF3E6] lg:bg-white dark:bg-[#17100D] border-b lg:border-b-0 lg:border-r border-[#DDBFA5]/60 dark:border-white/5 lg:h-screen lg:sticky lg:top-0 lg:overflow-y-auto lux-scroll relative transition-colors duration-300 motion-reduce:transition-none">
        
        {/* Subtle clay gradient glow */}
        <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-b from-[#500908]/5 to-transparent pointer-events-none" />

        {/* Logo Area */}
        <Link to="/" className="flex items-center gap-4 px-4 py-4 lg:px-8 lg:py-8 border-b border-[#DDBFA5]/60 dark:border-white/5 relative z-10 hover:opacity-80 transition-opacity group min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none">
          <MainLogo className="w-11 h-11 drop-shadow-[0_0_10px_rgba(172,136,112,0.3)] group-hover:scale-105 transition-transform duration-300 motion-reduce:transition-none" showText={false} />
          <div className="flex flex-col">
            <span className="font-playfair font-bold tracking-widest text-[#0E0605] dark:text-white text-xl uppercase leading-none mb-1">NexORA</span>
            <div className="flex items-center gap-2">
              <span className="text-[9px] font-bold tracking-[0.3em] text-[#500908] dark:text-[#DDBFA5] uppercase">Executive</span>
            </div>
            <span className="text-[10px] font-extrabold tracking-wide text-[#0E0605] dark:text-white mt-1.5">
              Press <span className="text-[#0E0605] dark:text-white font-black px-1.5 py-0.5 bg-black/10 dark:bg-white/20 rounded-full shadow-sm border border-[#0E0605]/10 dark:border-white/10">Alt+H</span> to go back to Home
            </span>
          </div>
        </Link>

        {/* Navigation */}
        <div className="flex gap-6 overflow-x-auto px-4 py-3 lg:block lg:flex-1 lg:space-y-8 lg:py-6 relative z-10">
          
          {/* Main Section */}
          <div className="shrink-0">
            <h4 className="text-[9px] font-bold text-[#5C5B5A] uppercase tracking-[0.2em] mb-4 px-4">Primary</h4>
            <nav className="flex gap-1 lg:block lg:space-y-1">
              {SIDEBAR_MAIN.map((item) => (
                <NavLink
                  key={item.label} to={item.path}
                  className={`flex items-center justify-between px-4 py-3 rounded-full lg:rounded-[20px] whitespace-nowrap min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] transition-all motion-reduce:transition-none duration-300 text-[12px] font-medium tracking-wide
                    ${isActive(item.path, item.end)
                      ? 'bg-[#DDBFA5]/35 dark:bg-white/5 text-[#500908] border border-[#AC8870]/20 shadow-[0_0_15px_rgba(172,136,112,0.05)]' 
                      : 'text-[#5C5B5A] dark:text-[#DDBFA5] hover:text-[#0E0605] dark:hover:text-white hover:bg-[#FCF3E6] dark:hover:bg-white/5 border border-transparent'
                    }`}
                >
                  <div className="flex items-center gap-3">
                    <item.icon className={`w-4 h-4 ${isActive(item.path, item.end) ? 'text-[#500908]' : 'opacity-70'}`} />
                    {item.label}
                  </div>
                  {isActive(item.path, item.end) && <ChevronRight className="w-3 h-3 opacity-50" />}
                </NavLink>
              ))}
            </nav>
          </div>

          {/* AI Intelligence Section */}
          <div className="shrink-0">
            <h4 className="flex items-center gap-2 text-[9px] font-bold text-[#500908] uppercase tracking-[0.2em] mb-4 px-4">
              <Sparkles size={10} /> Intelligence
            </h4>
            <nav className="flex gap-1 lg:block lg:space-y-1">
              {SIDEBAR_AI.map((item) => (
                <NavLink
                  key={item.label} to={item.path}
                  className={`flex items-center justify-between px-4 py-3 rounded-full lg:rounded-[20px] whitespace-nowrap min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] transition-all motion-reduce:transition-none duration-300 text-[12px] font-medium tracking-wide
                    ${isActive(item.path) 
                      ? 'bg-[rgba(172,136,112,0.1)] text-[#500908] border border-[#AC8870]/30 shadow-[0_0_20px_rgba(172,136,112,0.1)]' 
                      : 'text-[#500908]/80 hover:text-[#500908] hover:bg-[rgba(172,136,112,0.05)] border border-transparent'
                    }`}
                >
                  <div className="flex items-center gap-3">
                    <item.icon className="w-4 h-4" />
                    {item.label}
                  </div>
                </NavLink>
              ))}
            </nav>
          </div>

          {/* Operations Section */}
          <div className="shrink-0">
            <h4 className="text-[9px] font-bold text-[#5C5B5A] uppercase tracking-[0.2em] mb-4 px-4">Operations</h4>
            <nav className="flex gap-1 lg:block lg:space-y-1">
              {SIDEBAR_STORE.map((item) => (
                <NavLink
                  key={item.label} to={item.path}
                  className={`flex items-center justify-between px-4 py-3 rounded-full lg:rounded-[20px] whitespace-nowrap min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] transition-all motion-reduce:transition-none duration-300 text-[12px] font-medium tracking-wide
                    ${isActive(item.path)
                      ? 'bg-[#DDBFA5]/35 dark:bg-white/5 text-[#500908] border border-[#AC8870]/20 shadow-[0_0_15px_rgba(172,136,112,0.05)]' 
                      : 'text-[#5C5B5A] dark:text-[#DDBFA5] hover:text-[#0E0605] dark:hover:text-white hover:bg-[#FCF3E6] dark:hover:bg-white/5 border border-transparent'
                    }`}
                >
                  <div className="flex items-center gap-3">
                    <item.icon className={`w-4 h-4 ${isActive(item.path) ? 'text-[#500908]' : 'opacity-70'}`} />
                    {item.label}
                  </div>
                </NavLink>
              ))}
            </nav>
          </div>
        </div>

        {/* Bottom Profile Area */}
        <div className="p-4 mt-auto relative z-10 border-t border-[#DDBFA5]/60 dark:border-white/5 bg-[#FCF3E6] lg:bg-white dark:bg-[#17100D] transition-colors duration-300 motion-reduce:transition-none">
          
          <div className="flex justify-center mb-3 lg:mb-6">
            <ThemeToggle />
          </div>

          {/* User Card */}
          <div className="bg-[#FCF3E6] dark:bg-white/5 rounded-[20px] p-3 border border-[#DDBFA5]/60 dark:border-white/5 flex items-center justify-between cursor-pointer hover:border-[#AC8870]/30 transition-colors mb-2 motion-reduce:transition-none">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full border border-[#DDBFA5]/60 dark:border-white/10 bg-gradient-to-br from-[#500908] to-[#AC8870] flex items-center justify-center">
                <span className="text-white text-xs font-bold">{user?.name?.[0]?.toUpperCase() || 'A'}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[12px] font-bold text-[#0E0605] dark:text-white">{user?.name || 'Executive'}</span>
                <span className="text-[10px] text-[#5C5B5A] dark:text-[#DDBFA5]">Super Admin</span>
              </div>
            </div>
          </div>

          <button onClick={handleLogout} className="flex items-center justify-center gap-2 text-[11px] font-bold tracking-widest uppercase text-red-500 hover:text-red-400 hover:bg-red-500/10 w-full px-2 py-3 rounded-2xl transition-colors mt-2 border border-transparent hover:border-red-500/20 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none">
            <LogOut className="w-3 h-3" />
            <span>Secure Logout</span>
          </button>
        </div>
      </aside>

      {/* ── Main Content Area ── */}
      <div className="flex-1 min-w-0 w-full flex flex-col lg:h-screen lg:overflow-hidden bg-[#FCF3E6] dark:bg-[#17100D] transition-colors duration-300 motion-reduce:transition-none">
        <main className="flex-1 min-w-0 overflow-x-clip lg:overflow-y-auto lux-scroll relative">
          <div className="absolute inset-0 z-0 pointer-events-none" style={{ background: 'radial-gradient(circle at 50% 0%, rgba(172,136,112,0.03) 0%, transparent 50%)' }} />
          <div className="relative z-10 min-w-0 max-w-full">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
