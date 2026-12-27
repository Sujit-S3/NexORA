import { useState, useEffect } from 'react';
import { useAuth } from '@context/AuthContext';
import { reviewService } from '@services/reviewService';
import Spinner from '@components/common/Spinner';

// Star Rating Component
const StarRating = ({ rating, setRating, readOnly = true }) => {
  return (
    <div className={`flex ${readOnly ? 'gap-0.5' : 'gap-1 -ml-2'}`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => !readOnly && setRating(star)}
          disabled={readOnly}
          aria-label={readOnly ? undefined : `Rate ${star} star${star === 1 ? '' : 's'}`}
          aria-pressed={readOnly ? undefined : rating === star}
          className={`transition-transform ${readOnly ? 'cursor-default p-0.5' : 'cursor-pointer hover:scale-110 active:scale-95 w-11 h-11 flex items-center justify-center rounded-full hover:bg-[#F3E4CC] dark:hover:bg-[#2A1D17]'}`}
        >
          <svg
            className={`w-5 h-5 ${star <= rating ? 'text-[#AC8870] fill-current' : 'text-[#DDBFA5] dark:text-[#3A2A22] fill-current'}`}
            viewBox="0 0 20 20" 
            fill="currentColor"
          >
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
          </svg>
        </button>
      ))}
    </div>
  );
};

