import { buildApiUrl, buildAssetUrl } from '../../utils/api';
import { getCookie } from '../../utils/cookies';
import toast from 'react-hot-toast';

const CART_BASE = buildApiUrl('api/v1/customer/cart');
const GUEST_CART_KEY = 'kkisan_guest_cart';

// ─── Helpers ────────────────────────────────────────────────────────────────

const authHeaders = () => ({
  'Content-Type': 'application/json',
  Authorization: `Bearer ${getCookie('authToken')}`,
});

const isLoggedIn = () => !!getCookie('authToken');

// Guest cart persistence
const getGuestCart = () => {
  try { return JSON.parse(localStorage.getItem(GUEST_CART_KEY) || '[]'); }
  catch { return []; }
};
const saveGuestCart = (cart) => localStorage.setItem(GUEST_CART_KEY, JSON.stringify(cart));
const clearGuestCart = () => localStorage.removeItem(GUEST_CART_KEY);

// Extract product_id from object or raw id
const getProductId = (item) =>
  typeof item === 'object' ? (item.product_id ?? item.id) : item;

// Extract selected variant from product object
const getSelectedVariant = (item = {}) =>
  (typeof item.selectedVariant === 'object' && item.selectedVariant)
    ? item.selectedVariant
    : null;

// Extract variant ids from item/product
const getVariantIds = (item = {}) => {
  const sv = getSelectedVariant(item) || {};
  const pvid =
    item.product_variant_id ??
    sv.product_variant_id ??
    item.variant_id ??
    sv.variant_id ??
    sv.id ??
    null;
  const vid =
    item.variant_id ??
    sv.variant_id ??
    item.product_variant_id ??
    sv.product_variant_id ??
    sv.id ??
    null;
  return {
    product_variant_id: pvid != null ? Number(pvid) : null,
    variant_id: vid != null ? Number(vid) : null,
  };
};

// Check if two cart items refer to the same product+variant
const sameCartItem = (item, product_id, product_variant_id) => {
  if (String(item.product_id) !== String(product_id)) return false;
  if (product_variant_id) {
    return String(item.product_variant_id) === String(product_variant_id);
  }
  return !item.product_variant_id;
};

// Payload for POST /cart/add  →  { product_id, quantity, product_variant_id? }
const buildAddPayload = (product_id, quantity, product_variant_id) => {
  const p = { product_id: Number(product_id), quantity: Number(quantity) };
  if (product_variant_id) p.product_variant_id = Number(product_variant_id);
  return p;
};

// Payload for PATCH increment/decrement & DELETE /cart/item  →  { product_id, product_variant_id? }
const buildUpdatePayload = (product_id, product_variant_id) => {
  const p = { product_id: Number(product_id) };
  if (product_variant_id) p.product_variant_id = Number(product_variant_id);
  return p;
};

const getVariantLabel = (variant) => {
  if (!variant) return null;
  if (typeof variant === 'string') return variant.trim() || null;
  const vn = variant.variant_name ?? variant.size ?? variant.name ?? '';
  const un = variant.unit_name ?? variant.unit ?? '';
  return [vn, un]
    .map((s) => String(s).trim())
    .filter(Boolean)
    .filter((v, i, a) => v !== 'unit' && a.indexOf(v) === i)
    .join(' ') || null;
};

