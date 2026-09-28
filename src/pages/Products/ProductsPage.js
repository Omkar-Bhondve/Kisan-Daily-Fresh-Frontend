import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import useStore from '../../store/useStore';
import CategorySidebar from '../../components/Products/CategorySidebar';
import ProductCard from '../../components/Products/ProductCard';
import Loader from '../../components/Loader';
import { FaSearch } from 'react-icons/fa';

const ProductsPage = () => {
  const { categoryId } = useParams();
  const [searchParams] = useSearchParams();
  const getFilteredProducts = useStore((s) => s.getFilteredProducts);
  const fetchProducts = useStore((s) => s.fetchProducts);
  const selectedCategory = useStore((s) => s.selectedCategory);
  const setSelectedCategory = useStore((s) => s.setSelectedCategory);
  const setSearchQuery = useStore((s) => s.setSearchQuery);
  const fetchCategories = useStore((s) => s.fetchCategories);
  const products_loading = useStore((s) => s.products_loading);
  const products_loaded = useStore((s) => s.products_loaded);
  const fetchCart = useStore((s) => s.fetchCart);

  const [sortBy, setSortBy] = useState('default');
  const [priceRange, setPriceRange] = useState([0, 500]);
  const [discountFilter, setDiscountFilter] = useState(0);
  const [visibleCount, setVisibleCount] = useState(12);
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const sentinelRef = useRef(null);
  const queryString = searchParams.toString();

  useEffect(() => {
    fetchCategories();
    fetchProducts();
    if (typeof fetchCart === 'function') {
      fetchCart();
    }
  }, [fetchCategories, fetchProducts, fetchCart]);

  // Reset sorting dropdown, discount filter, visible count, and scroll to top when category changes
  useEffect(() => {
    setSortBy('default');
    setDiscountFilter(0);
    setVisibleCount(12);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [selectedCategory]);

  // Reset visible count when discount filter or price range changes
  useEffect(() => {
    setVisibleCount(12);
  }, [discountFilter, priceRange]);

  // Keep URL params as the source of truth for category and text search.
  useEffect(() => {
    const params = new URLSearchParams(queryString);
    const qCategoryId = params.get('category_id');
    const qSearch = params.get('search') ?? params.get('q') ?? '';

    if (categoryId) {
      setSelectedCategory(categoryId);
    } else if (qCategoryId) {
      setSelectedCategory(qCategoryId);
    } else {
      setSelectedCategory('all');
    }

    setSearchQuery(qSearch);
    setVisibleCount(12);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [categoryId, queryString, setSelectedCategory, setSearchQuery]);

  const products = getFilteredProducts();

  // Compute discount from the first (default) variant only — matching exactly
  // what ProductCard shows by default when the card renders. This ensures
  // "30%+ OFF" only shows products whose displayed badge is 30% or more.
  const getDisplayedDiscount = (p) => {
    const firstVariant = Array.isArray(p.variants) ? p.variants[0] : null;
    const basePrice = Number.parseFloat(p.price ?? 0);
    const baseOrig = Number.parseFloat(p.originalPrice ?? p.original_price ?? basePrice);

    const selPrice = Number.parseFloat(
      firstVariant?.discount_price ?? firstVariant?.price ?? basePrice
    );
    const selOrig = Number.parseFloat(
      firstVariant?.original_price ?? firstVariant?.originalPrice ?? baseOrig
    );

    if (selOrig > selPrice && selOrig > 0) {
      return Math.round(((selOrig - selPrice) / selOrig) * 100);
    }
    return 0;
  };

  const filteredProducts = products.filter(
    p =>
      p.price >= priceRange[0] &&
      p.price <= priceRange[1] &&
      (discountFilter === 0 || getDisplayedDiscount(p) >= discountFilter)
  );

  const sortedProducts = [...filteredProducts].sort((a, b) => {
    if (sortBy === 'price-low') return a.price - b.price;
    if (sortBy === 'price-high') return b.price - a.price;
    if (sortBy === 'discount') return b.discount - a.discount;
    if (sortBy === 'name') return a.name.localeCompare(b.name);
    // When a discount filter is active and no manual sort is chosen,
    // auto-sort ascending by discount so results show 10%, 11%, 12%... in order.
    if (sortBy === 'default' && discountFilter > 0) {
      return getDisplayedDiscount(a) - getDisplayedDiscount(b);
    }
    return 0;
  });

  const visibleProducts = sortedProducts.slice(0, visibleCount);
  const hasMore = visibleCount < sortedProducts.length;

  // Infinite scroll: load next batch when sentinel enters the viewport
  const handleLoadMore = useCallback(() => {
    if (isFetchingMore || !hasMore) return;
    setIsFetchingMore(true);
    // Small delay to show spinner naturally, then increase count
    setTimeout(() => {
      setVisibleCount(prev => prev + 12);
      setIsFetchingMore(false);
    }, 600);
  }, [isFetchingMore, hasMore]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      entries => {
        if (entries[0].isIntersecting) {
          handleLoadMore();
        }
      },
      { rootMargin: '100px', threshold: 0 }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [handleLoadMore]);

  return (
    <div className="bg-white min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">

        {/* Mobile top bar */}
        <div className="mb-4 rounded-2xl bg-white p-3 shadow-sm sm:hidden">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setMobileFiltersOpen(prev => !prev)}
              className="flex min-w-[108px] items-center justify-center gap-2 rounded-xl border border-[#d6e3d7] bg-[#f4f8f4] px-3 py-2.5 text-sm font-semibold text-[#245d3f]"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4h18M6 12h12m-9 8h6" />
              </svg>
              Filters
            </button>
            <select
              value={sortBy}
              onChange={e => setSortBy(e.target.value)}
              className="min-w-0 flex-1 rounded-xl border border-gray-200 px-3 py-2.5 text-sm focus:ring-2 focus:ring-[#2E7B52]"
            >
              <option value="default">Default Sorting</option>
              <option value="name">Name (A-Z)</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="discount">Best Discount</option>
            </select>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs text-gray-500">
            <span>Showing {visibleProducts.length} of {sortedProducts.length} products</span>
            <span>Up to Rs {priceRange[1]}</span>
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
          <aside className="hidden lg:block lg:w-1/4">
            <CategorySidebar
              priceRange={priceRange}
              setPriceRange={setPriceRange}
              discountFilter={discountFilter}
              setDiscountFilter={setDiscountFilter}
            />
          </aside>

          <main className="lg:w-3/4">
            {/* Desktop sort bar */}
            <div className="mb-6 hidden rounded-xl bg-white p-4 shadow-sm sm:block">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="text-sm text-gray-600">
                  Showing {visibleProducts.length} of {sortedProducts.length} products
                </div>
                <select
                  value={sortBy}
                  onChange={e => setSortBy(e.target.value)}
                  className="w-full rounded-2xl border-2 border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm transition-all hover:border-primary-300 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100 sm:w-auto sm:min-w-[200px]"
                >
                  <option value="default">Default Sorting</option>
                  <option value="name">Name (A-Z)</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                  <option value="discount">Best Discount</option>
                </select>
              </div>
            </div>

            {products_loading || !products_loaded ? (
              <div className="rounded-2xl bg-white shadow-sm">
                <Loader label="Loading products" sublabel="Fetching fresh inventory and prices." />
              </div>
            ) : visibleProducts.length === 0 ? (
              <div className="bg-white rounded-xl shadow-sm p-12 text-center">
                <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-primary-50 text-primary-500">
                  <FaSearch className="h-8 w-8" aria-hidden="true" />
                </div>
                <h3 className="text-2xl font-semibold text-gray-900 mb-2">No products found</h3>
                <p className="text-gray-600">Try adjusting your filters</p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
                  {visibleProducts.map(product => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>

                {/* Infinite scroll sentinel — always rendered when there are more products */}
                {hasMore && (
                  <div ref={sentinelRef} className="mt-10 flex flex-col items-center gap-3 py-8">
                    {/* Animated spinner */}
                    <div className="relative flex items-center justify-center">
                      <div className="h-10 w-10 rounded-full border-4 border-gray-100 border-t-green-500 animate-spin" />
                    </div>
                    <p className="text-sm font-medium text-gray-400 tracking-wide">
                      Loading more products…
                    </p>
                  </div>
                )}

                {/* End of results message */}
                {/* {!hasMore && sortedProducts.length > 0 && (
                  <div className="mt-10 flex flex-col items-center gap-2 py-8">
                    <div className="h-px w-24 bg-gradient-to-r from-transparent via-gray-300 to-transparent" />
                    <p className="text-sm text-gray-400">
                      All {sortedProducts.length} products loaded
                    </p>
                    <div className="h-px w-24 bg-gradient-to-r from-transparent via-gray-300 to-transparent" />
                  </div>
                )} */}
              </>
            )}
          </main>
        </div>
      </div>
    </div>
  );
};

export default ProductsPage;