const ProductReviews = ({ productId, initialRatings }) => {
  const { user, isAuthenticated } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Form State
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  
  // Editing State
  const [editingReviewId, setEditingReviewId] = useState(null);

  const fetchReviews = async () => {
    setIsLoading(true);
    try {
      const res = await reviewService.getProductReviews(productId);
      setReviews(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load reviews');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (productId) fetchReviews();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setIsSubmitting(true);
    try {
      if (editingReviewId) {
        await reviewService.editReview(editingReviewId, { rating, title, comment });
      } else {
        await reviewService.addReview(productId, { rating, title, comment });
      }
      // Reset form
      setRating(5);
      setTitle('');
      setComment('');
      setEditingReviewId(null);
      
      // Refresh list
      await fetchReviews();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to submit review');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditClick = (review) => {
    setEditingReviewId(review._id);
    setRating(review.rating);
    setTitle(review.title || '');
    setComment(review.comment);
    // scroll to form
    document.getElementById('review-form')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleDelete = async (reviewId) => {
    if (!window.confirm('Are you sure you want to delete this review?')) return;
    try {
      await reviewService.deleteReview(reviewId);
      await fetchReviews();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete review');
    }
  };

  const cancelEdit = () => {
    setEditingReviewId(null);
    setRating(5);
    setTitle('');
    setComment('');
  };

  // Derive if current user has already reviewed
  const userHasReviewed = isAuthenticated && reviews.some(r => r.user?._id === user?._id);

  if (isLoading) return <div className="py-8 flex justify-center"><Spinner size="md" /></div>;

  return (
    <div className="mt-4" id="reviews-section">
      <h2 className="text-2xl md:text-3xl font-playfair font-medium text-[#0E0605] dark:text-[#FCF3E6] mb-8">
        Customer Reviews
      </h2>

      {error ? (
        <div role="alert" className="text-[#500908] dark:text-[#DDBFA5] bg-[#E7CFC4]/70 dark:bg-[#2A1D17] p-5 rounded-[20px]">{error}</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-12">
          
          {/* Left: Summary & Form */}
          <div className="lg:col-span-1 space-y-8">
            {/* Overall Rating */}
            <div className="rounded-[28px] tile-cream dark:bg-[#2A1D17] p-7 text-center">
              <div className="text-5xl font-playfair font-medium text-[#0E0605] dark:text-[#FCF3E6] mb-2">
                {initialRatings?.average?.toFixed(1) || '0.0'}
              </div>
              <div className="flex justify-center mb-2">
                <StarRating rating={Math.round(initialRatings?.average || 0)} />
              </div>
              <p className="text-[#5C5B5A] dark:text-[#C9B096] text-sm">Based on {reviews.length} review(s)</p>
            </div>

            {/* Write Review Form */}
            {isAuthenticated ? (
              (!userHasReviewed || editingReviewId) ? (
                <div className="rounded-[28px] bg-[#FCF3E6] dark:bg-[#211713] p-6 sm:p-7" id="review-form">
                  <h3 className="text-xl font-playfair font-medium text-[#0E0605] dark:text-[#FCF3E6] mb-5">
                    {editingReviewId ? 'Edit Your Review' : 'Write a Review'}
                  </h3>
                  {formError && <div role="alert" className="p-4 mb-4 text-sm bg-[#E7CFC4]/70 dark:bg-[#2A1D17] text-[#500908] dark:text-[#DDBFA5] rounded-[16px]">{formError}</div>}
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <label className="block text-sm font-semibold text-[#0E0605] dark:text-[#FCF3E6] mb-1">Overall Rating</label>
                      <StarRating rating={rating} setRating={setRating} readOnly={false} />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-[#0E0605] dark:text-[#FCF3E6] mb-2">Title (Optional)</label>
                      <input type="text" className="input-premium !px-5" value={title} onChange={e => setTitle(e.target.value)} placeholder="Summarize your thoughts" maxLength={100} />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-[#0E0605] dark:text-[#FCF3E6] mb-2">Review Comment *</label>
                      <textarea required className="input-premium !px-5 !py-4 min-h-[120px] resize-y" value={comment} onChange={e => setComment(e.target.value)} placeholder="What did you like or dislike?" maxLength={1000} />
                    </div>
                    <div className="flex gap-3">
                      <button type="submit" disabled={isSubmitting} className="btn-primary flex-1 disabled:opacity-60">
                        {isSubmitting ? 'Saving...' : editingReviewId ? 'Update Review' : 'Submit Review'}
                      </button>
                      {editingReviewId && (
                        <button type="button" onClick={cancelEdit} className="btn-outline-dark !px-6">Cancel</button>
                      )}
                    </div>
                  </form>
                </div>
              ) : (
                <div className="rounded-[28px] tile-cream dark:bg-[#2A1D17] p-7 text-center">
                  <p className="text-[#5C5B5A] dark:text-[#C9B096] text-sm">You have already reviewed this product.</p>
                </div>
              )
            ) : (
              <div className="rounded-[28px] tile-cream dark:bg-[#2A1D17] p-7 text-center">
                <h3 className="font-playfair font-medium text-lg text-[#0E0605] dark:text-[#FCF3E6] mb-2">Want to review this product?</h3>
                <p className="text-[#5C5B5A] dark:text-[#C9B096] text-sm leading-relaxed">You must be logged in and have purchased this item to leave a review.</p>
              </div>
            )}
          </div>

          {/* Right: Review List */}
          <div className="lg:col-span-2">
            {reviews.length === 0 ? (
              <div className="text-center px-6 py-14 text-[#5C5B5A] dark:text-[#C9B096] tile-cream dark:bg-[#2A1D17] rounded-[28px]">
                No reviews yet. Be the first to share your thoughts!
              </div>
            ) : (
              <div className="space-y-4">
                {reviews.map(review => (
                  <div key={review._id} className="rounded-[24px] bg-[#FFF9EF] dark:bg-[#211713] p-6">
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-full tile-clay dark:bg-[#2A1D17] flex items-center justify-center text-[#500908] dark:text-[#DDBFA5] font-playfair font-semibold uppercase shrink-0">
                          {review.user?.name?.charAt(0) || 'U'}
                        </div>
                        <div>
                          <p className="font-semibold text-[#0E0605] dark:text-[#FCF3E6] flex flex-wrap items-center gap-2">
                            {review.user?.name || 'Unknown User'}
                            {review.isVerifiedPurchase && (
                              <span className="text-[10px] bg-[#EAD9C2] dark:bg-[#2A1D17] text-[#500908] dark:text-[#DDBFA5] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">Verified</span>
                            )}
                          </p>
                          <p className="text-xs text-[#5C5B5A] dark:text-[#C9B096]">{new Date(review.createdAt).toLocaleDateString()}</p>
                        </div>
                      </div>
                      <div className="flex gap-2 items-center">
                        {isAuthenticated && user?._id === review.user?._id && (
                          <div className="flex mr-1">
                            <button onClick={() => handleEditClick(review)} className="inline-flex items-center min-h-[44px] px-2 text-[13px] font-semibold text-[#500908] dark:text-[#DDBFA5] hover:underline">Edit</button>
                            <button onClick={() => handleDelete(review._id)} className="inline-flex items-center min-h-[44px] px-2 text-[13px] font-semibold text-red-700 dark:text-red-400 hover:underline">Delete</button>
                          </div>
                        )}
                        <StarRating rating={review.rating} />
                      </div>
                    </div>
                    {review.title && <h4 className="font-playfair font-medium text-[#0E0605] dark:text-[#FCF3E6] mt-3">{review.title}</h4>}
                    <p className="text-[#5C5B5A] dark:text-[#C9B096] mt-2 text-sm leading-relaxed whitespace-pre-wrap">{review.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
          
        </div>
      )}
    </div>
  );
};

export default ProductReviews;
