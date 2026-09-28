import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import useStore from "../../../store/useStore";
import {
  RETURN_STATUS_CONFIG,
  RETURN_REASON_CODES,
  RETURN_TYPE_OPTIONS,
} from "../../../store/slices/returnsSlice";
import {
  FaUndo,
  FaClock,
  FaCheckCircle,
  FaSyncAlt,
  FaTimesCircle,
  FaBoxOpen,
  FaChevronRight,
} from "react-icons/fa";

// Filter tabs match the server-side status values
const FILTER_TABS = [
  { id: "ALL",        label: "All Returns" },
  { id: "NEW",        label: "Under Review" },
  { id: "APPROVED",   label: "Approved" },
  { id: "PROCESSING", label: "Processing" },
  { id: "REFUNDED",   label: "Refunded" },
  { id: "REJECTED",   label: "Rejected" },
];

const STATUS_ICON = {
  NEW:        FaClock,
  PENDING:    FaClock,
  APPROVED:   FaCheckCircle,
  PROCESSING: FaSyncAlt,
  REFUNDED:   FaCheckCircle,
  COMPLETED:  FaCheckCircle,
  REJECTED:   FaTimesCircle,
  CANCELLED:  FaTimesCircle,
};

const RETURN_TYPE_LABEL = Object.fromEntries(
  RETURN_TYPE_OPTIONS.map((o) => [o.value, o.label])
);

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
  const statusKey = (item.status ?? "NEW").toUpperCase();
  const statusCfg = RETURN_STATUS_CONFIG[statusKey] ?? {
    // Fall back to server's ui_status string if the key is unknown
    label: item.ui_status || item.status || "Under Review",
    bg: "bg-amber-50",
    text: "text-amber-700",
    border: "border-amber-200",
    dot: "bg-amber-400",
  };
  // Use the server's human label when available, else the config label
  const statusLabel = item.ui_status ?? statusCfg.label;
  const StatusIcon  = STATUS_ICON[statusKey] ?? FaClock;
  const displayRef  = item.return_ref ?? `#${item.return_id}`;

  return (
    <div className="group overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm hover:border-gray-200 hover:shadow-md transition-all duration-200">
      {/* Accent bar */}
      <div className={`h-0.5 w-full ${statusCfg.bg}`} />

      {/* Header */}
      <div className="flex flex-col gap-2 border-b border-gray-100 bg-gray-50/50 p-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Return Ref</span>
            <span className="font-mono text-xs font-bold text-gray-800">{displayRef}</span>
            {item.return_type && (
              <span className="rounded-md bg-gray-100 px-1.5 py-0.5 text-[10px] font-bold text-gray-500">
                {RETURN_TYPE_LABEL[item.return_type] ?? item.return_type}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-gray-500">
            For Order{" "}
            <span className="font-mono font-semibold text-gray-700">{item.order_number || item.order_id}</span>
            {item.created_at && <> &middot; {formatDate(item.created_at)}</>}
          </p>
        </div>

        {/* Status Chip */}
        <span
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${statusCfg.bg} ${statusCfg.text} ${statusCfg.border}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${statusCfg.dot}`} />
          <StatusIcon className="h-3 w-3" />
          {statusLabel}
        </span>
      </div>

      <div className="p-4">

        {/* Reason chips — reasons is [{code, label}] from the real API */}
        {item.reasons?.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-1.5">
            {item.reasons.map((r) => (
              <span
                key={r.code}
                className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800"
              >
                {RETURN_REASON_CODES[r.code] ?? r.label ?? r.code}
              </span>
            ))}
          </div>
        )}

        {/* Items to be returned — API gives a summary string */}
        {item.items_to_be_returned && (
          <div className="mb-3 flex items-center gap-2 rounded-xl bg-gray-50 border border-gray-100 px-3 py-2">
            <FaBoxOpen className="h-3.5 w-3.5 shrink-0 text-gray-400" />
            <p className="text-xs font-semibold text-gray-700">{item.items_to_be_returned}</p>
          </div>
        )}

        {/* Notes */}
        {item.notes && (
          <p className="mb-3 rounded-xl bg-gray-50 border border-gray-100 px-3 py-2 text-[11px] italic text-gray-500">
            &quot;{item.notes}&quot;
          </p>
        )}

        {/* Images */}
        {item.images?.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-2">
            {item.images.map((img, idx) => (
              <img
                key={idx}
                src={img.url}
                alt={`return-img-${idx}`}
                className="h-14 w-14 rounded-xl object-cover border border-gray-200"
              />
            ))}
          </div>
        )}

        {/* Footer */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-gray-100 pt-3 text-xs">
          {item.refund_amount > 0 && (
            <div>
              <span className="text-gray-400">Refund Amount: </span>
              <span className="text-sm font-extrabold text-emerald-700">{formatRs(item.refund_amount)}</span>
            </div>
          )}

          {item.updated_at && ["REFUNDED", "COMPLETED"].includes(statusKey) && (
            <span className="text-[11px] text-emerald-600 font-medium">
              Processed on {formatDate(item.updated_at)}
            </span>
          )}

          {item.order_id && (
            <button
              onClick={() => navigate(`/account/track?orderId=${item.order_id}`)}
              className="ml-auto inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-800"
            >
              View Order <FaChevronRight className="h-2.5 w-2.5" />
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
            <ReturnCard key={item.return_ref ?? item.return_id ?? item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
};

export default ReturnsSection;