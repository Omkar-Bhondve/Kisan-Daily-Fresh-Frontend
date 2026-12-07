import React, {
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  useCallback,
} from "react";
import { useSearchParams, useParams } from "react-router-dom";
import useStore from "../../store/useStore";
import CategorySidebar from "../../components/Products/CategorySidebar";
import ProductCard from "../../components/Products/ProductCard";
import SortDropdown from "../../components/Products/SortDropdown";
import { FaSearch, FaLeaf } from "react-icons/fa";
import { getActivePincode } from "../../utils/location";

/* ── Skeleton card — matches ProductCard dimensions exactly ── */
const SkeletonCard = () => (
  <div className="flex flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
    <div className="aspect-square w-full animate-pulse bg-gray-100" />
    <div className="space-y-2.5 p-3">
      <div className="h-3 w-3/4 animate-pulse rounded-full bg-gray-100" />
      <div className="h-3 w-1/2 animate-pulse rounded-full bg-gray-100" />
      <div className="h-5 w-1/3 animate-pulse rounded-full bg-gray-100" />
      <div className="grid grid-cols-2 gap-2 pt-1">
        <div className="h-8 animate-pulse rounded-full bg-gray-100" />
        <div className="h-8 animate-pulse rounded-full bg-gray-100" />
      </div>
    </div>
  </div>
);

const SKELETON_COUNT = 8;

