import React, { useState } from 'react';
import { Star, Pencil, Trash2 } from 'lucide-react';
import { useRestaurant } from '../context/RestaurantContext';
import { AppRoute } from '../components/Navbar';

interface ReviewsPageProps {
  onNavigate: (route: AppRoute) => void;
}

export const ReviewsPage: React.FC<ReviewsPageProps> = ({ onNavigate }) => {
  const { db, currentUser, submitReview, updateOwnReview, deleteOwnReview } = useRestaurant();

  const [overallRating, setOverallRating] = useState(5);
  const [foodRating, setFoodRating] = useState(5);
  const [serviceRating, setServiceRating] = useState(5);
  const [comment, setComment] = useState('');
  const [suggestion, setSuggestion] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!db) return null;

  const avgOverall =
    db.reviews.length > 0
      ? (db.reviews.reduce((s, r) => s + r.overallRating, 0) / db.reviews.length).toFixed(1)
      : '0.0';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!currentUser) {
      onNavigate('auth');
      return;
    }

    const res = editingId
      ? await updateOwnReview(editingId, { overallRating, foodRating, serviceRating, comment, suggestion })
      : await submitReview({ overallRating, foodRating, serviceRating, comment, suggestion });

    if (!res.ok) {
      setErrorMsg(res.error || 'Unable to save review.');
      return;
    }

    setEditingId(null);
    setComment('');
    setSuggestion('');
    setOverallRating(5);
    setFoodRating(5);
    setServiceRating(5);
  };

  const startEdit = (r: (typeof db.reviews)[number]) => {
    setEditingId(r.id);
    setOverallRating(r.overallRating);
    setFoodRating(r.foodRating);
    setServiceRating(r.serviceRating);
    setComment(r.comment);
    setSuggestion(r.suggestion || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderRatingSelector = (label: string, value: number, onChange: (v: number) => void) => (
    <div>
      <label className="block text-xs font-medium text-[#9E998E] mb-1.5">{label}</label>
      <div className="flex items-center gap-1.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            className="p-1.5 rounded border border-white/10 bg-[#0B0B0D] hover:border-[#D4AF37]/50"
            aria-label={`${label}: ${n} stars`}
          >
            <Star className={`w-4 h-4 ${n <= value ? 'fill-[#D4AF37] text-[#D4AF37]' : 'text-white/25'}`} />
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="bg-[#0B0B0D] min-h-screen py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-white/10">
          <div>
            <p className="text-xs tracking-[0.16em] uppercase text-[#D4AF37] font-medium">
              Guest Feedback
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#F5F2EB] mt-2">
              Reviews &amp; Dining Impressions
            </h1>
          </div>
          <div className="text-left sm:text-right">
            <p className="font-mono tabular-nums text-3xl font-semibold text-[#D4AF37]">
              {avgOverall} / 5.0
            </p>
            <p className="text-xs text-[#9E998E]">
              Across {db.reviews.length} verified guest reviews
            </p>
          </div>
        </div>

        <div className="py-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Submission Form */}
          <div className="lg:col-span-5 bg-[#141418] border border-white/10 rounded-2xl p-6 sm:p-7">
            <h2 className="font-display text-2xl font-semibold text-[#F5F2EB]">
              {editingId ? 'Edit Your Review' : 'Share Your Experience'}
            </h2>
            <p className="text-xs text-[#9E998E] mt-1">
              You may edit or delete your own reviews at any time.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {renderRatingSelector('Overall', overallRating, setOverallRating)}
                {renderRatingSelector('Food Quality', foodRating, setFoodRating)}
                {renderRatingSelector('Service', serviceRating, setServiceRating)}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#9E998E] mb-1.5">
                  Your Dining Review
                </label>
                <textarea
                  rows={4}
                  required
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Describe your favourite dishes, beverages, and atmosphere..."
                  className="w-full px-3.5 py-2.5 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#9E998E] mb-1.5">
                  Suggestions for Our Team (Optional)
                </label>
                <input
                  type="text"
                  value={suggestion}
                  onChange={(e) => setSuggestion(e.target.value)}
                  placeholder="Any menu or hospitality suggestions..."
                  className="w-full px-3.5 py-2.5 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              {errorMsg && (
                <div className="p-3 rounded-lg bg-red-950/50 border border-red-500/40 text-sm text-red-200">
                  {errorMsg}
                </div>
              )}

              <div className="flex gap-3">
                {currentUser ? (
                  <button
                    type="submit"
                    className="flex-1 py-3 px-5 bg-[#D4AF37] text-[#0B0B0D] font-semibold text-sm rounded-lg hover:bg-[#E5C76B] transition-colors"
                  >
                    {editingId ? 'Save Changes' : 'Submit Review'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onNavigate('auth')}
                    className="flex-1 py-3 px-5 bg-[#D4AF37] text-[#0B0B0D] font-semibold text-sm rounded-lg hover:bg-[#E5C76B] transition-colors"
                  >
                    Sign In to Review
                  </button>
                )}
                {editingId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(null);
                      setComment('');
                      setSuggestion('');
                    }}
                    className="px-4 py-3 border border-white/15 text-sm text-[#F5F2EB] rounded-lg"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Reviews List */}
          <div className="lg:col-span-7 space-y-5">
            {db.reviews.map((review) => {
              const isOwner = currentUser?.id === review.userId;
              return (
                <article
                  key={review.id}
                  className="p-6 rounded-2xl bg-[#141418] border border-white/10 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-[#F5F2EB]">{review.customerName}</p>
                      <p className="text-xs text-[#9E998E] font-mono tabular-nums mt-0.5">
                        {new Date(review.createdAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}{' '}
                        · Food {review.foodRating}/5 · Service {review.serviceRating}/5
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`w-4 h-4 ${
                            i < review.overallRating ? 'fill-[#D4AF37] text-[#D4AF37]' : 'text-white/20'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <p className="text-sm text-[#F5F2EB]/90 leading-relaxed">{review.comment}</p>

                  {review.suggestion && (
                    <p className="text-xs text-[#9E998E]">
                      Suggestion: {review.suggestion}
                    </p>
                  )}

                  {review.adminReply && (
                    <div className="p-3.5 rounded-lg bg-[#0B0B0D] border border-[#D4AF37]/30 text-xs text-[#F5F2EB]/85">
                      <span className="font-semibold text-[#D4AF37]">HARSH HIGHBAR Response: </span>
                      {review.adminReply}
                    </div>
                  )}

                  {isOwner && (
                    <div className="pt-2 border-t border-white/10 flex items-center gap-4 text-xs">
                      <button
                        type="button"
                        onClick={() => startEdit(review)}
                        className="inline-flex items-center gap-1.5 text-[#D4AF37] hover:underline"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteOwnReview(review.id)}
                        className="inline-flex items-center gap-1.5 text-red-400 hover:underline"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
