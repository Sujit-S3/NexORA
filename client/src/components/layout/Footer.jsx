// NexORA — Luxury Footer
import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '@services/api';

const FOOTER_COL = {
  shop: [
    ['All Products', '/products'],
    ['New Arrivals', '/products?isNewArrival=true'],
    ['Best Sellers', '/products?isBestSeller=true'],
    ['Featured', '/products?isFeatured=true'],
    ['AI Concierge', '/concierge'],
  ],
  care: [
    ['Contact Us', '/contact'],
    ['Shopping Bag', '/cart'],
    ['Wishlist', '/wishlist'],
    ['My Orders', '/orders'],
    ['Size Guide Help', '/contact'],
  ],
  company: [
    ['About NexORA', '/get-started'],
    ['Privacy Policy', '/privacy-policy'],
    ['Terms of Service', '/terms-of-service'],
    ['Contact', '/contact'],
  ],
};

const Footer = () => {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    setStatus('');
    try {
      const { data } = await api.post('/newsletter', { email: email.trim() });
      setStatus(data.message || 'Subscribed.');
      setEmail('');
    } catch (err) {
      setStatus(err.response?.data?.message || err.message || 'Could not subscribe right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const renderColumn = (title, links) => (
    <div>
      <h4 className="text-white text-[11px] font-semibold tracking-widest uppercase mb-5">{title}</h4>
      <ul className="space-y-1">
        {links.map(([label, to]) => (
          <li key={label}><Link to={to} className="flex min-h-[44px] items-center text-[13px] text-[#CBB9A6] hover:text-[#DDBFA5] transition-colors">{label}</Link></li>
        ))}
      </ul>
    </div>
  );

  return (
    <footer className="mt-4 rounded-t-[32px] bg-[#0E0605] pb-[calc(72px+env(safe-area-inset-bottom))] lg:pb-0">
      <div className="container-app py-20">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-10 lg:gap-12">
          <div className="lg:col-span-1">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-11 h-11 rounded-2xl flex items-center justify-center font-playfair font-bold text-black text-lg"
                style={{ background: '#500908', color: '#FCF3E6' }}>N</div>
              <span className="text-white font-playfair font-semibold text-lg tracking-wider">NEXORA</span>
            </div>
            <p className="text-[13px] leading-relaxed text-[#CBB9A6]">
              Curated luxury, powered by intelligence. Discover the finest products from around the world.
            </p>
          </div>

          {renderColumn('Shop', FOOTER_COL.shop)}
          {renderColumn('Customer Care', FOOTER_COL.care)}
          {renderColumn('Company', FOOTER_COL.company)}

          <div>
            <h4 className="text-white text-[11px] font-semibold tracking-widest uppercase mb-5">Newsletter</h4>
            <p className="text-[13px] mb-5 text-[#CBB9A6]">Be the first to know about new arrivals and exclusive offers.</p>
            <form onSubmit={handleSubscribe} className="flex">
              <label htmlFor="footer-newsletter-email" className="sr-only">Email address</label>
              <input
                id="footer-newsletter-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="flex-1 px-4 py-2.5 text-[12px] bg-transparent outline-none text-white"
                style={{ border: '1px solid rgba(221,191,165,0.35)', borderRight: 'none', borderRadius: '999px 0 0 999px', minHeight: 52 }}
              />
              <button type="submit" disabled={submitting} aria-label="Subscribe to newsletter" className="min-h-[52px] min-w-[52px] rounded-r-full px-4 py-2.5 text-[14px] font-semibold disabled:opacity-50" style={{ background: '#FCF3E6', color: '#0E0605' }}>
                {submitting ? '…' : '→'}
              </button>
            </form>
            {status && <p role="status" className="mt-3 text-[12px] text-[#DDBFA5]">{status}</p>}
          </div>
        </div>
      </div>

      <div className="container-app py-6 flex flex-col md:flex-row items-center justify-between gap-4 border-t border-[#DDBFA5]/15">
        <p className="text-[12px] text-[#A99B8E]">© {new Date().getFullYear()} NexORA. All rights reserved.</p>
        <div className="flex gap-6">
          <Link to="/privacy-policy" className="text-[12px] text-[#A99B8E] hover:text-[#DDBFA5] transition-colors">Privacy Policy</Link>
          <Link to="/terms-of-service" className="text-[12px] text-[#A99B8E] hover:text-[#DDBFA5] transition-colors">Terms of Service</Link>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