const ProductsPage = () => {
  const [searchParams] = useSearchParams();
  const { categoryId } = useParams();

  const getFilteredProducts = useStore((s) => s.getFilteredProducts);
  const fetchProducts       = useStore((s) => s.fetchProducts);
  const fetchMoreProducts   = useStore((s) => s.fetchMoreProducts);
  const resetProducts       = useStore((s) => s.resetProducts);
  const setSelectedCategory = useStore((s) => s.setSelectedCategory);
  const setSearchQuery      = useStore((s) => s.setSearchQuery);
  const fetchCategories     = useStore((s) => s.fetchCategories);
  const products_loading    = useStore((s) => s.products_loading);
  const products_loaded     = useStore((s) => s.products_loaded);
  const products_has_more   = useStore((s) => s.products_has_more);
  const activeCategorySlug  = useStore((s) => s.activeCategorySlug);
  const fetchCart           = useStore((s) => s.fetchCart);
  const categories          = useStore((s) => s.categories);
  const searchResults       = useStore((s) => s.searchResults);
  const searchLoading       = useStore((s) => s.searchLoading);
  const searchProducts      = useStore((s) => s.searchProducts);
  const activePincode       = useStore((s) => getActivePincode(s));

  const [fetching, setFetching]               = useState(true);
  const [sortBy, setSortBy]                   = useState("default");
  const [priceRange, setPriceRange]           = useState([0, 1000]);
  const [discountFilter, setDiscountFilter]   = useState(0);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const sentinelRef    = useRef(null);
  const observerRef    = useRef(null);
  const fetchingMoreRef = useRef(false);

  const rawCategoryParam = searchParams.get("category") || categoryId || "all";
  const matchedCategory  = categories.find(
    (c) =>
      String(c.category_id) === String(rawCategoryParam) ||
      c.slug === rawCategoryParam
  );
  const categorySlug = matchedCategory ? matchedCategory.slug : rawCategoryParam;
  const targetSlug   = categorySlug !== "all" ? categorySlug : null;
  const searchQ      = searchParams.get("search") ?? searchParams.get("q") ?? "";
  const isSearchMode = searchQ.trim().length >= 2;

  useEffect(() => {
    fetchCategories();
    if (typeof fetchCart === "function") fetchCart();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => {
    if (typeof resetProducts === "function") resetProducts(targetSlug);
  }, [targetSlug]); // eslint-disable-line react-hooks/exhaustive-deps

  const isSlugMismatch = activeCategorySlug !== targetSlug;
  const isLoading = isSearchMode
    ? searchLoading || fetching
    : fetching || products_loading || !products_loaded || isSlugMismatch;

  useEffect(() => {
    if (!isSearchMode) return;
    setSearchQuery(searchQ);
    setSelectedCategory("all");
    setSortBy("default");
    setDiscountFilter(0);
    setPriceRange([0, 1000]);
    window.scrollTo({ top: 0, behavior: "smooth" });
    setFetching(true);
    searchProducts(searchQ, 100).finally(() => setFetching(false));
  }, [searchQ, activePincode]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (isSearchMode) return;
    setSelectedCategory(categorySlug);
    setSearchQuery("");
    setSortBy("default");
    setDiscountFilter(0);
    setPriceRange([0, 1000]);
    window.scrollTo({ top: 0, behavior: "smooth" });
    setFetching(true);
    fetchProducts(targetSlug, { pincode: activePincode }).finally(() =>
      setFetching(false)
    );
  }, [targetSlug, isSearchMode, activePincode]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {}, [discountFilter, priceRange]);

  /* ── Derived product list (client-side sort/filter on already-fetched pages) ── */
  const products = isSearchMode
    ? searchResults
    : isSlugMismatch
    ? []
    : getFilteredProducts();

  const getDisplayedDiscount = (p) => {
    const fv = Array.isArray(p.variants) ? p.variants[0] : null;
    const base = Number.parseFloat(p.price ?? 0);
    const orig = Number.parseFloat(p.originalPrice ?? p.original_price ?? base);
    const sel  = Number.parseFloat(fv?.discount_price ?? fv?.price ?? base);
    const selO = Number.parseFloat(fv?.original_price ?? fv?.originalPrice ?? orig);
    return selO > sel && selO > 0
      ? Math.round(((selO - sel) / selO) * 100)
      : 0;
  };

  const filteredProducts = products.filter(
    (p) =>
      p.price >= priceRange[0] &&
      p.price <= priceRange[1] &&
      (discountFilter === 0 || getDisplayedDiscount(p) >= discountFilter)
  );

  const sortedProducts = [...filteredProducts].sort((a, b) => {
    if (sortBy === "price-low")  return a.price - b.price;
    if (sortBy === "price-high") return b.price - a.price;
    if (sortBy === "discount")   return b.discount - a.discount;
    if (sortBy === "name")       return (a.name || "").localeCompare(b.name || "");
    return 0;
  });

  const activeCategoryName = isSearchMode
    ? `Results for "${searchQ}"`
    : categorySlug === "all"
    ? "All Products"
    : matchedCategory?.name ||
      categories.find((c) => c.slug === categorySlug)?.name ||
      categorySlug;

  /* ── Infinite scroll: observe sentinel, call fetchMoreProducts ── */
  const handleLoadMore = useCallback(async () => {
    if (fetchingMoreRef.current || !products_has_more || isSearchMode) return;
    fetchingMoreRef.current = true;
    await fetchMoreProducts();
    fetchingMoreRef.current = false;
  }, [products_has_more, isSearchMode, fetchMoreProducts]);

  useEffect(() => {
    if (observerRef.current) observerRef.current.disconnect();
    const sentinel = sentinelRef.current;
    if (!sentinel || isLoading || !products_has_more) return;

    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) handleLoadMore();
      },
      { rootMargin: "300px", threshold: 0 }
    );
    observerRef.current.observe(sentinel);
    return () => observerRef.current?.disconnect();
  }, [isLoading, products_has_more, handleLoadMore]);

  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">

        {/* Mobile top bar */}
        <div className="mb-4 rounded-2xl bg-white p-3 shadow-sm sm:hidden">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setMobileFiltersOpen((p) => !p)}
              className="flex min-w-[108px] items-center justify-center gap-2 rounded-xl border border-[#d6e3d7] bg-[#f4f8f4] px-3 py-2.5 text-sm font-semibold text-[#245d3f]"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4h18M6 12h12m-9 8h6" />
              </svg>
              Filters
            </button>
            <div className="min-w-0 flex-1">
              <SortDropdown value={sortBy} onChange={setSortBy} />
            </div>
          </div>
          <div className="mt-2.5 flex items-center justify-between">
            <span className="max-w-[60%] truncate text-sm font-bold text-[#2E7B52]">
              {activeCategoryName}
            </span>
            <span className="text-xs text-gray-500">
              {isLoading
                ? "Loading…"
                : `${sortedProducts.length} product${sortedProducts.length !== 1 ? "s" : ""}`}
            </span>
          </div>
        </div>

        {mobileFiltersOpen && (
          <div className="mb-5 sm:hidden">
            <CategorySidebar
              priceRange={priceRange}
              setPriceRange={setPriceRange}
              discountFilter={discountFilter}
              setDiscountFilter={setDiscountFilter}
              mobileMode
              onClose={() => setMobileFiltersOpen(false)}
            />
          </div>
        )}

        <div className="flex flex-col gap-8 lg:flex-row">
          {/* Sidebar */}
          <aside className="hidden lg:block lg:w-1/4">
            <CategorySidebar
              priceRange={priceRange}
              setPriceRange={setPriceRange}
              discountFilter={discountFilter}
              setDiscountFilter={setDiscountFilter}
            />
          </aside>

          {/* Main */}
          <main className="lg:w-3/4">
            {/* Desktop sort bar */}
            <div className="mb-6 hidden rounded-xl bg-white p-4 shadow-sm sm:block">
              <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-[#2E7B52]">
                    {activeCategoryName}
                  </p>
                  <p className="mt-0.5 text-sm text-gray-500">
                    {isLoading
                      ? "Loading products…"
                      : `${sortedProducts.length} product${sortedProducts.length !== 1 ? "s" : ""} found`}
                  </p>
                </div>
                <SortDropdown value={sortBy} onChange={setSortBy} />
              </div>
            </div>

            {/* Skeleton — only while fetching, hidden once load completes */}
            {isLoading && (isSearchMode || !products_loaded) && sortedProducts.length === 0 ? (
              <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
                {Array.from({ length: SKELETON_COUNT }).map((_, i) => (
                  <SkeletonCard key={i} />
                ))}
              </div>
            ) : !isLoading && sortedProducts.length === 0 ? (
              /* Empty state */
              <div className="rounded-2xl bg-white p-12 text-center shadow-sm">
                <div className="mx-auto mb-5 flex h-24 w-24 items-center justify-center rounded-full bg-green-50">
                  <FaLeaf className="h-10 w-10 text-[#2E7B52] opacity-50" />
                </div>
                <h3 className="mb-2 text-xl font-bold text-gray-800">
                  No products found
                </h3>
                <p className="mx-auto max-w-xs text-sm text-gray-500">
                  {categorySlug !== "all"
                    ? `No products available in "${activeCategoryName}" right now.`
                    : "No products match your current filters."}
                </p>
                {(discountFilter > 0 || priceRange[1] < 1000) && (
                  <button
                    onClick={() => {
                      setDiscountFilter(0);
                      setPriceRange([0, 1000]);
                    }}
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#2E7B52] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#245d3f]"
                  >
                    <FaSearch className="h-3.5 w-3.5" />
                    Clear Filters
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
                  {sortedProducts.map((product) => (
                    <ProductCard key={product.id ?? product.product_id} product={product} />
                  ))}

                  {/* Inline skeleton rows while fetching next page (category mode only) */}
                  {!isSearchMode && products_loading &&
                    Array.from({ length: SKELETON_COUNT }).map((_, i) => (
                      <SkeletonCard key={`sk-${i}`} />
                    ))}
                </div>

                {/* Invisible sentinel — sits below the grid, triggers next page fetch */}
                {!isSearchMode && products_has_more && !products_loading && (
                  <div ref={sentinelRef} className="h-1 w-full" aria-hidden="true" />
                )}
              </>
            )}
          </main>
        </div>
      </div>
    </div>
  );
};

export default ProductsPage;
