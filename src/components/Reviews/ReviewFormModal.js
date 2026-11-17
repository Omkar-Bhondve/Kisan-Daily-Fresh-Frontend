import React, { useState, useRef, useCallback } from "react";
import toast from "react-hot-toast";
import {
  FaTimes,
  FaStar,
  FaCamera,
  FaTrash,
  FaCheckCircle,
  FaReceipt,
  FaShieldAlt,
  FaSpinner,
} from "react-icons/fa";
import useStore from "../../store/useStore";
import useBodyScrollLock from "../../utils/useBodyScrollLock";

// ── Validation constants (matching backend rules) ─────────────────────────────
const TITLE_MIN = 3;
const TITLE_MAX = 150;
const DESC_MIN = 10;
const DESC_MAX = 1000;
const MAX_IMAGES = 5;
const MAX_FILE_MB = 5;
const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

// ── Interactive Star Rating Picker ────────────────────────────────────────────
const RATING_MOODS = [
  { rating: 1, label: "Terrible", mood: "😡", desc: "Significant issues with quality or delivery" },
  { rating: 2, label: "Poor", mood: "😕", desc: "Did not meet expectations" },
  { rating: 3, label: "Average", mood: "😐", desc: "Acceptable quality, could be better" },
  { rating: 4, label: "Good", mood: "😊", desc: "Fresh, tasty & arrived as expected" },
  { rating: 5, label: "Excellent!", mood: "🌟", desc: "Outstanding freshness, loved it!" },
];

