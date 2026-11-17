import React from "react";

// ── Clickable star rating ─────────────────────────────────────────────────────
// Accepts optional `onScrollToReviews` callback and live `rating_summary` from API.
export const StarRating = ({
  rating = 4.5,
  count = 128,
  ratingSummary = null,
  onScrollToReviews = null,
}) => {
  const displayRating = ratingSummary?.average_rating != null
    ? ratingSummary.average_rating
    : rating;
  const displayCount  = ratingSummary?.total_reviews  != null
    ? ratingSummary.total_reviews
    : count;

  const content = (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-1 text-[#f97316]">
        {[1, 2, 3, 4, 5].map((star) => (
          <svg
            key={star}
            className="h-4 w-4 fill-current text-[#f97316]"
            viewBox="0 0 20 20"
          >
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
          </svg>
        ))}
      </div>
      <span className="text-sm font-bold text-gray-900">
        {typeof displayRating === "number" ? displayRating.toFixed(1) : displayRating}
      </span>
      <span className={`text-sm ${onScrollToReviews ? "text-primary-600 underline underline-offset-2" : "text-gray-400"}`}>
        ({displayCount} {displayCount === 1 ? "review" : "reviews"})
      </span>
    </div>
  );

  if (onScrollToReviews) {
    return (
      <button
        type="button"
        onClick={onScrollToReviews}
        className="flex items-center cursor-pointer py-1 hover:opacity-80 transition-opacity"
        title="Click to view customer reviews"
        aria-label="View customer reviews"
      >
        {content}
      </button>
    );
  }

  return <div className="flex items-center py-1">{content}</div>;
};

export const Badge = ({ children, color = "green" }) => {
  const colors = {
    green: "bg-emerald-50 text-emerald-700 border-emerald-200",
    blue: "bg-blue-50 text-blue-700 border-blue-200",
    orange: "bg-orange-50 text-orange-700 border-orange-200",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${colors[color]}`}
    >
      {children}
    </span>
  );
};
