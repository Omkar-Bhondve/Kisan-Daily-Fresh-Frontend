import React from "react";
import { FaShoppingBag, FaRegTrashAlt, FaRegHeart } from "react-icons/fa";

const getCartItemKey = (item) =>
  `${item.product_id}-${item.product_variant_id ?? "base"}-${item.variant_id ?? "base"}`;

const CartProductsList = ({
  cart = [],
  cartCount = 0,
  cartLoading = false,
  onIncrement,
  onDecrement,
  onRemove,
  onMoveToWishlist,
  onClearCart,
}) => {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between pb-3 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <FaShoppingBag className="h-5 w-5 text-[#046a38]" />
          <h2 className="text-base font-bold text-gray-900">
            Products ({cartCount} Items)
          </h2>
        </div>
        {onClearCart && cart.length > 0 && (
          <button
            type="button"
            onClick={onClearCart}
            className="flex items-center gap-1 text-xs sm:text-sm font-semibold text-red-600 hover:text-red-700 transition-colors"
          >
            <FaRegTrashAlt className="h-3.5 w-3.5" />
            Clear Cart
          </button>
        )}
      </div>

      {/* List items */}
      <div className="divide-y divide-gray-100">
        {cart.map((item) => {
          const price = parseFloat(item.price || 0);
          const origPrice = parseFloat(item.originalPrice || price);
          const hasDiscount = origPrice > price;
          const discountPercent = hasDiscount
            ? Math.round(((origPrice - price) / origPrice) * 100)
            : 0;

          return (
            <div
              key={getCartItemKey(item)}
              className="flex items-center justify-between gap-3 py-3.5"
            >
              {/* Image & Info */}
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-gray-50 border border-gray-100 p-1 flex items-center justify-center">
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <FaShoppingBag className="h-6 w-6 text-gray-300" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-xs sm:text-sm font-bold text-gray-900">
                    {item.name}
                  </h3>
                  {item.variant && (
                    <p className="text-xs text-gray-500">{item.variant}</p>
                  )}
                  <div className="mt-1 flex items-center gap-2 flex-wrap">
                    {hasDiscount && (
                      <span className="text-xs text-gray-400 line-through">
                        ₹{origPrice.toFixed(2)}
                      </span>
                    )}
                    <span className="text-xs sm:text-sm font-bold text-gray-900">
                      ₹{price.toFixed(2)}
                    </span>
                    {discountPercent > 0 && (
                      <span className="text-xs font-bold text-[#046a38]">
                        {discountPercent}% OFF
                      </span>
                    )}
                    {item.gst > 0 && (
                      <span className="text-xs text-gray-500">
                        GST: {item.gst}%
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Quantity Steppers, Wishlist & Trash */}
              <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
                <div className="flex items-center rounded-lg border border-gray-300 bg-white">
                  <button
                    type="button"
                    onClick={() => onDecrement(item)}
                    className="flex h-7 w-7 items-center justify-center text-gray-600 hover:bg-gray-100 rounded-l-lg transition-colors"
                  >
                    -
                  </button>
                  <span className="w-7 text-center text-xs font-bold text-gray-900">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => onIncrement(item)}
                    className="flex h-7 w-7 items-center justify-center text-gray-600 hover:bg-gray-100 rounded-r-lg transition-colors"
                  >
                    +
                  </button>
                </div>

                {onMoveToWishlist && (
                  <button
                    type="button"
                    onClick={() => onMoveToWishlist(item)}
                    disabled={cartLoading}
                    className="flex items-center gap-1.5 text-gray-500 hover:text-rose-500 hover:bg-rose-50 px-2 py-1.5 rounded-lg transition-colors text-xs font-medium border border-gray-200 hover:border-rose-200"
                    title="Move to Wishlist"
                  >
                    <FaRegHeart className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Move to Wishlist</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onRemove(item)}
                  disabled={cartLoading}
                  className="text-gray-400 hover:text-red-500 hover:bg-red-50 p-1.5 rounded-lg transition-colors"
                  title="Remove item"
                >
                  <FaRegTrashAlt className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default CartProductsList;