const StarPicker = ({ value, onChange }) => {
  const [hovered, setHovered] = useState(0);
  const activeRating = hovered || value;
  const currentMood = RATING_MOODS.find((m) => m.rating === activeRating);

  return (
    <div className="flex flex-col items-center gap-2.5 rounded-2xl border border-amber-100 bg-gradient-to-b from-amber-50/60 to-white p-4">
      <div className="flex items-center gap-2">
        {[1, 2, 3, 4, 5].map((star) => {
          const isFilled = star <= activeRating;
          return (
            <button
              key={star}
              type="button"
              onClick={() => onChange(star)}
              onMouseEnter={() => setHovered(star)}
              onMouseLeave={() => setHovered(0)}
              className="group relative p-1 transition-transform hover:scale-125 active:scale-95 focus:outline-none"
              aria-label={`Rate ${star} star${star > 1 ? "s" : ""}`}
            >
              <FaStar
                className={`h-9 w-9 transition-colors duration-200 drop-shadow-xs ${
                  isFilled
                    ? "text-amber-400 group-hover:text-amber-500"
                    : "text-gray-200 group-hover:text-amber-200"
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* Mood Feedback Pill */}
      {currentMood ? (
        <div className="flex flex-col items-center gap-0.5 text-center transition-all animate-fadeIn">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-0.5 text-xs font-bold text-amber-800">
            <span>{currentMood.mood}</span>
            <span>{currentMood.rating} Star — {currentMood.label}</span>
          </span>
          <span className="text-[11px] text-gray-500 mt-0.5">{currentMood.desc}</span>
        </div>
      ) : (
        <span className="text-xs font-medium text-gray-400">
          Tap stars above to set your rating
        </span>
      )}
    </div>
  );
};

// ── Image Preview Gallery ─────────────────────────────────────────────────────
const ImagePreview = ({ existingImages, newFiles, onDeleteExisting, onDeleteNew }) => (
  <div className="grid grid-cols-4 sm:grid-cols-5 gap-2.5 mt-2.5">
    {existingImages.map((img) => (
      <div
        key={img.review_image_id}
        className="group relative aspect-square rounded-xl overflow-hidden border border-gray-200 bg-gray-50 shadow-xs"
      >
        <img
          src={img.image_url}
          alt="review"
          className="w-full h-full object-cover transition-transform group-hover:scale-105"
        />
        <button
          type="button"
          onClick={() => onDeleteExisting(img.review_image_id)}
          className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity text-white"
          title="Remove photo"
          aria-label="Remove image"
        >
          <FaTrash className="h-4 w-4 mb-1 text-red-400" />
          <span className="text-[10px] font-semibold">Delete</span>
        </button>
      </div>
    ))}

    {newFiles.map((file, idx) => (
      <div
        key={idx}
        className="group relative aspect-square rounded-xl overflow-hidden border-2 border-emerald-300 bg-emerald-50/50 shadow-xs"
      >
        <img
          src={URL.createObjectURL(file)}
          alt="preview"
          className="w-full h-full object-cover transition-transform group-hover:scale-105"
        />
        <span className="absolute top-1 left-1 rounded-md bg-emerald-600 px-1 py-0.2 text-[9px] font-bold text-white shadow-xs">
          New
        </span>
        <button
          type="button"
          onClick={() => onDeleteNew(idx)}
          className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity text-white"
          title="Remove photo"
          aria-label="Remove image"
        >
          <FaTrash className="h-4 w-4 mb-1 text-red-400" />
          <span className="text-[10px] font-semibold">Delete</span>
        </button>
      </div>
    ))}
  </div>
);

// ── Main Review Form Modal ────────────────────────────────────────────────────
const ReviewFormModal = ({
  isOpen,
  onClose,
  mode = "create",
  eligibleItem = null,
  existingReview = null,
}) => {
  const { submitReview, editReview, review_submitting } = useStore();
  useBodyScrollLock(isOpen);

  const fileInputRef = useRef(null);

  // Form state
  const [rating, setRating] = useState(existingReview?.rating ?? 0);
  const [title, setTitle] = useState(existingReview?.review_title ?? "");
  const [description, setDescription] = useState(
    existingReview?.review_description ?? ""
  );
  const [newFiles, setNewFiles] = useState([]);
  const [deletedIds, setDeletedIds] = useState([]);
  const [errors, setErrors] = useState({});
  const [imageFailed, setImageFailed] = useState(false);

  const existingImages = (existingReview?.images ?? []).filter(
    (img) => !deletedIds.includes(img.review_image_id)
  );
  const totalImageCount = existingImages.length + newFiles.length;

  // ── Validation ──────────────────────────────────────────────────────────────
  const validate = useCallback(() => {
    const errs = {};
    if (!rating) {
      errs.rating = "Please choose a rating between 1 and 5 stars.";
    }
    const trimmedTitle = title.trim();
    if (trimmedTitle.length < TITLE_MIN) {
      errs.title = `Title must be at least ${TITLE_MIN} characters.`;
    } else if (trimmedTitle.length > TITLE_MAX) {
      errs.title = `Title cannot exceed ${TITLE_MAX} characters.`;
    }
    const trimmedDesc = description.trim();
    if (trimmedDesc.length < DESC_MIN) {
      errs.description = `Review description must be at least ${DESC_MIN} characters.`;
    } else if (trimmedDesc.length > DESC_MAX) {
      errs.description = `Review description cannot exceed ${DESC_MAX} characters.`;
    }
    if (totalImageCount > MAX_IMAGES) {
      errs.images = `You can upload up to ${MAX_IMAGES} photos maximum.`;
    }
    return errs;
  }, [rating, title, description, totalImageCount]);

  // ── File Selection & Drag-and-drop ──────────────────────────────────────────
  const handleFiles = (files) => {
    const validFiles = [];
    for (const file of files) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        toast.error(`"${file.name}" is not supported (JPG, PNG, WEBP only).`);
        continue;
      }
      if (file.size > MAX_FILE_MB * 1024 * 1024) {
        toast.error(`"${file.name}" exceeds the ${MAX_FILE_MB}MB size limit.`);
        continue;
      }
      validFiles.push(file);
    }
    if (existingImages.length + newFiles.length + validFiles.length > MAX_IMAGES) {
      toast.error(`Maximum ${MAX_IMAGES} photos allowed per review.`);
      const allowedCount = Math.max(
        0,
        MAX_IMAGES - (existingImages.length + newFiles.length)
      );
      if (allowedCount > 0) {
        setNewFiles((prev) => [...prev, ...validFiles.slice(0, allowedCount)]);
      }
      return;
    }
    setNewFiles((prev) => [...prev, ...validFiles]);
  };

  const handleFileInput = (e) => {
    handleFiles(Array.from(e.target.files || []));
    e.target.value = "";
  };

  const handleDrop = (e) => {
    e.preventDefault();
    handleFiles(Array.from(e.dataTransfer.files || []));
  };

  // ── Submission ──────────────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setErrors({});

    try {
      if (mode === "create") {
        await submitReview({
          product_id: eligibleItem.product_id,
          order_id: eligibleItem.order_id,
          product_variant_id: eligibleItem.product_variant_id ?? undefined,
          rating,
          review_title: title,
          review_description: description,
          images: newFiles,
        });
        toast.success("Thank you! Review submitted for admin approval.");
      } else {
        await editReview(existingReview.review_id, {
          rating,
          review_title: title,
          review_description: description,
          deleted_image_ids: deletedIds,
          images: newFiles,
        });
        toast.success("Review updated and resubmitted for admin approval.");
      }
      onClose();
    } catch (err) {
      toast.error(err.message || "Failed to submit review. Please try again.");
    }
  };

  if (!isOpen) return null;

  const productName =
    eligibleItem?.product_name ?? existingReview?.product_name ?? "Product";
  const productImage =
    eligibleItem?.product_image ?? existingReview?.product_image ?? null;
  const orderNumber =
    eligibleItem?.order_number ?? existingReview?.order_number ?? null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="review-modal-title"
    >
      {/* Dimmed backdrop with smooth blur */}
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal Dialog Card */}
      <div className="relative z-10 w-full max-w-xl my-auto rounded-3xl bg-white shadow-2xl ring-1 ring-black/5 flex flex-col max-h-[92vh] overflow-hidden">
        {/* Top Header Bar */}
        <div className="shrink-0 flex items-center justify-between border-b border-gray-100 bg-gradient-to-r from-emerald-50/70 via-white to-amber-50/40 px-5 sm:px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-md shadow-emerald-600/25">
              <FaStar className="h-4 w-4" />
            </div>
            <div>
              <h2
                id="review-modal-title"
                className="text-base sm:text-lg font-extrabold text-gray-900"
              >
                {mode === "create" ? "Write a Product Review" : "Edit & Resubmit Review"}
              </h2>
              <p className="text-xs text-gray-500 font-medium">
                {mode === "create"
                  ? "Share your honest feedback to help other buyers"
                  : "Changes will be submitted for admin re-approval"}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-gray-500 transition-colors hover:bg-gray-200 hover:text-gray-800 focus:outline-none"
            aria-label="Close dialog"
          >
            <FaTimes className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-5"
          style={{ scrollbarWidth: "thin" }}
        >
          {/* Product Banner Card */}
          <div className="flex items-center gap-3.5 rounded-2xl border border-emerald-100 bg-emerald-50/40 p-3.5 shadow-xs">
            {productImage && !imageFailed ? (
              <img
                src={productImage}
                alt={productName}
                onError={() => setImageFailed(true)}
                className="h-14 w-14 shrink-0 rounded-xl object-cover border border-emerald-200 bg-white"
              />
            ) : (
              <div className="h-14 w-14 shrink-0 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-lg">
                🌿
              </div>
            )}
            <div className="min-w-0 flex-1">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                <FaCheckCircle className="h-2.5 w-2.5" />
                Verified Purchase
              </span>
              <p className="mt-1 truncate text-sm font-bold text-gray-900" title={productName}>
                {productName}
              </p>
              {orderNumber && (
                <p className="mt-0.5 flex items-center gap-1 text-xs text-gray-500">
                  <FaReceipt className="h-2.5 w-2.5 text-gray-400" />
                  Order #{orderNumber}
                </p>
              )}
            </div>
          </div>

          {/* Star Rating Section */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-2">
              Overall Rating <span className="text-red-500">*</span>
            </label>
            <StarPicker
              value={rating}
              onChange={(v) => {
                setRating(v);
                setErrors((e) => ({ ...e, rating: null }));
              }}
            />
            {errors.rating && (
              <p className="mt-1.5 text-xs font-semibold text-red-500">
                {errors.rating}
              </p>
            )}
          </div>

          {/* Review Title Input */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="review-title"
                className="text-xs font-bold uppercase tracking-wider text-gray-600"
              >
                Headline / Title <span className="text-red-500">*</span>
              </label>
              <span className="text-[11px] font-semibold text-gray-400">
                {title.length}/{TITLE_MAX}
              </span>
            </div>
            <input
              id="review-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setErrors((err) => ({ ...err, title: null }));
              }}
              placeholder="e.g. Incredibly fresh, thick cream layer & pure aroma!"
              maxLength={TITLE_MAX}
              className={`w-full rounded-2xl border bg-white px-4 py-3 text-sm font-medium text-gray-900 placeholder-gray-400 transition-all outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-500/15 ${
                errors.title
                  ? "border-red-400 bg-red-50/20"
                  : "border-gray-200 hover:border-gray-300"
              }`}
            />
            {errors.title && (
              <p className="mt-1.5 text-xs font-semibold text-red-500">
                {errors.title}
              </p>
            )}
          </div>

          {/* Review Description Textarea */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="review-desc"
                className="text-xs font-bold uppercase tracking-wider text-gray-600"
              >
                Detailed Review <span className="text-red-500">*</span>
              </label>
              <span className="text-[11px] font-semibold text-gray-400">
                {description.length}/{DESC_MAX}
              </span>
            </div>
            <textarea
              id="review-desc"
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                setErrors((err) => ({ ...err, description: null }));
              }}
              placeholder="Write your honest experience with quality, freshness, packaging, and timely doorstep delivery (min 10 characters)..."
              maxLength={DESC_MAX}
              rows={4}
              className={`w-full rounded-2xl border bg-white px-4 py-3 text-sm font-medium text-gray-900 placeholder-gray-400 transition-all outline-none resize-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-500/15 ${
                errors.description
                  ? "border-red-400 bg-red-50/20"
                  : "border-gray-200 hover:border-gray-300"
              }`}
            />
            {errors.description && (
              <p className="mt-1.5 text-xs font-semibold text-red-500">
                {errors.description}
              </p>
            )}
          </div>

          {/* Photo Upload Section */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-gray-600">
                Add Photos{" "}
                <span className="text-[11px] font-normal text-gray-400 lowercase">
                  (optional)
                </span>
              </label>
              <span className="text-[11px] font-semibold text-gray-400">
                {totalImageCount}/{MAX_IMAGES} photos
              </span>
            </div>

            {/* Gallery Previews */}
            {(existingImages.length > 0 || newFiles.length > 0) && (
              <ImagePreview
                existingImages={existingImages}
                newFiles={newFiles}
                onDeleteExisting={(id) => setDeletedIds((prev) => [...prev, id])}
                onDeleteNew={(idx) =>
                  setNewFiles((prev) => prev.filter((_, i) => i !== idx))
                }
              />
            )}

            {/* Upload Dropzone */}
            {totalImageCount < MAX_IMAGES && (
              <div
                className="mt-2.5 group flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-gray-200 bg-gray-50/70 p-4 text-center cursor-pointer transition-all hover:border-emerald-500 hover:bg-emerald-50/30 active:scale-[0.99]"
                onClick={() => fileInputRef.current?.click()}
                onDrop={handleDrop}
                onDragOver={(e) => e.preventDefault()}
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-emerald-600 shadow-sm border border-gray-100 transition-transform group-hover:scale-110">
                  <FaCamera className="h-5 w-5" />
                </div>
                <p className="mt-2 text-xs font-bold text-gray-800">
                  Click to browse or drag & drop photos
                </p>
                <p className="mt-0.5 text-[11px] text-gray-400">
                  JPG, JPEG, PNG, or WEBP up to 5MB each
                </p>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/jpg,image/png,image/webp"
              multiple
              className="hidden"
              onChange={handleFileInput}
            />
            {errors.images && (
              <p className="mt-1.5 text-xs font-semibold text-red-500">
                {errors.images}
              </p>
            )}
          </div>

          {/* Edit Alert Note */}
          {mode === "edit" && (
            <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 p-3.5">
              <FaShieldAlt className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
              <div className="text-xs text-amber-900 leading-relaxed">
                <span className="font-bold">Moderation Notice:</span> Updating this review will
                reset its status to <span className="font-bold">PENDING</span>. It will be re-moderated by our admin team before being published.
              </div>
            </div>
          )}

          {/* Sticky Bottom Actions */}
          <div className="pt-2 flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={review_submitting}
              className="flex-1 rounded-2xl border border-gray-200 bg-white py-3 text-sm font-bold text-gray-700 shadow-xs transition hover:bg-gray-50 active:scale-95 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={review_submitting}
              className="flex-[1.5] flex items-center justify-center gap-2 rounded-2xl bg-[#046a38] py-3 text-sm font-bold text-white shadow-lg shadow-emerald-700/25 transition hover:bg-[#03542c] active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {review_submitting ? (
                <>
                  <FaSpinner className="h-4 w-4 animate-spin" />
                  <span>Submitting Review...</span>
                </>
              ) : mode === "create" ? (
                <>
                  <FaStar className="h-3.5 w-3.5 text-amber-300" />
                  <span>Submit Review</span>
                </>
              ) : (
                <>
                  <FaCheckCircle className="h-3.5 w-3.5 text-emerald-200" />
                  <span>Update & Resubmit</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ReviewFormModal;
