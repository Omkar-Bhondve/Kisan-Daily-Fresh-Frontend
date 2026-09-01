import React, { useState } from "react";
import toast from "react-hot-toast";
import { FaSpinner } from "react-icons/fa";
import ModalShell from "./ModalShell";
import { Field, SelectField, inputClass } from "./FormFields";
import { PAUSE_REASONS, tomorrowIso } from "./subscriptionUtils";

const PauseModal = ({ subscription, loading, onSubmit, onClose }) => {
  const [form, setForm] = useState({
    pause_from: tomorrowIso(),
    pause_to: tomorrowIso(),
    reason: "temporary_pause",
    comments: "",
  });

  const update = (name, value) =>
    setForm((current) => ({ ...current, [name]: value }));

  const handleSubmit = (event) => {
    event.preventDefault();
    if (form.pause_to < form.pause_from) {
      toast.error("Pause end date must be after start date");
      return;
    }
    onSubmit(form);
  };

  return (
    <ModalShell
      title={`Pause ${subscription.product_name || "Subscription"}`}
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
            form="pause-subscription-form"
            disabled={loading}
            className="flex-1 rounded-xl bg-amber-500 py-3 text-sm font-extrabold text-white hover:bg-amber-600 disabled:opacity-60"
          >
            {loading ? (
              <FaSpinner className="mx-auto h-4 w-4 animate-spin" />
            ) : (
              "Pause"
            )}
          </button>
        </div>
      }
    >
      <form
        id="pause-subscription-form"
        onSubmit={handleSubmit}
        className="space-y-4"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Pause From">
            <input
              type="date"
              min={tomorrowIso()}
              value={form.pause_from}
              onChange={(event) => update("pause_from", event.target.value)}
              className={inputClass}
              required
            />
          </Field>
          <Field label="Pause To">
            <input
              type="date"
              min={form.pause_from || tomorrowIso()}
              value={form.pause_to}
              onChange={(event) => update("pause_to", event.target.value)}
              className={inputClass}
              required
            />
          </Field>
        </div>
        <Field label="Reason">
          <SelectField
            value={form.reason}
            onChange={(event) => update("reason", event.target.value)}
          >
            {PAUSE_REASONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </SelectField>
        </Field>
        <Field label="Comments">
          <textarea
            rows={3}
            maxLength={200}
            value={form.comments}
            onChange={(event) => update("comments", event.target.value)}
            className={inputClass}
            placeholder="Optional note"
          />
        </Field>
      </form>
    </ModalShell>
  );
};

export default PauseModal;
