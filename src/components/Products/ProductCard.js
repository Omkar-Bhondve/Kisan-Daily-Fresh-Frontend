import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import useStore from "../../store/useStore";
import WishlistButton from "./WishlistButton";
import { FaShoppingCart } from "react-icons/fa";

const getVariantKey = (variant) =>
  String(
    variant?.product_variant_id ?? variant?.variant_id ?? variant?.id ?? "",
  );

const getVariantLabel = (variant) =>
  [
    variant?.variant_name ?? variant?.size ?? variant?.name,
    variant?.unit_name ?? variant?.unit,
  ]
    .filter(Boolean)
    .join(" ");

const getVariantPrice = (variant, fallback) => {
  const value = Number.parseFloat(
    variant?.discount_price ?? variant?.price ?? fallback,
  );
  return Number.isFinite(value) ? value : fallback;
};

const getVariantOriginalPrice = (variant, fallback) => {
  const value = Number.parseFloat(
    variant?.original_price ?? variant?.originalPrice ?? fallback,
  );
  return Number.isFinite(value) ? value : fallback;
};

const getLocalizedNames = (product) =>
  [product.product_name_hindi, product.product_name_marathi]
    .filter((name) => name && name !== product.name)
    .filter((name, index, names) => names.indexOf(name) === index);


/**
 * ProductCard — reusable premium product card.
 * Props:
 *   product            — normalized product object from store
 *   compact            — boolean, smaller card for carousels
 *   showLocalizedNames — boolean, display Hindi/Marathi name subtitle
 */
