import { apiFetch, buildApiUrl } from "../../utils/apiFetch";
import { buildAssetUrl } from "../../utils/api";
import { getCookie } from "../../utils/cookies";

// ─── Reason codes → display labels ──────────────────────────────────────────
export const RETURN_REASON_CODES = {
  DAMAGED:       "Damaged Product",
  EXPIRED:       "Expired / Near Expiry",
  WRONG_ITEM:    "Wrong Item Delivered",
  MISSING_QTY:   "Missing Quantity",
  QUALITY_ISSUE: "Quality / Freshness Issue",
  OTHER:         "Other Reason",
};

export const RETURN_TYPE_OPTIONS = [
  { value: "REFUND",       label: "Refund to Original Payment" },
  { value: "REPLACEMENT",  label: "Replacement" },
  { value: "STORE_CREDIT", label: "Store Credit" },
];

// ─── Status badge config ─────────────────────────────────────────────────────
export const RETURN_STATUS_CONFIG = {
  NEW:        { label: "Under Review",   bg: "bg-amber-50",   text: "text-amber-700",   border: "border-amber-200",   dot: "bg-amber-400"   },
  PENDING:    { label: "Pending Review", bg: "bg-amber-50",   text: "text-amber-700",   border: "border-amber-200",   dot: "bg-amber-400"   },
  APPROVED:   { label: "Approved",       bg: "bg-blue-50",    text: "text-blue-700",    border: "border-blue-200",    dot: "bg-blue-500"    },
  PROCESSING: { label: "Processing",     bg: "bg-purple-50",  text: "text-purple-700",  border: "border-purple-200",  dot: "bg-purple-500"  },
  REFUNDED:   { label: "Refunded",       bg: "bg-green-50",   text: "text-green-700",   border: "border-green-200",   dot: "bg-green-500"   },
  REJECTED:   { label: "Rejected",       bg: "bg-red-50",     text: "text-red-700",     border: "border-red-200",     dot: "bg-red-400"     },
  COMPLETED:  { label: "Completed",      bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200", dot: "bg-emerald-500" },
  CANCELLED:  { label: "Cancelled",      bg: "bg-gray-50",    text: "text-gray-600",    border: "border-gray-200",    dot: "bg-gray-400"    },
};

// ─── Normalize a return object from the real API shape ───────────────────────
// Real API response fields (from GET /returns):
//   return_request_id, return_request_number, order_id (string), status ("NEW"),
//   return_type, requested_at, reasons [{code, label}], images [], ui_status, items_to_be_returned (string)
const normalizeReturn = (raw = {}) => ({
  ...raw,
  // IDs
  return_id:             raw.return_request_id    ?? raw.return_id    ?? raw.id,
  return_ref:            raw.return_request_number ?? raw.return_ref  ?? raw.reference ?? raw.return_number ?? null,
  // Order reference
  order_id:              raw.order_id              ?? raw.order?.order_id,
  order_number:          raw.order_number          ?? raw.order?.order_number ?? raw.order_id ?? "",
  // Status — use server's raw status for logic, ui_status for display fallback
  status:                (raw.status               ?? "NEW").toUpperCase(),
  ui_status:             raw.ui_status             ?? null,
  // Return meta
  return_type:           raw.return_type           ?? "REFUND",
  // reasons is [{code, label}] — normalise to both formats for easy use
  reasons:               Array.isArray(raw.reasons) ? raw.reasons : [],
  reason_codes:          Array.isArray(raw.reasons)
                           ? raw.reasons.map((r) => r.code)
                           : (Array.isArray(raw.reason_codes) ? raw.reason_codes : []),
  notes:                 raw.notes                 ?? raw.note ?? "",
  refund_amount:         parseFloat(raw.refund_amount ?? raw.amount ?? 0),
  // Dates
  created_at:            raw.requested_at          ?? raw.created_at ?? new Date().toISOString(),
  updated_at:            raw.updated_at             ?? raw.processed_at ?? null,
  // Items — API returns a summary string "Tomato (null)" as items_to_be_returned
  items_to_be_returned:  raw.items_to_be_returned  ?? null,
  // Images
  images: (raw.images ?? []).map((img) =>
    typeof img === "string"
      ? { url: buildAssetUrl(img) }
      : { ...img, url: buildAssetUrl(img.url ?? img.path) }
  ),
});

// ─── multipart/form-data fetch ───────────────────────────────────────────────
// The return API uses --form (multipart), not JSON. We cannot use apiFetch here
// because it forces Content-Type: application/json. We use raw fetch instead.
const apiFetchForm = async (path, formData, method = "POST") => {
  const url = buildApiUrl(path);
  const token = getCookie("authToken");
  const headers = {};
  if (token) headers["Authorization"] = `Bearer ${token}`;
  // DO NOT set Content-Type — browser sets it with the correct boundary for FormData

  const res = await fetch(url, { method, headers, body: formData });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || `Request failed with status ${res.status}`);
  }
  return json;
};

