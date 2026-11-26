import React, { useEffect, useState, useMemo, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import useStore from "../../../store/useStore";
import {
  getReturnTimelineSteps,
  RETURN_STATUS_CONFIG,
  RETURN_REASON_CODES,
  getItemUnitLabel,
  matchReturnStatus,
} from "../../../store/slices/returnsSlice";
import { buildAssetUrl } from "../../../utils/api";
import { getSocket } from "../../../utils/socket";
import {
  FaUndo,
  FaClock,
  FaCheckCircle,
  FaSyncAlt,
  FaTimesCircle,
  FaBoxOpen,
  FaChevronRight,
  FaTruck,
  FaMapMarkerAlt,
  FaMoneyBillWave,
  FaTimes,
  FaCalendarAlt,
  FaTag,
  FaInfoCircle,
  FaSpinner,
  FaCheck,
  FaWhatsapp,
  FaExternalLinkAlt,
} from "react-icons/fa";

/* --- Constants --- */

const FILTER_TABS = [
  { id: "ALL",              label: "All Returns" },
  { id: "UNDER_REVIEW",     label: "Under Review" },
  { id: "REFUND_COMPLETED", label: "Refund Completed", aliases: ["REFUNDED"] },
  { id: "PICKUP_ASSIGNED",  label: "Pickup Assigned",  aliases: ["PICKUP_SCHEDULED"] },
  { id: "APPROVED",         label: "Approved" },
  { id: "PROCESSING",       label: "Processing" },
  { id: "REJECTED",         label: "Rejected" },
];

const STATUS_ICON = {
  UNDER_REVIEW:     FaClock,
  NEW:              FaClock,
  PENDING:          FaClock,
  PICKUP_ASSIGNED:  FaTruck,
  PICKUP_SCHEDULED: FaTruck,
  ASSIGNED:         FaTruck,
  APPROVED:         FaCheckCircle,
  PROCESSING:       FaSyncAlt,
  REFUND_COMPLETED: FaCheckCircle,
  REFUNDED:         FaCheckCircle,
  COMPLETED:        FaCheckCircle,
  REJECTED:         FaTimesCircle,
  CANCELLED:        FaTimesCircle,
};

/* --- Helpers --- */

const formatDate = (iso) => {
  if (!iso) return "\u2014";
  try {
    return new Date(iso).toLocaleDateString("en-IN", {
      day: "numeric", month: "short", year: "numeric",
      hour: "2-digit", minute: "2-digit", hour12: true,
    });
  } catch { return iso; }
};

const fmtRs = (val) => `\u20B9${parseFloat(val ?? 0).toFixed(2)}`;
const hasValue = (value) =>
  value != null && (typeof value !== "string" || value.trim() !== "");

const formatStepDateTime = (date, time) => {
  if (!date && !time) return null;
  let formattedDate = date;
  if (date) {
    try {
      const d = new Date(date);
      if (!isNaN(d.getTime())) {
        formattedDate = d.toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
          year: "numeric",
        });
      }
    } catch {
      formattedDate = date;
    }
  }
  return [formattedDate, time].filter(Boolean).join(" · ");
};

const getReasonDisplayLabel = (r) => {
  const code = r?.code ?? (typeof r === "string" ? r : "");
  const label = r?.label ?? "";
  return (
    RETURN_REASON_CODES[code] ||
    (label && label !== code ? label : RETURN_REASON_CODES[label]) ||
    label ||
    code ||
    "Return Reason"
  );
};

const getStatusConfig = (statusKey) =>
  RETURN_STATUS_CONFIG[statusKey] ?? {
    label: statusKey, bg: "bg-amber-50", text: "text-amber-700",
    border: "border-amber-200", dot: "bg-amber-400",
  };

/* --- Return Detail Drawer --- */

