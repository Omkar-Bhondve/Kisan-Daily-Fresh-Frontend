import { buildApiUrl, buildAssetUrl } from "../../utils/api";
import { matchesProductSearch } from "../../utils/matchesProductSearch";

const normalizeProduct = (product) => {
  const startingPrice = Number.parseFloat(product.starting_price || 0);
  const imageUrls = [
    product.image1,
    product.image2,
    product.image3,
    product.image4,
    product.image5,
    product.image6,
  ]
    .filter(Boolean)
    .map(buildAssetUrl);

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
    image: imageUrls[0] || null,
    image2: imageUrls[1] || null,
    images: imageUrls,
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

const matchesSelectedCategory = (product, selectedCategory, categories) => {
  if (selectedCategory === "all" || selectedCategory === null) {
    return true;
  }

  const normalizedSelection = String(selectedCategory).trim().toLowerCase();
  const matchedCategory = categories.find(
    (category) => String(category.category_id) === normalizedSelection,
  );
  const selectedCategoryName =
    matchedCategory?.name?.trim().toLowerCase() || normalizedSelection;

  return product.category?.trim().toLowerCase() === selectedCategoryName;
};

export const createProductsSlice = (set, get) => ({
  products: [],
  products_loading: false,
  products_loaded: false,
  products_error: null,
  sort_by: "relevant",
  min_price: 0,
  max_price: 10000,
  filters: {},

  fetchProducts: async () => {
    if (!get().products_loaded || get().products.length === 0) {
      set({ products_loading: true, products_error: null });
    }
    try {
      const response = await fetch(buildApiUrl("/api/v1/customer/products"));
      if (!response.ok) throw new Error("Failed to fetch products");

      const data = await response.json();
      if (!data.success) {
        throw new Error(data.message || "Failed to fetch products");
      }

      const products = (data.data || []).map(normalizeProduct);
      const highestPrice = products.reduce(
        (maxPrice, product) =>
          product.price > maxPrice ? product.price : maxPrice,
        0,
      );

      set({
        products,
        products_loading: false,
        products_loaded: true,
        max_price: highestPrice || 10000,
      });

      return products;
    } catch (error) {
      set({
        products_error: error.message,
        products_loading: false,
        products_loaded: true,
      });
      console.error("Error fetching products:", error);
      return [];
    }
  },

  getFilteredProducts: () => {
    const {
      products,
      categories,
      selectedCategory,
      searchQuery,
      sort_by,
      min_price,
      max_price,
      filters,
    } = get();
    let filtered = products;

    if (selectedCategory !== "all" && selectedCategory !== null) {
      filtered = filtered.filter((product) =>
        matchesSelectedCategory(product, selectedCategory, categories),
      );
    }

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
});
