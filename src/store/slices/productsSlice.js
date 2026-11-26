import { buildApiUrl } from "../../utils/api";
import { matchesProductSearch } from "../../utils/matchesProductSearch";
import { getActivePincode } from "../../utils/location";
import { normalizeProductCard } from "../../utils/normalizeProductCard";

const PAGE_SIZE = 8;

export const createProductsSlice = (set, get) => ({
  products: [],
  products_loading: false,
  products_loaded: false,
  products_error: null,
  products_has_more: false,
  products_page: 1,
  activeCategorySlug: null,
  _fetchRequestId: 0,
  sort_by: "relevant",
  min_price: 0,
  max_price: 10000,
  filters: {},

  /**
   * Fetch page 1 of products. Resets the list.
   * PAGE_SIZE items per request keeps the initial payload small.
   */
  fetchProducts: async (categorySlug = null, location = {}) => {
    const requestId = (get()._fetchRequestId || 0) + 1;
    const normalizedSlug =
      categorySlug && categorySlug !== "all"
        ? String(categorySlug).trim()
        : null;

    set({
      _fetchRequestId: requestId,
      activeCategorySlug: normalizedSlug,
      products_loading: true,
      products_loaded: false,
      products_has_more: false,
      products_page: 1,
      products: [],
      products_error: null,
    });

    try {
      const params = new URLSearchParams({
        page: "1",
        limit: String(PAGE_SIZE),
      });
      if (normalizedSlug) params.set("category", normalizedSlug);
      const resolvedPin =
        getActivePincode(get()) || (location || {}).pincode;
      if (resolvedPin) params.set("pincode", String(resolvedPin));

      const url = buildApiUrl(
        `/api/v1/customer/products/list?${params.toString()}`
      );
      const response = await fetch(url);
      if (!response.ok) throw new Error("Failed to fetch products");
      const data = await response.json();
      if (!data.success)
        throw new Error(data.message || "Failed to fetch products");

      if (get()._fetchRequestId !== requestId) return [];

      const rawList = data.data?.products ?? data.data ?? [];
      const products = rawList.map(normalizeProductCard);
      const total = data.data?.total ?? data.total ?? null;
      const hasMore =
        total !== null
          ? products.length < total
          : products.length === PAGE_SIZE;
      const highestPrice = products.reduce(
        (max, p) => (p.price > max ? p.price : max),
        0
      );

      set({
        products,
        products_loading: false,
        products_loaded: true,
        products_has_more: hasMore,
        products_page: 1,
        max_price: highestPrice || 10000,
      });
      return products;
    } catch (error) {
      if (get()._fetchRequestId === requestId) {
        set({
          products_error: error.message,
          products_loading: false,
          products_loaded: true,
          products: [],
        });
      }
      return [];
    }
  },

  /**
   * Append the next page — called by the infinite-scroll sentinel.
   */
  fetchMoreProducts: async () => {
    const state = get();
    if (!state.products_has_more || state.products_loading) return;

    const nextPage = state.products_page + 1;
    const requestId = state._fetchRequestId;

    set({ products_loading: true });

    try {
      const params = new URLSearchParams({
        page: String(nextPage),
        limit: String(PAGE_SIZE),
      });
      if (state.activeCategorySlug)
        params.set("category", state.activeCategorySlug);
      const resolvedPin = getActivePincode(state);
      if (resolvedPin) params.set("pincode", String(resolvedPin));

      const url = buildApiUrl(
        `/api/v1/customer/products/list?${params.toString()}`
      );
      const response = await fetch(url);
      if (!response.ok) throw new Error("Failed to fetch products");
      const data = await response.json();
      if (!data.success)
        throw new Error(data.message || "Failed to fetch products");

      // Discard if a new category fetch started while in-flight
      if (get()._fetchRequestId !== requestId) return;

      const rawList = data.data?.products ?? data.data ?? [];
      const newProducts = rawList.map(normalizeProductCard);
      const total = data.data?.total ?? data.total ?? null;
      const allProducts = [...get().products, ...newProducts];
      const hasMore =
        total !== null
          ? allProducts.length < total
          : newProducts.length === PAGE_SIZE;

      set({
        products: allProducts,
        products_loading: false,
        products_has_more: hasMore,
        products_page: nextPage,
      });
    } catch (error) {
      set({ products_loading: false, products_error: error.message });
    }
  },

  getFilteredProducts: () => {
    const { products, searchQuery, sort_by, min_price, max_price, filters } =
      get();
    let filtered = products;

    if (searchQuery?.trim()) {
      filtered = filtered.filter((product) =>
        matchesProductSearch(product, searchQuery)
      );
    }

    filtered = filtered.filter(
      (product) => product.price >= min_price && product.price <= max_price
    );

    if (Object.keys(filters).length > 0) {
      filtered = filtered.filter((product) =>
        Object.keys(filters).every((key) => filters[key].includes(product[key]))
      );
    }

    switch (sort_by) {
      case "price_low_to_high":
        filtered.sort((a, b) => a.price - b.price);
        break;
      case "price_high_to_low":
        filtered.sort((a, b) => b.price - a.price);
        break;
      case "newest":
        filtered.sort(
          (a, b) => new Date(b.created_at) - new Date(a.created_at)
        );
        break;
      case "rating":
        filtered.sort((a, b) => (b.rating || 0) - (a.rating || 0));
        break;
      default:
        break;
    }

    return filtered;
  },

  setSortBy: (sort) => set({ sort_by: sort }),
  setPriceRange: (min, max) => set({ min_price: min, max_price: max }),
  setFilters: (filters) => set({ filters }),
  resetFilters: () =>
    set({ sort_by: "relevant", min_price: 0, max_price: 10000, filters: {} }),

  resetProducts: (categorySlug = null) => {
    const requestId = (get()._fetchRequestId || 0) + 1;
    const normalizedSlug =
      categorySlug && categorySlug !== "all"
        ? String(categorySlug).trim()
        : null;
    set({
      _fetchRequestId: requestId,
      activeCategorySlug: normalizedSlug,
      products: [],
      products_loading: true,
      products_loaded: false,
      products_has_more: false,
      products_page: 1,
      products_error: null,
    });
  },
});
