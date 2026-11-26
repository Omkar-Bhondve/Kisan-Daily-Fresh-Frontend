import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import ProductCard from "./Products/ProductCard";
import SortDropdown from "./Products/SortDropdown";
import { FaArrowRight, FaLeaf } from "react-icons/fa";
import useStore from "../store/useStore";
import { buildApiUrl } from "../utils/api";
import { normalizeProductCard } from "../utils/normalizeProductCard";
import { getActivePincode } from "../utils/location";

const PAGE_SIZE = 8;

/* ── Skeleton card ── */
const SkeletonCard = () => (
  <div className="flex flex-col overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm">
    <div className="aspect-square w-full animate-pulse bg-gray-200/70" />
    <div className="space-y-3 p-4">
      <div className="h-3 w-20 animate-pulse rounded-full bg-gray-200" />
      <div className="h-4 w-full animate-pulse rounded-full bg-gray-200" />
      <div className="h-4 w-3/4 animate-pulse rounded-full bg-gray-200" />
      <div className="h-5 w-1/2 animate-pulse rounded-full bg-gray-200" />
      <div className="grid grid-cols-2 gap-2 pt-1">
        <div className="h-9 animate-pulse rounded-xl bg-gray-200" />
        <div className="h-9 animate-pulse rounded-xl bg-gray-200" />
      </div>
    </div>
  </div>
);

const ProductGrid = () => {
  const [products, setProducts]     = useState([]);
  const [page, setPage]             = useState(1);
  const [hasMore, setHasMore]       = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [loadingMore, setLoadingMore]       = useState(false);
  const [sortBy, setSortBy]         = useState("default");

  const navigate       = useNavigate();
  const activePincode  = useStore((s) => getActivePincode(s));
  const sentinelRef    = useRef(null);
  const observerRef    = useRef(null);
  const fetchingRef    = useRef(false);
  const currentPinRef  = useRef(activePincode);

  /* ── Fetch a single page and optionally append ── */
  const fetchPage = useCallback(
    async (pageNum, append = false) => {
      if (fetchingRef.current) return;
      fetchingRef.current = true;

      try {
        const params = new URLSearchParams({
          page: String(pageNum),
          limit: String(PAGE_SIZE),
        });
        if (activePincode) params.set("pincode", String(activePincode));

        const res  = await fetch(
          buildApiUrl(`/api/v1/customer/products/list?${params.toString()}`)
        );
        const json = await res.json();
        if (!res.ok || !json.success) throw new Error();

        const raw  = json.data?.products ?? json.data ?? [];
        const list = raw.map(normalizeProductCard);
        const total = json.data?.total ?? json.total ?? null;
        const more  =
          total !== null ? (append ? products.length + list.length : list.length) < total
                         : list.length === PAGE_SIZE;

        setProducts((prev) => (append ? [...prev, ...list] : list));
        setPage(pageNum);
        setHasMore(more);
      } catch {
        setHasMore(false);
      } finally {
        fetchingRef.current = false;
      }
    },
    [activePincode, products.length]
  );

  /* ── Initial load / pincode change ── */
  useEffect(() => {
    // Reset on pincode change
    if (currentPinRef.current !== activePincode) {
      currentPinRef.current = activePincode;
      setProducts([]);
      setPage(1);
      setHasMore(false);
    }
    setInitialLoading(true);
    fetchPage(1, false).finally(() => setInitialLoading(false));
  }, [activePincode]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ── Load next page ── */
  const loadMore = useCallback(async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    await fetchPage(page + 1, true);
    setLoadingMore(false);
  }, [loadingMore, hasMore, page, fetchPage]);

  /* ── IntersectionObserver on sentinel ── */
  useEffect(() => {
    if (observerRef.current) observerRef.current.disconnect();
    const sentinel = sentinelRef.current;
    if (!sentinel || initialLoading || !hasMore) return;

    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) loadMore();
      },
      { rootMargin: "300px", threshold: 0 }
    );
    observerRef.current.observe(sentinel);
    return () => observerRef.current?.disconnect();
  }, [initialLoading, hasMore, loadMore]);

  /* ── Client-side sort (only on already-fetched pages) ── */
  const sortedProducts = React.useMemo(() => {
    return [...products].sort((a, b) => {
      if (sortBy === "price-low")  return a.price - b.price;
      if (sortBy === "price-high") return b.price - a.price;
      if (sortBy === "discount")   return b.discount - a.discount;
      if (sortBy === "name")       return (a.name || "").localeCompare(b.name || "");
      return 0;
    });
  }, [products, sortBy]);

  return (
    <section className="bg-white py-10 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

        {/* Header */}
        <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.25em] text-amber-500">
              Popular Picks
            </span>
            <h2 className="mt-2 text-3xl font-black tracking-tight text-gray-900 sm:text-4xl">
              Explore All Products
            </h2>
            {!initialLoading && (
              <p className="mt-1 text-sm text-gray-500">
                Showing {sortedProducts.length} product{sortedProducts.length !== 1 ? "s" : ""}
                {hasMore ? "+" : ""}
              </p>
            )}
          </div>
          <SortDropdown value={sortBy} onChange={setSortBy} />
        </div>

        {/* Skeleton — only while initial load is in progress */}
        {initialLoading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 lg:grid-cols-4 xl:grid-cols-5">
            {Array.from({ length: PAGE_SIZE }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : sortedProducts.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-4 rounded-3xl border border-dashed border-gray-200 bg-white py-24 text-center">
            <span className="flex h-20 w-20 items-center justify-center rounded-full bg-primary-50 text-primary-500">
              <FaLeaf className="h-9 w-9" />
            </span>
            <h3 className="text-xl font-bold text-gray-900">No products found</h3>
            <p className="text-sm text-gray-500">
              Try adjusting your filters or browse all categories.
            </p>
            <button
              onClick={() => navigate("/products")}
              className="mt-2 rounded-full border-2 border-primary-500 px-6 py-2.5 text-sm font-bold text-primary-600 hover:bg-primary-50"
            >
              Browse All
            </button>
          </div>
        ) : (
          <>
            {/* Mobile hint */}
            <div className="mb-4 flex items-center justify-between sm:hidden">
              <p className="text-xs text-gray-400">
                {sortedProducts.length} product{sortedProducts.length !== 1 ? "s" : ""}
              </p>
              <button
                onClick={() => navigate("/products")}
                className="text-xs font-bold text-primary-600"
              >
                <span className="inline-flex items-center gap-1">
                  View all
                  <FaArrowRight className="h-3 w-3" />
                </span>
              </button>
            </div>

            {/* Grid */}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 lg:grid-cols-4 xl:grid-cols-5">
              {sortedProducts.map((product) => (
                <ProductCard
                  key={product.id ?? product.product_id}
                  product={product}
                />
              ))}

              {/* Inline skeleton rows while fetching next page */}
              {loadingMore &&
                Array.from({ length: PAGE_SIZE }).map((_, i) => (
                  <SkeletonCard key={`sk-${i}`} />
                ))}
            </div>

            {/* Invisible sentinel */}
            {hasMore && !loadingMore && (
              <div ref={sentinelRef} className="h-1 w-full" aria-hidden="true" />
            )}
          </>
        )}
      </div>
    </section>
  );
};

export default ProductGrid;
