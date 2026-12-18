import { useState, useEffect, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { fetchReviews, saveReviewApi, deleteReviewApi } from "../api/reviews";
import { StarIcon } from "./Icons";

function ReviewsSection({ tmdbId, mediaType = "movie", onRequireAuth }) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [reviews, setReviews] = useState([]);
  const [stats, setStats] = useState({ total: 0, avgRating: null });
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(9);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadReviews = useCallback(() => {
    setLoading(true);
    fetchReviews(mediaType, tmdbId)
      .then((data) => {
        setReviews(data.reviews || []);
        setStats(data.stats || { total: 0, avgRating: null });
      })
      .catch((err) => {
        console.error("Failed to fetch reviews:", err);
      })
      .finally(() => setLoading(false));
  }, [mediaType, tmdbId]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const myReview = user
    ? reviews.find((r) => r.user?.id === user.id)
    : null;

  useEffect(() => {
    if (myReview) {
      setRating(myReview.rating);
      setComment(myReview.comment);
    }
  }, [myReview]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      if (onRequireAuth) onRequireAuth();
      return;
    }

    setSubmitting(true);
    try {
      await saveReviewApi({ tmdbId, mediaType, rating, comment });
      showToast(myReview ? "Review updated!" : "Review published!", { type: "success" });
      loadReviews();
    } catch (err) {
      showToast(err.message || "Could not save review", { type: "error" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    setSubmitting(true);
    try {
      await deleteReviewApi(mediaType, tmdbId);
      setComment("");
      setRating(9);
      showToast("Review deleted", { type: "info" });
      loadReviews();
    } catch (err) {
      showToast(err.message || "Could not delete review", { type: "error" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="reviews-section">
      <div className="reviews-header">
        <div>
          <h3 className="details-section-title" style={{ marginBottom: 4 }}>
            Community Reviews
          </h3>
          <p className="reviews-subtitle">
            {stats.total > 0
              ? `${stats.total} ${stats.total === 1 ? "review" : "reviews"} • Average ${stats.avgRating}/10`
              : "Be the first MovieNest member to review this title."}
          </p>
        </div>

        {stats.avgRating && (
          <div className="reviews-score-pill">
            <StarIcon size={16} color="#e5a916" />
            <strong>{stats.avgRating}</strong>
            <span>/ 10</span>
          </div>
        )}
      </div>

      {user ? (
        <form onSubmit={handleSubmit} className="review-form">
          <div className="review-rating-picker">
            <span className="review-picker-label">Your Score: {rating}/10</span>
            <div className="review-stars-row">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                <button
                  key={num}
                  type="button"
                  className={`review-num-btn ${num <= rating ? "active" : ""}`}
                  onClick={() => setRating(num)}
                >
                  {num}
                </button>
              ))}
            </div>
          </div>

          <textarea
            className="review-textarea"
            rows={3}
            minLength={3}
            maxLength={1000}
            required
            placeholder="Share your thoughts on pacing, cinematography, or ending..."
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />

          <div className="review-form-actions">
            <button
              type="submit"
              className="btn-primary"
              disabled={submitting}
            >
              {submitting
                ? "Saving..."
                : myReview
                ? "Update Review"
                : "Post Review"}
            </button>

            {myReview && (
              <button
                type="button"
                className="btn-secondary"
                onClick={handleDelete}
                disabled={submitting}
              >
                Delete
              </button>
            )}
          </div>
        </form>
      ) : (
        <div className="review-signin-cta">
          <span>Want to rate and review this title?</span>
          <button
            type="button"
            className="btn-primary"
            onClick={onRequireAuth}
          >
            Sign In to Review
          </button>
        </div>
      )}

      {loading ? (
        <p className="reviews-empty">Loading community reviews...</p>
      ) : reviews.length === 0 ? (
        <p className="reviews-empty">No community reviews yet.</p>
      ) : (
        <div className="reviews-list">
          {reviews.map((rev) => (
            <article key={rev.id} className="review-card">
              <div className="review-card-top">
                <div className="review-author">
                  <span className="review-avatar">
                    {(rev.user?.name || "M")[0].toUpperCase()}
                  </span>
                  <div>
                    <strong className="review-author-name">
                      {rev.user?.name || "MovieNest Member"}
                    </strong>
                    <span className="review-date">
                      {new Date(rev.updatedAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
                <span className="review-badge">
                  <StarIcon size={12} color="#e5a916" />
                  {rev.rating}/10
                </span>
              </div>
              <p className="review-body">{rev.comment}</p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default ReviewsSection;
