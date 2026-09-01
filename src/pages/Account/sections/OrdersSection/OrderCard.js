import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  FaSpinner,
  FaMapMarkerAlt,
  FaPhoneAlt,
  FaTruck,
  FaBolt,
  FaCalendarAlt,
  FaMotorcycle,
  FaTimesCircle,
  FaBoxOpen,
  FaChevronRight,
  FaFileInvoice,
} from "react-icons/fa";
import PaymentOutlinedIcon from "@mui/icons-material/PaymentOutlined";
import { buildAssetUrl } from "../../../../utils/api";
import { downloadInvoice } from "../../../../utils/invoiceGenerator";
import {
  STATUS_CONFIG,
  PAYMENT_CONFIG,
  PAYMENT_STATUS_CONFIG,
  DOT,
  formatDate,
  formatRs,
} from "./orderConstants";

/* ─── ProductThumb ──────────────────────────────────────────── */
// Uses React state so the fallback icon cleanly replaces a broken image.
// buildAssetUrl() handles both relative paths ("public/assets/...") and
// absolute URLs - it always prepends REACT_APP_API_URL when needed.

const ProductThumb = ({ src, name }) => {
  const [failed, setFailed] = useState(false);
  const url = buildAssetUrl(src);

  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-green-50 to-emerald-100">
      {url && !failed ? (
        <img
          src={url}
          alt={name}
          className="h-full w-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <FaBoxOpen className="h-5 w-5 text-emerald-400" />
      )}
    </div>
  );
};

/* ─── OrderCard ─────────────────────────────────────────────── */

