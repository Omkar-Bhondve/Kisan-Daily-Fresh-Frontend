import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import useStore from "../../../store/useStore";
import { buildAssetUrl } from "../../../utils/api";
import { ORDER_STATUSES } from "../../TrackOrder/trackOrderConstants";
import CancelModal from "./OrdersSection/CancelModal";
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CheckCircleOutlinedIcon from "@mui/icons-material/CheckCircleOutlined";
import RadioButtonUncheckedIcon from "@mui/icons-material/RadioButtonUnchecked";
import ImageNotSupportedOutlinedIcon from "@mui/icons-material/ImageNotSupportedOutlined";
import RefreshOutlinedIcon from "@mui/icons-material/RefreshOutlined";
import AccessTimeOutlinedIcon from "@mui/icons-material/AccessTimeOutlined";
import SupportAgentOutlinedIcon from "@mui/icons-material/SupportAgentOutlined";
import PhoneOutlinedIcon from "@mui/icons-material/PhoneOutlined";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";

// Timeline steps matching the API's `timeline` object keys
const TRACKING_STEPS = [
  { key: 'order_placed_at',     label: 'Order Placed',      desc: 'Order received' },
  { key: 'order_confirmed_at',  label: 'Order Confirmed',   desc: 'Order confirmed' },
  { key: 'order_packed_at',     label: 'Being Prepared',    desc: 'Order being packed' },
  { key: 'order_assigned_at',   label: 'Agent Assigned',    desc: 'Delivery partner assigned' },
  { key: 'order_dispatched_at', label: 'Dispatched',        desc: 'Order dispatched' },
  { key: 'out_for_delivery_at', label: 'Out for Delivery',  desc: 'Out for delivery' },
  { key: 'delivered_at',        label: 'Delivered',         desc: 'Order delivered' },
];

const fmtDateTime = (iso) => {
  if (!iso) return null;
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
};

const formatDate = (value) => {
  if (!value) return "Not available";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not available";
  return date.toLocaleDateString("en-IN", {
    day: "2-digit", month: "short", year: "numeric",
  });
};

const STATUS_COLORS = {
  PENDING:    "bg-emerald-50 text-emerald-700",
  ACCEPTED:   "bg-emerald-50 text-emerald-700",
  CONFIRMED:  "bg-blue-50 text-blue-700",
  PROCESSING: "bg-purple-50 text-purple-700",
  SHIPPED:    "bg-cyan-50 text-cyan-700",
  DELIVERED:  "bg-green-50 text-green-700",
  CANCELLED:  "bg-red-50 text-red-700",
  pending:    "bg-emerald-50 text-emerald-700",
  accepted:   "bg-emerald-50 text-emerald-700",
  confirmed:  "bg-blue-50 text-blue-700",
  processing: "bg-purple-50 text-purple-700",
  shipped:    "bg-cyan-50 text-cyan-700",
  delivered:  "bg-green-50 text-green-700",
  cancelled:  "bg-red-50 text-red-700",
};

