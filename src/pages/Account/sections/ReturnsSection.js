import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import useStore from "../../../store/useStore";
import {
  FaSpinner,
  FaUndo,
  FaClock,
  FaCheckCircle,
  FaSyncAlt,
  FaTimesCircle,
  FaBoxOpen,
  FaReceipt,
} from "react-icons/fa";

const FILTER_TABS = [
  { id: "ALL",              label: "All Returns" },
  { id: "Under Review",     label: "Under Review" },
  { id: "Refund Pending",   label: "Refund Pending" },
  { id: "Refund Processed", label: "Refund Processed" },
];

const STATUS_CONFIG = {
  "Under Review":     { label: "Under Review",     bg: "bg-amber-50",   text: "text-amber-700",   border: "border-amber-200",   Icon: FaClock },
  "Refund Pending":   { label: "Refund Pending",   bg: "bg-blue-50",    text: "text-blue-700",    border: "border-blue-200",    Icon: FaSyncAlt },
  "Refund Processed": { label: "Refund Processed", bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200", Icon: FaCheckCircle },
  "Approved":         { label: "Approved",         bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200", Icon: FaCheckCircle },
  "Rejected":         { label: "Rejected",         bg: "bg-red-50",     text: "text-red-700",     border: "border-red-200",     Icon: FaTimesCircle },
};

const formatDate = (iso) => {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  } catch {
    return iso;
  }
};

const formatRs = (val) => `₹${parseFloat(val ?? 0).toFixed(2)}`;

/* ── Product Thumb ── */
const ReturnItemThumb = ({ src, name }) => {
  const [failed, setFailed] = useState(false);
  return (
    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gray-50 border border-gray-100">
      {src && !failed ? (
        <img
          src={src}
          alt={name}
          className="h-full w-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <FaBoxOpen className="h-5 w-5 text-gray-300" />
      )}
    </div>
  );
};

/* ── Return Card ── */
const ReturnCard = ({ item }) => {
  const navigate = useNavigate();
  const statusCfg = STATUS_CONFIG[item.status] ?? {
    label: item.status || "Under Review",
    bg: "bg-gray-50",
    text: "text-gray-700",
    border: "border-gray-200",
    Icon: FaClock,
  };
  const StatusIcon = statusCfg.Icon;

  const items = item.items && item.items.length > 0 ? item.items : [item];

  return (
    <div className="group overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-xs hover:border-gray-200 hover:shadow-md transition-all duration-200">
      {/* Header */}
      <div className="flex flex-col gap-2 border-b border-gray-100 bg-gray-50/50 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Return ID</span>
            <span className="font-mono text-xs font-bold text-gray-800">#{item.return_id}</span>
          </div>
          <p className="mt-0.5 text-xs text-gray-500">
            For Order <span className="font-mono font-semibold text-gray-700">{item.order_number}</span> · {formatDate(item.created_at)}
          </p>
        </div>

        {/* Status Chip */}
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${statusCfg.bg} ${statusCfg.text} ${statusCfg.border}`}
        >
          <StatusIcon className="h-3 w-3" />
          {statusCfg.label}
        </span>
      </div>

      <div className="p-4">
        {/* Return Reason */}
        {item.reason && (
          <div className="mb-3 rounded-xl bg-amber-50/60 border border-amber-100 px-3 py-2 text-xs text-amber-900">
            <span className="font-bold">Reason: </span>
            <span>{item.reason}</span>
          </div>
        )}

        {/* Items List */}
        <div className="space-y-3">
          {items.map((it, idx) => {
            const qty = parseInt(it.quantity ?? 1, 10);
            const price = parseFloat(it.unit_price ?? it.price ?? 0);
            return (
              <div key={idx} className="flex items-center gap-3">
                <ReturnItemThumb src={it.product_image ?? item.product_image} name={it.product_name ?? item.product_name} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-gray-900">{it.product_name ?? item.product_name}</p>
                  <p className="text-[11px] text-gray-400">
                    {it.variant_name || item.variant_name ? `${it.variant_name || item.variant_name} · ` : ""}
                    Qty: {qty}
                    {price > 0 ? ` · ${formatRs(price)} each` : ""}
                  </p>
                </div>
                {price > 0 && (
                  <p className="text-xs font-bold text-gray-800">{formatRs(price * qty)}</p>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer info grid */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-gray-100 pt-3 text-xs">
          <div>
            <span className="text-gray-400">Refund Amount: </span>
            <span className="text-sm font-extrabold text-emerald-700">{formatRs(item.refund_amount)}</span>
          </div>

          {item.refunded_at && (
            <span className="text-[11px] text-emerald-600 font-medium">
              Refunded on {formatDate(item.refunded_at)}
            </span>
          )}

          {item.order_id && (
            <button
              onClick={() => navigate(`/account/track?orderId=${item.order_id}`)}
              className="ml-auto inline-flex items-center gap-1 text-xs font-bold text-primary-600 hover:text-primary-700"
            >
              View Order Details →
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

/* ── ReturnsSection Main ── */
const ReturnsSection = () => {
  const { returns, returns_loading, returns_error, returns_filter, fetchReturns, setReturnsFilter } = useStore();

  useEffect(() => {
    fetchReturns({ status: returns_filter });
  }, [returns_filter, fetchReturns]);

  const handleTabChange = (tabId) => {
    setReturnsFilter(tabId);
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-5 flex flex-col gap-3 border-b border-gray-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-gray-900">Returns & Refunds</h1>
          <p className="mt-0.5 text-sm text-gray-500">
            Track your item returns and refund status
          </p>
        </div>
        <button
          onClick={() => fetchReturns({ status: returns_filter })}
          disabled={returns_loading}
          className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 active:scale-95"
        >
          <FaSyncAlt className={`h-3.5 w-3.5 ${returns_loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="mb-6 flex overflow-x-auto no-scrollbar gap-2 border-b border-gray-100 pb-2">
        {FILTER_TABS.map((tab) => {
          const isActive = returns_filter === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id)}
              className={`shrink-0 rounded-xl px-4 py-2 text-xs font-bold transition-all duration-200 ${
                isActive
                  ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/20"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Loading Skeleton */}
      {returns_loading && (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="animate-pulse rounded-2xl border border-gray-100 bg-white p-5">
              <div className="flex justify-between">
                <div className="h-4 w-32 rounded bg-gray-100" />
                <div className="h-6 w-24 rounded-full bg-gray-100" />
              </div>
              <div className="mt-4 flex gap-3">
                <div className="h-12 w-12 rounded-xl bg-gray-100" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-1/2 rounded bg-gray-100" />
                  <div className="h-3 w-1/3 rounded bg-gray-100" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Error State */}
      {returns_error && !returns_loading && (
        <div className="mb-4 flex items-center gap-3 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
          <FaTimesCircle className="h-5 w-5 shrink-0 text-red-400" />
          <span>{returns_error}</span>
        </div>
      )}

      {/* Empty State */}
      {!returns_loading && !returns_error && returns.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-200 bg-gray-50/50 px-6 py-16 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white shadow-sm">
            <FaUndo className="h-7 w-7 text-gray-300" />
          </div>
          <p className="mt-4 text-base font-bold text-gray-800">No return requests found</p>
          <p className="mt-1 text-sm text-gray-500 max-w-sm">
            {returns_filter !== "ALL"
              ? `No returns found under status "${returns_filter}".`
              : "You haven't requested any returns or refunds yet."}
          </p>
        </div>
      )}

      {/* Returns List */}
      {!returns_loading && !returns_error && returns.length > 0 && (
        <div className="space-y-4">
          {returns.map((item) => (
            <ReturnCard key={item.return_id ?? item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
};

export default ReturnsSection;