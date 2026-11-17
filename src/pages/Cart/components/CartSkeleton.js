import React from "react";
import Skeleton, { SkeletonTheme } from "react-loading-skeleton";
import "react-loading-skeleton/dist/skeleton.css";

/**
 * CartSkeleton
 * High-fidelity loading skeleton for CartPage using react-loading-skeleton.
 * Replaces full-screen blocking loaders with an instant smooth skeleton placeholder.
 */
const CartSkeleton = () => {
  return (
    <SkeletonTheme baseColor="#f1f5f9" highlightColor="#f8fafc">
      <div className="min-h-screen bg-gray-50/50 pb-28 pt-4 sm:pt-6 font-sans">
        <div className="max-w-4xl mx-auto px-3 sm:px-4 lg:px-6">

          {/* Step Tracker Skeleton */}
          <div className="mb-4 sm:mb-6 w-full overflow-hidden rounded-lg border border-gray-200 bg-white shadow-xs">
            <div className="flex items-center justify-between p-3 sm:p-3.5">
              <div className="flex items-center gap-2">
                <Skeleton circle width={20} height={20} />
                <Skeleton width={90} height={14} />
              </div>
              <div className="h-4 w-px bg-gray-200" />
              <div className="flex items-center gap-2">
                <Skeleton circle width={20} height={20} />
                <Skeleton width={70} height={14} />
              </div>
              <div className="h-4 w-px bg-gray-200" />
              <div className="flex items-center gap-2">
                <Skeleton circle width={20} height={20} />
                <Skeleton width={80} height={14} />
              </div>
            </div>
          </div>

          <div className="space-y-4">
            {/* Address Card Skeleton */}
            <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between border-b border-gray-100 pb-3 mb-3">
                <div className="flex items-center gap-2">
                  <Skeleton circle width={20} height={20} />
                  <Skeleton width={140} height={18} />
                </div>
                <Skeleton width={110} height={32} borderRadius={8} />
              </div>
              <div className="space-y-2 pt-0.5">
                <Skeleton width={80} height={16} borderRadius={4} />
                <Skeleton width="85%" height={14} />
                <Skeleton width="45%" height={14} />
              </div>
            </div>

            {/* Products List Skeleton */}
            <div className="rounded-xl border border-gray-200 bg-white shadow-xs overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 bg-gray-50/60">
                <div className="flex items-center gap-2">
                  <Skeleton circle width={24} height={24} />
                  <Skeleton width={90} height={18} />
                  <Skeleton circle width={20} height={20} />
                </div>
                <Skeleton width={60} height={14} />
              </div>

              <div className="divide-y divide-gray-100 px-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="py-4">
                    <div className="flex items-start gap-3">
                      <Skeleton width={64} height={64} borderRadius={10} />
                      <div className="flex-1 space-y-1.5 min-w-0">
                        <Skeleton width="70%" height={16} />
                        <Skeleton width="35%" height={12} />
                        <div className="pt-0.5">
                          <Skeleton width="28%" height={16} borderRadius={4} />
                        </div>
                      </div>
                      <Skeleton width={20} height={20} />
                    </div>
                    <div className="flex items-center justify-between pl-[76px] mt-2">
                      <div className="space-y-1">
                        <Skeleton width={80} height={16} />
                        <Skeleton width={130} height={10} />
                      </div>
                      <Skeleton width={90} height={30} borderRadius={8} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Delivery Options Skeleton */}
            <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between mb-3.5">
                <div className="flex items-center gap-2">
                  <Skeleton circle width={24} height={24} />
                  <Skeleton width={130} height={18} />
                </div>
                <Skeleton width={60} height={12} />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="rounded-xl border border-gray-200 p-3.5 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Skeleton circle width={16} height={16} />
                        <Skeleton width={80} height={14} />
                      </div>
                      <Skeleton width={24} height={24} borderRadius={6} />
                    </div>
                    <div className="border-t border-gray-100 pt-2 flex justify-between">
                      <Skeleton width={60} height={12} />
                      <Skeleton width={40} height={12} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Billing Summary Skeleton */}
            <div className="rounded-xl border border-gray-200 bg-white shadow-xs overflow-hidden">
              <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-100 bg-gray-50/60">
                <Skeleton circle width={24} height={24} />
                <Skeleton width={130} height={18} />
              </div>
              <div className="p-4 space-y-3">
                <div className="flex justify-between">
                  <Skeleton width={110} height={14} />
                  <Skeleton width={60} height={14} />
                </div>
                <div className="flex justify-between">
                  <Skeleton width={80} height={14} />
                  <Skeleton width={50} height={14} />
                </div>
                <div className="flex justify-between">
                  <Skeleton width={90} height={14} />
                  <Skeleton width={55} height={14} />
                </div>
                <div className="border-t border-dashed border-gray-200 pt-3 flex justify-between">
                  <Skeleton width={100} height={18} />
                  <Skeleton width={80} height={22} />
                </div>
              </div>
            </div>

          </div>

          {/* Sticky Footer Skeleton */}
          <div className="sticky bottom-0 z-40 bg-white rounded-xl border border-gray-200 p-3 sm:p-4 shadow-lg my-4">
            <div className="flex items-center justify-between gap-3">
              <div className="space-y-1">
                <Skeleton width={70} height={10} />
                <Skeleton width={90} height={22} />
              </div>
              <Skeleton width={160} height={42} borderRadius={12} />
            </div>
          </div>

        </div>
      </div>
    </SkeletonTheme>
  );
};

export default CartSkeleton;