// ─── Zustand slice ───────────────────────────────────────────────────────────
export const createReturnsSlice = (set, get) => ({
  // ── State ──────────────────────────────────────────────────────────────────
  returns:            [],
  returns_pagination: { page: 1, limit: 10, total: 0, hasMore: false },
  returns_loading:    false,
  returns_error:      null,
  returns_filter:     "ALL",
  active_return:      null,  // currently viewed single return
  order_proofs:       {},    // delivery proof cache, keyed by order_id

  setReturnsFilter:  (filter) => set({ returns_filter: filter }),
  clearActiveReturn: ()       => set({ active_return: null }),
  clearReturnsError: ()       => set({ returns_error: null }),

  // ── 1. List all returns (paginated) ────────────────────────────────────────
  // GET /api/v1/customer/returns?page=1&limit=10[&status=PENDING]
  fetchReturns: async ({ page = 1, limit = 10, status } = {}) => {
    set({ returns_loading: true, returns_error: null });
    try {
      const params = new URLSearchParams({ page, limit });
      const currentFilter = status ?? get().returns_filter;
      if (currentFilter && currentFilter !== "ALL") params.set("status", currentFilter);

      const json    = await apiFetch(`api/v1/customer/returns?${params}`);
      // Real API shape: { data: { returns: [...], total, page, limit } }
      const rawList = json.data?.returns ?? json.data?.data ?? json.data ?? [];
      const returns = Array.isArray(rawList) ? rawList.map(normalizeReturn) : [];

      const pagination = {
        page:    json.data?.page    ?? page,
        limit:   json.data?.limit   ?? limit,
        total:   json.data?.total   ?? returns.length,
        hasMore: (json.data?.page ?? page) * (json.data?.limit ?? limit) < (json.data?.total ?? returns.length),
      };

      set({ returns, returns_pagination: pagination, returns_loading: false });
      return returns;
    } catch (err) {
      set({ returns_error: err.message || "Failed to load returns", returns_loading: false });
      return [];
    }
  },

  // ── 2. Get single return by reference number ────────────────────────────────
  // GET /api/v1/customer/returns/{return_ref}  e.g. RR1234567890
  fetchReturnByRef: async (returnRef) => {
    set({ returns_loading: true, returns_error: null });
    try {
      const json       = await apiFetch(`api/v1/customer/returns/${returnRef}`);
      const returnData = normalizeReturn(json.data?.return ?? json.data ?? json);
      set({ active_return: returnData, returns_loading: false });
      return returnData;
    } catch (err) {
      set({ returns_error: err.message || "Failed to load return details", returns_loading: false });
      throw err;
    }
  },

  // ── 3. Get existing return for a specific order ─────────────────────────────
  // GET /api/v1/customer/orders/{order_id}/return
  fetchOrderReturn: async (orderId) => {
    set({ returns_loading: true, returns_error: null });
    try {
      const json       = await apiFetch(`api/v1/customer/orders/${orderId}/return`);
      const returnData = normalizeReturn(json.data?.return ?? json.data ?? json);
      set({ active_return: returnData, returns_loading: false });
      return returnData;
    } catch (err) {
      // 404 = no return exists for this order yet — treat as null, not an error
      const is404 =
        err.message?.includes("404") || err.message?.toLowerCase().includes("not found");
      set({ returns_loading: false, ...(!is404 && { returns_error: err.message }) });
      return null;
    }
  },

  // ── 4. Create a new return request (multipart/form-data) ───────────────────
  // POST /api/v1/customer/orders/{order_id}/return
  //
  // Curl contract:
  //   --form 'items="[{\"order_item_id\":342,\"quantity\":1}]"'
  //   --form 'return_type="REFUND"'
  //   --form 'reason_codes="[\"DAMAGED\",\"EXPIRED\"]"'
  //   --form 'notes="Milk packet was leaking."'
  //   --form 'images=@"/path/to/photo.jpg"'
  createReturnRequest: async ({
    order_id,
    items,          // [{ order_item_id, quantity }]
    return_type = "REFUND",
    reason_codes,   // string[] e.g. ["DAMAGED", "EXPIRED"]
    notes = "",
    images = [],    // File[] from <input type="file" multiple>
  }) => {
    set({ returns_loading: true, returns_error: null });
    try {
      const fd = new FormData();

      const itemsArr = Array.isArray(items)
        ? items
        : [{ order_item_id: items?.order_item_id, quantity: items?.quantity ?? 1 }];
      fd.append("items", JSON.stringify(itemsArr));

      fd.append("return_type", return_type);

      const codesArr = Array.isArray(reason_codes) ? reason_codes : [reason_codes];
      fd.append("reason_codes", JSON.stringify(codesArr));

      if (notes?.trim()) fd.append("notes", notes.trim());

      if (images?.length) images.forEach((file) => fd.append("images", file));

      const json       = await apiFetchForm(`api/v1/customer/orders/${order_id}/return`, fd);
      const returnData = normalizeReturn(json.data?.return ?? json.data ?? json);

      // Optimistically prepend to the list and set as active
      set((state) => ({
        returns:         [returnData, ...state.returns],
        active_return:   returnData,
        returns_loading: false,
      }));

      return returnData;
    } catch (err) {
      set({ returns_error: err.message || "Failed to create return request", returns_loading: false });
      throw err;
    }
  },

  // ── 5. Upload additional images to an existing return ───────────────────────
  // POST /api/v1/customer/returns/{return_id}/images
  //   --form 'images=@"/path/to/extra_photo.jpg"'
  uploadReturnImages: async (returnId, images = []) => {
    set({ returns_loading: true, returns_error: null });
    try {
      const fd = new FormData();
      images.forEach((file) => fd.append("images", file));

      const json    = await apiFetchForm(`api/v1/customer/returns/${returnId}/images`, fd);
      const updated = normalizeReturn(json.data?.return ?? json.data ?? {});

      set((state) => ({
        active_return:   state.active_return?.return_id === returnId ? updated : state.active_return,
        returns:         state.returns.map((r) =>
          r.return_id === returnId ? { ...r, images: updated.images } : r
        ),
        returns_loading: false,
      }));

      return updated;
    } catch (err) {
      set({ returns_error: err.message || "Failed to upload images", returns_loading: false });
      throw err;
    }
  },

  // ── 6. Get delivery proof for an order ─────────────────────────────────────
  // GET /api/v1/customer/orders/{order_id}/proof
  fetchOrderProof: async (orderId) => {
    set({ returns_loading: true, returns_error: null });
    try {
      const json = await apiFetch(`api/v1/customer/orders/${orderId}/proof`);
      const raw  = json.data?.proof ?? json.data ?? json;
      const proof = {
        ...raw,
        images: (raw.images ?? []).map((img) =>
          typeof img === "string"
            ? { url: buildAssetUrl(img) }
            : { ...img, url: buildAssetUrl(img.url ?? img.path) }
        ),
        delivered_at:  raw.delivered_at  ?? raw.created_at ?? null,
        receiver_name: raw.receiver_name ?? raw.name        ?? null,
        signature_url: buildAssetUrl(raw.signature_url ?? raw.signature ?? null),
      };
      set((state) => ({
        order_proofs:    { ...state.order_proofs, [orderId]: proof },
        returns_loading: false,
      }));
      return proof;
    } catch (err) {
      const is404 =
        err.message?.includes("404") || err.message?.toLowerCase().includes("not found");
      set({ returns_loading: false, ...(!is404 && { returns_error: err.message }) });
      return null;
    }
  },
});