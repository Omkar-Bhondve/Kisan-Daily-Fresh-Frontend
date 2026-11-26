import React, { useState } from "react";
import {
  FaShoppingBag,
  FaRegTrashAlt,
  FaRegHeart,
  FaCheckCircle,
  FaExclamationTriangle,
  FaTimesCircle,
  FaSyncAlt,
  FaSpinner,
} from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import Skeleton, { SkeletonTheme } from "react-loading-skeleton";
import "react-loading-skeleton/dist/skeleton.css";
import { getProductPath } from "../../../utils/productSlug";
import { SonnerSpinner } from "../../../components/Loader";

const getCartItemKey = (item) =>
  `${item.product_id}-${item.product_variant_id ?? "base"}-${item.variant_id ?? "base"}`;

const StockBadge = ({
  status,
  message,
  availableStock,
  requestedQuantity,
  isUnavailable = false,
  isChecking = false,
}) => {
  if (isChecking) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-slate-50 border border-slate-200 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
        <FaSyncAlt className="h-2.5 w-2.5 animate-spin" />
        Checking this address
      </span>
    );
  }
  if (!status && !isUnavailable) return null;
  const upper = String(status).toUpperCase();
  const hasLimitedQuantity =
    availableStock != null &&
    Number(availableStock) > 0 &&
    Number(availableStock) < Number(requestedQuantity || 1);
  if (
    !isUnavailable &&
    (["LIMITED_STOCK", "LOW_STOCK", "INSUFFICIENT_STOCK"].includes(upper) ||
      hasLimitedQuantity)
  ) {
    const remaining =
      Number.isFinite(Number(availableStock)) && availableStock != null
        ? ` (${availableStock} left)`
        : "";
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 border border-amber-200 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
        <FaExclamationTriangle className="h-2.5 w-2.5" />
        {`Limited stock${remaining} — continue to checkout`}
      </span>
    );
  }
  if (upper === "IN_STOCK" && !isUnavailable) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
        <FaCheckCircle className="h-2.5 w-2.5" />
        {message || "In Stock"}
      </span>
    );
  }
  if (upper === "OUT_OF_STOCK") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-red-50 border border-red-100 px-1.5 py-0.5 text-[10px] font-bold text-red-600">
        <FaTimesCircle className="h-2.5 w-2.5" />
        {message || "Out of Stock"}
      </span>
    );
  }
  if (isUnavailable) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-red-50 border border-red-200 px-1.5 py-0.5 text-[10px] font-bold text-red-700">
        <FaTimesCircle className="h-2.5 w-2.5" />
        {message || "Unavailable at this address"}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 border border-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-700">
      <FaExclamationTriangle className="h-2.5 w-2.5" />
      {message || status}
    </span>
  );
};

