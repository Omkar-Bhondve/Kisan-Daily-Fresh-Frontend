import React, { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import useStore from "../../../../store/useStore";
import {
  getBankTransferValidationIssue,
  MAX_BANK_ACCOUNT_NUMBER_LENGTH,
  MAX_BANK_ACCOUNT_HOLDER_LENGTH,
  MAX_BANK_IFSC_CODE_LENGTH,
  MAX_BANK_NAME_LENGTH,
  RETURN_REASON_CODES,
  RETURN_TYPE_OPTIONS,
  REFUND_PREFERENCE_OPTIONS,
  getItemUnitLabel,
} from "../../../../store/slices/returnsSlice";
import toast from "react-hot-toast";
import { buildAssetUrl } from "../../../../utils/api";
import {
  FaSpinner,
  FaTimes,
  FaUndo,
  FaCheckCircle,
  FaCamera,
  FaTrashAlt,
} from "react-icons/fa";

// All reason codes as a selectable list
const REASON_CODE_ENTRIES = Object.entries(RETURN_REASON_CODES);

/* ── Product image thumbnail with broken-image fallback ── */
const ProductImage = ({ src, alt }) => {
  const [failed, setFailed] = useState(false);
  const url = buildAssetUrl(src);
  return (
    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white border border-gray-100">
      {url && !failed ? (
        <img
          src={url}
          alt={alt}
          className="h-full w-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <span className="text-xl">🥬</span>
      )}
    </div>
  );
};

const RequestReturnModal = ({ order, item, onClose }) => {
  const navigate = useNavigate();
  const createReturnRequest = useStore((s) => s.createReturnRequest);
  const fileInputRef = useRef(null);

  const [returnType, setReturnType]     = useState("RETURN");
  const [reasonCodes, setReasonCodes]   = useState(["DAMAGED_ITEM"]); // at least one required
  const [quantity, setQuantity]         = useState(1);
  const [itemRemark, setItemRemark]     = useState("");
  const [notes, setNotes]               = useState("");
  const [images, setImages]             = useState([]);     // File[]
  const [previews, setPreviews]         = useState([]);     // object URL[]
  const [submitting, setSubmitting]     = useState(false);

  // ── Refund preference state ──
  const [refundPreference, setRefundPreference]       = useState("WALLET");
  const [bankAccountNumber, setBankAccountNumber]     = useState("");
  const [bankIfscCode, setBankIfscCode]               = useState("");
  const [bankAccountHolder, setBankAccountHolder]     = useState("");
  const [bankName, setBankName]                       = useState("");
  const [upiId, setUpiId]                             = useState("");
  const [bankValidationAttempted, setBankValidationAttempted] = useState(false);
  const bankValidationIssue =
    bankValidationAttempted && refundPreference === "BANK_TRANSFER"
      ? getBankTransferValidationIssue({
          bank_account_number: bankAccountNumber,
          bank_ifsc_code: bankIfscCode,
          bank_account_holder: bankAccountHolder,
          bank_name: bankName,
        })
      : null;

  const maxQty      = parseInt(item?.quantity ?? item?.qty ?? 1, 10);
  const unitPrice   = parseFloat(item?.unit_price ?? item?.price ?? item?.selling_price ?? 0);
  const estRefund   = unitPrice * quantity;

  // ── Reason code toggle ──────────────────────────────────────────────────────
  const toggleCode = (code) => {
    setReasonCodes((prev) =>
      prev.includes(code)
        ? prev.length > 1 ? prev.filter((c) => c !== code) : prev  // keep at least 1
        : [...prev, code]
    );
  };

  // ── Image picker ────────────────────────────────────────────────────────────
  const handleImageChange = (e) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    const newImages   = [...images, ...files].slice(0, 5); // max 5 photos
    const newPreviews = newImages.map((f) => URL.createObjectURL(f));
    setImages(newImages);
    setPreviews(newPreviews);
  };

  const removeImage = (idx) => {
    URL.revokeObjectURL(previews[idx]);
    setImages((p) => p.filter((_, i) => i !== idx));
    setPreviews((p) => p.filter((_, i) => i !== idx));
  };

  // ── Submit ──────────────────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!reasonCodes.length) {
      toast.error("Please select at least one reason");
      return;
    }
    const orderItemId = item?.order_item_id ?? item?.id;
    if (!orderItemId) {
      toast.error("This product is missing its order item ID. Please refresh your orders and try again.");
      return;
    }

    // Validate refund-method-specific fields
    if (refundPreference === "BANK_TRANSFER") {
      setBankValidationAttempted(true);
      const bankValidationIssue = getBankTransferValidationIssue({
        bank_account_number: bankAccountNumber,
        bank_ifsc_code: bankIfscCode,
        bank_account_holder: bankAccountHolder,
        bank_name: bankName,
      });
      if (bankValidationIssue) {
        toast.error(bankValidationIssue.message);
        return;
      }
    } else if (refundPreference === "UPI") {
      if (!upiId.trim()) { toast.error("Please enter your UPI ID"); return; }
    }

    setSubmitting(true);
    try {
      await createReturnRequest({
        order_id:            order.order_id ?? order.id,
        items:               [{ order_item_id: orderItemId, quantity, remark: itemRemark.trim() }],
        return_type:         returnType,
        reason_codes:        reasonCodes,
        notes,
        images,
        refund_preference:   refundPreference,
        bank_account_number: bankAccountNumber.trim() || undefined,
        bank_ifsc_code:      bankIfscCode.trim().toUpperCase() || undefined,
        bank_account_holder: bankAccountHolder.trim() || undefined,
        bank_name:           bankName.trim() || undefined,
        upi_id:              upiId.trim() || undefined,
      });

      toast.success("Return request submitted successfully!");
      onClose();
      navigate("/account/returns");
    } catch (err) {
      toast.error(err.message || "Failed to submit return request");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl flex flex-col max-h-[95vh]">

        {/* ── Header ── */}
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-3 shrink-0">
          <div className="flex items-center gap-2 text-emerald-700">
            <FaUndo className="h-4 w-4" />
            <h2 className="text-base font-extrabold text-gray-900">Request Return / Refund</h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition"
          >
            <FaTimes className="h-4 w-4" />
          </button>
        </div>

        {/* ── Scrollable body ── */}
        <form id="return-form" onSubmit={handleSubmit} className="overflow-y-auto flex-1 px-5 py-3 space-y-3">

          {/* Item Preview */}
          <div className="flex items-center gap-3 rounded-xl bg-emerald-50/60 p-3 border border-emerald-100">
            <ProductImage
              src={item?.product_image ?? item?.image}
              alt={item?.product_name ?? item?.name}
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-gray-900">
                {item?.product_name || item?.name || "Product"}
              </p>
              <p className="text-[11px] text-gray-500">
                Order #{order?.order_number || order?.order_id}
                {getItemUnitLabel(item) ? ` · ${getItemUnitLabel(item)}` : ""}
              </p>
              {unitPrice > 0 && (
                <p className="mt-0.5 text-xs font-extrabold text-emerald-700">
                  ₹{unitPrice.toFixed(2)} each
                </p>
              )}
            </div>
          </div>

          {/* Return Type */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">
              Return Type
            </label>
            <div className="flex flex-wrap gap-2">
              {RETURN_TYPE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setReturnType(opt.value)}
                  className={`rounded-xl border px-3 py-1.5 text-[11px] font-bold transition ${
                    returnType === opt.value
                      ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                      : "border-gray-200 bg-white text-gray-600 hover:border-emerald-300"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Reason Codes (multi-select checkboxes) */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">
              Reason(s) for Return <span className="text-red-400">*</span>
            </label>
            <div className="grid grid-cols-2 gap-1">
              {REASON_CODE_ENTRIES.map(([code, label]) => {
                const checked = reasonCodes.includes(code);
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => toggleCode(code)}
                    className={`flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left text-[11px] font-semibold transition ${
                      checked
                        ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                        : "border-gray-200 bg-white text-gray-700 hover:border-emerald-200"
                    }`}
                  >
                    <span
                      className={`h-3.5 w-3.5 shrink-0 rounded border-2 flex items-center justify-center ${
                        checked ? "border-emerald-600 bg-emerald-600" : "border-gray-300"
                      }`}
                    >
                      {checked && <FaCheckCircle className="h-2.5 w-2.5 text-white" />}
                    </span>
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity Selector */}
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

          {/* Product-specific remark */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1">
              Product Issue (Optional)
            </label>
            <textarea
              rows={2}
              value={itemRemark}
              onChange={(e) => setItemRemark(e.target.value)}
              placeholder="Describe what is wrong with this product..."
              className="w-full resize-none rounded-xl border border-gray-200 px-3 py-2 text-xs text-gray-800 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
              maxLength={300}
            />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1">
              Additional Details (Optional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Describe the issue with the product (e.g. Milk packet was leaking and expired)..."
              className="w-full resize-none rounded-xl border border-gray-200 px-3 py-2 text-xs text-gray-800 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
              maxLength={500}
            />
            <p className="mt-0.5 text-right text-[10px] text-gray-400">{notes.length}/500</p>
          </div>

          {/* Image Upload */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">
              Upload Damage Photos (Optional, max 5)
            </label>

            {previews.length > 0 && (
              <div className="mb-2 flex flex-wrap gap-2">
                {previews.map((src, idx) => (
                  <div key={idx} className="relative">
                    <img
                      src={src}
                      alt={`damage-${idx}`}
                      className="h-16 w-16 rounded-xl object-cover border border-gray-200"
                    />
                    <button
                      type="button"
                      onClick={() => removeImage(idx)}
                      className="absolute -right-1.5 -top-1.5 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-red-500 text-white hover:bg-red-600 transition"
                    >
                      <FaTrashAlt className="h-2.5 w-2.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {previews.length < 5 && (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={handleImageChange}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-gray-300 py-2 text-xs font-semibold text-gray-500 hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-700 transition"
                >
                  <FaCamera className="h-3.5 w-3.5" />
                  {previews.length === 0 ? "Attach Photos" : "Add More Photos"}
                </button>
              </>
            )}
          </div>

          {/* Refund Method */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">
              Refund Method <span className="text-red-400">*</span>
            </label>
            <div className="space-y-1.5">
              {REFUND_PREFERENCE_OPTIONS.map((opt) => {
                const isSelected = refundPreference === opt.value;
                return (
                  <label
                    key={opt.value}
                    className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-2.5 transition ${
                      isSelected
                        ? "border-emerald-500 bg-emerald-50/70"
                        : "border-gray-200 bg-white hover:border-emerald-200"
                    }`}
                  >
                    <input
                      type="radio"
                      name="modal_refund_preference"
                      value={opt.value}
                      checked={isSelected}
                      onChange={() => setRefundPreference(opt.value)}
                      className="accent-emerald-600 h-3.5 w-3.5 mt-0.5"
                    />
                    <div>
                      <span className={`text-xs font-bold block ${isSelected ? "text-emerald-800" : "text-gray-800"}`}>
                        {opt.label}
                      </span>
                      <span className="text-[10px] text-gray-500">{opt.description}</span>
                    </div>
                  </label>
                );
              })}
            </div>

            {/* Bank details input */}
            {refundPreference === "BANK_TRANSFER" && (
              <div className="mt-2 space-y-2 rounded-xl border border-emerald-200 bg-emerald-50/40 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-900">Bank Details</p>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Account Number *"
                    value={bankAccountNumber}
                    onChange={(e) => setBankAccountNumber(e.target.value.replace(/\D/g, ""))}
                    maxLength={MAX_BANK_ACCOUNT_NUMBER_LENGTH}
                    inputMode="numeric"
                    pattern="[0-9]*"
                    aria-invalid={bankValidationIssue?.field === "bank_account_number"}
                    className={`w-full rounded-lg border bg-white px-2.5 py-1.5 text-xs text-gray-800 outline-none ${
                      bankValidationIssue?.field === "bank_account_number"
                        ? "border-red-500 focus:border-red-500"
                        : "border-gray-200 focus:border-emerald-500"
                    }`}
                  />
                  <input
                    type="text"
                    placeholder="IFSC Code *"
                    value={bankIfscCode}
                    onChange={(e) => setBankIfscCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
                    maxLength={MAX_BANK_IFSC_CODE_LENGTH}
                    aria-invalid={bankValidationIssue?.field === "bank_ifsc_code"}
                    className={`w-full rounded-lg border bg-white px-2.5 py-1.5 text-xs uppercase text-gray-800 outline-none ${
                      bankValidationIssue?.field === "bank_ifsc_code"
                        ? "border-red-500 focus:border-red-500"
                        : "border-gray-200 focus:border-emerald-500"
                    }`}
                    maxLength={11}
                  />
                  <input
                    type="text"
                    placeholder="Account Holder Name *"
                    value={bankAccountHolder}
                    onChange={(e) => setBankAccountHolder(e.target.value)}
                    maxLength={MAX_BANK_ACCOUNT_HOLDER_LENGTH}
                    aria-invalid={bankValidationIssue?.field === "bank_account_holder"}
                    className={`w-full rounded-lg border bg-white px-2.5 py-1.5 text-xs text-gray-800 outline-none ${
                      bankValidationIssue?.field === "bank_account_holder"
                        ? "border-red-500 focus:border-red-500"
                        : "border-gray-200 focus:border-emerald-500"
                    }`}
                  />
                  <input
                    type="text"
                    placeholder="Bank Name (Optional)"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    maxLength={MAX_BANK_NAME_LENGTH}
                    aria-invalid={bankValidationIssue?.field === "bank_name"}
                    className={`w-full rounded-lg border bg-white px-2.5 py-1.5 text-xs text-gray-800 outline-none ${
                      bankValidationIssue?.field === "bank_name"
                        ? "border-red-500 focus:border-red-500"
                        : "border-gray-200 focus:border-emerald-500"
                    }`}
                  />
                </div>
              </div>
            )}

            {/* UPI details input */}
            {refundPreference === "UPI" && (
              <div className="mt-2 rounded-xl border border-emerald-200 bg-emerald-50/40 p-3">
                <label className="block text-[11px] font-bold text-emerald-900 mb-1">UPI ID / VPA *</label>
                <input
                  type="text"
                  placeholder="e.g. name@okhdfcbank"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value.trim())}
                  className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs text-gray-800 outline-none focus:border-emerald-500"
                />
              </div>
            )}
          </div>

          {/* Refund Estimate */}
          {estRefund > 0 && (
            <div className="mt-2 flex items-center justify-between rounded-xl bg-gray-50 p-3 text-xs">
              <span className="font-semibold text-gray-600">Estimated Refund:</span>
              <span className="text-sm font-black text-emerald-700">₹{estRefund.toFixed(2)}</span>
            </div>
          )}

        </form>

        {/* ── Footer actions (sticky) ── */}
        <div className="flex gap-3 border-t border-gray-100 px-5 py-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-gray-200 py-2.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition"
          >
            Cancel
          </button>
          <button
            form="return-form"
            type="submit"
            disabled={submitting || !reasonCodes.length}
            onClick={handleSubmit}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700 disabled:opacity-60 transition active:scale-95"
          >
            {submitting ? (
              <FaSpinner className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <>
                <FaCheckCircle className="h-3.5 w-3.5" />
                Submit Return Request
              </>
            )}
          </button>
        </div>

      </div>
    </div>
  );
};

export default RequestReturnModal;
