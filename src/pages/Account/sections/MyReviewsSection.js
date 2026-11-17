import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import toast from "react-hot-toast";
import {
  FaStar, FaCheckCircle, FaClock, FaExclamationCircle,
  FaEdit, FaPen, FaChevronDown, FaChevronUp, FaShoppingBag,
} from "react-icons/fa";
import useStore from "../../../store/useStore";
import ReviewFormModal from "../../../components/Reviews/ReviewFormModal";
import { StarDisplay } from "../../../components/Reviews/ProductReviewsSection";

// ── Status badge config ───────────────────────────────────────────────────────
const STATUS_CONFIG = {
  PENDING:  { label: "Pending Approval", bg: "bg-amber-50",  text: "text-amber-700",  border: "border-amber-200",  icon: FaClock           },
  APPROVED: { label: "Approved & Live",  bg: "bg-green-50",  text: "text-green-700",  border: "border-green-200",  icon: FaCheckCircle     },
  REJECTED: { label: "Needs Attention",  bg: "bg-red-50",    text: "text-red-700",    border: "border-red-200",    icon: FaExclamationCircle},
};

const StatusBadge = ({ status }) => {
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.PENDING;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${cfg.bg} ${cfg.text} ${cfg.border}`}>
      <Icon className="h-3 w-3" />
      {cfg.label}
    </span>
  );
};

// ── Section toggle helper ─────────────────────────────────────────────────────
const SectionToggle = ({ label, count, isOpen, onToggle }) => (
  <button
    onClick={onToggle}
    className="w-full flex items-center justify-between py-3 px-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors"
  >
    <span className="font-semibold text-gray-800 text-sm">
      {label}
      {count > 0 && (
        <span className="ml-2 bg-primary-100 text-primary-700 text-xs px-2 py-0.5 rounded-full font-semibold">
          {count}
        </span>
      )}
    </span>
    {isOpen ? <FaChevronUp className="h-3.5 w-3.5 text-gray-400" /> : <FaChevronDown className="h-3.5 w-3.5 text-gray-400" />}
  </button>
);

// ── My Review Card ────────────────────────────────────────────────────────────
const MyReviewCard = ({ review, onEdit }) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="border border-gray-200 rounded-2xl overflow-hidden hover:shadow-sm transition-shadow">
      {/* Product header */}
      <div className="flex items-center gap-3 p-4 bg-gray-50 border-b border-gray-100">
        {review.product_image && (
          <img
            src={review.product_image}
            alt={review.product_name}
            className="w-11 h-11 rounded-lg object-cover shrink-0"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
        )}
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-gray-900 text-sm truncate">{review.product_name}</p>
          {review.order_number && (
            <p className="text-xs text-gray-500 mt-0.5">Order: {review.order_number}</p>
          )}
        </div>
        <StatusBadge status={review.status} />
      </div>

      {/* Review body */}
      <div className="p-4 space-y-2">
        <div className="flex items-center gap-2 flex-wrap">
          <StarDisplay rating={review.rating} size="sm" />
          <span className="text-sm font-bold text-gray-900">{review.rating}/5</span>
        </div>

        <h4 className="font-semibold text-gray-900 text-sm">{review.review_title}</h4>
        <p className={`text-sm text-gray-600 leading-relaxed ${!expanded && "line-clamp-2"}`}>
          {review.review_description}
        </p>

        {review.review_description.length > 120 && (
          <button
            onClick={() => setExpanded((v) => !v)}
            className="text-xs text-primary-600 hover:underline"
          >
            {expanded ? "Show less" : "Read more"}
          </button>
        )}

        {/* Review images */}
        {review.images?.length > 0 && (
          <div className="flex gap-2 flex-wrap pt-1">
            {review.images.map((img) => (
              <img
                key={img.review_image_id}
                src={img.image_url}
                alt="review"
                className="w-14 h-14 rounded-lg object-cover border border-gray-200"
              />
            ))}
          </div>
        )}

        {/* Rejection reason */}
        {review.status === "REJECTED" && review.rejection_reason && (
          <div className="mt-2 p-3 bg-red-50 border border-red-200 rounded-xl">
            <p className="text-xs font-semibold text-red-700 mb-0.5">Rejection Reason:</p>
            <p className="text-xs text-red-600">{review.rejection_reason}</p>
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between pt-2">
          <div className="text-xs text-gray-400">
            {review.created_at
              ? new Date(review.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
              : ""}
            {review.edit_count > 0 && ` · Edited ${review.edit_count}×`}
          </div>
          <button
            onClick={() => onEdit(review)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary-600 hover:text-primary-700 border border-primary-200 hover:border-primary-400 bg-primary-50 px-3 py-1.5 rounded-lg transition-colors"
          >
            <FaEdit className="h-3 w-3" />
            {review.status === "REJECTED" ? "Edit & Resubmit" : "Edit Review"}
          </button>
        </div>
      </div>
    </div>
  );
};

// ── Eligible Item Card (for write-review flow) ────────────────────────────────
const EligibleItemCard = ({ item, onWrite, onEdit }) => (
  <div className="flex items-center gap-3 p-3 border border-gray-200 rounded-xl hover:shadow-sm transition-shadow">
    {item.product_image && (
      <img
        src={item.product_image}
        alt={item.product_name}
        className="w-12 h-12 rounded-lg object-cover shrink-0"
        onError={(e) => {
          e.currentTarget.style.display = "none";
        }}
      />
    )}
    <div className="flex-1 min-w-0">
      <p className="font-semibold text-gray-900 text-sm truncate">{item.product_name}</p>
      <p className="text-xs text-gray-500 mt-0.5">
        {item.order_number}
        {item.delivered_at && (
          <> · Delivered {new Date(item.delivered_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</>
        )}
      </p>
      {item.has_reviewed && item.existing_review && (
        <div className="flex items-center gap-1 mt-1">
          <StarDisplay rating={item.existing_review.rating} size="xs" />
          <StatusBadge status={item.existing_review.status} />
        </div>
      )}
    </div>
    <div className="shrink-0">
      {!item.has_reviewed ? (
        <button
          onClick={() => onWrite(item)}
          className="text-xs font-semibold text-white bg-primary-600 hover:bg-primary-700 px-3 py-1.5 rounded-lg transition-colors inline-flex items-center gap-1"
        >
          <FaPen className="h-3 w-3" />
          Write Review
        </button>
      ) : (
        <button
          onClick={() => onEdit(item.existing_review, item)}
          className="text-xs font-semibold text-primary-600 border border-primary-200 bg-primary-50 hover:bg-primary-100 px-3 py-1.5 rounded-lg transition-colors inline-flex items-center gap-1"
        >
          <FaEdit className="h-3 w-3" />
          Edit Review
        </button>
      )}
    </div>
  </div>
);

// ── Main Section ──────────────────────────────────────────────────────────────
const MyReviewsSection = () => {
  const location = useLocation();
  const targetProductId = location.state?.targetProductId;

  const {
    my_reviews, my_reviews_loading, my_reviews_error, fetchMyReviews,
    eligible_items, eligible_items_loading, eligible_items_error, fetchEligibleItems,
  } = useStore();

  const [eligibleOpen, setEligibleOpen] = useState(true);
  const [historyOpen,  setHistoryOpen]  = useState(true);

  // Modal state
  const [modalOpen,    setModalOpen]    = useState(false);
  const [modalMode,    setModalMode]    = useState("create");      // "create" | "edit"
  const [activeItem,   setActiveItem]   = useState(null);          // eligible item
  const [activeReview, setActiveReview] = useState(null);          // existing review

  useEffect(() => {
    fetchEligibleItems().then((items) => {
      if (targetProductId && Array.isArray(items)) {
        const matched = items.find(
          (i) => String(i.product_id) === String(targetProductId)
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
          toast("You can review this product once it is delivered.", {
            icon: "ℹ️",
          });
        }
      }
    });
    fetchMyReviews();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const openWriteModal = (item) => {
    setModalMode("create");
    setActiveItem(item);
    setActiveReview(null);
    setModalOpen(true);
  };

  const openEditModal = (review, item = null) => {
    setModalMode("edit");
    setActiveItem(item);
    setActiveReview(review);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setActiveItem(null);
    setActiveReview(null);
    // Refresh both lists after submit
    fetchEligibleItems();
    fetchMyReviews();
  };

  // Stats for the header
  const pendingCount  = my_reviews.filter((r) => r.status === "PENDING").length;
  const approvedCount = my_reviews.filter((r) => r.status === "APPROVED").length;
  const rejectedCount = my_reviews.filter((r) => r.status === "REJECTED").length;
  const pendingWrite  = eligible_items.filter((i) => !i.has_reviewed).length;

  return (
    <div className="space-y-5">
      {/* Page header */}
      <div>
        <h1 className="text-lg font-bold text-gray-900">My Reviews & Ratings</h1>
        <p className="text-sm text-gray-500 mt-1">
          Share your experience and help other customers make better choices.
        </p>
      </div>

      {/* Stats row */}
      {(my_reviews.length > 0 || pendingWrite > 0) && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: "To Review",  value: pendingWrite,  color: "text-blue-600",   bg: "bg-blue-50"   },
            { label: "Pending",    value: pendingCount,  color: "text-amber-600",  bg: "bg-amber-50"  },
            { label: "Published",  value: approvedCount, color: "text-green-600",  bg: "bg-green-50"  },
            { label: "Rejected",   value: rejectedCount, color: "text-red-600",    bg: "bg-red-50"    },
          ].map(({ label, value, color, bg }) => (
            <div key={label} className={`${bg} rounded-xl p-3 text-center`}>
              <p className={`text-2xl font-bold ${color}`}>{value}</p>
              <p className="text-xs text-gray-600 mt-0.5">{label}</p>
            </div>
          ))}
        </div>
      )}

      {/* ── Eligible items (pending write) ── */}
      <div>
        <SectionToggle
          label="Products Waiting for Your Review"
          count={pendingWrite}
          isOpen={eligibleOpen}
          onToggle={() => setEligibleOpen((v) => !v)}
        />

        {eligibleOpen && (
          <div className="mt-3 space-y-2">
            {eligible_items_loading && (
              <div className="space-y-2">
                {[1, 2].map((i) => (
                  <div key={i} className="animate-pulse flex gap-3 p-3 border border-gray-100 rounded-xl">
                    <div className="w-12 h-12 bg-gray-200 rounded-lg" />
                    <div className="flex-1 space-y-2 pt-1">
                      <div className="h-3 bg-gray-200 rounded w-2/3" />
                      <div className="h-2 bg-gray-200 rounded w-1/3" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!eligible_items_loading && eligible_items.length === 0 && (
              <div className="text-center py-8 text-gray-400">
                <FaShoppingBag className="mx-auto h-8 w-8 mb-2 opacity-30" />
                <p className="text-sm">No delivered orders eligible for review yet.</p>
              </div>
            )}

            {!eligible_items_loading && eligible_items.map((item, idx) => (
              <EligibleItemCard
                key={`${item.order_id}-${item.product_id}-${idx}`}
                item={item}
                onWrite={openWriteModal}
                onEdit={openEditModal}
              />
            ))}

            {eligible_items_error && (
              <p className="text-sm text-red-500 text-center py-2">
                {eligible_items_error} —{" "}
                <button onClick={fetchEligibleItems} className="underline">retry</button>
              </p>
            )}
          </div>
        )}
      </div>

      {/* ── My review history ── */}
      <div>
        <SectionToggle
          label="My Review History"
          count={my_reviews.length}
          isOpen={historyOpen}
          onToggle={() => setHistoryOpen((v) => !v)}
        />

        {historyOpen && (
          <div className="mt-3 space-y-3">
            {my_reviews_loading && (
              <div className="space-y-3">
                {[1, 2].map((i) => (
                  <div key={i} className="animate-pulse border border-gray-200 rounded-2xl p-4 space-y-2">
                    <div className="h-3 bg-gray-200 rounded w-1/2" />
                    <div className="h-2 bg-gray-200 rounded w-1/4" />
                    <div className="h-3 bg-gray-200 rounded w-full" />
                  </div>
                ))}
              </div>
            )}

            {!my_reviews_loading && my_reviews.length === 0 && (
              <div className="text-center py-8 text-gray-400">
                <FaStar className="mx-auto h-8 w-8 mb-2 opacity-30" />
                <p className="text-sm">You haven't written any reviews yet.</p>
                <p className="text-xs mt-1">Order and deliver products to unlock the review option.</p>
              </div>
            )}

            {!my_reviews_loading && my_reviews.map((review) => (
              <MyReviewCard
                key={review.review_id}
                review={review}
                onEdit={(r) => {
                  // Find matching eligible item for context
                  const item = eligible_items.find(
                    (i) => i.existing_review?.review_id === r.review_id
                  ) ?? null;
                  openEditModal(r, item);
                }}
              />
            ))}

            {my_reviews_error && (
              <p className="text-sm text-red-500 text-center py-2">
                {my_reviews_error} —{" "}
                <button onClick={fetchMyReviews} className="underline">retry</button>
              </p>
            )}
          </div>
        )}
      </div>

      {/* Review form modal */}
      {modalOpen && (
        <ReviewFormModal
          isOpen={modalOpen}
          onClose={closeModal}
          mode={modalMode}
          eligibleItem={modalMode === "create" ? activeItem : null}
          existingReview={modalMode === "edit" ? activeReview : null}
        />
      )}
    </div>
  );
};

export default MyReviewsSection;

