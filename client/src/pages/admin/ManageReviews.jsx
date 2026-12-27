import { useState, useEffect } from 'react';
import { Star, Trash2, Search, MessageSquare } from 'lucide-react';
import Spinner from '@components/common/Spinner';
import api from '@services/api';

const ManageReviews = () => {
  const [reviews, setReviews] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');

  const fetchReviews = async () => {
    setIsLoading(true);
    try {
      const res = await api.get('/reviews', { params: { limit: 500 } });
      setReviews(res.data.data.reviews || []);
    } catch {
      alert('Failed to load reviews');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchReviews(); }, []);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this review permanently?')) return;
    try {
      await api.delete(`/reviews/${id}`);
      fetchReviews();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete review');
    }
  };

  const filtered = reviews.filter(r =>
    r.user?.name?.toLowerCase().includes(search.toLowerCase()) ||
    r.product?.name?.toLowerCase().includes(search.toLowerCase()) ||
    r.comment?.toLowerCase().includes(search.toLowerCase())
  );

  const ratingColor = (r) => {
    if (r >= 4) return 'text-green-500 bg-green-500/10';
    if (r >= 3) return 'text-[#500908] bg-[#DDBFA5]/10';
    return 'text-red-500 bg-red-500/10';
  };

  if (isLoading) return <div className="min-h-screen flex justify-center items-center"><Spinner size="lg" /></div>;

  return (
    <div className="bg-transparent min-h-screen pt-32 pb-20">
      <div className="container-app">
        {/* Header */}
        <div className="flex flex-wrap gap-4 justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-display font-bold text-[#0E0605] dark:text-[#FCF3E6] tracking-tight font-playfair">Reviews</h1>
            <p className="text-sm text-[#5C5B5A] mt-1">{reviews.length} total customer reviews</p>
          </div>
          <div className="flex items-center gap-3 px-4 py-2 glass-panel rounded-full text-sm">
            <div className="flex items-center gap-1.5 text-[#500908]">
              <Star className="w-4 h-4 fill-current" />
              <span className="font-bold">
                {reviews.length > 0 ? (reviews.reduce((a, r) => a + r.rating, 0) / reviews.length).toFixed(1) : '—'}
              </span>
            </div>
            <span className="text-[#5C5B5A]">avg rating</span>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          {[
            { label: '5 Star', count: reviews.filter(r => r.rating === 5).length, color: 'text-green-500' },
            { label: '3-4 Star', count: reviews.filter(r => r.rating >= 3 && r.rating < 5).length, color: 'text-[#500908]' },
            { label: '1-2 Star', count: reviews.filter(r => r.rating < 3).length, color: 'text-red-500' },
          ].map(s => (
            <div key={s.label} className="glass-panel rounded-[24px] p-4 text-center">
              <p className={`text-2xl font-bold ${s.color}`}>{s.count}</p>
              <p className="text-xs text-[#5C5B5A] mt-1">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Search */}
        <div className="glass-panel rounded-[24px] p-4 mb-6 flex items-center gap-3">
          <Search className="w-4 h-4 text-[#5C5B5A] shrink-0" />
          <input
            type="text"
            placeholder="Search by customer, product or comment..."
            className="flex-1 bg-transparent text-[#0E0605] dark:text-[#FCF3E6] placeholder-[#5C5B5A]/70 focus:outline-none text-sm"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        {/* Reviews Table */}
        <div className="glass-panel rounded-[24px] overflow-hidden">
          {filtered.length === 0 ? (
            <div className="p-16 text-center flex flex-col items-center text-[#5C5B5A]">
              <MessageSquare className="w-11 h-11 mb-3 text-[#500908]/30" />
              <p>No reviews found.</p>
            </div>
          ) : (
            <div className="divide-y divide-[#DDBFA5]/60 dark:divide-white/5">
              {filtered.map(review => (
                <div key={review._id} className="p-5 hover:bg-[#FCF3E6] dark:hover:bg-white/3 transition-colors group motion-reduce:transition-none">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-4 flex-1 min-w-0">
                      {/* Avatar */}
                      <div className="w-11 h-11 rounded-full bg-[#DDBFA5]/10 text-[#500908] flex items-center justify-center font-bold uppercase text-sm shrink-0">
                        {review.user?.name?.charAt(0) || '?'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 flex-wrap mb-1">
                          <span className="font-semibold text-[#0E0605] dark:text-[#FCF3E6] text-sm">
                            {review.user?.name || 'Deleted User'}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${ratingColor(review.rating)}`}>
                            {'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}
                          </span>
                          {review.isVerifiedPurchase && (
                            <span className="px-2 py-0.5 rounded-full text-xs font-medium text-green-600 bg-green-500/10">
                              ✓ Verified
                            </span>
                          )}
                        </div>
                        {review.title && (
                          <p className="text-sm font-medium text-[#0E0605] dark:text-[#FCF3E6] mb-1">{review.title}</p>
                        )}
                        <p className="text-sm text-[#5C5B5A] dark:text-[#DDBFA5] line-clamp-2">{review.comment}</p>
                        <div className="flex items-center gap-4 mt-2 text-xs text-[#5C5B5A]">
                          <span>on <span className="text-[#500908]">{review.product?.name || 'Unknown Product'}</span></span>
                          <span>{new Date(review.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                        </div>
                      </div>
                    </div>
                    {/* Actions */}
                    <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity shrink-0 motion-reduce:transition-none">
                      <button
                        onClick={() => handleDelete(review._id)}
                        className="p-2 rounded-2xl hover:bg-red-500/10 text-red-400 transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none"
                        title="Delete review"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ManageReviews;