const OrderCard = ({ order, onCancel, onRetryPayment, retrying, onRequestReturnItem, onDownloadInvoice }) => {
  const navigate = useNavigate();

  // Field mapping: new API shape (order_status, placed_at, ...) with
  // fallbacks to old shape (status, created_at, ...) so nothing breaks.
  const orderId      = order.order_id ?? order.id;
  const orderNumber  = order.order_number ?? `#${orderId}`;
  const rawStatus    = (
    String(order.status || "").toUpperCase() === "CANCELLED" ||
    String(order.order_status || "").toUpperCase() === "CANCELLED"
      ? "CANCELLED"
      : (order.order_status ?? order.status ?? "PENDING")
  ).toUpperCase();
  const statusCfg    = STATUS_CONFIG[rawStatus] ?? STATUS_CONFIG.PENDING;
  const StatusIcon   = statusCfg.Icon;

  const paymentMethod = (order.payment_method ?? "").toUpperCase();
  const paymentCfg    = PAYMENT_CONFIG[paymentMethod] ?? {
    label: paymentMethod || "N/A",
    Icon: FaBoxOpen,
    color: "text-gray-600",
  };
  const PayIcon = paymentCfg.Icon;

  const rawPayStatus = (order.payment_status ?? "").toUpperCase();
  const payStatusCfg = PAYMENT_STATUS_CONFIG[rawPayStatus] ?? {
    label: rawPayStatus || "-",
    bg: "bg-gray-50",
    text: "text-gray-600",
  };

  const totalAmount     = parseFloat(order.total_amount ?? order.total ?? 0);
  const deliveryFee     = parseFloat(order.delivery_fee ?? 0);
  const placedAt        = order.placed_at ?? order.created_at;
  const deliveryName    = order.delivery_name ?? "";
  const deliveryCity    = order.delivery_city ?? "";
  const deliveryPincode = order.delivery_pincode ?? "";
  const deliveryMobile  = order.delivery_mobile ?? "";
  const deliveryType    = (order.delivery_type ?? "STANDARD").toUpperCase();

  const getDeliveryConfig = (type) => {
    const upper = String(type || "STANDARD").toUpperCase();
    switch (upper) {
      case "EXPRESS":
        return {
          label: "Express",
          icon: FaBolt,
          textClass: "text-amber-600",
        };
      case "SCHEDULED":
        return {
          label: "Scheduled",
          icon: FaCalendarAlt,
          textClass: "text-purple-600",
        };
      case "STANDARD":
      default:
        return {
          label: upper ? upper.charAt(0) + upper.slice(1).toLowerCase() : "Standard",
          icon: FaTruck,
          textClass: "text-emerald-600",
        };
    }
  };

  const deliveryConfig = getDeliveryConfig(deliveryType);
  const DeliveryIcon = deliveryConfig.icon;

  const items        = order.items ?? [];
  const previewItems = items.slice(0, 3);
  const extraCount   = items.length - previewItems.length;

  const canCancel = !["CANCELLED", "DELIVERED"].includes(rawStatus);
  const canRetry  =
    paymentMethod !== "COD" &&
    rawPayStatus === "UNPAID" &&
    !["CANCELLED", "DELIVERED"].includes(rawStatus);

  const canReturn = !["CANCELLED"].includes(rawStatus);

  return (
    <div className="group relative overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition-all duration-300 hover:border-gray-200 hover:shadow-lg">

      {/* Colored top accent bar - changes colour by order status */}
      <div className={`h-1 w-full ${statusCfg.accentBar}`} />

      <div className="p-5">

        {/* ── Header row ── */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Order</p>
            <p className="mt-0.5 font-mono text-sm font-extrabold tracking-wider text-gray-900">
              {orderNumber}
            </p>
            <p className="mt-1 text-[11px] text-gray-400">{formatDate(placedAt)}</p>
          </div>

          {/* Status pill */}
          <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold ${statusCfg.bg} ${statusCfg.text} ${statusCfg.border}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${statusCfg.dot}`} />
            <StatusIcon className="h-2.5 w-2.5" />
            {statusCfg.label}
          </span>
        </div>

        {/* ── Items preview ── */}
        {items.length > 0 && (
          <div className="mt-4 space-y-2.5">
            {previewItems.map((item, idx) => {
              const qty       = parseInt(item.quantity ?? item.qty ?? 1, 10);
              const name      = item.product_name ?? item.name ?? "Product";
              const variant   = (item.variant_name ?? "").trim();
              const unitPrice = parseFloat(item.unit_price ?? item.price ?? 0);

              // Build the subtitle line: "1 kg · x2 · Rs.27.00 each"
              const parts = [];
              if (variant) parts.push(variant);
              parts.push(`x${qty}`);
              if (unitPrice > 0) parts.push(`${formatRs(unitPrice)} each`);

              return (
                <div key={item.order_item_id ?? item.product_id ?? idx} className="flex items-center gap-3">
                  {/* Image - uses buildAssetUrl to prepend API base correctly */}
                  <ProductThumb src={item.product_image} name={name} />

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-gray-900">{name}</p>
                    <p className="text-[11px] text-gray-400">{parts.join(` ${DOT} `)}</p>
                  </div>

                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <p className="text-sm font-bold text-gray-800">
                      {formatRs(unitPrice * qty)}
                    </p>

                    {/* Return & Refund Button for this item */}
                    {canReturn && (
                      <button
                        type="button"
                        onClick={() => onRequestReturnItem && onRequestReturnItem(order, item)}
                        className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 hover:bg-emerald-100 transition active:scale-95"
                        title="Request Return / Refund for this item"
                      >
                        Return / Refund
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {extraCount > 0 && (
              <p className="pl-14 text-[11px] font-medium text-gray-400">
                +{extraCount} more item{extraCount > 1 ? "s" : ""}
              </p>
            )}
          </div>
        )}

        {items.length === 0 && (
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-gray-50 px-3 py-2.5 text-xs text-gray-500">
            <FaBoxOpen className="h-4 w-4 text-gray-300" />
            Order items loading...
          </div>
        )}

        <div className="my-4 border-t border-dashed border-gray-100" />

        {/* ── Info grid: Total / Payment / Pay Status / Delivery ── */}
        <div className="grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-4">
          <div className="rounded-xl bg-gray-50 px-3 py-2.5">
            <p className="font-bold uppercase tracking-wider text-gray-400">Total</p>
            <p className="mt-0.5 text-sm font-black text-gray-900">{formatRs(totalAmount)}</p>
          </div>

          <div className="rounded-xl bg-gray-50 px-3 py-2.5">
            <p className="font-bold uppercase tracking-wider text-gray-400">Payment</p>
            <p className={`mt-0.5 flex items-center gap-1 font-semibold ${paymentCfg.color}`}>
              <PayIcon className="h-3 w-3" />
              {paymentCfg.label}
            </p>
          </div>

          <div className="rounded-xl bg-gray-50 px-3 py-2.5">
            <p className="font-bold uppercase tracking-wider text-gray-400">Pay Status</p>
            <span
              className={`mt-0.5 inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${payStatusCfg.bg} ${payStatusCfg.text}`}
            >
              {payStatusCfg.label}
            </span>
          </div>

          <div className="rounded-xl bg-gray-50 px-3 py-2.5">
            <p className="font-bold uppercase tracking-wider text-gray-400">Delivery</p>
            <p
              className={`mt-0.5 flex items-center gap-1 font-semibold ${deliveryConfig.textClass}`}
            >
              <DeliveryIcon className="h-3 w-3" />
              {deliveryConfig.label}
            </p>
          </div>
        </div>

        {/* ── Delivery address snippet ── */}
        {(deliveryName || deliveryCity) && (
          <div className="mt-3 flex items-start gap-2 rounded-xl bg-emerald-50/60 px-3 py-2.5">
            <FaMapMarkerAlt className="mt-0.5 h-3 w-3 shrink-0 text-emerald-500" />
            <div className="min-w-0 text-[11px]">
              {deliveryName && (
                <span className="font-semibold text-gray-800">{deliveryName}</span>
              )}
              {deliveryCity && (
                <span className="text-gray-500">
                  {deliveryName ? ` ${DOT} ` : ""}
                  {deliveryCity}
                  {deliveryPincode ? ` - ${deliveryPincode}` : ""}
                </span>
              )}
              {deliveryMobile && (
                <span className="ml-2 inline-flex items-center gap-1 text-gray-400">
                  <FaPhoneAlt className="h-2.5 w-2.5" />
                  {deliveryMobile}
                </span>
              )}
            </div>
          </div>
        )}

        {deliveryFee > 0 && (
          <p className="mt-1.5 pl-1 text-[10px] text-gray-400">
            Includes delivery fee of {formatRs(deliveryFee)}
          </p>
        )}

        {/* ── Delivery Slot snippet (for scheduled orders) ── */}
        {(order.delivery_slot_name || order.slot_name) && (
          <div className="mt-2.5 flex items-center gap-1.5 rounded-xl bg-purple-50/70 border border-purple-100 px-3 py-2 text-xs text-purple-900">
            <FaCalendarAlt className="h-3.5 w-3.5 text-purple-600 shrink-0" />
            <span className="font-bold text-purple-800">Delivery Slot:</span>
            <span className="font-medium">{order.delivery_slot_name || order.slot_name}</span>
          </div>
        )}

        {/* ── Order Notes ── */}
        {order.notes && (
          <div className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50/70 border border-amber-100 px-3 py-2 text-xs text-amber-950">
            <span className="shrink-0 font-bold text-amber-800">📝 Notes:</span>
            <span className="font-medium italic text-amber-900">"{order.notes}"</span>
          </div>
        )}

        {/* ── Action buttons ── */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {canRetry && (
            <button
              onClick={() => onRetryPayment(orderId)}
              disabled={retrying}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white shadow-md shadow-blue-200 transition hover:bg-blue-700 disabled:opacity-60 active:scale-95"
            >
              {retrying ? (
                <FaSpinner className="h-3 w-3 animate-spin" />
              ) : (
                <PaymentOutlinedIcon style={{ fontSize: 13 }} />
              )}
              Pay Now
            </button>
          )}

          {canCancel && (
            <button
              onClick={() => onCancel(orderId)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 px-3.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 active:scale-95"
            >
              <FaTimesCircle className="h-3 w-3" />
              Cancel
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              if (onDownloadInvoice) {
                onDownloadInvoice(order);
              } else {
                toast.success("Downloading invoice...");
                downloadInvoice(order);
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 hover:border-emerald-300 active:scale-95"
            title="Download Tax Invoice"
          >
            <FaFileInvoice className="h-3.5 w-3.5 text-emerald-700" />
            Download Invoice
          </button>

          <button
            onClick={() => navigate(`/account/track?orderId=${orderId}`)}
            className="ml-auto inline-flex items-center gap-1 rounded-xl border border-gray-200 px-3.5 py-2 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 active:scale-95"
          >
            Track Order
            <FaChevronRight className="h-2.5 w-2.5" />
          </button>
        </div>

      </div>
    </div>
  );
};

export default OrderCard;