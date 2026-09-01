import React, { useEffect, useState } from "react";
import useStore from "../../../../store/useStore";
import toast from "react-hot-toast";
import { FaSyncAlt, FaTimesCircle, FaBoxOpen, FaFileInvoice, FaSpinner } from "react-icons/fa";
import {
  openCashfreeCheckout,
  shouldVerifyCashfreePayment,
} from "../../../../utils/cashfree";
import { downloadInvoice, downloadAllInvoices } from "../../../../utils/invoiceGenerator";
import OrderCard from "./OrderCard";
import CancelModal from "./CancelModal";
import RequestReturnModal from "./RequestReturnModal";

const OrdersSection = () => {
  const {
    orders,
    orders_loading,
    orders_error,
    fetchOrders,
    getOrderDetails,
    cancelOrder,
    retryPayment,
    verifyPayment,
    setPaymentSession,
  } = useStore();

  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling]     = useState(false);
  const [retryingId, setRetryingId]     = useState(null);
  const [returnModalItem, setReturnModalItem] = useState(null);
  const [downloadingAll, setDownloadingAll]   = useState(false);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const handleDownloadSingleInvoice = async (order) => {
    try {
      toast.success("Downloading invoice...");
      const orderId = order.order_id ?? order.id;
      if ((!order.items || order.items.length === 0) && orderId) {
        const fullDetails = await getOrderDetails(orderId);
        if (fullDetails) {
          downloadInvoice(fullDetails);
          return;
        }
      }
      downloadInvoice(order);
    } catch (err) {
      console.error(err);
      downloadInvoice(order);
    }
  };

  const handleDownloadAllInvoices = async () => {
    if (!orders || orders.length === 0) {
      toast.error("No orders found to download invoices");
      return;
    }
    setDownloadingAll(true);
    toast.success("Preparing all invoices...");
    try {
      const fullOrders = await Promise.all(
        orders.map(async (ord) => {
          const orderId = ord.order_id ?? ord.id;
          if ((!ord.items || ord.items.length === 0) && orderId) {
            const detail = await getOrderDetails(orderId);
            return detail || ord;
          }
          return ord;
        })
      );
      downloadAllInvoices(fullOrders);
      toast.success("All invoices ready!");
    } catch (err) {
      console.error("Error preparing all invoices:", err);
      downloadAllInvoices(orders);
    } finally {
      setDownloadingAll(false);
    }
  };

  const handleCancelConfirm = async (remarks) => {
    setCancelling(true);
    try {
      await cancelOrder(cancelTarget, remarks);
      toast.success("Order cancelled");
      setCancelTarget(null);
    } catch (err) {
      toast.error(err.message || "Failed to cancel order");
    } finally {
      setCancelling(false);
    }
  };

  const handleRetryPayment = async (orderId) => {
    setRetryingId(orderId);
    try {
      const data = await retryPayment(orderId);
      if (!data?.payment_session_id) throw new Error("No payment session returned");

      setPaymentSession(data.payment_session_id, data.cashfree_order_id);

      const result = await openCashfreeCheckout({
        paymentSessionId: data.payment_session_id,
        redirectTarget: "_modal",
        returnUrl: `${window.location.origin}/payment/return?order_id=${orderId}`,
      });

      if (result?.error) throw new Error(result.error.message || "Payment was not completed.");
      if (!shouldVerifyCashfreePayment(result)) throw new Error("Payment was not completed.");

      const verified = await verifyPayment(orderId);
      const ps = String(verified?.payment_status || "").toUpperCase();
      if (ps === "PAID" || ps === "SUCCESS") {
        toast.success("Payment completed!");
        await fetchOrders();
      } else {
        toast.error("Payment is pending or failed");
      }
    } catch (err) {
      toast.error(err.message || "Failed to initiate payment");
    } finally {
      setRetryingId(null);
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-6 flex flex-col gap-3 border-b border-gray-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-gray-900">My Orders</h1>
          <p className="mt-0.5 text-sm text-gray-500">
            {orders.length > 0
              ? `${orders.length} order${orders.length !== 1 ? "s" : ""} found`
              : "View your current and past orders"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {orders.length > 0 && (
            <button
              onClick={handleDownloadAllInvoices}
              disabled={downloadingAll}
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm font-bold text-[#046a38] transition hover:bg-emerald-100 disabled:opacity-60 active:scale-95 shadow-sm"
              title="Download all order invoices"
            >
              {downloadingAll ? (
                <FaSpinner className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <FaFileInvoice className="h-3.5 w-3.5 text-[#046a38]" />
              )}
              <span>{downloadingAll ? "Preparing..." : "Download All Invoices"}</span>
            </button>
          )}
          <button
            onClick={() => fetchOrders()}
            disabled={orders_loading}
            className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 active:scale-95"
          >
            <FaSyncAlt className={`h-3.5 w-3.5 ${orders_loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Skeleton loader */}
      {orders_loading && orders.length === 0 && (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="animate-pulse overflow-hidden rounded-2xl border border-gray-100 bg-white"
            >
              <div className="h-1 w-full bg-gray-100" />
              <div className="p-5">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <div className="h-2.5 w-12 rounded bg-gray-100" />
                    <div className="h-4 w-40 rounded bg-gray-200" />
                    <div className="h-2.5 w-28 rounded bg-gray-100" />
                  </div>
                  <div className="h-6 w-24 rounded-full bg-gray-100" />
                </div>
                <div className="mt-4 space-y-2.5">
                  {[1, 2].map((j) => (
                    <div key={j} className="flex items-center gap-3">
                      <div className="h-11 w-11 rounded-xl bg-gray-100" />
                      <div className="flex-1 space-y-1.5">
                        <div className="h-3 w-3/4 rounded bg-gray-100" />
                        <div className="h-2.5 w-1/2 rounded bg-gray-100" />
                      </div>
                      <div className="h-4 w-12 rounded bg-gray-100" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Error */}
      {orders_error && (
        <div className="mb-4 flex items-start gap-3 rounded-2xl border border-red-100 bg-red-50 px-4 py-3.5 text-sm text-red-700">
          <FaTimesCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
          <span>{orders_error}</span>
        </div>
      )}

      {/* Empty */}
      {!orders_loading && !orders_error && orders.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-200 bg-gray-50/50 px-6 py-16 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white shadow-md">
            <FaBoxOpen className="h-8 w-8 text-gray-300" />
          </div>
          <p className="mt-4 text-base font-bold text-gray-800">No orders yet</p>
          <p className="mt-1 text-sm text-gray-500">
            Your placed orders will appear here once you shop.
          </p>
        </div>
      )}

      {/* Orders grid */}
      {orders.length > 0 && (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {orders.map((order) => (
            <OrderCard
              key={order.order_id ?? order.id}
              order={order}
              onCancel={(id) => setCancelTarget(id)}
              onRetryPayment={handleRetryPayment}
              retrying={retryingId === (order.order_id ?? order.id)}
              onRequestReturnItem={(ord, item) => setReturnModalItem({ order: ord, item })}
              onDownloadInvoice={handleDownloadSingleInvoice}
            />
          ))}
        </div>
      )}

      {/* Cancel modal */}
      {cancelTarget && (
        <CancelModal
          order={orders.find((o) => String(o.order_id ?? o.id) === String(cancelTarget))}
          loading={cancelling}
          onConfirm={handleCancelConfirm}
          onClose={() => setCancelTarget(null)}
        />
      )}

      {/* Return & Refund Request modal */}
      {returnModalItem && (
        <RequestReturnModal
          order={returnModalItem.order}
          item={returnModalItem.item}
          onClose={() => setReturnModalItem(null)}
        />
      )}
    </div>
  );
};

export default OrdersSection;