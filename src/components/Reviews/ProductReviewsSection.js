import React, { useEffect, useState, forwardRef } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  FaStar,
  FaRegStar,
  FaStarHalfAlt,
  FaImage,
  FaChevronLeft,
  FaChevronRight,
  FaPen,
} from "react-icons/fa";
import useStore from "../../store/useStore";
import ReviewFormModal from "./ReviewFormModal";

// ── Star display (read-only) ──────────────────────────────────────────────────
export const StarDisplay = ({ rating, size = "sm" }) => {
  const sizes = { xs: "h-3 w-3", sm: "h-4 w-4", md: "h-5 w-5", lg: "h-6 w-6" };
  const cls   = sizes[size] || sizes.sm;
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = rating >= star;
        const half   = !filled && rating >= star - 0.5;
        return half ? (
          <FaStarHalfAlt key={star} className={`${cls} text-amber-400`} />
        ) : filled ? (
          <FaStar key={star} className={`${cls} text-amber-400`} />
        ) : (
          <FaRegStar key={star} className={`${cls} text-gray-300`} />
        );
      })}
    </div>
  );
};

// ── Rating breakdown bar ──────────────────────────────────────────────────────
const RatingBar = ({ label, count, percentage }) => (
  <div className="flex items-center gap-2 text-sm">
    <span className="w-10 text-right text-gray-600 shrink-0 font-medium">{label}</span>
    <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
      <div
        className="h-full bg-amber-400 rounded-full transition-all duration-300"
        style={{ width: `${percentage}%` }}
      />
    </div>
    <span className="w-8 text-right text-xs text-gray-500 shrink-0">{count}</span>
  </div>
);

// ── Rating Summary Card ───────────────────────────────────────────────────────
const RatingSummary = ({ summary }) => {
  const { average_rating, total_reviews, rating_breakdown } = summary;
  const stars = ["5_star", "4_star", "3_star", "2_star", "1_star"];
  const labels = ["5 ★", "4 ★", "3 ★", "2 ★", "1 ★"];

  return (
    <div className="flex flex-col sm:flex-row gap-6 p-5 bg-gradient-to-br from-amber-50/70 via-white to-amber-50/30 rounded-2xl border border-amber-100 shadow-xs">
      {/* Average score bubble */}
      <div className="flex flex-col items-center justify-center shrink-0 sm:pr-6 sm:border-r border-amber-100 gap-1.5">
        <span className="text-5xl font-extrabold text-gray-900 tracking-tight">
          {average_rating.toFixed(1)}
        </span>
        <StarDisplay rating={average_rating} size="md" />
        <span className="text-xs font-semibold text-gray-500 mt-0.5">
          Based on {total_reviews} verified {total_reviews === 1 ? "review" : "reviews"}
        </span>
      </div>

      {/* Breakdown bars */}
      <div className="flex-1 space-y-2">
        {stars.map((key, idx) => (
          <RatingBar
            key={key}
            label={labels[idx]}
            count={rating_breakdown[key]?.count ?? 0}
            percentage={rating_breakdown[key]?.percentage ?? 0}
          />
        ))}
      </div>
    </div>
  );
};