const ProductCard = ({ product, compact = false, showLocalizedNames = true }) => {
  const addToCart = useStore((s) => s.addToCart);
  const incrementItem = useStore((s) => s.incrementItem);
  const decrementItem = useStore((s) => s.decrementItem);

  const navigate = useNavigate();
  const [imgErr, setImgErr] = useState(false);
  const [adding, setAdding] = useState(false);
  const [showAllVariants, setShowAllVariants] = useState(false);
  const variants = React.useMemo(
    () => (Array.isArray(product?.variants) ? product.variants : []),
    [product?.variants]
  );

  const productId = product?.id ?? product?.product_id;

  // ── Initialise selectedVariantKey from the cart (if this product is already in cart) ──
  // We look at the cart synchronously during initialisation to pick the right variant key.
  const [selectedVariantKey, setSelectedVariantKey] = useState(() => {
    // We can't call useStore here, so fall back to variants[0] on first render.
    // The effect below will sync from cart on mount.
    return getVariantKey(variants[0] ?? null);
  });

  // Derive the selected variant object from the key
  const selectedVariant = React.useMemo(
    () => variants.find((v) => getVariantKey(v) === selectedVariantKey) || variants[0] || null,
    [variants, selectedVariantKey]
  );

  const visibleVariants = React.useMemo(() => {
    if (showAllVariants || variants.length <= 3) return variants;
    const selectedIdx = variants.findIndex(
      (v) => getVariantKey(v) === selectedVariantKey
    );
    if (selectedIdx >= 3) {
      return [...variants.slice(0, 2), variants[selectedIdx]];
    }
    return variants.slice(0, 3);
  }, [variants, showAllVariants, selectedVariantKey]);

  // Resolve selected variant's id for the cart selector below
  const selectedVariantId = React.useMemo(() => {
    const raw =
      selectedVariant?.product_variant_id ??
      selectedVariant?.variant_id ??
      selectedVariant?.id ??
      null;
    return raw != null ? String(raw) : null;
  }, [selectedVariant]);

  /**
   * Variant-scoped cart item lookup.
   * Only returns a cartItem when BOTH the product_id AND the selected variant match.
   * This prevents a 500g card from showing the quantity of a 1kg item in the cart.
   */
  const cartItem = useStore(
    useCallback(
      (s) => {
        if (!productId || !s.cart?.length) return null;
        return s.cart.find((item) => {
          if (String(item.product_id ?? item.id) !== String(productId)) return false;
          const itemVid =
            item.product_variant_id != null ? String(item.product_variant_id)
            : item.variant_id        != null ? String(item.variant_id)
            : null;
          // Strict symmetry: both absent → match; both present → must be equal; mismatch → no match
          if (!itemVid && !selectedVariantId) return true;
          if (!itemVid || !selectedVariantId) return false;
          return itemVid === selectedVariantId;
        }) || null;
      },
      [productId, selectedVariantId]
    )
  );

  /**
   * Build a map of variant key → cart item for all variants of this product.
   * Used to render per-variant in-cart badges on the pill buttons.
   */
  const variantCartMap = useStore(
    useCallback(
      (s) => {
        if (!productId || !s.cart?.length || variants.length === 0) return {};
        const map = {};
        for (const variant of variants) {
          const vKey = getVariantKey(variant);
          const vId =
            variant.product_variant_id != null ? String(variant.product_variant_id)
            : variant.variant_id        != null ? String(variant.variant_id)
            : variant.id               != null ? String(variant.id)
            : null;
          const found = s.cart.find((item) => {
            if (String(item.product_id ?? item.id) !== String(productId)) return false;
            const itemVid =
              item.product_variant_id != null ? String(item.product_variant_id)
              : item.variant_id        != null ? String(item.variant_id)
              : null;
            if (!itemVid && !vId) return true;
            if (!itemVid || !vId) return false;
            return itemVid === vId;
          });
          if (found) map[vKey] = found;
        }
        return map;
      },
      [productId, variants]
    )
  );

  const inWishlist = useStore(
    useCallback((s) => s.isInWishlist?.(productId), [productId])
  );

  /**
   * On mount: sync selectedVariantKey to whichever variant is already in the cart.
   * Only runs once (on mount) — does NOT override the user's manual pill selection.
   */
  useEffect(() => {
    if (!productId || variants.length === 0) return;
    // Read the store directly (not via hook) to avoid stale closure
    const currentCart = useStore.getState?.()?.cart ?? [];
    const inCartItem = currentCart.find(
      (item) => String(item.product_id ?? item.id) === String(productId)
    );
    if (!inCartItem) return;
    const cartVid =
      inCartItem.product_variant_id != null ? String(inCartItem.product_variant_id)
      : inCartItem.variant_id        != null ? String(inCartItem.variant_id)
      : null;
    if (!cartVid) return;
    const matched = variants.find(
      (v) => String(v.product_variant_id ?? v.variant_id ?? v.id ?? '') === cartVid
    );
    if (matched) {
      setSelectedVariantKey(getVariantKey(matched));
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!product) return null;

  const basePrice = Number.parseFloat(product.price || 0) || 0;
  const baseOriginalPrice =
    Number.parseFloat(product.originalPrice || basePrice) || basePrice;
  const selectedPrice = getVariantPrice(selectedVariant, basePrice);
  const selectedOriginalPrice = getVariantOriginalPrice(
    selectedVariant,
    baseOriginalPrice,
  );
  const hasDiscount = selectedOriginalPrice > selectedPrice;
  const discountPercentage = hasDiscount
    ? Math.round(
        ((selectedOriginalPrice - selectedPrice) / selectedOriginalPrice) * 100,
      )
    : 0;
  const price = selectedPrice.toFixed(0);
  const originalPrice = selectedOriginalPrice.toFixed(0);
  const localizedNames = getLocalizedNames(product);
  const activeUnit =
    selectedVariant?.unit_name ||
    product.unit_name ||
    (product.unit && product.unit !== "unit" ? product.unit : "");

  const handleCardClick = () => navigate(`/product/${productId}`);

  const handleAddToCart = async (e) => {
    e.stopPropagation();
    if (adding) return;
    setAdding(true);
    try {
      // Pass product with selectedVariant attached so cartSlice picks up the right variant id
      await addToCart(selectedVariant ? { ...product, selectedVariant } : product, 1);
      toast.success(`${product.name} added to cart!`, {
        icon: <FaShoppingCart />,
        id: `add-cart-${productId}`,
      });
    } finally {
      setAdding(false);
    }
  };

  const handleIncrement = async (e) => {
    e.stopPropagation();
    if (adding || !cartItem) return;
    // Pass the ACTUAL cart item — it carries the correct product_variant_id from the server
    await incrementItem(cartItem);
  };

  const handleDecrement = async (e) => {
    e.stopPropagation();
    if (adding || !cartItem) return;
    // Pass the ACTUAL cart item — it carries the correct product_variant_id from the server
    await decrementItem(cartItem);
  };

  /* Buy Now */
  const handleBuyNow = async (e) => {
    e.stopPropagation();
    if (adding) return;

    if (cartItem) {
      navigate("/cart");
      return;
    }

    setAdding(true);
    try {
      await addToCart(selectedVariant ? { ...product, selectedVariant } : product, 1);
      navigate("/cart");
    } finally {
      setAdding(false);
    }
  };

  return (
    <div
      onClick={handleCardClick}
      className={`group relative flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition-[box-shadow,transform,border-color] duration-300 hover:-translate-y-1.5 hover:border-primary-100 hover:shadow-xl sm:rounded-3xl ${
        compact ? "min-w-[200px] max-w-[200px] sm:min-w-0 sm:max-w-none" : ""
      }`}
    >
      {/* ── Image area ── */}
      <div className="relative overflow-hidden bg-gradient-to-b from-primary-50/60 to-white">
        {/* Discount badge */}
        {hasDiscount && (
          <div className="absolute left-2 top-2 z-10 rounded-full bg-gradient-to-r from-red-500 to-orange-500 px-1.5 py-0.5 text-[9px] font-bold text-white shadow-sm">
            {discountPercentage}% OFF
          </div>
        )}

        {/* Wishlist button — always visible on mobile, fades in on hover on desktop */}
        <div
          className={`absolute right-2.5 top-2.5 z-10 transition-opacity duration-200 ${
            inWishlist
              ? "opacity-100"
              : "opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
          }`}
        >
          <WishlistButton productId={productId} size="sm" />
        </div>

        {/* Product image — full width, square, with minimal bottom spacing */}
        <div className="aspect-square w-full overflow-hidden p-2.5 pb-1 sm:p-3 sm:pb-1.5">
          {product.image && !imgErr ? (
            <img
              src={product.image}
              alt={product.name}
              className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-105"
              onError={() => setImgErr(true)}
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-gray-200">
              <svg
                className="h-12 w-12 sm:h-14 sm:w-14"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1}
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
              <span className="text-[11px] font-medium text-gray-300">
                No Image
              </span>
            </div>
          )}
        </div>
      </div>

      {/* ── Info area ── */}
      <div className="flex flex-1 flex-col gap-1.5 p-3 pt-1 sm:gap-2 sm:p-3.5 sm:pt-1.5">
        <div>
          <h3 className="line-clamp-2 text-xs font-bold leading-snug text-gray-900 transition-colors group-hover:text-primary-700 sm:text-sm sm:leading-snug">
            {product.name}
          </h3>
          {showLocalizedNames && localizedNames.length > 0 && (
            <p className="mt-0.5 line-clamp-1 text-[11px] leading-tight text-gray-500">
              {localizedNames.join(" | ")}
            </p>
          )}
        </div>

        {variants.length > 1 && (
          <div
            onClick={(event) => event.stopPropagation()}
            className="my-0.5 flex flex-wrap items-center gap-1"
          >
            {visibleVariants.map((variant) => {
              const variantKey = getVariantKey(variant);
              const isSelected = getVariantKey(selectedVariant) === variantKey;
              const variantCartItem = variantCartMap[variantKey];
              const variantInCart = !!variantCartItem;
              return (
                <button
                  key={variantKey}
                  type="button"
                  onClick={() => setSelectedVariantKey(variantKey)}
                  className={`relative rounded-md border px-1.5 py-0.5 text-[10px] font-semibold transition-all ${
                    isSelected
                      ? "border-primary-500 bg-primary-600 text-white shadow-xs"
                      : variantInCart
                        ? "border-emerald-400 bg-emerald-50 text-emerald-700 hover:border-emerald-500"
                        : "border-gray-200 bg-gray-50/90 text-gray-700 hover:border-primary-300 hover:bg-white hover:text-primary-700"
                  }`}
                  aria-pressed={isSelected}
                >
                  {getVariantLabel(variant) || "Variant"}
                  {/* In-cart count badge — shows qty already in cart for this specific variant */}
                  {variantInCart && !isSelected && (
                    <span className="absolute -right-1 -top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-emerald-500 text-[8px] font-black text-white shadow">
                      {variantCartItem.quantity}
                    </span>
                  )}
                </button>
              );
            })}

            {variants.length > 3 && (
              <button
                type="button"
                onClick={() => setShowAllVariants((prev) => !prev)}
                className="rounded-md border border-dashed border-gray-300 bg-gray-50 px-1.5 py-0.5 text-[10px] font-bold text-gray-500 transition-colors hover:border-primary-400 hover:text-primary-600"
                title={
                  showAllVariants
                    ? "Show fewer variants"
                    : `${variants.length - 3} more variants`
                }
              >
                {showAllVariants ? "Less" : `+${variants.length - 3}...`}
              </button>
            )}
          </div>
        )}

        <div className="mt-auto flex items-baseline justify-between gap-1 pt-1">
          <div className="flex items-baseline gap-1">
            <span className="text-base font-black text-primary-600 sm:text-lg">
              ₹{price}
            </span>
            {(() => {
              const rawUnit = [selectedVariant?.variant_name, activeUnit]
                .filter(Boolean)
                .filter((u, i, arr) => u !== "unit" && arr.indexOf(u) === i)
                .join(" ")
                .trim();
              return rawUnit ? (
                <span className="text-[11px] text-gray-400">
                  / {rawUnit}
                </span>
              ) : null;
            })()}
          </div>
          {hasDiscount && originalPrice !== price && (
            <span className="text-[11px] text-gray-400 line-through">
              ₹{originalPrice}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <span
            className={`h-1.5 w-1.5 rounded-full ${product.inStock !== false ? "bg-emerald-500" : "bg-red-400"}`}
          />
          <span
            className={`text-[11px] font-semibold ${product.inStock !== false ? "text-emerald-600" : "text-red-500"}`}
          >
            {product.inStock !== false ? "In Stock" : "Out of Stock"}
          </span>
        </div>

        <div className="mt-1.5 grid grid-cols-2 gap-1.5">
          {cartItem ? (
            <div
              className="flex items-center justify-between rounded-xl border-2 border-primary-500 bg-primary-50 p-0.5 text-primary-700"
              onClick={(event) => event.stopPropagation()}
              aria-label={`${product.name} quantity`}
            >
              <button
                type="button"
                onClick={handleDecrement}
                disabled={adding}
                aria-label={`Decrease ${product.name} quantity`}
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-sm font-black shadow-sm transition hover:bg-primary-100 disabled:opacity-45 sm:h-8 sm:w-8 sm:text-base"
              >
                -
              </button>
              <span className="min-w-4 text-center text-xs font-black sm:min-w-5 sm:text-sm">{cartItem.quantity}</span>
              <button
                type="button"
                onClick={handleIncrement}
                disabled={adding}
                aria-label={`Increase ${product.name} quantity`}
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary-600 text-sm font-black text-white shadow-sm transition hover:bg-primary-700 disabled:opacity-45 sm:h-8 sm:w-8 sm:text-base"
              >
                +
              </button>
            </div>
          ) : (
            <button
              onClick={handleAddToCart}
              disabled={adding || product.inStock === false}
              className="flex items-center justify-center gap-1 rounded-xl border-2 border-primary-500 bg-white py-1.5 text-xs font-bold text-primary-600 transition-all hover:bg-primary-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-50 sm:gap-1.5 sm:py-2 sm:text-sm"
            >
              {adding ? (
                <svg className="h-3.5 w-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                </svg>
              ) : <FaShoppingCart className="h-3.5 w-3.5" aria-hidden="true" />}
              {adding ? "" : "Cart"}
            </button>
          )}
          <button
            onClick={handleBuyNow}
            disabled={adding || product.inStock === false}
            className="flex items-center justify-center rounded-xl bg-gradient-to-r from-primary-600 to-primary-700 py-1.5 text-xs font-bold text-white shadow-sm transition-all hover:from-primary-700 hover:to-primary-800 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50 sm:py-2 sm:text-sm"
          >
            Buy Now
          </button>
        </div>
      </div>
    </div>
  );
};

export default React.memo(ProductCard);
