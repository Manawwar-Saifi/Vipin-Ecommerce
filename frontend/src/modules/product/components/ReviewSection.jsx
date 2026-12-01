import { useState } from 'react';
import { HiStar, HiThumbUp, HiUser } from 'react-icons/hi';
import { useProductReviews, useCreateReview, useMarkHelpful } from '../../../hooks/useReviews';
import useAuthStore from '../../../store/authStore';
import Button from '../../../components/Button';
import dayjs from 'dayjs';

function StarInput({ value, onChange }) {
  const [hover, setHover] = useState(0);
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button key={star} type="button"
          onMouseEnter={() => setHover(star)} onMouseLeave={() => setHover(0)}
          onClick={() => onChange(star)}>
          <HiStar className={`w-7 h-7 transition ${star <= (hover || value) ? 'text-yellow-400' : 'text-[#0a0a0f]'}`} />
        </button>
      ))}
    </div>
  );
}

export default function ReviewSection({ productId, ratings }) {
  const { data, isLoading } = useProductReviews(productId, { sort: '-createdAt', limit: 10 });
  const createReview = useCreateReview();
  const markHelpful = useMarkHelpful();
  const { isAuthenticated, user } = useAuthStore();

  const [showForm, setShowForm] = useState(false);
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');

  const reviews = data?.data || [];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!rating) return;
    await createReview.mutateAsync({ product: productId, rating, title, comment });
    setShowForm(false);
    setRating(0); setTitle(''); setComment('');
  };

  return (
    <div className="mt-12 border-t border-[#e5e7eb] pt-8">
      <div className="flex items-start justify-between mb-8">
        <div>
          <h2 className="text-xl font-bold text-[#0a0a0f] mb-2">Customer Reviews</h2>
          {ratings?.count > 0 && (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((s) => (
                  <HiStar key={s} className={`w-5 h-5 ${s <= Math.round(ratings.average) ? 'text-yellow-400' : 'text-[#0a0a0f]'}`} />
                ))}
              </div>
              <span className="text-lg font-bold text-[#0a0a0f]">{ratings.average.toFixed(1)}</span>
              <span className="text-sm text-[#6b7280]">based on {ratings.count} review{ratings.count !== 1 ? 's' : ''}</span>
            </div>
          )}

          {/* Distribution bars */}
          {ratings?.count > 0 && (
            <div className="mt-3 space-y-1 w-64">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = ratings.distribution?.[star] || 0;
                const pct = ratings.count > 0 ? (count / ratings.count) * 100 : 0;
                return (
                  <div key={star} className="flex items-center gap-2 text-xs">
                    <span className="w-3 text-[#6b7280]">{star}</span>
                    <HiStar className="w-3 h-3 text-yellow-400" />
                    <div className="flex-1 h-2 bg-[#f7f8fa] rounded-full overflow-hidden">
                      <div className="h-full bg-yellow-400 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="w-6 text-[#6b7280] text-right">{count}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {isAuthenticated && !showForm && (
          <Button variant="secondary" onClick={() => setShowForm(true)}>Write a Review</Button>
        )}
      </div>

      {/* Review Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-[#f7f8fa] border border-[#e5e7eb] rounded-xl p-6 mb-8">
          <h3 className="font-semibold text-[#0a0a0f] mb-4">Your Review</h3>
          <div className="mb-4">
            <p className="text-sm text-[#5b6270] mb-2">Rating *</p>
            <StarInput value={rating} onChange={setRating} />
          </div>
          <input type="text" placeholder="Review title (optional)" value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-4 py-2.5 border border-[#e5e7eb] rounded-lg text-sm mb-3 focus:ring-2 focus:ring-indigo-500 focus:outline-none" />
          <textarea placeholder="Share your experience..." value={comment}
            onChange={(e) => setComment(e.target.value)} rows={4}
            className="w-full px-4 py-2.5 border border-[#e5e7eb] rounded-lg text-sm mb-4 focus:ring-2 focus:ring-indigo-500 focus:outline-none" />
          <div className="flex gap-3">
            <Button type="submit" isLoading={createReview.isPending} disabled={!rating}>Submit Review</Button>
            <Button variant="ghost" onClick={() => setShowForm(false)}>Cancel</Button>
          </div>
        </form>
      )}

      {/* Reviews List */}
      {isLoading ? (
        <div className="space-y-4">{[1, 2, 3].map((i) => <div key={i} className="h-24 bg-[#f7f8fa] rounded-xl animate-pulse" />)}</div>
      ) : reviews.length === 0 ? (
        <p className="text-[#6b7280] text-center py-8">No reviews yet. Be the first to review!</p>
      ) : (
        <div className="space-y-6">
          {reviews.map((review) => (
            <div key={review._id} className="border-b border-[#e5e7eb] pb-6">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-[#f7f8fa] flex items-center justify-center">
                    <HiUser className="w-5 h-5 text-[#6b7280]" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm text-[#0a0a0f]">
                        {review.user?.firstName} {review.user?.lastName}
                      </span>
                      {review.isVerifiedPurchase && (
                        <span className="text-[10px] font-bold text-green-700 bg-green-100 px-1.5 py-0.5 rounded">VERIFIED</span>
                      )}
                    </div>
                    <p className="text-xs text-[#6b7280]">{dayjs(review.createdAt).format('DD MMM YYYY')}</p>
                  </div>
                </div>
                <div className="flex gap-0.5">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <HiStar key={s} className={`w-4 h-4 ${s <= review.rating ? 'text-yellow-400' : 'text-[#0a0a0f]'}`} />
                  ))}
                </div>
              </div>
              {review.title && <p className="font-medium text-[#0a0a0f] mt-3 text-sm">{review.title}</p>}
              {review.comment && <p className="text-[#5b6270] text-sm mt-1 leading-relaxed">{review.comment}</p>}
              <button onClick={() => markHelpful.mutate(review._id)}
                className="flex items-center gap-1.5 mt-3 text-xs text-[#6b7280] hover:text-[#5b6270]">
                <HiThumbUp className="w-3.5 h-3.5" /> Helpful ({review.helpfulVotes?.length || 0})
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
