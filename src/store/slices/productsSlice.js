import { buildApiUrl, buildAssetUrl } from "../../utils/api";
import { matchesProductSearch } from "../../utils/matchesProductSearch";

const normalizeProduct = (product) => {
  const imageUrls = [
    product.image,
    product.image_url,
    product.product_image,
    product.primary_image,
    product.image1,
    product.image2,
    product.image3,
    product.image4,
    product.image5,
    product.image6,
    ...(Array.isArray(product.gallery_images) ? product.gallery_images : []),
  ]
    .filter(Boolean)
    .map(buildAssetUrl);
  const validImageUrls = [...new Set(imageUrls.filter(Boolean))];

  const firstVariant = Array.isArray(product.variants) ? product.variants[0] : null;
  const priceVal = Number.parseFloat(
    firstVariant?.discount_price ?? firstVariant?.price ?? product.starting_price ?? product.price ?? 0
  );
  const origPriceVal = Number.parseFloat(
    firstVariant?.original_price ?? firstVariant?.originalPrice ?? product.original_price ?? product.originalPrice ?? priceVal
  );

  const price = Number.isNaN(priceVal) ? 0 : priceVal;
  const originalPrice = Number.isNaN(origPriceVal) ? price : origPriceVal;
  const allVariants = Array.isArray(product.variants) ? product.variants : [];
  let maxDiscount = 0;
  if (allVariants.length > 0) {
    allVariants.forEach((v) => {
      const vPrice = Number.parseFloat(v.discount_price ?? v.price ?? 0);
      const vOrig = Number.parseFloat(v.original_price ?? v.originalPrice ?? vPrice);
      if (vOrig > vPrice && vOrig > 0) {
        const d = Math.round(((vOrig - vPrice) / vOrig) * 100);
        if (d > maxDiscount) maxDiscount = d;
      }
    });
  }
  if (maxDiscount === 0 && originalPrice > price && originalPrice > 0) {
    maxDiscount = Math.round(((originalPrice - price) / originalPrice) * 100);
  }

  return {
    ...product,
    id: product.product_id,
    product_id: product.product_id,
    name: product.name ?? product.product_name ?? "Product",
    category: product.category_name || "",
    subcategory: product.subcategory_name || "",
    image: validImageUrls[0] || null,
    image2: validImageUrls[1] || null,
    images: validImageUrls,
    price,
    originalPrice,
    discount: maxDiscount,
    unit: product.variants?.[0]?.unit_name ?? product.variants?.[0]?.unit ?? product.unit_name ?? (product.unit && product.unit !== "unit" ? product.unit : ""),
    unit_name: product.variants?.[0]?.unit_name ?? product.unit_name ?? null,
    inStock: true,
    rating: 0,
    created_at: product.created_at || new Date().toISOString(),
  };
};

export const createProductsSlice = (set, get) => ({
  products: [],
  products_loading: false,
  products_loaded: false,
  products_error: null,
  activeCategorySlug: null,
  _fetchRequestId: 0,
  sort_by: "relevant",
  min_price: 0,
  max_price: 10000,
  filters: {},

  fetchProducts: async (categorySlug = null) => {
    const requestId = (get()._fetchRequestId || 0) + 1;
    const normalizedSlug = categorySlug && categorySlug !== 'all' ? String(categorySlug).trim() : null;

    set({
      _fetchRequestId: requestId,
      activeCategorySlug: normalizedSlug,
      products_loading: true,
      products_loaded: false,
      products: [],
      products_error: null,
    });

    try {
      const url = normalizedSlug
        ? buildApiUrl(`/api/v1/customer/products/list?category=${encodeURIComponent(normalizedSlug)}&page=1&limit=100`)
        : buildApiUrl(`/api/v1/customer/products/list?page=1&limit=100`);

      const response = await fetch(url);
      if (!response.ok) throw new Error("Failed to fetch products");

      const data = await response.json();
      if (!data.success) throw new Error(data.message || "Failed to fetch products");

      // Stale request guard: if another fetchProducts has been initiated since, discard this response
      if (get()._fetchRequestId !== requestId) {
        return [];
      }

      const rawList = data.data?.products ?? data.data ?? [];
      const products = rawList.map(normalizeProduct);
      const highestPrice = products.reduce((max, p) => p.price > max ? p.price : max, 0);

      set({
        products,
        products_loading: false,
        products_loaded: true,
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
      console.error("Error fetching products:", error);
      return [];
    }
  },

  getFilteredProducts: () => {
    const {
      products,
      searchQuery,
      sort_by,
      min_price,
      max_price,
      filters,
    } = get();
    let filtered = products;

    // No client-side category filter — API already returns category-filtered products

    if (searchQuery?.trim()) {
      filtered = filtered.filter((product) =>
        matchesProductSearch(product, searchQuery),
      );
    }

    filtered = filtered.filter(
      (product) => product.price >= min_price && product.price <= max_price,
    );

    if (Object.keys(filters).length > 0) {
      filtered = filtered.filter((product) => {
        return Object.keys(filters).every((key) => {
          const filterValues = filters[key];
          return filterValues.includes(product[key]);
        });
      });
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
          (a, b) => new Date(b.created_at) - new Date(a.created_at),
        );
        break;
      case "rating":
        filtered.sort((a, b) => (b.rating || 0) - (a.rating || 0));
        break;
      default:
        // relevant - keep original order
        break;
    }

    return filtered;
  },

  setSortBy: (sort) => set({ sort_by: sort }),
  setPriceRange: (min, max) => set({ min_price: min, max_price: max }),
  setFilters: (filters) => set({ filters }),
  resetFilters: () =>
    set({
      sort_by: "relevant",
      min_price: 0,
      max_price: 10000,
      filters: {},
    }),

  // Synchronously wipe the current product list and set loading state.
  // Called before paint when switching categories so stale products never render.
  resetProducts: (categorySlug = null) => {
    const requestId = (get()._fetchRequestId || 0) + 1;
    const normalizedSlug = categorySlug && categorySlug !== 'all' ? String(categorySlug).trim() : null;
    set({
      _fetchRequestId: requestId,
      activeCategorySlug: normalizedSlug,
      products: [],
      products_loading: true,
      products_loaded: false,
      products_error: null,
    });
  },
});