const TrackOrderSection = () => {
  // ── Store ──
  const orders          = useStore((s) => s.orders);
  const orders_loading  = useStore((s) => s.orders_loading);
  const orders_error    = useStore((s) => s.orders_error);
  const fetchOrders     = useStore((s) => s.fetchOrders);
  const cancelOrder     = useStore((s) => s.cancelOrder);

  const order_tracking    = useStore((s) => s.order_tracking);
  const tracking_loading  = useStore((s) => s.tracking_loading);
  const tracking_error    = useStore((s) => s.tracking_error);
  const fetchOrderTracking = useStore((s) => s.fetchOrderTracking);

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [searchParams] = useSearchParams();
  const orderIdFromUrl = searchParams.get("orderId");

  const handleCancelConfirm = async (remarks) => {
    if (!selectedOrder) return;
    const orderId = selectedOrder.order_id ?? selectedOrder.id;
    setCancelling(true);
    try {
      await cancelOrder(orderId, remarks);
      toast.success("Order cancelled successfully");
      setShowCancelModal(false);
      setSelectedOrder((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          status: 'CANCELLED',
          order_status: 'CANCELLED',
          total:        prev.total        ?? prev.total_amount ?? 0,
          total_amount: prev.total_amount ?? prev.total        ?? 0,
          subtotal:     prev.subtotal     ?? 0,
          delivery_fee: prev.delivery_fee ?? 0,
          tax_amount:   prev.tax_amount   ?? 0,
        };
      });
      if (orderId) fetchOrderTracking(orderId);
    } catch (err) {
      toast.error(err.message || "Failed to cancel order");
    } finally {
      setCancelling(false);
    }
  };

  // ── Fetch orders on mount ──
  useEffect(() => {
    fetchOrders();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Select order from URL param or default to first / keep synced ──
  useEffect(() => {
    if (orders.length === 0) return;
    if (orderIdFromUrl) {
      const found = orders.find(
        (o) => String(o.order_id ?? o.id) === orderIdFromUrl
      );
      if (found) { setSelectedOrder(found); return; }
    }
    if (!selectedOrder) {
      setSelectedOrder(orders[0]);
    } else {
      const updated = orders.find(
        (o) => String(o.order_id ?? o.id) === String(selectedOrder.order_id ?? selectedOrder.id)
      );
      if (updated && (updated.status !== selectedOrder.status || updated.order_status !== selectedOrder.order_status)) {
        setSelectedOrder(updated);
      }
    }
  }, [orders, orderIdFromUrl]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Fetch tracking when selected order changes ──
  useEffect(() => {
    const orderId = selectedOrder?.order_id ?? selectedOrder?.id;
    if (orderId) fetchOrderTracking(orderId);
  }, [selectedOrder]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Extract real API tracking fields ──
  const trackTimeline    = order_tracking?.timeline ?? {};
  const deliveryPartner  = order_tracking?.delivery_partner ?? null;
  const etaMinutes       = order_tracking?.eta_minutes ?? null;
  const distanceKm       = order_tracking?.distance_to_customer ?? null;
  const progressPct      = order_tracking?.progress_percentage ?? null;
  const statusText       = order_tracking?.delivery_status_text ?? null;
  const lastUpdated      = order_tracking?.last_updated_at ?? null;
  const support          = order_tracking?.support ?? null;

  // Build step states from timeline timestamps
  const stepStatuses = TRACKING_STEPS.map((step) => ({
    ...step,
    timestamp: trackTimeline[step.key] ?? null,
    done: !!trackTimeline[step.key],
  }));
  const lastDoneIdx = stepStatuses.reduce((acc, s, i) => (s.done ? i : acc), -1);

  return (
    <div>
      <div className="mb-5 border-b border-gray-200 pb-4 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-gray-900">Track Order</h1>
          <p className="mt-1 text-sm text-gray-500">
            Select an order to view delivery progress.
          </p>
        </div>
        <button
          onClick={() => fetchOrders()}
          disabled={orders_loading}
          className="flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-500 hover:text-primary-600 disabled:opacity-50"
        >
          <RefreshOutlinedIcon style={{ fontSize: 14 }} className={orders_loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* Loading */}
      {orders_loading && (
        <div className="flex items-center justify-center py-12">
          <div className="flex flex-col items-center gap-3">
            <div className="h-8 w-8 animate-spin rounded-full border-3 border-gray-200 border-t-primary-600" />
            <p className="text-sm text-gray-500">Loading your orders…</p>
          </div>
        </div>
      )}

      {/* Error */}
      {orders_error && !orders_loading && (
        <div className="rounded-lg border border-red-100 bg-red-50 p-4 text-center text-sm text-red-600">
          <p className="font-semibold">Failed to load orders</p>
          <p className="mt-1 text-xs text-red-400">{orders_error}</p>
          <button
            onClick={() => fetchOrders()}
            className="mt-3 rounded-lg bg-red-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-red-700"
          >
            Retry
          </button>
        </div>
      )}

      {!orders_loading && !orders_error && orders.length === 0 && (
        <div className="rounded-lg border border-dashed border-gray-200 px-4 py-12 text-center text-sm text-gray-500">
          You have no orders to track.
        </div>
      )}

      {!orders_loading && !orders_error && orders.length > 0 && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[320px_minmax(0,1fr)]">
          {/* ── Left: Order List ── */}
          <div className="rounded-lg border border-gray-200">
            <div className="border-b border-gray-200 px-4 py-3">
              <h2 className="text-sm font-semibold text-gray-900">
                Orders ({orders.length})
              </h2>
            </div>
            <div className="max-h-[560px] divide-y divide-gray-200 overflow-y-auto">
              {orders.map((order) => {
                const id = order.order_id ?? order.id;
                const isSelected = id === (selectedOrder?.order_id ?? selectedOrder?.id);
                const orderStatus = order.order_status ?? order.status;
                const statusLabel = ORDER_STATUSES[orderStatus]?.label ?? orderStatus;
                const statusColor = STATUS_COLORS[orderStatus] ?? "bg-gray-100 text-gray-700";
                return (
                  <button
                    key={id}
                    onClick={() => setSelectedOrder(order)}
                    className={`block w-full p-4 text-left hover:bg-gray-50 ${isSelected ? "bg-primary-50" : "bg-white"}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="break-words text-sm font-semibold text-gray-900">
                          {order.order_number ?? `#${id}`}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          {formatDate(order.created_at)}
                        </p>
                      </div>
                      <span className={`shrink-0 rounded-full px-2 py-1 text-[11px] font-semibold ${statusColor}`}>
                        {statusLabel}
                      </span>
                    </div>
                    <p className="mt-2 text-sm font-medium text-gray-900">
                      ₹{Number(order.total ?? order.total_amount ?? 0).toFixed(2)}
                    </p>
                    {order.items?.length > 0 && (
                      <p className="mt-1 text-xs text-gray-400">
                        {order.items.length} item{order.items.length !== 1 ? "s" : ""}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* ── Right: Details + Timeline ── */}
          <div className="min-w-0 space-y-5">
            {selectedOrder && (
              <>
                {/* ── Order Info Card ── */}
                <div className="rounded-lg border border-gray-200 p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <p className="text-xs font-medium uppercase text-gray-500">Selected Order</p>
                      <h2 className="mt-1 break-words text-base font-semibold text-gray-900">
                        {selectedOrder.order_number ?? `#${selectedOrder.order_id ?? selectedOrder.id}`}
                      </h2>
                      <p className="mt-1 text-sm text-gray-500">
                        {formatDate(selectedOrder.created_at)}
                      </p>
                    </div>
                    <div className="flex flex-col items-start gap-1.5 sm:items-end">
                      <span className={`w-fit rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_COLORS[selectedOrder.order_status ?? selectedOrder.status] ?? "bg-gray-100 text-gray-700"}`}>
                        {ORDER_STATUSES[selectedOrder.order_status ?? selectedOrder.status]?.label ?? selectedOrder.order_status ?? selectedOrder.status}
                      </span>
                      {selectedOrder.payment_status && (
                        <span className="text-xs text-gray-400">
                          Payment: <span className="font-semibold text-gray-700">{selectedOrder.payment_status}</span>
                        </span>
                      )}
                      {!["CANCELLED", "cancelled", "DELIVERED", "delivered"].includes(selectedOrder.status) && (
                        <button
                          onClick={() => setShowCancelModal(true)}
                          className="mt-1 rounded-lg border border-red-200 bg-red-50/50 px-2.5 py-1 text-xs font-bold text-red-600 hover:bg-red-100 hover:border-red-300 transition active:scale-95"
                        >
                          Cancel Order
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Items */}
                  {(selectedOrder.items ?? []).length > 0 && (
                    <div className="mt-4 divide-y divide-gray-200 rounded-lg border border-gray-200">
                      {(selectedOrder.items ?? []).map((item, idx) => {
                        const itemId   = item.id ?? item.order_item_id ?? item.product_id ?? idx;
                        const itemName = item.name ?? item.product_name ?? item.product?.name ?? "Product";
                        const itemImg  = buildAssetUrl(item.image ?? item.product_image ?? item.product?.image ?? null);
                        const itemQty  = item.quantity ?? 1;
                        const itemPrice = parseFloat(item.price ?? item.unit_price ?? item.selling_price ?? 0);
                        return (
                          <div key={`${itemId}-${idx}`} className="flex items-start gap-3 p-3 text-sm">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-gray-50">
                              {itemImg ? (
                                <img src={itemImg} alt={itemName} className="h-full w-full object-contain rounded" />
                              ) : (
                                <ImageNotSupportedOutlinedIcon style={{ fontSize: 16 }} className="text-gray-300" />
                              )}
                            </div>
                            <span className="min-w-0 flex-1 break-words text-gray-700">{itemName}</span>
                            <span className="shrink-0 text-gray-500">×{itemQty}</span>
                            <span className="shrink-0 font-medium text-gray-900">₹{(itemPrice * itemQty).toFixed(2)}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Payment + total */}
                  <div className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                    {selectedOrder.payment_method && (
                      <div>
                        <p className="text-xs text-gray-500">Payment Method</p>
                        <p className="font-medium text-gray-900">{selectedOrder.payment_method}</p>
                      </div>
                    )}
                    <div>
                      <p className="text-xs text-gray-500">Order Total</p>
                      <p className="font-bold text-primary-600">
                        ₹{Number(selectedOrder.total ?? selectedOrder.total_amount ?? 0).toFixed(2)}
                      </p>
                    </div>
                  </div>

                  {/* Shipping Address */}
                  {(() => {
                    const addr = selectedOrder.shipping_address ?? selectedOrder.address ?? selectedOrder.delivery_address;
                    if (!addr) return null;
                    return (
                      <div className="mt-4 rounded-md bg-gray-50 p-3 text-sm">
                        <p className="font-medium text-gray-900">
                          {addr.fullName ?? addr.full_name ?? addr.name ?? ""}
                        </p>
                        <p className="mt-1 break-words text-gray-600">
                          {[
                            addr.addressLine1 ?? addr.address_line_1 ?? addr.address,
                            addr.addressLine2 ?? addr.address_line_2,
                            addr.city,
                            addr.state,
                            addr.pincode ?? addr.pin_code,
                          ].filter(Boolean).join(", ")}
                        </p>
                        {(addr.phone ?? addr.mobile) && (
                          <p className="mt-1 text-gray-500">{addr.phone ?? addr.mobile}</p>
                        )}
                      </div>
                    );
                  })()}

                  {/* Delivery Method / Scheduled Delivery Slot */}
                  {(() => {
                    const slot =
                      selectedOrder.delivery_slot_name ||
                      selectedOrder.slot_name ||
                      selectedOrder.time_slot ||
                      selectedOrder.delivery_slot ||
                      selectedOrder.delivery_time_slot ||
                      selectedOrder.delivery_time ||
                      selectedOrder.slot ||
                      (selectedOrder.notes && selectedOrder.notes.includes("Time slot:")
                        ? selectedOrder.notes.match(/Time slot:\s*([^|]+)/i)?.[1]?.trim()
                        : "");
                    const isSched =
                      String(selectedOrder.delivery_type || selectedOrder.delivery_option || "").toUpperCase() === "SCHEDULED" ||
                      Boolean(slot);
                    const delType = String(selectedOrder.delivery_type || selectedOrder.delivery_option || (isSched ? "SCHEDULED" : "STANDARD")).toUpperCase();

                    return (
                      <div className="mt-3 rounded-xl border border-gray-100 bg-gray-50/80 p-3 text-sm">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold uppercase tracking-wider text-gray-400">
                            Delivery Option
                          </span>
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-extrabold ${
                            isSched
                              ? "bg-purple-100 text-purple-800 border border-purple-200"
                              : delType === "EXPRESS"
                              ? "bg-amber-100 text-amber-800 border border-amber-200"
                              : "bg-emerald-100 text-emerald-800 border border-emerald-200"
                          }`}>
                            {isSched ? "🗓️ Scheduled Delivery" : delType === "EXPRESS" ? "⚡ Express Delivery" : "🚚 Standard Delivery"}
                          </span>
                        </div>
                        {slot && (
                          <div className="mt-2 flex items-center gap-1.5 text-xs">
                            <span className="font-bold text-purple-900">Delivery Slot:</span>
                            <span className="rounded bg-purple-50 px-2 py-0.5 font-extrabold text-purple-700 border border-purple-200">
                              {slot}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>

                {/* ── Delivery Progress ── */}
                <div className="rounded-lg border border-gray-200 p-4">
                  <h2 className="mb-4 text-sm font-semibold text-gray-900">Delivery Progress</h2>

                  {/* Tracking loading */}
                  {tracking_loading && (
                    <div className="flex items-center gap-2 py-3 text-sm text-gray-400">
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-gray-200 border-t-primary-600" />
                      Fetching live tracking…
                    </div>
                  )}

                  {!tracking_loading && (
                    <div className="space-y-4">

                      {/* Order Placed Time — from tracking API */}
                      {trackTimeline.order_placed_at && (
                        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
                            <AccessTimeOutlinedIcon style={{ fontSize: 14 }} />
                          </span>
                          <div className="min-w-0">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-600">Order Placed At</p>
                            <p className="text-xs font-extrabold text-emerald-900">{fmtDateTime(trackTimeline.order_placed_at)}</p>
                          </div>
                        </div>
                      )}

                      {/* Status text + progress bar */}
                      {(statusText || progressPct !== null) && (
                        <div className="rounded-xl border border-primary-100 bg-primary-50 p-3">
                          <div className="flex items-center justify-between gap-2 mb-2">
                            {statusText && (
                              <p className="text-xs font-bold text-primary-800">{statusText}</p>
                            )}
                            {progressPct !== null && (
                              <span className="shrink-0 text-xs font-extrabold text-primary-600">{progressPct}%</span>
                            )}
                          </div>
                          {progressPct !== null && (
                            <div className="h-1.5 w-full rounded-full bg-primary-200 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-primary-600 transition-all duration-700"
                                style={{ width: `${progressPct}%` }}
                              />
                            </div>
                          )}
                        </div>
                      )}

                      {/* Tracking error notice */}
                      {tracking_error && (
                        <div className="flex items-center gap-2 rounded-lg border border-amber-100 bg-amber-50 px-3 py-2 text-xs text-amber-700">
                          <InfoOutlinedIcon style={{ fontSize: 13 }} />
                          Live tracking unavailable. Showing status-based progress.
                        </div>
                      )}

                      {/* Delivery partner + ETA */}
                      {(deliveryPartner || etaMinutes !== null || distanceKm !== null) && (() => {
                        const isObj = deliveryPartner && typeof deliveryPartner === 'object';
                        const partnerName = isObj ? (deliveryPartner.name || deliveryPartner.full_name || 'Delivery Partner') : (deliveryPartner || null);
                        const partnerPhone = isObj ? (deliveryPartner.phone || deliveryPartner.mobile || null) : null;
                        const partnerRating = isObj && deliveryPartner.rating != null ? Number(deliveryPartner.rating) : null;
                        const partnerDeliveries = isObj ? deliveryPartner.total_deliveries : null;
                        const partnerVehicle = isObj ? [deliveryPartner.vehicle, deliveryPartner.vehicle_number].filter(Boolean).join(' • ') : null;
                        const partnerPhoto = isObj && deliveryPartner.photo_url ? buildAssetUrl(deliveryPartner.photo_url) : null;

                        return (
                          <div className="rounded-xl border border-cyan-100 bg-gradient-to-br from-cyan-50 to-sky-50/40 p-3">
                            <div className="flex items-start gap-3">
                              {partnerPhoto ? (
                                <img
                                  src={partnerPhoto}
                                  alt={partnerName || "Delivery Partner"}
                                  className="h-10 w-10 rounded-full object-cover border border-cyan-200 shadow-sm shrink-0"
                                  onError={(e) => { e.currentTarget.style.display = 'none'; }}
                                />
                              ) : (
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cyan-100 text-cyan-700">
                                  <LocalShippingOutlinedIcon style={{ fontSize: 20 }} />
                                </div>
                              )}
                              <div className="flex-1 min-w-0">
                                <div className="flex flex-wrap items-center justify-between gap-1.5">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    {partnerName && (
                                      <p className="text-xs font-bold text-cyan-950">{partnerName}</p>
                                    )}
                                    {partnerRating != null && (
                                      <span className="inline-flex items-center gap-0.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-800">
                                        ★ {partnerRating.toFixed(1)}
                                      </span>
                                    )}
                                    {partnerDeliveries != null && (
                                      <span className="text-[10px] text-gray-500 font-medium">
                                        ({partnerDeliveries} deliveries)
                                      </span>
                                    )}
                                  </div>

                                  {partnerPhone && (
                                    <a
                                      href={`tel:${partnerPhone}`}
                                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm hover:bg-emerald-700 active:scale-95 transition"
                                      title="Call delivery partner"
                                    >
                                      <PhoneOutlinedIcon style={{ fontSize: 11 }} />
                                      Call
                                    </a>
                                  )}
                                </div>

                                {partnerVehicle && (
                                  <p className="mt-0.5 text-[11px] text-cyan-800 font-medium">
                                    Vehicle: {partnerVehicle}
                                  </p>
                                )}

                                {(etaMinutes !== null || distanceKm !== null) && (
                                  <div className="flex flex-wrap gap-3 mt-1.5 pt-1.5 border-t border-cyan-100/70">
                                    {etaMinutes !== null && (
                                      <p className="flex items-center gap-1 text-[11px] text-cyan-700 font-medium">
                                        <AccessTimeOutlinedIcon style={{ fontSize: 12 }} />
                                        ETA: <span className="font-bold text-cyan-900">{etaMinutes} min</span>
                                      </p>
                                    )}
                                    {distanceKm !== null && (
                                      <p className="text-[11px] text-cyan-700 font-medium">
                                        Distance: <span className="font-bold text-cyan-900">{distanceKm} km</span>
                                      </p>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })()}

                      {/* Cancelled state */}
                      {["CANCELLED", "cancelled"].includes(selectedOrder.status) ? (
                        <div className="flex items-center gap-3 rounded-lg border border-red-100 bg-red-50 p-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-500">
                            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </div>
                          <div>
                            <p className="text-sm font-bold text-red-700">Order Cancelled</p>
                            {trackTimeline.order_placed_at && (
                              <p className="text-xs text-red-400">
                                Placed on {fmtDateTime(trackTimeline.order_placed_at)}
                              </p>
                            )}
                          </div>
                        </div>
                      ) : (
                        /* ── Step timeline from API timeline timestamps ── */
                        <div className="space-y-0">
                          {stepStatuses.map((step, idx) => {
                            const effectiveDone   = step.done;
                            const effectiveActive = !effectiveDone && idx === lastDoneIdx + 1;
                            const isPending       = !effectiveDone && !effectiveActive;
                            const isLast          = idx === stepStatuses.length - 1;

                            return (
                              <div key={step.key} className="flex gap-3">
                                <div className="flex flex-col items-center">
                                  <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                                    effectiveDone || effectiveActive
                                      ? "bg-primary-600 text-white shadow-sm"
                                      : "border border-gray-200 bg-white text-gray-300"
                                  }`}>
                                    {effectiveDone ? (
                                      <CheckCircleIcon style={{ fontSize: 16, color: "white" }} />
                                    ) : effectiveActive ? (
                                      <CheckCircleOutlinedIcon style={{ fontSize: 16, color: "white" }} />
                                    ) : (
                                      <RadioButtonUncheckedIcon style={{ fontSize: 14, color: "#d1d5db" }} />
                                    )}
                                  </span>
                                  {!isLast && (
                                    <div
                                      className={`my-0.5 w-0.5 flex-1 rounded-full ${effectiveDone ? "bg-primary-400" : "bg-gray-200"}`}
                                      style={{ minHeight: 16 }}
                                    />
                                  )}
                                </div>
                                <div className="pb-4 pt-0.5 flex-1">
                                  <span className={`text-sm font-${effectiveDone || effectiveActive ? "semibold text-gray-900" : "normal text-gray-400"}`}>
                                    {step.label}
                                  </span>
                                  {/* Actual timestamp from API */}
                                  {step.timestamp && (
                                    <p className="text-[11px] font-semibold text-primary-600 mt-0.5">
                                      {fmtDateTime(step.timestamp)}
                                    </p>
                                  )}
                                  {effectiveActive && !step.timestamp && (
                                    <p className="text-[11px] font-semibold text-primary-600 animate-pulse mt-0.5">
                                      In progress…
                                    </p>
                                  )}
                                  {isPending && (
                                    <p className="text-[11px] text-gray-300 mt-0.5">{step.desc}</p>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Last updated */}
                      {lastUpdated && (
                        <p className="text-[11px] text-gray-400 text-right">
                          Last updated: {fmtDateTime(lastUpdated)}
                        </p>
                      )}

                      {/* Support card */}
                      {support && (
                        <div className="rounded-xl border border-gray-100 bg-gray-50 p-3">
                          <div className="flex items-center gap-2 mb-2">
                            <SupportAgentOutlinedIcon style={{ fontSize: 14 }} className="text-gray-400" />
                            <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Need Help?</p>
                          </div>
                          <div className="flex flex-wrap gap-4">
                            {support.phone && (
                              <a href={`tel:${support.phone}`}
                                className="flex items-center gap-1.5 text-xs font-semibold text-primary-600 hover:text-primary-700">
                                <PhoneOutlinedIcon style={{ fontSize: 13 }} />
                                {support.phone}
                              </a>
                            )}
                            {support.email && (
                              <a href={`mailto:${support.email}`}
                                className="flex items-center gap-1.5 text-xs font-semibold text-primary-600 hover:text-primary-700">
                                <EmailOutlinedIcon style={{ fontSize: 13 }} />
                                {support.email}
                              </a>
                            )}
                          </div>
                        </div>
                      )}

                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Cancel Order Modal */}
      {showCancelModal && selectedOrder && (
        <CancelModal
          order={selectedOrder}
          loading={cancelling}
          onConfirm={handleCancelConfirm}
          onClose={() => setShowCancelModal(false)}
        />
      )}
    </div>
  );
};

export default TrackOrderSection;
