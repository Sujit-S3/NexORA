// NexORA — Luxury Footer
import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '@services/api';
import { PROJECT_PROVENANCE } from '../../utils/seoMetadata';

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
    ['Brand introduction', '/get-started'],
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
      <ul className="space-y-3">
        {links.map(([label, to]) => (
          <li key={label}><Link to={to} className="text-[13px] text-gray-500 hover:text-[#D4AF37] transition-colors">{label}</Link></li>
        ))}
      </ul>
    </div>
  );

  return (
    <footer className="bg-[#0B0B0B] border-t border-[#1A1A1A]">
      <div className="container-app py-20">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-10 lg:gap-12">
          <div className="lg:col-span-1">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-9 h-9 rounded-sm flex items-center justify-center font-playfair font-bold text-black text-lg"
                style={{ background: 'linear-gradient(135deg, #D4AF37, #B38945)' }}>N</div>
              <span className="text-white font-playfair font-semibold text-lg tracking-wider">NEXORA</span>
            </div>
            <p className="text-[13px] leading-relaxed text-gray-500">
              Curated luxury, powered by intelligence. Discover the finest products from around the world.
            </p>
          </div>

          {renderColumn('Shop', FOOTER_COL.shop)}
          {renderColumn('Customer Care', FOOTER_COL.care)}
          {renderColumn('Company', FOOTER_COL.company)}

          <div>
            <h4 className="text-white text-[11px] font-semibold tracking-widest uppercase mb-5">Newsletter</h4>
            <p className="text-[13px] mb-5 text-gray-500">Be the first to know about new arrivals and exclusive offers.</p>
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
                style={{ border: '1px solid #2A2A2A', borderRight: 'none' }}
              />
              <button type="submit" disabled={submitting} aria-label="Subscribe to newsletter" className="px-4 py-2.5 text-[11px] font-semibold disabled:opacity-50" style={{ background: '#D4AF37', color: '#000' }}>
                {submitting ? '…' : '→'}
              </button>
            </form>
            {status && <p role="status" className="mt-3 text-[12px] text-gray-400">{status}</p>}
          </div>
        </div>
      </div>

      <div className="container-app py-6 flex flex-col md:flex-row items-center justify-between gap-4 border-t border-[#1A1A1A]">
        <div className="text-[12px] leading-relaxed text-gray-400">
          <p>© {new Date().getFullYear()} NexORA.</p>
          <p>{PROJECT_PROVENANCE.label} <a href={PROJECT_PROVENANCE.portfolio} className="underline hover:text-[#D4AF37] transition-colors">View creator portfolio</a></p>
        </div>
        <div className="flex gap-6">
          <Link to="/privacy-policy" className="text-[12px] text-gray-600 hover:text-[#D4AF37] transition-colors">Privacy Policy</Link>
          <Link to="/terms-of-service" className="text-[12px] text-gray-600 hover:text-[#D4AF37] transition-colors">Terms of Service</Link>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
