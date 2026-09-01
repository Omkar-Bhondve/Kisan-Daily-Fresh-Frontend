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

const EditSubscriptionModal = ({ subscription, loading, onSubmit, onClose }) => {
  const [form, setForm] = useState({
    quantity: Number(subscription.quantity || 1),
    quantity_unit: subscription.quantity_unit || "litre",
    frequency: subscription.frequency || "daily",
    plan_type: subscription.plan_type || "monthly",
    delivery_slot: subscription.delivery_slot || "06:00-08:00",
  });

  const update = (name, value) =>
    setForm((current) => ({ ...current, [name]: value }));

  const handleSubmit = (event) => {
    event.preventDefault();
    if (Number(form.quantity) <= 0) {
      toast.error("Quantity must be greater than zero");
      return;
    }
    onSubmit(form);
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
          <input
            type="number"
            min="0.1"
            step="0.1"
            value={form.quantity}
            onChange={(event) => update("quantity", event.target.value)}
            className={inputClass}
            required
          />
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
