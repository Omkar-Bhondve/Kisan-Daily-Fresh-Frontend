import React, { useState, useEffect, useRef } from "react";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import ImageNotSupportedOutlinedIcon from "@mui/icons-material/ImageNotSupportedOutlined";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import { buildAssetUrl } from "../../utils/api";
import useStore from "../../store/useStore";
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
} from "../../store/slices/returnsSlice";

const REASON_KEYS = Object.keys(RETURN_REASON_CODES);

/**
 * ReturnRefundModal
 *
 * Props:
 *  - order    : the full order object from the store
 *  - onClose  : () => void
 *  - onSuccess: (returnData) => void
 */
const ReturnRefundModal = ({ order, onClose, onSuccess }) => {
  const createReturnRequest = useStore((s) => s.createReturnRequest);
  const returns_loading     = useStore((s) => s.returns_loading);
  const returns_error       = useStore((s) => s.returns_error);
  const clearReturnsError   = useStore((s) => s.clearReturnsError);

  const [returnType, setReturnType]           = useState("RETURN");
  const [selectedReasons, setSelectedReasons]   = useState([]);
  const [selectedItems, setSelectedItems]       = useState({});
  const [itemQuantities, setItemQuantities]     = useState({});
  const [itemRemarks, setItemRemarks]           = useState({});
  const [notes, setNotes]                       = useState("");
  const [images, setImages]                     = useState([]);
  const [previewUrls, setPreviewUrls]           = useState([]);
  const [submitted, setSubmitted]               = useState(false);
  const [localError, setLocalError]             = useState("");

  // ── Refund preference state ─────────────────────────────────────────────────
  const [refundPreference, setRefundPreference] = useState("WALLET");
  const [bankAccountNumber, setBankAccountNumber] = useState("");
  const [bankIfscCode, setBankIfscCode]         = useState("");
  const [bankAccountHolder, setBankAccountHolder] = useState("");
  const [bankName, setBankName]                 = useState("");
  const [upiId, setUpiId]                       = useState("");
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

  const fileInputRef = useRef(null);
  const backdropRef  = useRef(null);

  useEffect(() => {
    clearReturnsError();
    return () => clearReturnsError();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const handler = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onClose]);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  if (!order) return null;

  const orderId     = order.order_id ?? order.id;
  const orderNumber = order.order_number ?? ("#" + orderId);
  const items       = order.items ?? [];
  const estimatedRefund = items.reduce((sum, item) => {
    const itemId = item.order_item_id ?? item.id;
    const key = itemId == null ? "" : String(itemId);
    if (!selectedItems[key]) return sum;
    const unitPrice = parseFloat(item.price ?? item.unit_price ?? item.selling_price ?? 0) || 0;
    return sum + unitPrice * Number(itemQuantities[key] ?? 1);
  }, 0);

  const toggleReason = (code) => {
    setSelectedReasons((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setImages((prev) => [...prev, ...files]);
    const urls = files.map((f) => URL.createObjectURL(f));
    setPreviewUrls((prev) => [...prev, ...urls]);
  };

  const removeImage = (idx) => {
    URL.revokeObjectURL(previewUrls[idx]);
    setImages((prev) => prev.filter((_, i) => i !== idx));
    setPreviewUrls((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError("");
    if (selectedReasons.length === 0) {
      setLocalError("Please select at least one reason for return.");
      return;
    }
    const itemsPayload = items
      .filter((item) => {
        const itemId = item.order_item_id ?? item.id;
        return itemId != null && selectedItems[String(itemId)];
      })
      .map((item) => {
        const itemId = item.order_item_id ?? item.id;
        const key = String(itemId);
        return {
          order_item_id: itemId,
          quantity: Number(itemQuantities[key] ?? 1),
          remark: (itemRemarks[key] ?? "").trim(),
        };
      });
    if (itemsPayload.length === 0) {
      setLocalError("Select at least one product to return.");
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
        setLocalError(bankValidationIssue.message);
        return;
      }
    } else if (refundPreference === "UPI") {
      if (!upiId.trim()) { setLocalError("Please enter your UPI ID."); return; }
    }

    try {
      const returnData = await createReturnRequest({
        order_id:        orderId,
        items:           itemsPayload,
        return_type:     returnType,
        reason_codes:    selectedReasons,
        notes,
        images,
        refund_preference:    refundPreference,
        bank_account_number:  bankAccountNumber.trim() || undefined,
        bank_ifsc_code:       bankIfscCode.trim().toUpperCase() || undefined,
        bank_account_holder:  bankAccountHolder.trim() || undefined,
        bank_name:            bankName.trim() || undefined,
        upi_id:               upiId.trim() || undefined,
      });
      setSubmitted(true);
      if (onSuccess) onSuccess(returnData);
    } catch {
      // error lives in store returns_error
    }
  };

  // ── Success screen ──────────────────────────────────────────────────────
  if (submitted) {
    return (
      <div
        className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 backdrop-blur-sm px-4"
        onClick={onClose}
      >
        <div
          className="w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl text-center"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="mb-4 flex justify-center">
            <CheckCircleIcon style={{ fontSize: 64, color: "#16a34a" }} />
          </div>
          <h2 className="text-2xl font-extrabold text-gray-900 mb-2">Request Submitted!</h2>
          <p className="text-gray-500 text-sm mb-2">
            Your return request for{" "}
            <span className="font-bold text-gray-700">{orderNumber}</span> has been submitted.
          </p>
          <p className="text-gray-500 text-sm mb-6">
            Our team will review and process it within{" "}
            <span className="font-semibold text-primary-600">2–3 business days</span>.
          </p>
          <button
            onClick={onClose}
            className="w-full rounded-2xl bg-primary-600 py-3 font-bold text-white text-sm shadow-lg shadow-primary-600/25 transition-all hover:bg-primary-700 active:scale-95"
          >
            Done
          </button>
        </div>
      </div>
    );
  }

  // ── Main modal ──────────────────────────────────────────────────────────
  return (
    <div
      ref={backdropRef}
      className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm px-0 sm:px-4"
      onClick={(e) => { if (e.target === backdropRef.current) onClose(); }}
    >
      <div
        className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ── Header ── */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-100 bg-white px-6 py-4">
          <div>
            <h2 className="text-lg font-extrabold text-gray-900">Return &amp; Refund</h2>
            <p className="text-xs text-gray-400 font-medium mt-0.5">{orderNumber}</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-gray-500 transition-all hover:bg-gray-200 hover:text-gray-700 active:scale-95"
          >
            <CloseOutlinedIcon style={{ fontSize: 18 }} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-6">

          {/* ── Items being returned ── */}
          {items.length > 0 && (
            <section>
              <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-3">
                Select Products to Return
              </p>
              <p className="mb-3 text-xs text-gray-500">Choose one or more products, then set a quantity and optional remark for each.</p>
              <div className="space-y-2">
                {items.map((item, idx) => {
                  const orderItemId = item.order_item_id ?? item.id;
                  const itemId    = orderItemId ?? `unavailable-${idx}`;
                  const itemKey   = String(itemId);
                  const isSelected = Boolean(selectedItems[itemKey]);
                  const itemName  = item.name ?? item.product_name ?? item.product?.name ?? "Product";
                  const rawImg    = item.image ?? item.product_image ?? item.product?.image ?? item.thumbnail ?? null;
                  const itemImg   = buildAssetUrl(rawImg);
                  const itemQty   = Math.max(1, parseInt(item.quantity ?? item.qty ?? 1, 10) || 1);
                  const itemPrice = parseFloat(item.price ?? item.unit_price ?? item.selling_price ?? 0);

                  return (
                    <div key={itemId + "-" + idx}>
                    <div className={`flex items-center gap-3 rounded-2xl border p-3 ${isSelected ? "border-primary-200 bg-primary-50/50" : "border-gray-100 bg-gray-50"}`}>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        disabled={orderItemId == null}
                        onChange={() => setSelectedItems((prev) => ({ ...prev, [itemKey]: !prev[itemKey] }))}
                        aria-label={`Return ${itemName}`}
                        className="h-4 w-4 shrink-0 accent-primary-600 disabled:opacity-40"
                      />
                      {/* Product image */}
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-white border border-gray-100 overflow-hidden">
                        {itemImg ? (
                          <img
                            src={itemImg}
                            alt={itemName}
                            className="h-full w-full object-contain"
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                              if (e.currentTarget.nextSibling) {
                                e.currentTarget.nextSibling.style.display = "flex";
                              }
                            }}
                          />
                        ) : null}
                        <div
                          className="h-full w-full items-center justify-center text-gray-300"
                          style={{ display: itemImg ? "none" : "flex" }}
                        >
                          <ImageNotSupportedOutlinedIcon style={{ fontSize: 20 }} />
                        </div>
                      </div>

                      {/* Product details */}
                      <div className="flex-1 min-w-0">
                        <p className="line-clamp-1 font-semibold text-sm text-gray-900">{itemName}</p>
                        <p className="text-xs text-gray-400 mt-0.5">
                          Qty: {itemQty}
                          {getItemUnitLabel(item) ? ` · ${getItemUnitLabel(item)}` : ""}
                        </p>
                      </div>
                      <p className="shrink-0 font-bold text-sm text-gray-700">
                        &#8377;{(itemPrice * itemQty).toFixed(2)}
                      </p>
                    </div>
                    {isSelected && (
                      <div className="ml-7 mt-2 grid gap-2 sm:grid-cols-[140px_1fr]">
                        <label className="text-[11px] font-semibold text-gray-500">
                          Return quantity
                          <select
                            value={itemQuantities[itemKey] ?? 1}
                            onChange={(e) => setItemQuantities((prev) => ({ ...prev, [itemKey]: Number(e.target.value) }))}
                            className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs text-gray-700"
                          >
                            {Array.from({ length: itemQty }, (_, quantityIndex) => quantityIndex + 1).map((quantity) => (
                              <option key={quantity} value={quantity}>{quantity}</option>
                            ))}
                          </select>
                        </label>
                        <label className="text-[11px] font-semibold text-gray-500">
                          Product remark (optional)
                          <input
                            value={itemRemarks[itemKey] ?? ""}
                            onChange={(e) => setItemRemarks((prev) => ({ ...prev, [itemKey]: e.target.value }))}
                            maxLength={300}
                            placeholder="Describe the issue with this product"
                            className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs text-gray-700"
                          />
                        </label>
                      </div>
                    )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* ── Return Type ── */}
          <section>
            <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-3">Return Type</p>
            <div className="space-y-2">
              {RETURN_TYPE_OPTIONS.map((opt) => (
                <label
                  key={opt.value}
                  className={[
                    "flex cursor-pointer items-center gap-3 rounded-2xl border p-3.5 transition-all",
                    returnType === opt.value
                      ? "border-primary-400 bg-primary-50 shadow-sm"
                      : "border-gray-100 bg-gray-50 hover:border-gray-200",
                  ].join(" ")}
                >
                  <input
                    type="radio"
                    name="return_type"
                    value={opt.value}
                    checked={returnType === opt.value}
                    onChange={() => setReturnType(opt.value)}
                    className="accent-primary-600 h-4 w-4"
                  />
                  <span
                    className={[
                      "text-sm font-semibold",
                      returnType === opt.value ? "text-primary-700" : "text-gray-700",
                    ].join(" ")}
                  >
                    {opt.label}
                  </span>
                </label>
              ))}
            </div>
          </section>

          {/* ── Reason(s) for Return ── */}
          <section>
            <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-1">
              Reason(s) for Return
              <span className="ml-1 font-normal normal-case text-red-400">*</span>
            </p>
            <div className="mt-3 space-y-2">
              {REASON_KEYS.map((code) => (
                <label
                  key={code}
                  className={[
                    "flex cursor-pointer items-center gap-3 rounded-2xl border p-3.5 transition-all",
                    selectedReasons.includes(code)
                      ? "border-primary-400 bg-primary-50 shadow-sm"
                      : "border-gray-100 bg-gray-50 hover:border-gray-200",
                  ].join(" ")}
                >
                  <input
                    type="checkbox"
                    checked={selectedReasons.includes(code)}
                    onChange={() => toggleReason(code)}
                    className="accent-primary-600 h-4 w-4 rounded"
                  />
                  <span
                    className={[
                      "text-sm font-semibold",
                      selectedReasons.includes(code) ? "text-primary-700" : "text-gray-700",
                    ].join(" ")}
                  >
                    {RETURN_REASON_CODES[code]}
                  </span>
                </label>
              ))}
            </div>
          </section>

          {/* ── Additional Details ── */}
          <section>
            <label
              htmlFor="return-notes"
              className="text-[10px] font-bold uppercase tracking-widest text-gray-400"
            >
              Additional Details{" "}
              <span className="font-normal normal-case text-gray-400">(Optional)</span>
            </label>
            <textarea
              id="return-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="Describe the issue in more detail..."
              className="mt-2 w-full rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-700 placeholder-gray-400 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100 transition-all resize-none"
            />
          </section>

          {/* ── Refund Preference ── */}
          <section>
            <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-3">
              Refund Method <span className="ml-1 font-normal normal-case text-red-400">*</span>
            </p>
            <div className="space-y-2">
              {REFUND_PREFERENCE_OPTIONS.map((opt) => (
                <label
                  key={opt.value}
                  className={[
                    "flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 transition-all",
                    refundPreference === opt.value
                      ? "border-primary-400 bg-primary-50 shadow-sm"
                      : "border-gray-100 bg-gray-50 hover:border-gray-200",
                  ].join(" ")}
                >
                  <input
                    type="radio"
                    name="refund_preference"
                    value={opt.value}
                    checked={refundPreference === opt.value}
                    onChange={() => setRefundPreference(opt.value)}
                    className="accent-primary-600 h-4 w-4 mt-0.5"
                  />
                  <div>
                    <span
                      className={[
                        "text-sm font-semibold block",
                        refundPreference === opt.value ? "text-primary-700" : "text-gray-700",
                      ].join(" ")}
                    >
                      {opt.label}
                    </span>
                    <span className="text-[11px] text-gray-400">{opt.description}</span>
                  </div>
                </label>
              ))}
            </div>

            {/* Bank Transfer Fields */}
            {refundPreference === "BANK_TRANSFER" && (
              <div className="mt-3 space-y-2 rounded-2xl border border-gray-200 bg-gray-50 p-4">
                <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-2">Bank Account Details</p>
                <input
                  type="text"
                  placeholder="Account Number *"
                  value={bankAccountNumber}
                  onChange={(e) => setBankAccountNumber(e.target.value.replace(/\D/g, ""))}
                  maxLength={MAX_BANK_ACCOUNT_NUMBER_LENGTH}
                  inputMode="numeric"
                  pattern="[0-9]*"
                  aria-invalid={bankValidationIssue?.field === "bank_account_number"}
                  className={`w-full rounded-xl border bg-white px-3 py-2 text-xs text-gray-800 placeholder-gray-400 focus:outline-none ${
                    bankValidationIssue?.field === "bank_account_number"
                      ? "border-red-500 focus:border-red-500 focus:ring-1 focus:ring-red-500"
                      : "border-gray-200 focus:border-primary-400"
                  }`}
                />
                <input
                  type="text"
                  placeholder="IFSC Code *"
                  value={bankIfscCode}
                  onChange={(e) => setBankIfscCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
                  maxLength={MAX_BANK_IFSC_CODE_LENGTH}
                  aria-invalid={bankValidationIssue?.field === "bank_ifsc_code"}
                  className={`w-full rounded-xl border bg-white px-3 py-2 text-xs text-gray-800 placeholder-gray-400 focus:outline-none uppercase ${
                    bankValidationIssue?.field === "bank_ifsc_code"
                      ? "border-red-500 focus:border-red-500 focus:ring-1 focus:ring-red-500"
                      : "border-gray-200 focus:border-primary-400"
                  }`}
                />
                <input
                  type="text"
                  placeholder="Account Holder Name *"
                  value={bankAccountHolder}
                  onChange={(e) => setBankAccountHolder(e.target.value)}
                  maxLength={MAX_BANK_ACCOUNT_HOLDER_LENGTH}
                  aria-invalid={bankValidationIssue?.field === "bank_account_holder"}
                  className={`w-full rounded-xl border bg-white px-3 py-2 text-xs text-gray-800 placeholder-gray-400 focus:outline-none ${
                    bankValidationIssue?.field === "bank_account_holder"
                      ? "border-red-500 focus:border-red-500 focus:ring-1 focus:ring-red-500"
                      : "border-gray-200 focus:border-primary-400"
                  }`}
                />
                <input
                  type="text"
                  placeholder="Bank Name (optional)"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  maxLength={MAX_BANK_NAME_LENGTH}
                  aria-invalid={bankValidationIssue?.field === "bank_name"}
                  className={`w-full rounded-xl border bg-white px-3 py-2 text-xs text-gray-800 placeholder-gray-400 focus:outline-none ${
                    bankValidationIssue?.field === "bank_name"
                      ? "border-red-500 focus:border-red-500 focus:ring-1 focus:ring-red-500"
                      : "border-gray-200 focus:border-primary-400"
                  }`}
                />
              </div>
            )}

            {/* UPI Field */}
            {refundPreference === "UPI" && (
              <div className="mt-3 rounded-2xl border border-gray-200 bg-gray-50 p-4">
                <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-2">UPI Details</p>
                <input
                  type="text"
                  placeholder="UPI ID (e.g. name@bank) *"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-gray-800 placeholder-gray-400 focus:border-primary-400 focus:outline-none"
                />
              </div>
            )}
          </section>

          {/* ── Photo Upload ── */}
          <section>
            <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-3">
              Upload Photos{" "}
              <span className="font-normal normal-case text-gray-400">(Optional)</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {previewUrls.map((url, idx) => (
                <div key={idx} className="relative h-16 w-16">
                  <img
                    src={url}
                    alt={"proof-" + idx}
                    className="h-full w-full rounded-xl object-cover border border-gray-200"
                  />
                  <button
                    type="button"
                    onClick={() => removeImage(idx)}
                    aria-label="Remove image"
                    className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-white shadow"
                  >
                    <CloseOutlinedIcon style={{ fontSize: 11 }} />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => fileInputRef.current && fileInputRef.current.click()}
                className="flex h-16 w-16 items-center justify-center rounded-xl border-2 border-dashed border-gray-200 bg-gray-50 text-gray-400 transition-all hover:border-primary-300 hover:bg-primary-50 hover:text-primary-500"
              >
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
              </button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={handleFileChange}
            />
          </section>

          {/* ── Estimated Refund ── */}
          <div className="rounded-2xl border border-primary-100 bg-gradient-to-r from-primary-50 to-emerald-50 px-5 py-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-primary-500">
                  Estimated Refund
                </p>
                <p className="mt-0.5 text-xs text-gray-400">
                  {returnType === "REFUND"
                    ? "Refunded to original payment method"
                    : returnType === "REPLACEMENT"
                    ? "Replacement will be sent"
                    : "Added as store credit"}
                </p>
              </div>
              <p className="text-2xl font-extrabold text-primary-700">
                &#8377;{estimatedRefund.toFixed(2)}
              </p>
            </div>
          </div>

          {/* ── Error messages ── */}
          {(localError || returns_error) && (
            <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600 font-semibold">
              {localError || returns_error}
            </div>
          )}

          {/* ── Submit button ── */}
          <button
            type="submit"
            disabled={returns_loading}
            className="w-full rounded-2xl bg-primary-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-primary-600/25 transition-all hover:bg-primary-700 active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {returns_loading ? (
              <>
                <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                </svg>
                Submitting...
              </>
            ) : (
              "Submit Return Request"
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ReturnRefundModal;
