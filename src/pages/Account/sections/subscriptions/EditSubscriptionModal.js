import React, { useState } from "react";
import toast from "react-hot-toast";
import { FaSpinner } from "react-icons/fa";
import ModalShell from "./ModalShell";
import { Field, SelectField, inputClass } from "./FormFields";
import {
  DEFAULT_FREQUENCIES,
  PLAN_TYPES,
  DEFAULT_DELIVERY_SLOTS,
} from "./subscriptionUtils";

const EditSubscriptionModal = ({ subscription, loading, onSubmit, onSendOtp, onClose }) => {
  const [form, setForm] = useState({
    quantity: Math.max(1, Math.round(Number(subscription.quantity || 1))),
    quantity_unit: subscription.quantity_unit || "litre",
    frequency: subscription.frequency || "daily",
    plan_type: subscription.plan_type || "monthly",
    delivery_slot: subscription.delivery_slot || "06:00-08:00",
    otp: "",
  });
  const [otpRequested, setOtpRequested] = useState(false);
  const [otpSending, setOtpSending] = useState(false);

  const update = (name, value) =>
    setForm((current) => ({ ...current, [name]: value }));

  const handleSubmit = (event) => {
    event.preventDefault();
    if (Number(form.quantity) <= 0) {
      toast.error("Quantity must be greater than zero");
      return;
    }
    if (!otpRequested || !form.otp.trim()) {
      toast.error("Request and enter the verification OTP first");
      return;
    }
    const sanitizedForm = {
      ...form,
      quantity: Math.max(1, Math.round(Number(form.quantity || 1))),
    };
    onSubmit(sanitizedForm);
  };

  const handleSendOtp = async () => {
    setOtpSending(true);
    setOtpRequested(false);
    setForm((current) => ({ ...current, otp: "" }));
    try {
      await onSendOtp(subscription.subscription_id);
      setOtpRequested(true);
    } catch {
      // The caller displays the API error.
    } finally {
      setOtpSending(false);
    }
  };

  return (
    <ModalShell
      title="Change Quantity / Plan"
      onClose={onClose}
      footer={
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-gray-200 py-3 text-sm font-bold text-gray-600 hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="edit-subscription-form"
            disabled={loading}
            className="flex-1 rounded-xl bg-primary-600 py-3 text-sm font-extrabold text-white hover:bg-primary-700 disabled:opacity-60"
          >
            {loading ? (
              <FaSpinner className="mx-auto h-4 w-4 animate-spin" />
            ) : (
              "Save Changes"
            )}
          </button>
        </div>
      }
    >
      <form
        id="edit-subscription-form"
        onSubmit={handleSubmit}
        className="grid grid-cols-1 gap-4 sm:grid-cols-2"
      >
        <Field label="Quantity">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => update("quantity", Math.max(1, Number(form.quantity || 1) - 1))}
              disabled={Number(form.quantity) <= 1}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white text-base font-bold text-gray-700 transition hover:bg-gray-100 disabled:opacity-40"
            >
              −
            </button>
            <input
              type="number"
              min="1"
              step="1"
              value={form.quantity}
              onChange={(event) => {
                const val = event.target.value;
                if (val === "") {
                  update("quantity", "");
                  return;
                }
                const parsed = parseInt(val, 10);
                update("quantity", isNaN(parsed) ? 1 : Math.max(1, parsed));
              }}
              onBlur={() => {
                if (!form.quantity || Number(form.quantity) < 1) {
                  update("quantity", 1);
                }
              }}
              className={`${inputClass} text-center font-bold`}
              required
            />
            <button
              type="button"
              onClick={() => update("quantity", Number(form.quantity || 1) + 1)}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white text-base font-bold text-gray-700 transition hover:bg-gray-100"
            >
              +
            </button>
          </div>
        </Field>
        <Field label="Unit">
          <SelectField
            value={form.quantity_unit}
            onChange={(event) => update("quantity_unit", event.target.value)}
          >
            <option value="litre">Litre</option>
            <option value="ml">ml</option>
            <option value="kg">kg</option>
          </SelectField>
        </Field>
        <Field label="Frequency">
          <SelectField
            value={form.frequency}
            onChange={(event) => update("frequency", event.target.value)}
          >
            {DEFAULT_FREQUENCIES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </SelectField>
        </Field>
        <div className="sm:col-span-2">
          <div className="mb-2 flex items-center justify-between gap-3">
            <span className="text-xs font-bold uppercase tracking-wide text-gray-500">Verification OTP</span>
            <button
              type="button"
              onClick={handleSendOtp}
              disabled={loading || otpSending}
              className="text-xs font-extrabold text-primary-700 hover:text-primary-800 disabled:opacity-50"
            >
              {otpSending ? "Sending…" : otpRequested ? "Resend OTP" : "Send OTP"}
            </button>
          </div>
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={8}
            value={form.otp}
            onChange={(event) => update("otp", event.target.value.replace(/\D/g, ""))}
            className={inputClass}
            placeholder="Enter the OTP sent to your registered mobile"
            required
          />
          <p className="mt-1.5 text-[11px] text-gray-400">We’ll verify this code before applying your subscription changes.</p>
        </div>
        <Field label="Plan Type">
          <SelectField
            value={form.plan_type}
            onChange={(event) => update("plan_type", event.target.value)}
          >
            {PLAN_TYPES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </SelectField>
        </Field>
        <div className="sm:col-span-2">
          <Field label="Delivery Slot">
            <SelectField
              value={form.delivery_slot}
              onChange={(event) => update("delivery_slot", event.target.value)}
            >
              {DEFAULT_DELIVERY_SLOTS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </SelectField>
          </Field>
        </div>
      </form>
    </ModalShell>
  );
};

export default EditSubscriptionModal;
