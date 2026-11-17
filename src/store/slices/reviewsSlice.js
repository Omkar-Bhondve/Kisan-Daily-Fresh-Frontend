import { apiFetch, buildApiUrl } from "../../utils/apiFetch";
import { buildAssetUrl } from "../../utils/api";
import { getCookie } from "../../utils/cookies";

// ─── helpers ─────────────────────────────────────────────────────────────────

const normalizeImage = (img) => {
  if (!img) return null;
  if (typeof img === "string") return { review_image_id: null, image_url: buildAssetUrl(img) };
  return {
    review_image_id: img.review_image_id ?? img.id ?? null,
    image_url: buildAssetUrl(img.image_url ?? img.url ?? img.path ?? null),
  };
};

const normalizeReview = (r) => ({
  review_id:          r.review_id          ?? r.id                      ?? null,
  product_id:         r.product_id                                       ?? null,
  product_name:       r.product_name        ?? r.name                    ?? null,
  product_image:      buildAssetUrl(r.product_image ?? r.product_image_url ?? null),
  order_id:           r.order_id                                         ?? null,
  order_number:       r.order_number                                     ?? null,
  rating:             Number(r.rating       ?? 0),
  review_title:       r.review_title        ?? r.title                   ?? "",
  review_description: r.review_description  ?? r.description             ?? "",
  status:             r.status                                           ?? "PENDING",
  rejection_reason:   r.rejection_reason    ?? r.reject_reason           ?? null,
  edit_count:         r.edit_count          ?? 0,
  last_edited_at:     r.last_edited_at                                   ?? null,
  created_at:         r.created_at                                       ?? null,
  is_verified_purchase: r.is_verified_purchase ?? true,
  customer_name:      r.customer_name        ?? r.name                   ?? null,
  customer_avatar:    buildAssetUrl(r.customer_avatar ?? r.avatar ?? null),
  images:             (r.images ?? []).map(normalizeImage).filter(Boolean),
});

// ─── apiFetchForm helper (multipart, no Content-Type header) ─────────────────

const apiFetchForm = async (path, formData) => {
  const url   = buildApiUrl(path);
  const token = getCookie("authToken");
  const headers = {};
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res  = await fetch(url, { method: "POST", headers, body: formData });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    const err = new Error(json.message || `Request failed with status ${res.status}`);
    err.code    = json.error_code ?? json.code ?? null;
    err.details = json;
    throw err;
  }
  return json;
};

const apiFetchFormPut = async (path, formData) => {
  const url   = buildApiUrl(path);
  const token = getCookie("authToken");
  const headers = {};
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res  = await fetch(url, { method: "PUT", headers, body: formData });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    const err = new Error(json.message || `Request failed with status ${res.status}`);
    err.code    = json.error_code ?? json.code ?? null;
    err.details = json;
    throw err;
  }
  return json;
};

// ─── slice ───────────────────────────────────────────────────────────────────