const ReturnDetailDrawer = ({ item, onClose }) => {
  const navigate = useNavigate();
  const { fetchReturnByRef } = useStore();
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [detailError, setDetailError] = useState("");

  // Fetch full detail on open
  useEffect(() => {
    if (!item) return;
    const ref = item.return_ref ?? item.return_request_number;
    if (!ref) {
      setDetail(null);
      setDetailError("The return reference is missing, so details could not be loaded.");
      setLoading(false);
      return;
    }
    let isCurrentRequest = true;
    setDetail(null);
    setDetailError("");
    setLoading(true);
    fetchReturnByRef(ref)
      .then((d) => {
        if (isCurrentRequest && d) setDetail(d);
        else if (isCurrentRequest) setDetailError("The return details were not included in the API response.");
      })
      .catch((error) => {
        if (isCurrentRequest) setDetailError(error.message || "Failed to load return details.");
      })
      .finally(() => { if (isCurrentRequest) setLoading(false); });
    return () => { isCurrentRequest = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item?.return_ref, item?.return_request_number]);

  // Lock body scroll
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  // ── Real-time: silently refresh this drawer when its return updates ──
  useEffect(() => {
    const socket = getSocket();
    if (!socket || !item) return;

    const returnId   = item.return_id ?? item.return_request_id;
    const returnRef  = item.return_ref ?? item.return_request_number;

    const silentRefresh = (data) => {
      // Only react to events that belong to this specific return
      const matchesId  = data?.return_id  && String(data.return_id)  === String(returnId);
      const matchesRef = data?.return_ref && String(data.return_ref) === String(returnRef);
      if (!matchesId && !matchesRef) return;

      if (!returnRef) return;
      fetchReturnByRef(returnRef)
        .then((d) => { if (d) setDetail(d); })
        .catch(() => {}); // silent — don't overwrite existing detail on transient errors
    };

    socket.on('return_status_changed', silentRefresh);
    socket.on('return_assigned',       silentRefresh);
    socket.on('return_updated',        silentRefresh);

    return () => {
      socket.off('return_status_changed', silentRefresh);
      socket.off('return_assigned',       silentRefresh);
      socket.off('return_updated',        silentRefresh);
    };
  }, [item, fetchReturnByRef]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!detail) {
    return (
      <div className="fixed inset-0 z-[80] flex justify-end">
        <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
        <div className="relative flex h-full w-full max-w-lg flex-col bg-white shadow-2xl">
          <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Return Request</p>
              <p className="font-mono text-sm font-bold text-gray-800">
                {item.return_ref ?? item.return_request_number ?? item.return_id}
              </p>
            </div>
            <button onClick={onClose} className="rounded-xl bg-gray-100 px-3 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-200">
              Close
            </button>
          </div>
          <div className="flex flex-1 items-center justify-center p-6 text-center">
            {loading ? (
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <FaSpinner className="h-4 w-4 animate-spin" />
                Loading return details from the API...
              </div>
            ) : (
              <p className="max-w-sm text-sm text-red-600">{detailError || "Return details are unavailable."}</p>
            )}
          </div>
        </div>
      </div>
    );
  }

  const statusKey  = (detail.status ?? "").toUpperCase();
  const cfg        = getStatusConfig(statusKey);
  const StatusIcon = STATUS_ICON[statusKey] ?? FaClock;
  const displayRef =
    detail.return_ref ||
    detail.return_request_number ||
    (hasValue(detail.return_id) ? `#${detail.return_id}` : null);

  const returnItems = (detail.return_items?.length
    ? detail.return_items
    : Array.isArray(detail.items) ? detail.items : []).filter((returnItem) =>
    [
      returnItem.product_name,
      returnItem.name,
      returnItem.product?.name,
      returnItem.product_id,
      returnItem.quantity,
      returnItem.unit_name,
      returnItem.unit,
      returnItem.variant_name,
      returnItem.image,
      returnItem.product_image,
      returnItem.remark,
    ].some(hasValue)
  );
  const returnReasons = (detail.reasons ?? []).filter((reason) =>
    hasValue(reason?.label) || hasValue(reason?.code)
  );
  const returnImages = (detail.images ?? []).filter((image) => hasValue(image?.url));

  const timeline   = detail.timeline;
  const timelineSteps = getReturnTimelineSteps(timeline);
  const statusInfo = detail.current_status_info;
  const pickup     = detail.pickup_details;
  const refund     = detail.refund_information;
  const pickupAddress = pickup?.pickup_address;
  const pickupAddressParts = [
    pickupAddress?.address_line,
    pickupAddress?.city,
    pickupAddress?.state,
  ].filter(hasValue);
  const pickupAddressText = [
    pickupAddressParts.join(", "),
    hasValue(pickupAddress?.pincode) ? pickupAddress.pincode : null,
  ].filter(hasValue).join(" - ");
  const hasPickupInfo = [
    pickup?.pickup_date,
    pickup?.pickup_time,
    pickupAddress?.name,
    pickupAddressText,
  ].some(hasValue);

  const orderId    = detail.order_id ?? detail.order?.order_id;
  const cleanNavId = orderId ? String(orderId).replace(/^#/, "").trim() : null;
  const refundFields = refund ? [
    ["Refund Amount", hasValue(refund.refund_amount) ? fmtRs(refund.refund_amount) : null],
    ["Refund Method", refund.refund_method],
    ["Preference", refund.refund_preference],
    ["UPI ID", refund.upi_id],
    ["Bank Account Number", refund.bank_account_number],
    ["IFSC Code", refund.bank_ifsc_code],
    ["Account Holder", refund.bank_account_holder],
    ["Bank Name", refund.bank_name],
    ["Estimated Refund Time", refund.estimated_refund_time],
    ["Refund Reference", refund.refund_reference],
    ["Refund Date", refund.refund_date],
    ["Refund Time", refund.refund_time],
  ].filter(([, value]) => hasValue(value)) : [];
  const hasRefundInfo = hasValue(refund?.refund_status) || refundFields.length > 0;
  const returnTypeLabel = detail.return_type_label || detail.return_type;
  const requestedOn = hasValue(detail.created_at) ? formatDate(detail.created_at) : null;

  return (
    <div className="fixed inset-0 z-[80] flex justify-end">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />

      {/* Drawer panel */}
      <div
        className="relative flex h-full w-full max-w-lg flex-col bg-white shadow-2xl overflow-hidden"
        style={{ animation: "slideInRight 0.28s cubic-bezier(0.22,1,0.36,1)" }}
      >
        {/* Top colour strip */}
        <div className={`h-1.5 w-full shrink-0 ${cfg.bg}`} />

        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-gray-100 bg-gray-50/80 px-5 py-4 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Return Request</span>
              {hasValue(displayRef) && (
                <span className="font-mono text-base font-extrabold text-gray-900">{displayRef}</span>
              )}
            </div>
            {detail.return_request_id && (
              <p className="mt-0.5 text-[11px] text-gray-400">Request ID: {detail.return_request_id}</p>
            )}
            {(detail.order_number || cleanNavId) && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate(`/account/orders`);
                }}
                className="mt-0.5 inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-800 hover:underline"
                title="View Order"
              >
                <span>For Order #{cleanNavId || detail.order_number}</span>
                <FaExternalLinkAlt className="h-2.5 w-2.5" />
              </button>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {hasValue(detail.status_label ?? detail.status) && (
              <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${cfg.bg} ${cfg.text} ${cfg.border}`}>
                <span className={`h-2 w-2 rounded-full ${cfg.dot}`} />
                <StatusIcon className="h-3 w-3" />
                {detail.status_label ?? detail.status}
              </span>
            )}
            <button
              onClick={onClose}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-gray-500 hover:bg-gray-200 transition"
            >
              <FaTimes className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">

          {loading && (
            <div className="flex items-center justify-center gap-2 py-6 text-sm text-gray-400">
              <FaSpinner className="h-4 w-4 animate-spin" />
              <span>Loading full details...</span>
            </div>
          )}

          {/* Status Banner */}
          {statusInfo && [statusInfo.title, statusInfo.message, statusInfo.sub_message].some(hasValue) && (
            <div className="rounded-2xl border border-amber-200/80 bg-gradient-to-r from-amber-50 to-orange-50/50 p-4">
              {hasValue(statusInfo.title) && (
                <div className="flex items-center gap-2 mb-1">
                  <FaInfoCircle className="h-4 w-4 text-amber-600 shrink-0" />
                  <p className="text-sm font-extrabold text-amber-900">{statusInfo.title}</p>
                </div>
              )}
              {hasValue(statusInfo.message) && (
                <p className="text-xs font-medium text-amber-800 leading-relaxed">{statusInfo.message}</p>
              )}
              {hasValue(statusInfo.sub_message) && (
                <p className="mt-1 text-[11px] text-amber-700 font-medium">{statusInfo.sub_message}</p>
              )}
            </div>
          )}

          {/* Timeline */}
          {timelineSteps.length > 0 && (
            <div className="rounded-2xl border border-gray-100 bg-gray-50/70 p-4 sm:p-5">
              <div className="flex items-center justify-between mb-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  Return Progress
                </p>
                {timelineSteps.some(([, s]) => s.is_current) && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-full px-2.5 py-0.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                    {timelineSteps.find(([, s]) => s.is_current)?.[1]?.title || "In Review"}
                  </span>
                )}
              </div>
              <div className="relative pl-1">
                {timelineSteps.map(([key, step], idx) => {
                  const isCompleted = step.status === "COMPLETED";
                  const isCurrent   = step.status === "CURRENT";
                  const isPending   = !isCompleted && !isCurrent;
                  const isLast      = idx === timelineSteps.length - 1;
                  const formattedDate = formatStepDateTime(step.date, step.time);

                  return (
                    <div key={key} className="relative flex items-start gap-3.5 pb-6 last:pb-0">
                      {/* Dynamic Connector line */}
                      {!isLast && (
                        <span
                          className={`absolute left-[15px] top-[30px] bottom-0 w-[2px] rounded-full transition-colors ${
                            isCompleted ? "bg-emerald-500" : "bg-gray-200"
                          }`}
                          aria-hidden="true"
                        />
                      )}

                      {/* Milestone Circle Icon */}
                      <div className="relative z-10 shrink-0">
                        {isCompleted ? (
                          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-600 text-white shadow-sm ring-4 ring-emerald-100">
                            <FaCheck className="h-3.5 w-3.5" />
                          </span>
                        ) : isCurrent ? (
                          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-500 text-white shadow-md ring-4 ring-amber-100 animate-pulse">
                            <FaClock className="h-3.5 w-3.5" />
                          </span>
                        ) : (
                          <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-gray-200 bg-white text-gray-300">
                            <span className="h-2 w-2 rounded-full bg-gray-300" />
                          </span>
                        )}
                      </div>

                      {/* Content Card */}
                      <div className="min-w-0 flex-1 pt-0.5">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <p className={`text-sm font-extrabold ${
                            isCurrent ? "text-amber-900" : isCompleted ? "text-gray-900" : "text-gray-400"
                          }`}>
                            {step.title}
                          </p>
                          {isCompleted && (
                            <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                              Completed
                            </span>
                          )}
                          {isCurrent && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                              <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-ping" />
                              In Progress
                            </span>
                          )}
                          {isPending && (
                            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-semibold text-gray-400">
                              Upcoming
                            </span>
                          )}
                        </div>

                        {hasValue(step.description) && (
                          <p className={`text-xs mt-0.5 leading-relaxed ${isPending ? "text-gray-400" : "text-gray-600"}`}>
                            {step.description}
                          </p>
                        )}

                        {formattedDate && (
                          <div className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-white border border-gray-200 px-2 py-0.5 text-[10px] font-semibold text-gray-600 shadow-2xs">
                            <FaCalendarAlt className="h-2.5 w-2.5 text-gray-400" />
                            <span>{formattedDate}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Return Type & Meta */}
          {(hasValue(returnTypeLabel) || hasValue(requestedOn)) && (
            <div className="grid grid-cols-2 gap-3">
              {hasValue(returnTypeLabel) && (
                <div className="rounded-2xl border border-gray-100 bg-gray-50/70 p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1">Return Type</p>
                  <p className="text-sm font-bold text-gray-800">{returnTypeLabel}</p>
                  {hasValue(detail.return_type) && hasValue(detail.return_type_label) && detail.return_type !== detail.return_type_label && (
                    <p className="mt-0.5 text-[10px] font-mono text-gray-400">{detail.return_type}</p>
                  )}
                </div>
              )}
              {hasValue(requestedOn) && (
                <div className="rounded-2xl border border-gray-100 bg-gray-50/70 p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1">Requested On</p>
                  <p className="text-[11px] font-semibold text-gray-800">{requestedOn}</p>
                </div>
              )}
            </div>
          )}

          {/* Reason chips */}
          {returnReasons.length > 0 && (
            <div className="rounded-2xl border border-amber-100 bg-amber-50/40 p-3.5">
              <div className="flex items-center gap-1.5 mb-2">
                <FaTag className="h-3 w-3 text-amber-600" />
                <p className="text-[10px] font-bold uppercase tracking-wider text-amber-800">Return Reasons</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {returnReasons.map((r, index) => (
                  <span
                    key={r.code ?? index}
                    className="rounded-full border border-amber-200 bg-white px-3 py-1 text-xs font-bold text-amber-900 shadow-2xs"
                  >
                    {getReasonDisplayLabel(r)}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Items */}
          {returnItems.length > 0 && (
            <div className="rounded-2xl border border-gray-100 bg-gray-50/50 p-3.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-3">
                Items to be Returned ({returnItems.length})
              </p>
              <div className="space-y-3">
                {returnItems.map((ri, idx) => {
                  const name   = ri.product_name ?? ri.name ?? ri.product?.name ?? "Product";
                  const rawQty = parseFloat(ri.quantity ?? 1);
                  const qty    = isNaN(rawQty) ? ri.quantity : rawQty;
                  const unitLabel = getItemUnitLabel(ri);
                  const imgSrc = ri.image ?? ri.product_image;
                  const imgUrl = imgSrc ? buildAssetUrl(imgSrc) : null;
                  return (
                    <div key={ri.return_item_id ?? ri.order_item_id ?? idx} className="flex items-center gap-3 bg-white p-2.5 rounded-xl border border-gray-100 shadow-2xs">
                      {imgUrl ? (
                        <img
                          src={imgUrl}
                          alt={name}
                          className="h-14 w-14 shrink-0 rounded-xl object-cover border border-gray-100"
                          onError={(e) => { e.currentTarget.style.display = "none"; }}
                        />
                      ) : (
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-gray-400">
                          <FaBoxOpen className="h-6 w-6" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-extrabold text-gray-900 truncate">{name}</p>
                        <div className="flex flex-wrap items-center gap-2 mt-0.5">
                          <span className="text-xs font-bold text-gray-700">Qty: {qty}</span>
                          {unitLabel && (
                            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100">
                              {unitLabel}
                            </span>
                          )}
                        </div>
                        {hasValue(ri.remark) && (
                          <p className="text-[11px] italic text-gray-500 mt-1 line-clamp-1">"{ri.remark}"</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Pickup Details */}
          {hasPickupInfo && (
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50/60 to-white p-4">
              <div className="flex items-center gap-2 mb-3">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-2xs">
                  <FaTruck className="h-3.5 w-3.5" />
                </div>
                <div>
                  <p className="text-xs font-extrabold text-indigo-950">Pickup Details</p>
                  <p className="text-[10px] text-indigo-600 font-medium">Free Doorstep Pickup</p>
                </div>
              </div>

              {[pickup.pickup_date, pickup.pickup_time].some(hasValue) ? (
                <div className="flex items-center gap-2 mb-3 rounded-xl bg-white border border-indigo-100 p-2.5">
                  <FaCalendarAlt className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                  <p className="text-xs font-bold text-indigo-900">
                    {[pickup.pickup_date, pickup.pickup_time].filter(hasValue).join(" · ")}
                  </p>
                </div>
              ) : (
                <div className="flex items-center gap-2 mb-3 rounded-xl bg-white border border-indigo-100/80 px-3 py-2 text-[11px] text-indigo-800 font-medium">
                  <FaClock className="h-3 w-3 text-indigo-500 shrink-0" />
                  <span>Pickup will be assigned &amp; scheduled once approved by admin.</span>
                </div>
              )}

              {(hasValue(pickupAddress?.name) || pickupAddressText) && (
                <div className="flex items-start gap-2 rounded-xl bg-white/80 border border-indigo-50 p-3">
                  <FaMapMarkerAlt className="h-3.5 w-3.5 text-indigo-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Pickup Address</p>
                    {hasValue(pickupAddress.name) && (
                      <p className="text-xs font-bold text-gray-800 mt-0.5">{pickupAddress.name}</p>
                    )}
                    {pickupAddressText && (
                      <p className="text-[11px] text-gray-600 leading-relaxed mt-0.5">{pickupAddressText}</p>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Refund Information */}
          {hasRefundInfo && (
            <div className="rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50/60 to-white p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-600 text-white shadow-2xs">
                    <FaMoneyBillWave className="h-3.5 w-3.5" />
                  </div>
                  <p className="text-xs font-extrabold text-emerald-950">Refund Information</p>
                </div>
              </div>

              {hasValue(refund.refund_amount) && Number(refund.refund_amount) > 0 && (
                <div className="mb-3 rounded-xl bg-white border border-emerald-200/80 p-3 flex items-center justify-between shadow-2xs">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Total Refund</p>
                    <p className="text-xl font-black text-emerald-700">{fmtRs(refund.refund_amount)}</p>
                  </div>
                  {hasValue(refund.refund_status) && (
                    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-extrabold ${
                      ["PAID", "COMPLETED", "REFUNDED"].includes(String(refund.refund_status).toUpperCase())
                        ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                        : "bg-amber-100 text-amber-800 border border-amber-200"
                    }`}>
                      <FaClock className="h-3 w-3" />
                      {refund.refund_status}
                    </span>
                  )}
                </div>
              )}

              <div className="space-y-2 text-xs">
                {refundFields.map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-4 border-b border-emerald-100/50 py-1.5 last:border-0">
                    <span className="text-gray-500 font-medium">{label}</span>
                    <span className="break-all text-right font-bold text-gray-800">{value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Images */}
          {returnImages.length > 0 && (
            <div className="rounded-2xl border border-gray-100 bg-gray-50/60 p-3.5">
              <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                Images ({returnImages.length})
              </p>
              <div className="flex flex-wrap gap-2">
                {returnImages.map((image, index) => (
                  <a key={image.url ?? index} href={image.url} target="_blank" rel="noreferrer">
                    <img src={image.url} alt={`Return attachment ${index + 1}`} className="h-16 w-16 rounded-lg border border-gray-200 object-cover" />
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Notes */}
          {hasValue(detail.notes) && (
            <div className="rounded-xl border border-gray-100 bg-gray-50/60 px-4 py-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1">Notes</p>
              <p className="text-xs italic text-gray-600">{detail.notes}</p>
            </div>
          )}
        </div>

        {/* Bottom Support Actions */}
        <div className="border-t border-gray-100 bg-gray-50/80 px-5 py-3.5 flex flex-wrap gap-2.5 shrink-0">
          {cleanNavId && (
            <button
              type="button"
              onClick={() => {
                onClose();
                navigate(`/account/orders`);
              }}
              className="flex-1 min-w-[130px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-xs font-bold text-gray-700 shadow-2xs hover:bg-gray-100 active:scale-95 transition"
            >
              <FaBoxOpen className="h-3.5 w-3.5 text-gray-500" />
              View Order
            </button>
          )}
          <a
            href={`https://wa.me/919699664866?text=${encodeURIComponent(
              `Hi Kisan Fresh team, I need help with my return request ${displayRef || detail.return_request_id || ""}`
            )}`}
            target="_blank"
            rel="noreferrer"
            className="flex-1 min-w-[130px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-600 bg-emerald-600 px-3.5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 active:scale-95 transition"
          >
            <FaWhatsapp className="h-4 w-4" />
            Chat with Support
          </a>
        </div>
      </div>

      <style>{`
        @keyframes slideInRight {
          from { transform: translateX(100%); }
          to   { transform: translateX(0); }
        }
      `}</style>
    </div>
  );
};

/* --- Return List Card --- */

const ReturnCard = ({ item, onClick }) => {
  const statusKey  = (item.status ?? "").toUpperCase();
  const cfg        = getStatusConfig(statusKey);
  const StatusIcon = STATUS_ICON[statusKey] ?? FaClock;
  const displayRef =
    item.return_ref ||
    item.return_request_number ||
    (hasValue(item.return_id) ? `#${item.return_id}` : null);
  const returnTypeLabel = item.return_type_label || item.return_type;
  const requestedOn = item.requested_at ?? item.created_at;

  const returnItems = item.return_items?.length
    ? item.return_items
    : Array.isArray(item.items) ? item.items : [];
  const returnItemNames = returnItems
    .map((returnItem) => returnItem.product_name ?? returnItem.name)
    .filter(hasValue);

  const headerProductImages = returnItems
    .map((ri) => ri.image ?? ri.product_image ?? null)
    .filter(Boolean)
    .slice(0, 3);
  if (headerProductImages.length === 0 && item.image) headerProductImages.push(item.image);

  const displayOrderNumber =
    item.order_number ?? item.order?.order_number ?? (item.order_id ? `#${item.order_id}` : "");

  return (
    <div
      onClick={onClick}
      className="group cursor-pointer overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm hover:border-emerald-200 hover:shadow-md transition-all duration-200"
    >
      <div className={`h-1 w-full ${cfg.bg}`} />

      <div className="flex flex-col gap-3 border-b border-gray-100 bg-gray-50/60 p-4 sm:flex-row sm:items-start sm:justify-between sm:p-5">
        <div className="flex items-start gap-3 min-w-0">
          {/* Product image stack */}
          {headerProductImages.length > 0 && (
            <div className="relative shrink-0 flex">
              {headerProductImages.map((imgSrc, idx) => (
                <img
                  key={idx}
                  src={buildAssetUrl(imgSrc)}
                  alt="product"
                  style={{ zIndex: headerProductImages.length - idx, marginLeft: idx === 0 ? 0 : -10 }}
                  className="h-14 w-14 rounded-2xl object-cover border-2 border-white shadow"
                  onError={(e) => { e.currentTarget.style.display = "none"; }}
                />
              ))}
            </div>
          )}

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Return Ref</span>
              {hasValue(displayRef) && (
                <span className="font-mono text-sm font-extrabold text-gray-900">{displayRef}</span>
              )}
              {hasValue(returnTypeLabel) && (
                <span className="rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                  {returnTypeLabel}
                </span>
              )}
            </div>
            {(hasValue(displayOrderNumber) || hasValue(requestedOn)) && (
              <p className="mt-1 text-xs text-gray-500">
                {hasValue(displayOrderNumber) && (
                  <>For Order <span className="font-mono font-bold text-gray-800">{displayOrderNumber}</span></>
                )}
                {hasValue(requestedOn) && (
                  <>{hasValue(displayOrderNumber) ? " · " : ""}{formatDate(requestedOn)}</>
                )}
              </p>
            )}
            {returnItemNames.length > 0 && (
              <p className="mt-1 text-[11px] text-gray-400 truncate max-w-xs">
                {returnItemNames.join(", ")}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {hasValue(item.status_label ?? item.status) && (
            <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-bold ${cfg.bg} ${cfg.text} ${cfg.border}`}>
              <span className={`h-2 w-2 rounded-full ${cfg.dot}`} />
              <StatusIcon className="h-3 w-3" />
              {item.status_label ?? item.status}
            </span>
          )}
          <FaChevronRight className="h-3.5 w-3.5 text-gray-300 group-hover:text-emerald-500 transition" />
        </div>
      </div>

      <div className="flex items-center justify-between px-5 py-3 text-xs text-gray-500">
        {item.refund_amount > 0 ? (
          <span>
            Refund: <span className="font-extrabold text-emerald-700">{fmtRs(item.refund_amount)}</span>
          </span>
        ) : <span />}
        <span className="text-[11px] text-emerald-600 font-semibold group-hover:underline">
          View Details {"\u2192"}
        </span>
      </div>
    </div>
  );
};

/* --- Main ReturnsSection --- */

const ReturnsSection = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    returns,
    returns_loading,
    returns_error,
    returns_filter,
    fetchReturns,
    setReturnsFilter,
  } = useStore();
  const [selectedReturn, setSelectedReturn] = useState(null);

  const [showAllTabs, setShowAllTabs] = useState(false);

  // Sync with URL query param on mount or initialize active tab
  useEffect(() => {
    const urlStatus = searchParams.get("status");
    if (urlStatus) {
      const matched = FILTER_TABS.find(
        (t) =>
          t.id === urlStatus ||
          (t.aliases && t.aliases.includes(urlStatus)) ||
          matchReturnStatus(urlStatus, t.id)
      );
      if (matched && matched.id !== returns_filter) {
        setReturnsFilter(matched.id);
      }
    }
    fetchReturns({ limit: 100 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Background refresh every 30s (silent so no flickering)
  useEffect(() => {
    const id = setInterval(() => {
      fetchReturns({ limit: 100, silent: true });
    }, 30_000);
    return () => clearInterval(id);
  }, [fetchReturns]);

  // ── Real-time: refresh the list when any return for this user changes ──
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const silentRefresh = () => fetchReturns({ limit: 100, silent: true });

    socket.on('return_status_changed', silentRefresh);
    socket.on('return_assigned',       silentRefresh);
    socket.on('return_updated',        silentRefresh);

    return () => {
      socket.off('return_status_changed', silentRefresh);
      socket.off('return_assigned',       silentRefresh);
      socket.off('return_updated',        silentRefresh);
    };
  }, [fetchReturns]);

  // Tab switch handler: updates filter and URL query param immediately (client-side)
  const handleTabClick = (tabId) => {
    if (tabId === returns_filter) return;
    setReturnsFilter(tabId);

    // Update URL query param without hard reload (SPA)
    const nextParams = new URLSearchParams(searchParams);
    if (tabId === "ALL") {
      nextParams.delete("status");
    } else {
      nextParams.set("status", tabId);
    }
    setSearchParams(nextParams, { replace: true });
  };

  // Live item counts for every tab
  const tabCounts = useMemo(() => {
    const list = Array.isArray(returns) ? returns : [];
    const counts = { ALL: list.length };
    FILTER_TABS.forEach((tab) => {
      if (tab.id === "ALL") return;
      counts[tab.id] = list.filter((item) =>
        matchReturnStatus(item.status ?? item.status_label ?? item.ui_status, tab.id)
      ).length;
    });
    return counts;
  }, [returns]);

  // Only display tabs that have orders (plus 'ALL'), or the active tab
  // This removes empty tabs that showed "no products available" while letting user view all via toggle
  const displayedTabs = useMemo(() => {
    if (showAllTabs) return FILTER_TABS;
    const activeWithOrders = FILTER_TABS.filter((tab) => {
      if (tab.id === "ALL") return true;
      if (tab.id === returns_filter) return true;
      return (tabCounts[tab.id] ?? 0) > 0;
    });
    return activeWithOrders.length > 1 ? activeWithOrders : FILTER_TABS;
  }, [tabCounts, returns_filter, showAllTabs]);

  const hasHiddenTabs = FILTER_TABS.length > displayedTabs.length;

  // Accurate client-side filtering matching normalized status
  const visibleReturns = useMemo(() => {
    if (!returns || !Array.isArray(returns)) return [];
    if (!returns_filter || returns_filter === "ALL") return returns;
    return returns.filter((item) =>
      matchReturnStatus(item.status ?? item.status_label ?? item.ui_status, returns_filter)
    );
  }, [returns, returns_filter]);

  const activeTabMeta = FILTER_TABS.find((t) => t.id === returns_filter);

  return (
    <div>
      {/* Header */}
      <div className="mb-5 flex flex-col gap-3 border-b border-gray-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-gray-900">Returns &amp; Refunds</h1>
          <p className="mt-0.5 text-sm text-gray-500">
            Tap any return to see full details, timeline, pickup &amp; refund info
          </p>
        </div>
        <button
          onClick={() => fetchReturns({ limit: 100 })}
          disabled={returns_loading}
          className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 active:scale-95"
        >
          <FaSyncAlt className={`h-3.5 w-3.5 ${returns_loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Filter Tabs with real live counts */}
      <div className="mb-6 flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {displayedTabs.map((tab) => {
          const isActive = returns_filter === tab.id;
          const count = tabCounts[tab.id] ?? 0;
          return (
            <button
              key={tab.id}
              onClick={() => handleTabClick(tab.id)}
              className={`shrink-0 inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all duration-200 active:scale-95 ${
                isActive
                  ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/20"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold leading-none ${
                  isActive
                    ? "bg-white/25 text-white"
                    : count > 0
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-gray-200 text-gray-500"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}

        {hasHiddenTabs && (
          <button
            type="button"
            onClick={() => setShowAllTabs(true)}
            className="shrink-0 text-[11px] font-bold text-gray-400 hover:text-emerald-700 underline px-2 py-1"
          >
            + All Statuses
          </button>
        )}
        {showAllTabs && (
          <button
            type="button"
            onClick={() => setShowAllTabs(false)}
            className="shrink-0 text-[11px] font-bold text-emerald-700 hover:underline px-2 py-1"
          >
            Show Active Only
          </button>
        )}
      </div>

      {/* Main Content: Loading / Error / Empty / Cards */}
      {returns_loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse rounded-2xl border border-gray-100 bg-white p-5">
              <div className="flex justify-between">
                <div className="flex gap-3">
                  <div className="h-14 w-14 rounded-2xl bg-gray-100" />
                  <div className="space-y-2 pt-1">
                    <div className="h-3 w-32 rounded bg-gray-100" />
                    <div className="h-3 w-48 rounded bg-gray-100" />
                  </div>
                </div>
                <div className="h-6 w-24 rounded-full bg-gray-100" />
              </div>
            </div>
          ))}
        </div>
      ) : returns_error ? (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
          <div className="flex items-center gap-3">
            <FaTimesCircle className="h-5 w-5 shrink-0 text-red-400" />
            <span>{returns_error}</span>
          </div>
          <button
            onClick={() => fetchReturns({ limit: 100 })}
            className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-700 transition"
          >
            Retry
          </button>
        </div>
      ) : visibleReturns.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-200 bg-gray-50/50 px-6 py-16 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white shadow-sm">
            <FaUndo className="h-7 w-7 text-gray-300" />
          </div>
          <p className="mt-4 text-base font-bold text-gray-800">No return requests found</p>
          <p className="mt-1 text-sm text-gray-500 max-w-sm">
            {returns_filter !== "ALL"
              ? `No returns found under "${activeTabMeta?.label || returns_filter}".`
              : "You haven't requested any returns or refunds yet."}
          </p>
          {returns_filter !== "ALL" ? (
            <button
              onClick={() => handleTabClick("ALL")}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-gray-300 bg-white px-4 py-2 text-xs font-bold text-gray-700 shadow-sm hover:bg-gray-50 transition active:scale-95"
            >
              View All Returns ({tabCounts.ALL ?? returns.length})
            </button>
          ) : (
            <button
              onClick={() => navigate("/account/orders")}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 transition active:scale-95"
            >
              Go to My Orders
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {visibleReturns.map((item) => (
            <ReturnCard
              key={item.return_ref ?? item.return_request_id ?? item.return_id ?? item.id}
              item={item}
              onClick={() => setSelectedReturn(item)}
            />
          ))}
        </div>
      )}

      {/* Detail Drawer */}
      {selectedReturn && (
        <ReturnDetailDrawer
          item={selectedReturn}
          onClose={() => setSelectedReturn(null)}
        />
      )}
    </div>
  );
};

export default ReturnsSection;
