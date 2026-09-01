import React from "react";
import { FaShoppingBag } from "react-icons/fa";
import { buildAssetUrl } from "../../../utils/api";

const OrderConfirmedItems = ({ items = [], onViewDetails }) => {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5 shadow-sm">
      <div className="flex items-center justify-between pb-3 border-b border-gray-100 mb-3">
        <div className="flex items-center gap-2">
          <FaShoppingBag className="h-5 w-5 text-[#046a38]" />
          <h2 className="text-base font-bold text-gray-900">
            Order Items ({items.length})
          </h2>
        </div>
        {onViewDetails && (
          <button
            onClick={onViewDetails}
            className="text-xs font-semibold text-[#046a38] hover:underline"
          >
            View Details &rarr;
          </button>
        )}
      </div>

      <div className="divide-y divide-gray-100 max-h-80 overflow-y-auto pr-1">
        {items.map((item, idx) => {
          const name = item.product_name || item.name || "Product";
          const variant = (item.variant_name || item.variant || "").trim();
          const unitPrice = parseFloat(item.unit_price ?? item.price ?? 0);
          const qty = parseInt(item.quantity ?? 1, 10);
          const lineTotal = parseFloat(item.line_total ?? (unitPrice * qty));
          const imageUrl = item.product_image || item.image || null;
          const imageSrc = imageUrl ? buildAssetUrl(imageUrl) : null;

          return (
            <div
              key={item.id || item.product_id || idx}
              className="flex items-center justify-between gap-3 py-3"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-gray-50 border border-gray-100 p-1 flex items-center justify-center">
                  {imageSrc ? (
                    <img
                      src={imageSrc}
                      alt={name}
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <FaShoppingBag className="h-5 w-5 text-gray-300" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-xs sm:text-sm font-bold text-gray-900">
                    {name}
                  </h3>
                  {variant && (
                    <p className="text-xs text-gray-500">{variant}</p>
                  )}
                  <p className="text-xs text-gray-500 mt-0.5">
                    Qty: {qty} &times; ₹{unitPrice.toFixed(2)}
                  </p>
                </div>
              </div>

              <span className="text-xs sm:text-sm font-black text-gray-900 shrink-0">
                ₹{lineTotal.toFixed(2)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default OrderConfirmedItems;
