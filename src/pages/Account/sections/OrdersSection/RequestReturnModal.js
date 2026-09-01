import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import useStore from "../../../../store/useStore";
import toast from "react-hot-toast";
import { FaSpinner, FaTimes, FaUndo, FaCheckCircle } from "react-icons/fa";

const REASON_OPTIONS = [
  "Quality or Freshness Issue",
  "Item Damaged or Spoiled",
  "Expired / Near Expiry Product",
  "Wrong Item Delivered",
  "Missing Quantity / Short Delivery",
  "Other Reason",
];

const RequestReturnModal = ({ order, item, onClose }) => {
  const navigate = useNavigate();
  const createReturnRequest = useStore((s) => s.createReturnRequest);

  const [reason, setReason] = useState(REASON_OPTIONS[0]);
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const maxQty = parseInt(item?.quantity ?? item?.qty ?? 1, 10);
  const unitPrice = parseFloat(item?.unit_price ?? item?.price ?? 0);
  const estimatedRefund = unitPrice * quantity;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!reason) {
      toast.error("Please select a return reason");
      return;
    }

    setSubmitting(true);
    try {
      await createReturnRequest({
        order_id: order.order_id ?? order.id,
        order_item_id: item.order_item_id ?? item.id,
        product_id: item.product_id,
        reason,
        quantity,
        notes,
      });

      toast.success("Return & refund request submitted under review!");
      onClose();
      navigate("/account/returns");
    } catch (err) {
      toast.error(err.message || "Failed to submit return request");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white p-6 shadow-2xl animate-fade-in">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
          <div className="flex items-center gap-2 text-emerald-700">
            <FaUndo className="h-4 w-4" />
            <h2 className="text-base font-extrabold text-gray-900">Request Return / Refund</h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition"
          >
            <FaTimes className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Item Preview */}
          <div className="flex items-center gap-3 rounded-xl bg-emerald-50/60 p-3 border border-emerald-100">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white border border-gray-100">
              {item?.product_image || item?.image ? (
                <img
                  src={item.product_image || item.image}
                  alt={item.product_name || item.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-xl">🥬</span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-gray-900">
                {item?.product_name || item?.name || "Product"}
              </p>
              <p className="text-[11px] text-gray-500">
                Order #{order?.order_number || order?.order_id}
                {item?.variant_name ? ` · ${item.variant_name}` : ""}
              </p>
              {unitPrice > 0 && (
                <p className="mt-0.5 text-xs font-extrabold text-emerald-700">
                  ₹{unitPrice.toFixed(2)} each
                </p>
              )}
            </div>
          </div>

          {/* Reason Selection */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1">
              Select Reason for Return
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-xs font-semibold text-gray-800 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
            >
              {REASON_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          {/* Quantity Selector (if > 1) */}
          {maxQty > 1 && (
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1">
                Return Quantity (Max: {maxQty})
              </label>
              <select
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-800 outline-none focus:border-emerald-500"
              >
                {Array.from({ length: maxQty }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {n} item{n > 1 ? "s" : ""}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Additional Notes */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1">
              Additional Details / Issue Description (Optional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Describe the issue with the fresh product..."
              className="w-full resize-none rounded-xl border border-gray-200 px-3 py-2 text-xs text-gray-800 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
              maxLength={200}
            />
          </div>

          {/* Refund Estimate Banner */}
          {estimatedRefund > 0 && (
            <div className="flex items-center justify-between rounded-xl bg-gray-50 p-3 text-xs">
              <span className="font-semibold text-gray-600">Estimated Refund:</span>
              <span className="text-sm font-black text-emerald-700">₹{estimatedRefund.toFixed(2)}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-gray-200 py-2.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700 disabled:opacity-60 transition active:scale-95"
            >
              {submitting ? (
                <FaSpinner className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <>
                  <FaCheckCircle className="h-3.5 w-3.5" />
                  Submit Request
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RequestReturnModal;