export const createReviewsSlice = (set, get) => ({
  // ── state ──────────────────────────────────────────────────────────────────

  // Public reviews for a product (keyed by product_id)
  product_reviews:         {},   // { [product_id]: { summary, reviews, pagination } }
  product_reviews_loading: false,
  product_reviews_error:   null,

  // Eligible order items (what can be reviewed)
  eligible_items:         [],
  eligible_items_loading: false,
  eligible_items_error:   null,

  // My reviews (customer review history)
  my_reviews:         [],
  my_reviews_loading: false,
  my_reviews_error:   null,

  // Featured home page reviews
  featured_reviews:         [],
  featured_reviews_total:   0,
  featured_reviews_loading: false,
  featured_reviews_error:   null,

  // Submit / edit review state
  review_submitting: false,
  review_submit_error: null,

  // ── 3.3  GET public reviews for a product ─────────────────────────────────
  // GET /api/customer/reviews/product/:product_id
  fetchProductReviews: async (productId, { page = 1, limit = 10, sort = "newest" } = {}) => {
    set({ product_reviews_loading: true, product_reviews_error: null });
    try {
      const json = await apiFetch(
        `api/customer/reviews/product/${productId}?page=${page}&limit=${limit}&sort=${sort}`,
        { auth: false }
      );

      const raw         = json.data ?? {};
      const summary     = raw.summary    ?? {};
      const rawReviews  = raw.reviews    ?? [];
      const pagination  = raw.pagination ?? {};

      const normalized = {
        summary: {
          average_rating:   Number(summary.average_rating ?? 0),
          total_reviews:    Number(summary.total_reviews  ?? 0),
          rating_breakdown: summary.rating_breakdown ?? {
            "5_star": { count: 0, percentage: 0 },
            "4_star": { count: 0, percentage: 0 },
            "3_star": { count: 0, percentage: 0 },
            "2_star": { count: 0, percentage: 0 },
            "1_star": { count: 0, percentage: 0 },
          },
        },
        reviews:    rawReviews.map(normalizeReview),
        pagination: {
          current_page:  pagination.current_page  ?? page,
          total_pages:   pagination.total_pages   ?? 1,
          total_records: pagination.total_records ?? rawReviews.length,
          has_next:      pagination.has_next       ?? false,
        },
      };

      set((state) => ({
        product_reviews: {
          ...state.product_reviews,
          [String(productId)]: normalized,
        },
        product_reviews_loading: false,
      }));

      return normalized;
    } catch (err) {
      set({ product_reviews_loading: false, product_reviews_error: err.message });
      throw err;
    }
  },

  // ── 3.4  GET products eligible for review ─────────────────────────────────
  // GET /api/customer/reviews/eligible-order-items
  fetchEligibleItems: async () => {
    set({ eligible_items_loading: true, eligible_items_error: null });
    try {
      const json = await apiFetch("api/customer/reviews/eligible-order-items");
      const items = (json.data ?? []).map((item) => ({
        order_id:        item.order_id    ?? null,
        order_number:    item.order_number ?? null,
        delivered_at:    item.delivered_at ?? null,
        product_id:      item.product_id   ?? null,
        product_name:    item.product_name ?? null,
        product_image:   buildAssetUrl(item.product_image ?? null),
        has_reviewed:    item.has_reviewed ?? false,
        existing_review: item.existing_review
          ? normalizeReview({ ...item.existing_review, product_id: item.product_id })
          : null,
      }));
      set({ eligible_items: items, eligible_items_loading: false });
      return items;
    } catch (err) {
      set({ eligible_items_loading: false, eligible_items_error: err.message });
      throw err;
    }
  },

  // ── 3.5  GET my review history ────────────────────────────────────────────
  // GET /api/customer/reviews/my-reviews
  fetchMyReviews: async () => {
    set({ my_reviews_loading: true, my_reviews_error: null });
    try {
      const json = await apiFetch("api/customer/reviews/my-reviews");
      const reviews = (json.data ?? []).map(normalizeReview);
      set({ my_reviews: reviews, my_reviews_loading: false });
      return reviews;
    } catch (err) {
      set({ my_reviews_loading: false, my_reviews_error: err.message });
      throw err;
    }
  },

  // ── 3.6  GET featured home page reviews ──────────────────────────────────
  // GET /api/customer/home/featured-reviews
  fetchFeaturedReviews: async () => {
    set({ featured_reviews_loading: true, featured_reviews_error: null });
    try {
      const json = await apiFetch("api/customer/home/featured-reviews", { auth: false });
      const raw  = json.data ?? {};
      const list = (raw.reviews ?? []).map((r) => ({
        review_id:          r.review_id     ?? r.id             ?? null,
        rating:             Number(r.rating ?? 0),
        review_title:       r.review_title  ?? r.title          ?? "",
        review_description: r.review_description ?? r.description ?? "",
        customer_name:      r.customer_name ?? null,
        customer_avatar:    buildAssetUrl(r.customer_avatar ?? r.avatar ?? null),
        approved_at:        r.approved_at   ?? null,
        product: r.product
          ? {
              product_id:   r.product.product_id   ?? null,
              product_name: r.product.product_name ?? null,
              slug:         r.product.slug          ?? null,
              thumbnail:    buildAssetUrl(r.product.thumbnail ?? null),
            }
          : null,
      }));
      set({
        featured_reviews:         list,
        featured_reviews_total:   raw.total_featured ?? list.length,
        featured_reviews_loading: false,
      });
      return list;
    } catch (err) {
      set({ featured_reviews_loading: false, featured_reviews_error: err.message });
      throw err;
    }
  },

  // ── 3.1  POST submit new review (multipart) ───────────────────────────────
  // POST /api/customer/reviews
  submitReview: async ({ product_id, order_id, product_variant_id, rating, review_title, review_description, images = [] }) => {
    set({ review_submitting: true, review_submit_error: null });
    try {
      const fd = new FormData();
      fd.append("product_id",          product_id);
      fd.append("order_id",            order_id);
      fd.append("rating",              rating);
      fd.append("review_title",        review_title.trim());
      fd.append("review_description",  review_description.trim());
      if (product_variant_id) fd.append("product_variant_id", product_variant_id);
      Array.from(images).slice(0, 5).forEach((file) => fd.append("images", file));

      const json   = await apiFetchForm("api/customer/reviews", fd);
      const review = normalizeReview(json.data ?? {});

      // Optimistically update eligible_items: mark as reviewed
      set((state) => ({
        review_submitting: false,
        eligible_items: state.eligible_items.map((item) =>
          item.product_id === product_id && item.order_id === order_id
            ? { ...item, has_reviewed: true, existing_review: review }
            : item
        ),
        my_reviews: [review, ...state.my_reviews],
      }));

      return review;
    } catch (err) {
      set({ review_submitting: false, review_submit_error: err.message });
      throw err;
    }
  },

  // ── 3.2  PUT edit & resubmit review (multipart) ───────────────────────────
  // PUT /api/customer/reviews/:review_id
  editReview: async (review_id, { rating, review_title, review_description, deleted_image_ids = [], images = [] }) => {
    set({ review_submitting: true, review_submit_error: null });
    try {
      const fd = new FormData();
      fd.append("rating",              rating);
      fd.append("review_title",        review_title.trim());
      fd.append("review_description",  review_description.trim());
      if (deleted_image_ids.length) fd.append("deleted_image_ids", JSON.stringify(deleted_image_ids));
      Array.from(images).slice(0, 5).forEach((file) => fd.append("images", file));

      const json = await apiFetchFormPut(`api/customer/reviews/${review_id}`, fd);
      const updated = json.data ?? {};

      // Update my_reviews list
      set((state) => ({
        review_submitting: false,
        my_reviews: state.my_reviews.map((r) =>
          r.review_id === review_id
            ? {
                ...r,
                rating,
                review_title:        review_title.trim(),
                review_description:  review_description.trim(),
                status:              updated.status       ?? "PENDING",
                edit_count:          updated.edit_count   ?? (r.edit_count + 1),
                last_edited_at:      updated.last_edited_at ?? new Date().toISOString(),
              }
            : r
        ),
        // Also update eligible_items existing_review
        eligible_items: state.eligible_items.map((item) =>
          item.existing_review?.review_id === review_id
            ? {
                ...item,
                existing_review: {
                  ...item.existing_review,
                  rating,
                  review_title:       review_title.trim(),
                  review_description: review_description.trim(),
                  status:             updated.status ?? "PENDING",
                },
              }
            : item
        ),
      }));

      return updated;
    } catch (err) {
      set({ review_submitting: false, review_submit_error: err.message });
      throw err;
    }
  },

  // ── clear review submit error ─────────────────────────────────────────────
  clearReviewSubmitError: () => set({ review_submit_error: null }),
});