// ── Single review card ────────────────────────────────────────────────────────
const ReviewCard = ({ review }) => {
  const [lightboxImg, setLightboxImg] = useState(null);

  const initials = review.customer_name
    ? review.customer_name
        .split(" ")
        .map((w) => w[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "U";

  return (
    <div className="py-5 border-b border-gray-100 last:border-0">
      {/* Author row */}
      <div className="flex items-start gap-3 mb-2.5">
        {review.customer_avatar ? (
          <img
            src={review.customer_avatar}
            alt={review.customer_name}
            className="w-10 h-10 rounded-2xl object-cover shrink-0 border border-gray-100"
          />
        ) : (
          <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-800 flex items-center justify-center text-xs font-bold shrink-0 border border-emerald-100">
            {initials}
          </div>
        )}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-gray-900 text-sm">
              {review.customer_name || "Verified Customer"}
            </span>
            {review.is_verified_purchase && (
              <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">
                ✓ Verified Purchase
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 mt-0.5">
            <StarDisplay rating={review.rating} size="xs" />
            <span className="text-xs text-gray-400">
              {review.created_at
                ? new Date(review.created_at).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })
                : ""}
            </span>
          </div>
        </div>
      </div>

      {/* Content */}
      {review.review_title && (
        <h4 className="font-bold text-gray-900 text-sm mb-1">{review.review_title}</h4>
      )}
      <p className="text-sm text-gray-600 leading-relaxed">{review.review_description}</p>

      {/* Images */}
      {review.images?.length > 0 && (
        <div className="flex gap-2.5 mt-3 flex-wrap">
          {review.images.map((img) => (
            <button
              key={img.review_image_id}
              onClick={() => setLightboxImg(img.image_url)}
              className="w-16 h-16 rounded-xl overflow-hidden border border-gray-200 bg-gray-50 hover:opacity-85 transition-opacity"
              aria-label="View photo"
            >
              <img
                src={img.image_url}
                alt="review attachment"
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}

      {/* Lightbox */}
      {lightboxImg && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/85 p-4"
          onClick={() => setLightboxImg(null)}
        >
          <img
            src={lightboxImg}
            alt="review full attachment"
            className="max-w-[92vw] max-h-[85vh] rounded-2xl object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  );
};

// ── Sort bar ──────────────────────────────────────────────────────────────────
const SORT_OPTIONS = [
  { value: "newest",         label: "Newest" },
  { value: "highest_rating", label: "Highest Rated" },
  { value: "lowest_rating",  label: "Lowest Rated" },
  { value: "with_images",    label: "With Photos" },
];

// ── Main component ────────────────────────────────────────────────────────────
const ProductReviewsSection = forwardRef(
  ({ productId, productName, isAuthenticated, openAuthModal }, ref) => {
    const navigate = useNavigate();
    const {
      product_reviews,
      product_reviews_loading,
      product_reviews_error,
      fetchProductReviews,
      fetchEligibleItems,
    } = useStore();

    const [sort, setSort] = useState("newest");
    const [page, setPage] = useState(1);

    // Modal state for direct in-page review submission
    const [modalOpen, setModalOpen] = useState(false);
    const [modalMode, setModalMode] = useState("create");
    const [activeItem, setActiveItem] = useState(null);
    const [activeReview, setActiveReview] = useState(null);
    const [checkingEligibility, setCheckingEligibility] = useState(false);

    const data       = product_reviews[String(productId)] ?? null;
    const summary    = data?.summary    ?? null;
    const reviews    = data?.reviews    ?? [];
    const pagination = data?.pagination ?? {};

    useEffect(() => {
      if (!productId) return;
      fetchProductReviews(productId, { page, limit: 10, sort });
    }, [productId, page, sort]); // eslint-disable-line react-hooks/exhaustive-deps

    const handleSortChange = (newSort) => {
      setSort(newSort);
      setPage(1);
    };

    const handleWriteReview = async () => {
      if (!isAuthenticated) {
        openAuthModal?.();
        return;
      }

      setCheckingEligibility(true);
      try {
        const items = await fetchEligibleItems();
        const matched = (items || []).find(
          (i) => String(i.product_id) === String(productId)
        );

        if (matched) {
          if (!matched.has_reviewed) {
            setModalMode("create");
            setActiveItem(matched);
            setActiveReview(null);
            setModalOpen(true);
          } else if (matched.existing_review) {
            setModalMode("edit");
            setActiveItem(matched);
            setActiveReview(matched.existing_review);
            setModalOpen(true);
          }
        } else {
          // If no delivered order item exists, direct to the My Reviews dashboard
          toast(
            "You can write a review once this product has been delivered to your address.",
            { icon: "📦" }
          );
          navigate("/account/reviews", { state: { targetProductId: productId } });
        }
      } catch (err) {
        navigate("/account/reviews", { state: { targetProductId: productId } });
      } finally {
        setCheckingEligibility(false);
      }
    };

    const handleModalClose = () => {
      setModalOpen(false);
      setActiveItem(null);
      setActiveReview(null);
      // Re-fetch product reviews to show the freshly submitted/edited review
      if (productId) {
        fetchProductReviews(productId, { page: 1, limit: 10, sort: "newest" });
      }
    };

    return (
      <section
        ref={ref}
        id="customer-reviews-section"
        className="mt-10 pt-8 border-t border-gray-100"
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <div>
            <h3 className="text-xl font-extrabold text-gray-900 tracking-tight">
              Customer Reviews & Ratings
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Verified feedback from KisanDailyFresh customers
            </p>
          </div>
          <button
            onClick={handleWriteReview}
            disabled={checkingEligibility}
            className="inline-flex items-center gap-2 rounded-2xl bg-[#046a38] px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-emerald-700/20 transition-all hover:bg-[#03542c] active:scale-95 disabled:opacity-60"
          >
            <FaPen className="h-3 w-3" />
            <span>{checkingEligibility ? "Checking Order..." : "Write a Review"}</span>
          </button>
        </div>

        {/* Summary Card */}
        {summary && summary.total_reviews > 0 && <RatingSummary summary={summary} />}

        {/* No reviews state */}
        {summary && summary.total_reviews === 0 && !product_reviews_loading && (
          <div className="text-center py-12 rounded-2xl border border-dashed border-gray-200 bg-gray-50/50 p-6">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-500 mb-3">
              <FaStar className="h-6 w-6" />
            </div>
            <p className="font-bold text-gray-800 text-base">No reviews yet</p>
            <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
              Be the first verified customer to share your thoughts on this product!
            </p>
            <button
              onClick={handleWriteReview}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-bold text-[#046a38] transition hover:bg-emerald-100"
            >
              <FaPen className="h-3 w-3" />
              Write First Review
            </button>
          </div>
        )}

        {/* Reviews List & Sorting */}
        {reviews.length > 0 && (
          <>
            <div
              className="flex gap-2 mt-6 mb-4 overflow-x-auto pb-1"
              style={{ scrollbarWidth: "none" }}
            >
              {SORT_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => handleSortChange(opt.value)}
                  className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                    sort === opt.value
                      ? "bg-[#046a38] text-white shadow-xs"
                      : "bg-white text-gray-600 border border-gray-200 hover:border-emerald-500 hover:text-emerald-700"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div>
              {reviews.map((review) => (
                <ReviewCard key={review.review_id} review={review} />
              ))}
            </div>

            {/* Pagination */}
            {pagination.total_pages > 1 && (
              <div className="flex items-center justify-center gap-3 mt-6">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1 || product_reviews_loading}
                  className="rounded-full p-2 border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  aria-label="Previous page"
                >
                  <FaChevronLeft className="h-3.5 w-3.5" />
                </button>
                <span className="text-xs font-bold text-gray-600">
                  Page {pagination.current_page} of {pagination.total_pages}
                </span>
                <button
                  onClick={() => setPage((p) => p + 1)}
                  disabled={!pagination.has_next || product_reviews_loading}
                  className="rounded-full p-2 border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  aria-label="Next page"
                >
                  <FaChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </>
        )}

        {/* Loading Skeletons */}
        {product_reviews_loading && (
          <div className="space-y-4 mt-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse py-4 border-b border-gray-100">
                <div className="flex gap-3 mb-3">
                  <div className="w-10 h-10 rounded-2xl bg-gray-200" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 bg-gray-200 rounded w-1/3" />
                    <div className="h-2 bg-gray-200 rounded w-1/5" />
                  </div>
                </div>
                <div className="h-3 bg-gray-200 rounded w-2/3 mb-2" />
                <div className="h-3 bg-gray-200 rounded w-full" />
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {product_reviews_error && (
          <div className="mt-4 text-center text-sm text-red-500 py-4">
            Failed to load reviews.{" "}
            <button
              onClick={() => fetchProductReviews(productId, { page, sort })}
              className="underline font-bold"
            >
              Try again
            </button>
          </div>
        )}

        {/* Direct in-page review modal */}
        {modalOpen && (
          <ReviewFormModal
            isOpen={modalOpen}
            onClose={handleModalClose}
            mode={modalMode}
            eligibleItem={modalMode === "create" ? activeItem : null}
            existingReview={modalMode === "edit" ? activeReview : null}
          />
        )}
      </section>
    );
  }
);

ProductReviewsSection.displayName = "ProductReviewsSection";

export { RatingSummary };
export default ProductReviewsSection;