const CartProductsList = ({
  cart = [],
  cartCount = 0,
  cartLoading = false,
  stockAvailability = {},
  stockCheckLoading = false,
  stockCheckError = null,
  onIncrement,
  onDecrement,
  onRemove,
  onMoveToWishlist,
  onClearCart,
}) => {
  const navigate = useNavigate();
  const [updatingKey, setUpdatingKey] = useState(null);

  const handleIncrement = async (item) => {
    const key = getCartItemKey(item);
    if (updatingKey) return;
    setUpdatingKey(key);
    try {
      if (onIncrement) await onIncrement(item);
    } finally {
      setUpdatingKey(null);
    }
  };

  const handleDecrement = async (item) => {
    const key = getCartItemKey(item);
    if (updatingKey) return;
    setUpdatingKey(key);
    try {
      if (onDecrement) await onDecrement(item);
    } finally {
      setUpdatingKey(null);
    }
  };

  const handleRemove = async (item) => {
    const key = getCartItemKey(item);
    if (updatingKey) return;
    setUpdatingKey(key);
    try {
      if (onRemove) await onRemove(item);
    } finally {
      setUpdatingKey(null);
    }
  };

  return (
    <SkeletonTheme baseColor="#f1f5f9" highlightColor="#e2e8f0">
    <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 bg-gray-50/60">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50">
            <FaShoppingBag className="h-4 w-4 text-[#046a38]" />
          </div>
          <h2 className="text-base font-bold text-gray-900">Products</h2>
          {/* Count badge — skeleton while loading with no data yet */}
          {cartLoading && cartCount === 0 ? (
            <Skeleton circle width={22} height={22} />
          ) : (
            <span className="rounded-full bg-[#046a38] px-2 py-0.5 text-[11px] font-bold text-white min-w-[22px] text-center tabular-nums">
              {cartCount}
            </span>
          )}
        </div>
        {onClearCart && cart.length > 0 && (
          <button
            type="button"
            onClick={onClearCart}
            className="flex items-center gap-1 text-xs font-semibold text-red-500 hover:text-red-700 transition-colors"
          >
            <FaRegTrashAlt className="h-3 w-3" />
            Clear All
          </button>
        )}
      </div>

      {stockCheckError && cart.length > 0 && (
        <div
          className="mx-4 mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800"
          role="status"
        >
          Could not refresh availability for this address. We’ll verify stock again before checkout.
        </div>
      )}
      {Object.values(stockAvailability).some((entry) => entry.is_unavailable) && (
        <div
          className="mx-4 mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700"
          role="alert"
        >
          Some products are unavailable for the selected address. Remove or update the marked items to continue.
        </div>
      )}

      {/* List items */}
      <div className="divide-y divide-gray-100 px-4">
        {cart.map((item) => {
          // Use API-accurate pricing fields (passed through from cart slice normalisation)
          const sellingPrice   = parseFloat(item.price || 0);           // discount_price
          const mrp            = parseFloat(item.originalPrice || sellingPrice); // original_price
          const qty            = parseInt(item.quantity || 1, 10);
          const hasDiscount    = mrp > sellingPrice && mrp > 0;
          const discountPercent = hasDiscount
            ? Math.round(((mrp - sellingPrice) / mrp) * 100)
            : 0;
          // Prefer API-provided per-item savings; fall back to computed value
          const itemSavings    = parseFloat(item.discount_amount || item.line_savings || 0);
          const lineSavings    = itemSavings > 0
            ? itemSavings
            : hasDiscount ? (mrp - sellingPrice) * qty : 0;
          // Prefer API line totals; fall back to computed
          const lineTotal      = parseFloat(item.line_subtotal || 0) || sellingPrice * qty;
          const origLineTotal  = parseFloat(item.original_line_total || 0) || (hasDiscount ? mrp * qty : 0);
          const gstPct         = parseFloat(item.gst || 0);
          const gstAmt         = (lineTotal * gstPct) / 100;
          const totalWithGst   = lineTotal + gstAmt;

          const itemKey = getCartItemKey(item);
          const isUpdatingThisItem = updatingKey === itemKey;

          const stockKey = `${item.product_id ?? item.id}-${item.product_variant_id ?? item.variant_id ?? "base"}`;
          const checkedAvailability = stockAvailability[stockKey];
          const stockStatus =
            checkedAvailability?.stock_status ?? item.stock_status ?? null;
          const stockMessage =
            checkedAvailability?.stock_message ?? item.stock_message ?? null;
          const itemIsOos =
            item.is_out_of_stock === true ||
            item.is_out_of_stock === 1 ||
            item.is_out_of_stock === "1" ||
            item.is_out_of_stock === "true" ||
            String(stockStatus || "").toUpperCase() === "OUT_OF_STOCK";
          const isOos = checkedAvailability?.is_unavailable ?? itemIsOos;
          const isSubEnabled = item.is_subscription_enabled ?? false;

          // Build product path for navigation
          const productPath = getProductPath({
            product_id: item.product_id,
            product_name: item.name,
          });

          return (
            <div
              key={itemKey}
              className={`flex flex-col gap-2 rounded-lg border-b py-4 px-2 transition-colors ${
                isOos ? "border-red-200 bg-red-50/70" : "border-gray-100"
              }`}
            >
              {/* Tier 1: Image + Name + Delete */}
              <div className="flex items-start gap-3">
                {/* Product image */}
                <button
                  type="button"
                  onClick={() => productPath && navigate(productPath)}
                  className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-gray-50 border border-gray-100 p-1 flex items-center justify-center transition ${
                    productPath
                      ? "cursor-pointer hover:opacity-80 hover:ring-2 hover:ring-emerald-400 active:scale-95"
                      : "cursor-default"
                  }`}
                  title={productPath ? `View ${item.name}` : item.name}
                >
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <FaShoppingBag className="h-6 w-6 text-gray-300" />
                  )}
                </button>

                {/* Name + variant */}
                <div className="min-w-0 flex-1">
                  {productPath ? (
                    <button
                      type="button"
                      onClick={() => navigate(productPath)}
                      className="text-xs sm:text-sm font-bold text-gray-900 leading-snug break-words hover:text-emerald-700 hover:underline transition text-left w-full"
                      title={`View ${item.name}`}
                    >
                      {item.name}
                    </button>
                  ) : (
                    <h3 className="text-xs sm:text-sm font-bold text-gray-900 leading-snug break-words">
                      {item.name}
                    </h3>
                  )}

                  {item.variant && (
                    <p className="mt-0.5 text-[11px] text-gray-500 font-medium">
                      {item.variant}
                    </p>
                  )}

                  {/* Badges row */}
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <StockBadge
                      status={stockStatus}
                      message={stockMessage}
                      availableStock={checkedAvailability?.available_stock}
                      requestedQuantity={qty}
                      isUnavailable={isOos}
                      isChecking={stockCheckLoading && !checkedAvailability}
                    />
                    {isSubEnabled && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-purple-50 border border-purple-100 px-1.5 py-0.5 text-[10px] font-bold text-purple-700">
                        <FaSyncAlt className="h-2.5 w-2.5" />
                        Subscribe
                      </span>
                    )}
                  </div>
                </div>

                {/* Delete button */}
                <button
                  type="button"
                  onClick={() => handleRemove(item)}
                  disabled={isUpdatingThisItem}
                  className="shrink-0 text-gray-400 hover:text-red-500 hover:bg-red-50 p-1.5 rounded-lg transition-colors disabled:opacity-40"
                  title="Remove item"
                >
                  {isUpdatingThisItem ? (
                    <SonnerSpinner size={14} color="#ef4444" />
                  ) : (
                    <FaRegTrashAlt className="h-4 w-4" />
                  )}
                </button>
              </div>

              {/* Tier 2: Price · Qty Stepper · Wishlist */}
              <div className="flex items-center justify-between pl-[76px]">
                {/* Price info */}
                <div className="flex flex-col gap-1">
                  {/* MRP + Selling Price row */}
                  <div className="flex items-center gap-2 flex-wrap">
                    {hasDiscount && (
                      <span className="text-xs text-gray-400 line-through">
                        MRP ₹{mrp.toFixed(2)}
                      </span>
                    )}
                    <span className="text-xs sm:text-sm font-bold text-gray-900">
                      ₹{sellingPrice.toFixed(2)}
                    </span>
                    {discountPercent > 0 && (
                      <span className="rounded-sm bg-emerald-50 border border-emerald-200 px-1 py-0.5 text-[10px] font-bold text-emerald-700">
                        {discountPercent}% OFF
                      </span>
                    )}
                  </div>

                  {/* Per-line totals */}
                  <div className="flex flex-wrap items-center gap-x-2 text-[10px] text-gray-400">
                    <span>
                      Line total:{" "}
                      {origLineTotal > 0 && origLineTotal > lineTotal && (
                        <span className="line-through mr-1 text-gray-300">
                          ₹{origLineTotal.toFixed(2)}
                        </span>
                      )}
                      <span className="font-semibold text-gray-700">
                        ₹{lineTotal.toFixed(2)}
                      </span>
                    </span>
                    {gstPct > 0 && (
                      <span>
                        +GST {gstPct}%{" "}
                        <span className="font-semibold text-gray-700">
                          (₹{gstAmt.toFixed(2)})
                        </span>
                      </span>
                    )}
                    {gstPct > 0 && (
                      <span className="text-gray-500">
                        = <span className="font-semibold">₹{totalWithGst.toFixed(2)}</span>
                      </span>
                    )}
                  </div>

                  {/* Discount / savings badge */}
                  {lineSavings > 0 && (
                    <span className="inline-flex items-center self-start rounded-md bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                      🎉 You save ₹{lineSavings.toFixed(2)}
                    </span>
                  )}
                </div>

                {/* Controls: qty stepper + wishlist */}
                <div className="flex items-center gap-2 shrink-0">
                  {/* Qty stepper with inline loading feedback */}
                  <div
                    className="flex items-center rounded-lg border border-gray-300 bg-white overflow-hidden shadow-2xs"
                    aria-busy={isUpdatingThisItem}
                  >
                    <button
                      type="button"
                      onClick={() => handleDecrement(item)}
                      disabled={isUpdatingThisItem}
                      aria-label="Decrease quantity"
                      className="flex h-7 w-7 items-center justify-center text-gray-600 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors font-bold"
                    >
                      -
                    </button>
                    <div className="flex h-7 w-8 items-center justify-center bg-gray-50/50">
                      <span
                        className="text-xs font-bold tabular-nums text-gray-900 transition-all duration-200 ease-out"
                        aria-live="polite"
                        aria-atomic="true"
                      >
                        {item.quantity}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleIncrement(item)}
                      disabled={isUpdatingThisItem}
                      aria-label="Increase quantity"
                      className="flex h-7 w-7 items-center justify-center text-gray-600 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors font-bold"
                    >
                      +
                    </button>
                  </div>

                  {/* Wishlist */}
                  {onMoveToWishlist && (
                    <button
                      type="button"
                      onClick={() => onMoveToWishlist(item)}
                      disabled={isUpdatingThisItem}
                      className="flex items-center gap-1.5 text-gray-500 hover:text-rose-500 hover:bg-rose-50 px-2 py-1.5 rounded-lg transition-colors text-xs font-medium border border-gray-200 hover:border-rose-200 disabled:opacity-40"
                      title="Move to Wishlist"
                    >
                      <FaRegHeart className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Wishlist</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
    </SkeletonTheme>
  );
};

export default CartProductsList;
