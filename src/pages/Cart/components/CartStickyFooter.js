import React from "react";
import { FaChevronRight } from "react-icons/fa";
import Skeleton, { SkeletonTheme } from "react-loading-skeleton";
import "react-loading-skeleton/dist/skeleton.css";
import TrustBadgesFooter from "../../../components/TrustBadgesFooter";
import { SonnerSpinner } from "../../../components/Loader";

const CartStickyFooter = ({
  grandTotal = 0,
  cartCount = 0,
  onCheckout,
  loading = false,
  cartLoading = false,
  checkoutBlocked = false,
  isAuthenticated = true,
}) => {
  // True only while cart data is still fetching AND we don't have a count yet
  const countUnknown = cartLoading && cartCount === 0;

  return (
    <SkeletonTheme baseColor="#f1f5f9" highlightColor="#e2e8f0">
      {/* Sticky Bottom Bar */}
      <div className="sticky bottom-0 z-40 bg-white rounded-xl border border-gray-200 p-3 sm:p-4 shadow-lg my-4">
        <div className="flex items-center justify-between gap-3">
          {/* Total Payable */}
          <div className="flex flex-col">
            <span className="text-[10px] sm:text-xs text-gray-500 font-medium">
              Total Payable
            </span>
            <span className="text-[9px] sm:text-[10px] text-gray-400">
              (Incl. of all taxes)
            </span>
            {cartLoading && grandTotal === 0 ? (
              <Skeleton width={80} height={24} borderRadius={6} />
            ) : (
              <span className="text-lg sm:text-xl font-black text-[#046a38] transition-all duration-300 ease-out">
                ₹{grandTotal.toFixed(2)}
              </span>
            )}
          </div>

          {/* Items Count Badge */}
          <div className="hidden sm:flex flex-col items-center justify-center rounded-lg border border-gray-200 bg-gray-50 px-4 py-1.5 text-center min-w-[90px]">
            <span className="text-[10px] text-gray-500 font-medium">
              No. of Products
            </span>
            {countUnknown ? (
              <Skeleton width={48} height={16} borderRadius={4} />
            ) : (
              <span className="text-xs font-bold text-gray-900 transition-all duration-300 ease-out">
                {cartCount} {cartCount === 1 ? "Item" : "Items"}
              </span>
            )}
          </div>

          {/* Checkout Button */}
          {cartLoading && cartCount === 0 ? (
            /* Skeleton placeholder while cart is loading for the first time */
            <Skeleton width={170} height={46} borderRadius={12} />
          ) : (
            <button
              onClick={onCheckout}
              disabled={loading || checkoutBlocked}
              className={`flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-bold text-white shadow-md transition-all disabled:cursor-not-allowed disabled:opacity-60 ${
                checkoutBlocked
                  ? "bg-red-600 hover:bg-red-600"
                  : "bg-[#046a38] hover:bg-[#03522b] active:scale-95"
              }`}
            >
              {loading ? (
                <>
                  <SonnerSpinner size={16} color="#ffffff" />
                  <span>Checking Stock…</span>
                </>
              ) : (
                <>
                  <span>
                    {checkoutBlocked
                      ? "Remove unavailable items"
                      : isAuthenticated
                      ? "Proceed to Checkout"
                      : "Login to Proceed"}
                  </span>
                  {!checkoutBlocked && <FaChevronRight className="h-3.5 w-3.5" />}
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Trust Badges */}
      <TrustBadgesFooter />
    </SkeletonTheme>
  );
};

export default CartStickyFooter;