// Normalize a raw cart item from the API into a consistent shape
const normalizeItem = (item, fallback = null) => {
  // p is ONLY the nested product sub-object (if present), never the item itself
  const p = (item.product && typeof item.product === 'object') ? item.product : {};
  const fb = fallback ?? {};

  const product_variant_id = item.product_variant_id ?? p.product_variant_id ?? null;
  const variant_id         = item.variant_id ?? p.variant_id ?? null;

  const rawVariantName = item.variant_name ?? p.variant_name ?? '';
  const rawUnitName = item.unit_name ?? p.unit_name ?? '';
  let variantLabel = [rawVariantName, rawUnitName]
    .map((s) => String(s).trim())
    .filter(Boolean)
    .filter((v, i, a) => v !== 'unit' && a.indexOf(v) === i)
    .join(' ') || getVariantLabel(item.variant ?? p.variant ?? null);

  // Fallback to catalog product variant/unit when cart item lacks variant information
  if (!variantLabel && fb) {
    const pvid = product_variant_id ?? variant_id;
    const matchedVariant = (Array.isArray(fb.variants) && fb.variants.length > 0)
      ? (pvid ? fb.variants.find((v) => String(v.product_variant_id ?? v.variant_id ?? v.id) === String(pvid)) : null) || fb.variants[0]
      : null;

    if (matchedVariant) {
      variantLabel = getVariantLabel(matchedVariant);
    }
    if (!variantLabel && fb.unit && fb.unit !== 'unit') {
      variantLabel = String(fb.unit).trim();
    } else if (!variantLabel && fb.unit_name) {
      variantLabel = String(fb.unit_name).trim();
    }
  }

  return {
    cart_item_id:       item.cart_item_id ?? item.id ?? null,
    product_id:         item.product_id ?? p.product_id ?? p.id ?? fb.product_id ?? fb.id,
    product_variant_id,
    variant_id,
    // item-level name fields take strict priority — prevents stale product store data leaking in
    name:  item.product_name ?? item.name ?? p.name ?? p.product_name ?? fb.name ?? 'Product',
    image: buildAssetUrl(
      item.image ?? item.image1 ?? item.product_image ??
      p.image ?? p.image1 ?? p.product_image ??
      fb.image ?? fb.image1 ?? null
    ),
    price: parseFloat(
      item.discount_price ?? item.variant_price ?? item.price ??
      p.discount_price ?? p.variant_price ?? p.price ??
      fb.price ?? fb.starting_price ?? 0
    ),
    originalPrice: parseFloat(
      item.original_price ?? item.originalPrice ??
      p.original_price ?? p.originalPrice ??
      fb.original_price ?? fb.originalPrice ?? 0
    ),
    gst: parseFloat(
      item.gst ?? item.gst_percentage ??
      p.gst ?? p.gst_percentage ??
      fb.gst ?? fb.gst_percentage ?? 0
    ),
    item_total: parseFloat(item.item_total ?? item.total_price ?? 0),
    quantity:   parseInt(item.quantity ?? item.qty ?? 1, 10),
    variant:    variantLabel,
    // Preserve availability details so checkout can identify every affected item.
    in_stock: item.in_stock ?? item.inStock ?? p.in_stock ?? p.inStock ?? fb.in_stock ?? fb.inStock,
    stock: item.stock ?? item.available_stock ?? p.stock ?? p.available_stock ?? fb.stock ?? fb.available_stock,
    delivery_available:
      item.delivery_available ?? item.is_delivery_available ??
      p.delivery_available ?? p.is_delivery_available ??
      fb.delivery_available ?? fb.is_delivery_available,
  };
};

// The cart badge represents the total units in the cart, not just the number
// of different product lines.
const calcCounts = (cart) => ({
  cart_count: cart.reduce(
    (total, item) => total + Math.max(0, parseInt(item.quantity ?? item.qty ?? 0, 10) || 0),
    0,
  ),
});

// Optimistically recalculate cart_meta from local cart items
const calcCartMeta = (cart, prevMeta = {}) => {
  const subtotal = cart.reduce((s, i) => s + parseFloat(i.price || 0) * parseInt(i.quantity || 1, 10), 0);
  return {
    ...prevMeta,
    subtotal,
    tax_amount: 0,
    delivery_fee: 0,
    total_amount: subtotal,
    free_delivery_min_amount: 0,
    amount_needed_for_free_delivery: 0,
  };
};

// ─── Slice ───────────────────────────────────────────────────────────────────

