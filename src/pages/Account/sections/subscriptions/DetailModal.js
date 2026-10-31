import React, { useEffect, useState } from "react";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import { FaSpinner } from "react-icons/fa";
import ModalShell from "./ModalShell";
import StatusPill from "./StatusPill";
import { getOrderStatusLabel } from "../../../TrackOrder/trackOrderConstants";
import {
  PLAN_TYPES,
  DEFAULT_FREQUENCIES,
  DEFAULT_DELIVERY_SLOTS,
  DEFAULT_PAYMENT_METHODS,
  formatDate,
  price,
  labelFrom,
  formatVariantSize,
  formatCleanQty,
} from "./subscriptionUtils";

const DetailModal = ({
  detail,
  deliveries,
  detailLoading,
  deliveriesLoading,
  onLoadDeliveries,
  onClose,
}) => {
  const [view, setView] = useState("details");

  useEffect(() => {
    if (view === "deliveries" && detail?.subscription_id) {
      onLoadDeliveries(detail.subscription_id, { page: deliveries.page || 1 });
    }
  }, [view, detail?.subscription_id]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <ModalShell title="Subscription Detail" onClose={onClose}>
      <div className="mb-5 flex gap-2">
        {["details", "deliveries"].map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setView(item)}
            className={`rounded-xl px-4 py-2 text-sm font-bold capitalize ${
              view === item
                ? "bg-primary-600 text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      {detailLoading && (
        <div className="flex justify-center py-12">
          <FaSpinner className="h-6 w-6 animate-spin text-primary-600" />
        </div>
      )}

      {!detailLoading && detail && view === "details" && (
        <div className="space-y-5">
          <div className="flex items-start gap-4 rounded-2xl border border-gray-100 bg-gray-50 p-4">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white">
              {detail.image1 ? (
                <img
                  src={detail.image1}
                  alt={detail.product_name}
                  className="h-full w-full object-contain"
                />
              ) : (
                <Inventory2OutlinedIcon className="text-gray-300" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <h3 className="text-lg font-extrabold text-gray-900">
                  {detail.product_name}
                </h3>
                <StatusPill status={detail.status} />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {(() => {
                  const size = formatVariantSize(detail);
                  const qty = formatCleanQty(detail.quantity);
                  return (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800 border border-emerald-200/80">
                      {size ? `${size} , ` : ""}Qty-{qty}
                    </span>
                  );
                })()}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[
              [
                "Item / Size",
                (() => {
                  const size = formatVariantSize(detail);
                  const qty = formatCleanQty(detail.quantity);
                  return size ? `${size} , Qty-${qty}` : `Qty-${qty}`;
                })(),
              ],
              ["Plan", labelFrom(PLAN_TYPES, detail.plan_type)],
              ["Frequency", labelFrom(DEFAULT_FREQUENCIES, detail.frequency)],
              ["Slot", labelFrom(DEFAULT_DELIVERY_SLOTS, detail.delivery_slot)],
              ["Payment", labelFrom(DEFAULT_PAYMENT_METHODS, detail.payment_method)],
              ["Start", formatDate(detail.start_date)],
              ["End", formatDate(detail.end_date)],
              ["Next Delivery", formatDate(detail.next_delivery)],
              ["Unit Price", price(detail.unit_price)],
              ["Plan Amount", price(detail.total_plan_amount)],
              ["Delivered", detail.delivered_count ?? 0],
              ["Pending", detail.pending_count ?? 0],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl bg-gray-50 px-4 py-3">
                <p className="text-xs font-bold uppercase tracking-wide text-gray-400">
                  {label}
                </p>
                <p className="mt-1 text-sm font-extrabold text-gray-900">
                  {value || "Not set"}
                </p>
              </div>
            ))}
          </div>

          {(detail.address || detail.city || detail.pincode || detail.name || detail.customer_name || detail.mobile || detail.phone) && (
            <div className="rounded-xl bg-primary-50 px-4 py-3">
              <p className="text-xs font-bold uppercase tracking-wide text-primary-600">
                Delivery Address
              </p>
              {(detail.name || detail.customer_name || detail.recipient_name || detail.mobile || detail.phone || detail.customer_mobile) && (
                <div className="mt-1 flex flex-wrap items-center gap-x-2 text-sm font-bold text-gray-900">
                  <span>{detail.name || detail.customer_name || detail.recipient_name}</span>
                  {(detail.mobile || detail.phone || detail.customer_mobile) && (
                    <span className="font-semibold text-gray-600">
                      • {detail.mobile || detail.phone || detail.customer_mobile}
                    </span>
                  )}
                </div>
              )}
              <p className="mt-0.5 text-sm font-semibold text-gray-800">
                {[detail.address, detail.city, detail.state, detail.pincode]
                  .filter(Boolean)
                  .join(", ")}
              </p>
            </div>
          )}

          {detail.active_pause && (
            <div className="rounded-xl bg-amber-50 border border-amber-100 px-4 py-3">
              <p className="text-xs font-bold uppercase tracking-wide text-amber-600 mb-1">Active Pause</p>
              <p className="text-sm font-bold text-amber-900">
                {formatDate(detail.active_pause.pause_from)} → {formatDate(detail.active_pause.pause_to)}
              </p>
              {detail.active_pause.reason && (
                <p className="text-xs font-semibold text-amber-700 mt-0.5">
                  {String(detail.active_pause.reason).replace(/_/g, " ")}
                  {detail.active_pause.comments ? ` — ${detail.active_pause.comments}` : ""}
                </p>
              )}
            </div>
          )}

          {detail.pause_history?.length > 0 && (
            <div>
              <h3 className="mb-2 text-sm font-extrabold text-gray-900">
                Pause History
              </h3>
              <div className="space-y-2">
                {detail.pause_history.map((pause) => (
                  <div
                    key={pause.pause_id || `${pause.pause_from}-${pause.pause_to}`}
                    className="rounded-xl border border-gray-100 px-4 py-3 text-sm"
                  >
                    <p className="font-bold text-gray-800">
                      {formatDate(pause.pause_from)} to{" "}
                      {formatDate(pause.pause_to)}
                    </p>
                    <p className="text-gray-500">
                      {String(pause.reason || "Pause").replace(/_/g, " ")}{pause.comments ? ` — ${pause.comments}` : ""}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {view === "deliveries" && (
        <div>
          {deliveriesLoading && (
            <div className="flex justify-center py-12">
              <FaSpinner className="h-6 w-6 animate-spin text-primary-600" />
            </div>
          )}

          {!deliveriesLoading && deliveries.deliveries.length === 0 && (
            <div className="rounded-2xl border border-dashed border-gray-200 py-12 text-center">
              <LocalShippingOutlinedIcon
                className="text-gray-300"
                style={{ fontSize: 40 }}
              />
              <p className="mt-2 text-sm font-bold text-gray-500">
                No deliveries found
              </p>
            </div>
          )}

          {!deliveriesLoading && deliveries.deliveries.length > 0 && (
            <div className="space-y-3">
              {deliveries.deliveries.map((delivery) => (
                <div
                  key={delivery.schedule_id || delivery.scheduled_date}
                  className="rounded-2xl border border-gray-100 px-4 py-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-extrabold text-gray-900">
                        {formatDate(delivery.scheduled_date)}
                      </p>
                      {delivery.order_number && (
                        <p className="text-xs font-semibold text-gray-400">
                          {delivery.order_number}
                        </p>
                      )}
                    </div>
                    {(() => {
                      const ds = String(delivery.status || "pending");
                      const dsLabel = ds.replace(/_/g, " ");
                      const dsClass =
                        ds === "order_created"
                          ? "bg-emerald-50 text-emerald-700"
                          : ds === "pending"
                          ? "bg-blue-50 text-blue-700"
                          : ds === "skipped"
                          ? "bg-amber-50 text-amber-700"
                          : ds === "failed"
                          ? "bg-red-50 text-red-600"
                          : "bg-gray-100 text-gray-600";
                      return (
                        <span className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${dsClass}`}>
                          {dsLabel}
                        </span>
                      );
                    })()}
                  </div>
                  {(delivery.payment_status || delivery.total_amount) && (
                    <div className="mt-2 flex flex-wrap gap-2 text-xs font-bold text-gray-500">
                      {delivery.order_status && <span>{getOrderStatusLabel(delivery.order_status)}</span>}
                      {delivery.payment_status && (
                        <span>{delivery.payment_status}</span>
                      )}
                      {delivery.total_amount && (
                        <span>{price(delivery.total_amount)}</span>
                      )}
                    </div>
                  )}
                </div>
              ))}
              {deliveries.total > deliveries.limit && (
                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    disabled={deliveries.page <= 1}
                    onClick={() =>
                      onLoadDeliveries(detail.subscription_id, {
                        page: deliveries.page - 1,
                      })
                    }
                    className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-bold text-gray-600 disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <span className="text-xs font-bold text-gray-400">
                    Page {deliveries.page}
                  </span>
                  <button
                    type="button"
                    disabled={deliveries.page * deliveries.limit >= deliveries.total}
                    onClick={() =>
                      onLoadDeliveries(detail.subscription_id, {
                        page: deliveries.page + 1,
                      })
                    }
                    className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-bold text-gray-600 disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </ModalShell>
  );
};

export default DetailModal;
