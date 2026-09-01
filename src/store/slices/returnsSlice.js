import { apiFetch } from "../../utils/apiFetch";
import { buildAssetUrl } from "../../utils/api";

const normalizeReturnItem = (item = {}) => ({
  ...item,
  return_id:      item.return_id ?? item.id,
  order_id:       item.order_id ?? item.order?.order_id,
  order_number:   item.order_number ?? item.order?.order_number ?? `#${item.order_id ?? ""}`,
  status:         item.status ?? "Under Review",
  reason:         item.reason ?? item.return_reason ?? "Return requested",
  refund_amount:  parseFloat(item.refund_amount ?? item.amount ?? item.total_amount ?? 0),
  created_at:     item.created_at ?? item.requested_at ?? new Date().toISOString(),
  refunded_at:    item.refunded_at ?? item.processed_at ?? null,
  product_name:   item.product_name ?? item.name ?? item.product?.name ?? "Product",
  product_image:  buildAssetUrl(item.product_image ?? item.image ?? item.product?.image ?? null),
  variant_name:   item.variant_name ?? item.variant ?? "",
  quantity:       parseInt(item.quantity ?? item.qty ?? 1, 10),
  items:          (item.items ?? [item]).map((it) => ({
    ...it,
    product_name:  it.product_name ?? it.name ?? "Product",
    product_image: buildAssetUrl(it.product_image ?? it.image ?? null),
    quantity:      parseInt(it.quantity ?? 1, 10),
    unit_price:    parseFloat(it.unit_price ?? it.price ?? 0),
  })),
});

export const createReturnsSlice = (set, get) => ({
  returns:         [],
  returns_loading: false,
  returns_error:   null,
  returns_filter:  "ALL",

  fetchReturns: async ({ status } = {}) => {
    set({ returns_loading: true, returns_error: null });
    try {
      let endpoint = "api/v1/customer/returns";
      if (status && status !== "ALL") {
        endpoint += `?status=${encodeURIComponent(status)}`;
      }
      const json = await apiFetch(endpoint);
      const rawList = json.data?.returns ?? json.data ?? [];
      const returns = Array.isArray(rawList) ? rawList.map(normalizeReturnItem) : [];
      set({ returns, returns_loading: false });
      return returns;
    } catch (err) {
      set({ returns_error: err.message || "Failed to load return requests", returns_loading: false });
      return [];
    }
  },

  setReturnsFilter: (filter) => {
    set({ returns_filter: filter });
  },

  createReturnRequest: async ({ order_id, order_item_id, product_id, reason, quantity = 1, notes = "" }) => {
    set({ returns_loading: true, returns_error: null });
    try {
      const json = await apiFetch("api/v1/customer/returns", {
        method: "POST",
        body: {
          order_id: Number(order_id),
          ...(order_item_id ? { order_item_id: Number(order_item_id) } : {}),
          ...(product_id ? { product_id: Number(product_id) } : {}),
          reason,
          quantity: Number(quantity),
          ...(notes?.trim() ? { notes: notes.trim() } : {}),
        },
      });
      get().fetchReturns?.({ status: get().returns_filter });
      return json.data ?? json;
    } catch (err) {
      set({ returns_error: err.message || "Failed to create return request", returns_loading: false });
      throw err;
    }
  },
});