export const createCartSlice = (set, get) => ({
  cart: [],
  cart_count: 0,
  cart_total: 0,
  cart_gst_total: 0,
  // Server-provided totals (populated after fetchCart)
  cart_meta: {
    subtotal: 0,
    tax_amount: 0,
    delivery_fee: 0,
    delivery_options: [],
    total_amount: 0,
    total_items: 0,
    total_quantity: 0,
    free_delivery_min_amount: 0,
    amount_needed_for_free_delivery: 0,
    applied_pincode: null,
  },
  cart_loading: false,
  cart_error: null,
  is_guest_cart: false,

  // ── Helper to update store from API response data ──
  processCartResponse: (raw) => {
    if (!raw) return;
    const knownProducts = get().products || [];
    const productDetail = get().productDetail;

    const findFallback = (item) => {
      const pid = item.product_id ?? item.product?.product_id ?? item.id;
      if (productDetail && String(productDetail.product_id ?? productDetail.id) === String(pid))
        return productDetail;
      return knownProducts.find((p) =>
        String(p.id) === String(pid) || String(p.product_id) === String(pid)
      );
    };

    const items = (
      raw?.items ?? raw?.cart_items ?? raw?.cartItems ??
      (Array.isArray(raw) ? raw : [])
    ).map((item) => normalizeItem(item, findFallback(item)));

    const cart_meta = {
      subtotal:                        parseFloat(raw?.subtotal ?? 0),
      tax_amount:                      parseFloat(raw?.tax_amount ?? 0),
      delivery_fee:                    parseFloat(raw?.delivery_fee ?? 0),
      delivery_options:                Array.isArray(raw?.delivery_options) ? raw.delivery_options : [],
      total_amount:                    parseFloat(raw?.total_amount ?? raw?.subtotal ?? 0),
      total_items:                     parseInt(raw?.total_items ?? 0, 10),
      total_quantity:                  parseInt(raw?.total_quantity ?? 0, 10),
      free_delivery_min_amount:        parseFloat(raw?.free_delivery_min_amount ?? 0),
      amount_needed_for_free_delivery: parseFloat(raw?.amount_needed_for_free_delivery ?? 0),
      applied_pincode:                 raw?.applied_pincode ?? null,
      // API-confirmed values — use these directly, no local recalculation needed
      selected_delivery_type:          raw?.selected_delivery_type ?? null,
      is_pincode_serviceable:          raw?.is_pincode_serviceable ?? null,
      has_out_of_stock_items:          raw?.has_out_of_stock_items ?? false,
      can_proceed_to_checkout:         raw?.can_proceed_to_checkout ?? true,
    };

    set({
      cart: items,
      ...calcCounts(items),
      cart_total: cart_meta.total_amount,
      cart_gst_total: cart_meta.tax_amount,
      cart_meta,
      cart_loading: false,
      is_guest_cart: false,
    });
  },

  // ── Load guest cart from localStorage (unauthenticated) ──
  loadGuestCart: () => {
    if (isLoggedIn()) return;
    const items = getGuestCart();
    const subtotal = items.reduce(
      (sum, i) => sum + parseFloat(i.price || 0) * parseInt(i.quantity || 1, 10),
      0
    );
    const totalQuantity = items.reduce((sum, i) => sum + parseInt(i.quantity || 1, 10), 0);
    const cart_meta = {
      ...get().cart_meta,
      subtotal,
      tax_amount: 0,
      delivery_fee: 0,
      delivery_options: [],
      total_amount: subtotal,
      total_items: items.length,
      total_quantity: totalQuantity,
      free_delivery_min_amount: 0,
      amount_needed_for_free_delivery: 0,
      applied_pincode: null,
    };
    set({
      cart: items,
      ...calcCounts(items),
      cart_meta,
      cart_total: subtotal,
      cart_gst_total: 0,
      is_guest_cart: true,
    });
  },

  // ── Merge guest cart items to server after login ──
  // Guard flag: prevents double-invocation from React StrictMode or multiple auth callbacks
  _mergingGuestCart: false,

  mergeGuestCartOnLogin: async () => {
    // Prevent concurrent / double calls
    if (get()._mergingGuestCart) return;

    const guestItems = getGuestCart();
    if (!guestItems.length) {
      set({ is_guest_cart: false });
      return;
    }

    set({ _mergingGuestCart: true });

    // Clear localStorage IMMEDIATELY so a re-render or second call won't find items again
    clearGuestCart();
    set({ is_guest_cart: false });

    let failedCount = 0;
    for (const item of guestItems) {
      try {
        const res = await fetch(`${CART_BASE}/add`, {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify(buildAddPayload(
            item.product_id,
            item.quantity,
            item.product_variant_id
          )),
        });
        const json = await res.json().catch(() => ({}));
        // 409 Conflict means the item already exists on the server — treat as success
        if (!res.ok && res.status !== 409) {
          if (!json.success) failedCount++;
        }
      } catch {
        failedCount++;
      }
    }

    set({ _mergingGuestCart: false });
    await get().fetchCart();

    if (failedCount > 0) {
      toast.error(
        `${failedCount} item(s) could not be synced. Please re-add them.`,
        { id: 'guest-cart-sync-error' }
      );
    } else {
      toast.success(
        `${guestItems.length} item(s) from your cart have been saved!`,
        { id: 'guest-cart-sync-success' }
      );
    }
  },

  // ── GET /api/v1/customer/cart ──
  fetchCart: async (pincode = null, deliveryType = null) => {
    if (!get().products?.length && typeof get().fetchProducts === 'function') {
      get().fetchProducts().catch(() => {});
    }

    set({ cart_loading: true, cart_error: null });
    try {
      const params = new URLSearchParams();
      if (pincode) params.set('pincode', String(pincode).trim());
      if (deliveryType) params.set('delivery_type', String(deliveryType).toUpperCase());
      const url = params.toString() ? `${CART_BASE}?${params.toString()}` : CART_BASE;

      // Call the API with auth header if logged in, without it for guest users
      const headers = isLoggedIn() ? authHeaders() : { 'Content-Type': 'application/json' };
      const res = await fetch(url, { headers });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || 'Failed to fetch cart');

      if (isLoggedIn()) {
        // Authenticated: use API response as source of truth
        get().processCartResponse(json.data);
      } else {
        // Guest: merge API meta (delivery_options, fees) with local localStorage items
        const guestItems = getGuestCart();
        const subtotal = guestItems.reduce(
          (sum, i) => sum + parseFloat(i.price || 0) * parseInt(i.quantity || 1, 10),
          0
        );
        const totalQuantity = guestItems.reduce((sum, i) => sum + parseInt(i.quantity || 1, 10), 0);
        const apiData = json.data || {};
        const cart_meta = {
          subtotal,
          tax_amount:                      parseFloat(apiData.tax_amount ?? 0),
          delivery_fee:                    parseFloat(apiData.delivery_fee ?? 0),
          delivery_options:                Array.isArray(apiData.delivery_options) ? apiData.delivery_options : [],
          total_amount:                    subtotal + parseFloat(apiData.tax_amount ?? 0) + parseFloat(apiData.delivery_fee ?? 0),
          total_items:                     guestItems.length,
          total_quantity:                  totalQuantity,
          free_delivery_min_amount:        parseFloat(apiData.free_delivery_min_amount ?? 0),
          amount_needed_for_free_delivery: parseFloat(apiData.amount_needed_for_free_delivery ?? 0),
          applied_pincode:                 apiData.applied_pincode ?? null,
        };
        set({
          cart: guestItems,
          ...calcCounts(guestItems),
          cart_meta,
          cart_total: cart_meta.total_amount,
          cart_gst_total: cart_meta.tax_amount,
          cart_loading: false,
          is_guest_cart: true,
        });
      }
    } catch (err) {
      // If API fails for guest, fall back to local guest cart data
      if (!isLoggedIn()) {
        get().loadGuestCart();
      } else {
        set({ cart_error: err.message, cart_loading: false });
      }
    }
  },

  // ── POST /api/v1/customer/cart/add ──
  // Body: { product_id, quantity, product_variant_id? }
  addToCart: async (productOrId, quantity = 1) => {
    const product_id = getProductId(productOrId);
    if (!product_id) return;

    const source = typeof productOrId === 'object' ? productOrId : {};
    let selectedVariant = getSelectedVariant(source);
    let { product_variant_id } = getVariantIds(source);

    // If variant is missing (e.g. added from Related Products), resolve default variant from store catalog
    let knownProducts = get().products || [];
    if ((!selectedVariant || !product_variant_id) && !knownProducts.length && typeof get().fetchProducts === 'function') {
      try {
        knownProducts = await get().fetchProducts();
      } catch {}
    }
    const catalogProduct = knownProducts.find((p) =>
      String(p.id) === String(product_id) || String(p.product_id) === String(product_id)
    );
    if (!selectedVariant && catalogProduct?.variants?.length) {
      selectedVariant = catalogProduct.variants[0];
    }
    if (!product_variant_id && selectedVariant) {
      product_variant_id = selectedVariant.product_variant_id ?? selectedVariant.variant_id ?? null;
    }

    // ── Guest (not logged in) ──
    if (!isLoggedIn()) {
      const guestCart = getGuestCart();
      const existing = guestCart.find((i) => sameCartItem(i, product_id, product_variant_id));
      const fromStore = catalogProduct || knownProducts.find((p) =>
        String(p.id) === String(product_id) || String(p.product_id) === String(product_id)
      );
      const product = Object.keys(source).length ? source : fromStore;

      const updated = existing
        ? guestCart.map((i) =>
            sameCartItem(i, product_id, product_variant_id)
              ? { ...i, quantity: i.quantity + quantity }
              : i
          )
        : [...guestCart, {
            product_id,
            product_variant_id: product_variant_id ?? null,
            variant_id: selectedVariant?.variant_id ?? null,
            name:  product?.name ?? product?.product_name ?? fromStore?.name ?? 'Product',
            image: product?.image ?? product?.image1 ?? fromStore?.image ?? null,
            price: parseFloat(selectedVariant?.discount_price ?? product?.price ?? fromStore?.price ?? 0),
            originalPrice: parseFloat(selectedVariant?.original_price ?? product?.originalPrice ?? fromStore?.originalPrice ?? 0),
            gst: parseFloat(product?.gst ?? product?.gst_percentage ?? fromStore?.gst ?? 0),
            quantity,
            variant: getVariantLabel(selectedVariant) || (product?.unit && product.unit !== 'unit' ? product.unit : null) || (fromStore?.unit && fromStore.unit !== 'unit' ? fromStore.unit : null),
            cart_item_id: null,
          }];

      saveGuestCart(updated);
      set({ cart: updated, ...calcCounts(updated), is_guest_cart: true });
      return;
    }

    // ── Authenticated ──
    // Optimistically update the cart array immediately so all ProductCard components
    // across every page show the correct quantity stepper without waiting for the server.
    const currentCart = get().cart;
    const existingItem = currentCart.find((i) => sameCartItem(i, product_id, product_variant_id));
    const optimisticCart = existingItem
      ? currentCart.map((i) =>
          sameCartItem(i, product_id, product_variant_id)
            ? { ...i, quantity: i.quantity + quantity }
            : i
        )
      : [
          ...currentCart,
          {
            product_id: Number(product_id),
            product_variant_id: product_variant_id ? Number(product_variant_id) : null,
            variant_id: selectedVariant?.variant_id ? Number(selectedVariant.variant_id) : null,
            name: source?.name ?? source?.product_name ?? catalogProduct?.name ?? 'Product',
            image: source?.image ?? source?.image1 ?? catalogProduct?.image ?? null,
            price: parseFloat(selectedVariant?.discount_price ?? source?.price ?? catalogProduct?.price ?? 0),
            originalPrice: parseFloat(selectedVariant?.original_price ?? source?.originalPrice ?? catalogProduct?.originalPrice ?? 0),
            gst: parseFloat(source?.gst ?? source?.gst_percentage ?? catalogProduct?.gst ?? 0),
            quantity,
            variant: getVariantLabel(selectedVariant) || (catalogProduct?.unit && catalogProduct.unit !== 'unit' ? catalogProduct.unit : null),
            cart_item_id: null,
          },
        ];
    set({ cart: optimisticCart, ...calcCounts(optimisticCart), cart_loading: true, cart_error: null });

    try {
      const res = await fetch(`${CART_BASE}/add`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(buildAddPayload(product_id, quantity, product_variant_id)),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || 'Failed to add to cart');

      if (json.data) {
        get().processCartResponse(json.data);
      } else {
        await get().fetchCart();
      }

      // A product moved to the cart should no longer remain in the wishlist.
      if (get().isInWishlist?.(product_id)) {
        const wishlistItem = get().wishlist?.find(
          (item) => String(item.product_id) === String(product_id),
        );
        await get().removeFromWishlist?.(
          product_id,
          wishlistItem?.variant_id ?? selectedVariant?.variant_id ?? null,
        );
      }
    } catch (err) {
      // Rollback to pre-optimistic cart on failure
      set({ cart: currentCart, ...calcCounts(currentCart), cart_error: err.message, cart_loading: false });
      toast.error(err.message || 'Failed to add to cart', {
        id: `cart-add-error-${product_id}`,
      });
    }
  },

  // ── PATCH /api/v1/customer/cart/item/increment ──
  // Body: { product_id, product_variant_id? }
  incrementItem: async (productOrItem) => {
    const product_id = getProductId(productOrItem);
    const { product_variant_id } = getVariantIds(typeof productOrItem === 'object' ? productOrItem : {});

    const updated = get().cart.map((i) =>
      sameCartItem(i, product_id, product_variant_id)
        ? { ...i, quantity: i.quantity + 1 }
        : i
    );

    if (!isLoggedIn() || get().is_guest_cart) {
      const cart_meta = calcCartMeta(updated, get().cart_meta);
      saveGuestCart(updated);
      set({ cart: updated, ...calcCounts(updated), cart_meta, cart_total: cart_meta.total_amount, cart_gst_total: cart_meta.tax_amount, cart_loading: false, is_guest_cart: true });
      return;
    }

    // Optimistically update items and badge count without overwriting server cart_meta
    set({ cart: updated, ...calcCounts(updated), cart_error: null });

    try {
      const res = await fetch(`${CART_BASE}/item/increment`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify(buildUpdatePayload(product_id, product_variant_id)),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || 'Failed to increment');

      if (json.data) {
        get().processCartResponse(json.data);
      } else {
        await get().fetchCart();
      }
    } catch (err) {
      set({ cart_error: err.message, cart_loading: false });
      toast.error(err.message || 'Failed to update quantity', {
        id: `cart-qty-error-${product_id}`,
      });
      await get().fetchCart();
    }
  },

  // ── PATCH /api/v1/customer/cart/item/decrement ──
  // Body: { product_id, product_variant_id? }
  decrementItem: async (productOrItem) => {
    const product_id = getProductId(productOrItem);
    const { product_variant_id } = getVariantIds(typeof productOrItem === 'object' ? productOrItem : {});

    const cartItem = get().cart.find((i) => sameCartItem(i, product_id, product_variant_id));
    if (!cartItem) return;
    if (cartItem.quantity <= 1) { await get().removeFromCart(productOrItem); return; }

    const updated = get().cart.map((i) =>
      sameCartItem(i, product_id, product_variant_id)
        ? { ...i, quantity: i.quantity - 1 }
        : i
    );

    if (!isLoggedIn() || get().is_guest_cart) {
      const cart_meta = calcCartMeta(updated, get().cart_meta);
      saveGuestCart(updated);
      set({ cart: updated, ...calcCounts(updated), cart_meta, cart_total: cart_meta.total_amount, cart_gst_total: cart_meta.tax_amount, cart_loading: false, is_guest_cart: true });
      return;
    }

    set({ cart: updated, ...calcCounts(updated), cart_error: null });

    try {
      const res = await fetch(`${CART_BASE}/item/decrement`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify(buildUpdatePayload(product_id, product_variant_id)),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || 'Failed to decrement');

      if (json.data) {
        get().processCartResponse(json.data);
      } else {
        await get().fetchCart();
      }
    } catch (err) {
      set({ cart_error: err.message, cart_loading: false });
      toast.error(err.message || 'Failed to update quantity', {
        id: `cart-qty-error-${product_id}`,
      });
      await get().fetchCart();
    }
  },

  // ── DELETE /api/v1/customer/cart/item ──
  // Body: { product_id, product_variant_id? }
  removeFromCart: async (productOrItem) => {
    const product_id = getProductId(productOrItem);
    const { product_variant_id } = getVariantIds(typeof productOrItem === 'object' ? productOrItem : {});

    const updated = get().cart.filter((i) => !sameCartItem(i, product_id, product_variant_id));

    if (!isLoggedIn() || get().is_guest_cart) {
      const cart_meta = calcCartMeta(updated, get().cart_meta);
      saveGuestCart(updated);
      set({ cart: updated, ...calcCounts(updated), cart_meta, cart_total: cart_meta.total_amount, cart_gst_total: cart_meta.tax_amount, cart_loading: false, is_guest_cart: true });
      return;
    }

    set({ cart: updated, ...calcCounts(updated), cart_loading: true, cart_error: null });

    try {
      const res = await fetch(`${CART_BASE}/item`, {
        method: 'DELETE',
        headers: authHeaders(),
        body: JSON.stringify(buildUpdatePayload(product_id, product_variant_id)),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || 'Failed to remove item');

      if (json.data) {
        get().processCartResponse(json.data);
      } else {
        await get().fetchCart();
      }
    } catch (err) {
      set({ cart_error: err.message, cart_loading: false });
      toast.error(err.message || 'Failed to remove item', {
        id: `cart-remove-error-${product_id}`,
      });
      await get().fetchCart();
    }
  },

  // ── DELETE /api/v1/customer/cart/clear ──
  clearCart: async () => {
    set({ cart: [], cart_count: 0, cart_total: 0, cart_gst_total: 0, cart_meta: { subtotal: 0, tax_amount: 0, delivery_fee: 0, delivery_options: [], total_amount: 0, total_items: 0, total_quantity: 0, free_delivery_min_amount: 0, amount_needed_for_free_delivery: 0, applied_pincode: null } });
    if (!isLoggedIn() || get().is_guest_cart) {
      clearGuestCart();
      set({ cart_loading: false, is_guest_cart: true });
      return;
    }

    try {
      const res = await fetch(`${CART_BASE}/clear`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || 'Failed to clear cart');
    } catch (err) {
      set({ cart_error: err.message, cart_loading: false });
      toast.error(err.message || 'Failed to clear cart', {
        id: 'cart-clear-error',
      });
      await get().fetchCart();
    }
  },

  getCartTotal: () => get().cart_total,
  getCartCount: () => get().cart_count,

  // ── Restore cart items after failed/cancelled payment ──
  restoreCartFromSnapshot: async (snapshotItems = []) => {
    if (!snapshotItems || !snapshotItems.length) return;

    // ── Optimistic restore: put items back in local state immediately ──
    // This ensures the UI never shows an empty cart while API calls are in-flight.
    const optimisticCart = snapshotItems.map((it) => ({
      product_id: it.product_id ?? it.id,
      id:         it.product_id ?? it.id,
      quantity:   it.quantity ?? 1,
      product_variant_id: it.product_variant_id ?? null,
      variant_id:         it.product_variant_id ?? null,
      // Preserve any extra fields (name, price, image) from original cart item
      ...it,
    }));
    set({
      cart: optimisticCart,
      cart_count: optimisticCart.length,
      cart_loading: true,
    });

    try {
      if (isLoggedIn()) {
        // Clear server cart then re-add each item
        await fetch(`${CART_BASE}/clear`, { method: 'DELETE', headers: authHeaders() });
        for (const item of snapshotItems) {
          const pid = Number(item.product_id ?? item.id);
          if (!pid) continue;
          const payload = buildAddPayload(
            pid,
            Number(item.quantity ?? 1),
            item.product_variant_id ? Number(item.product_variant_id) : undefined
          );
          await fetch(`${CART_BASE}/add`, {
            method: 'POST',
            headers: authHeaders(),
            body: JSON.stringify(payload),
          });
        }
        // Sync final cart state from server
        await get().fetchCart();
      }
    } catch (err) {
      console.error('Failed to restore cart from snapshot:', err);
      set({ cart_loading: false });
      // Keep the optimistic local state — user can still see and interact with their items
      toast.error('Could not sync cart with server. Your items are shown but please refresh if totals look wrong.', {
        id: 'cart-restore-error',
        duration: 6000,
      });
    }
  },

  // ── POST /api/v1/customer/cart/check-stock ──
  checkCartStock: async ({ pincode, cart_items }) => {
    const payload = {
      pincode: String(pincode || '').trim(),
      cart_items: (cart_items || []).map((it) => ({
        product_id: Number(it.product_id ?? it.id),
        product_variant_id: it.product_variant_id ? Number(it.product_variant_id) : (it.variant_id ? Number(it.variant_id) : null),
        quantity: Number(it.quantity ?? it.qty ?? 1),
      })),
    };

    const res = await fetch(`${CART_BASE}/check-stock`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(payload),
    });

    const json = await res.json();
    if (!res.ok || json.success === false) {
      throw new Error(json.message || `Failed to check stock (${res.status})`);
    }

    return json;
  },
});
