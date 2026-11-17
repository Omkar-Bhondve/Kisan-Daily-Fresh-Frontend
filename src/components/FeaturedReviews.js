import React, { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { FaStar, FaQuoteLeft, FaArrowRight } from "react-icons/fa";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Pagination } from "swiper/modules";
import "swiper/css";
import "swiper/css/pagination";
import useStore from "../store/useStore";

// ── Star row (solid amber, count-based) ──────────────────────────────────────
const StarRow = ({ rating }) => (
  <div className="flex items-center gap-0.5">
    {[1, 2, 3, 4, 5].map((s) => (
      <FaStar
        key={s}
        className={`h-3.5 w-3.5 ${s <= rating ? "text-amber-400" : "text-gray-200"}`}
      />
    ))}
  </div>
);

// ── Single review card ────────────────────────────────────────────────────────
const FeaturedReviewCard = ({ review }) => {
  const initials = review.customer_name
    ? review.customer_name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2)
    : "K";

  return (
    <div className="h-full rounded-[28px] border border-gray-100 bg-white p-6 sm:p-8 shadow-lg hover:shadow-xl transition-shadow flex flex-col gap-4">
      {/* Quote icon */}
      <FaQuoteLeft className="h-6 w-6 text-primary-200" />

      {/* Review text */}
      <p className="text-base leading-7 text-gray-600 flex-1 line-clamp-4">
        "{review.review_description}"
      </p>

      {/* Product link */}
      {review.product?.slug && (
        <Link
          to={`/product/${review.product.slug}`}
          className="inline-flex items-center gap-2 text-xs font-semibold text-primary-600 hover:text-primary-700 bg-primary-50 hover:bg-primary-100 px-3 py-1.5 rounded-full transition-colors w-fit"
        >
          {review.product.thumbnail && (
            <img
              src={review.product.thumbnail}
              alt={review.product.product_name}
              className="w-5 h-5 rounded object-cover"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          )}
          {review.product.product_name}
          <FaArrowRight className="h-2.5 w-2.5" />
        </Link>
      )}

      {/* Author + rating */}
      <div className="flex items-center justify-between gap-3 mt-auto pt-3 border-t border-gray-100">
        <div className="flex items-center gap-3">
          {review.customer_avatar ? (
            <img
              src={review.customer_avatar}
              alt={review.customer_name}
              className="w-10 h-10 rounded-2xl object-cover"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          ) : (
            <div className="w-10 h-10 rounded-2xl bg-primary-50 text-primary-700 flex items-center justify-center text-xs font-bold">
              {initials}
            </div>
          )}
          <div>
            <p className="text-sm font-semibold text-gray-900">{review.customer_name || "Customer"}</p>
            <p className="text-xs text-green-600 font-medium">✓ Verified Purchase</p>
          </div>
        </div>
        <StarRow rating={review.rating} />
      </div>
    </div>
  );
};

// ── Skeleton card ─────────────────────────────────────────────────────────────
const SkeletonCard = () => (
  <div className="animate-pulse rounded-[28px] border border-gray-100 bg-white p-6 sm:p-8 shadow space-y-4">
    <div className="h-4 bg-gray-200 rounded w-1/4" />
    <div className="space-y-2">
      <div className="h-3 bg-gray-200 rounded w-full" />
      <div className="h-3 bg-gray-200 rounded w-5/6" />
      <div className="h-3 bg-gray-200 rounded w-3/4" />
    </div>
    <div className="flex items-center gap-3 pt-3 border-t border-gray-100">
      <div className="w-10 h-10 rounded-2xl bg-gray-200" />
      <div className="space-y-1 flex-1">
        <div className="h-3 bg-gray-200 rounded w-1/3" />
        <div className="h-2 bg-gray-200 rounded w-1/4" />
      </div>
    </div>
  </div>
);

// ── Main export ───────────────────────────────────────────────────────────────
const FeaturedReviews = () => {
  const {
    featured_reviews,
    featured_reviews_loading,
    featured_reviews_error,
    fetchFeaturedReviews,
  } = useStore();

  useEffect(() => {
    if (featured_reviews.length === 0) {
      fetchFeaturedReviews();
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Don't render the section if there's an error and no data, or no reviews at all
  if (!featured_reviews_loading && (featured_reviews_error || featured_reviews.length === 0)) {
    return null;
  }

  return (
    <section className="bg-white py-6 sm:py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-6 text-center">
          <span className="text-sm font-semibold uppercase tracking-[0.25em] text-[#F4B800]">
            Customer Voice
          </span>
          <h2 className="mt-3 text-3xl font-bold text-gray-900 sm:text-4xl">
            What our customers say
          </h2>
          <p className="mt-3 text-base text-gray-600 sm:text-lg">
            Real verified reviews from buyers who care about freshness, speed, and consistent delivery.
          </p>
        </div>

        {/* Loading skeletons */}
        {featured_reviews_loading && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {[1, 2, 3].map((i) => <SkeletonCard key={i} />)}
          </div>
        )}

        {/* Reviews carousel (Swiper on mobile, grid on desktop) */}
        {!featured_reviews_loading && featured_reviews.length > 0 && (
          <>
            {/* Mobile swiper */}
            <div className="md:hidden">
              <Swiper
                modules={[Autoplay, Pagination]}
                spaceBetween={16}
                slidesPerView={1.1}
                centeredSlides={false}
                autoplay={{ delay: 4500, disableOnInteraction: false }}
                pagination={{ clickable: true }}
                style={{ paddingBottom: "32px" }}
              >
                {featured_reviews.map((review) => (
                  <SwiperSlide key={review.review_id} style={{ height: "auto" }}>
                    <FeaturedReviewCard review={review} />
                  </SwiperSlide>
                ))}
              </Swiper>
            </div>

            {/* Desktop grid */}
            <div className="hidden md:grid grid-cols-2 lg:grid-cols-3 gap-8">
              {featured_reviews.slice(0, 6).map((review) => (
                <FeaturedReviewCard key={review.review_id} review={review} />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
};

export default FeaturedReviews;

