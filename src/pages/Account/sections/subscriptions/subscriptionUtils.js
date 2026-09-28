export const STATUS_TABS = [
  { value: "", label: "All" },
  { value: "active", label: "Active" },
  { value: "pending_mandate", label: "Pending Mandate" },
  { value: "paused", label: "Paused" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

// Fallback static lists used before /config loads or if it fails
export const DEFAULT_FREQUENCIES = [
  { value: "daily", label: "Daily" },
  { value: "alternate_day", label: "Alternate Day" },
  { value: "weekly", label: "Weekly" },
];

export const PLAN_TYPES = [
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
];

export const DEFAULT_DELIVERY_SLOTS = [
  { value: "06:00-08:00", label: "6 AM - 8 AM" },
  { value: "08:00-10:00", label: "8 AM - 10 AM" },
];

export const DEFAULT_PAYMENT_METHODS = [
  { value: "monthly_billing", label: "Monthly Billing" },
  { value: "wallet", label: "Wallet" },
  { value: "upi_autopay", label: "UPI Autopay" },
];

export const PAUSE_REASONS = [
  { value: "out_of_station", label: "Out of Station" },
  { value: "vacation", label: "Vacation" },
  { value: "temporary_pause", label: "Temporary Pause" },
  { value: "financial_reason", label: "Financial Reason" },
  { value: "other", label: "Other" },
];

export const mapFrequencies = (freqs) =>
  freqs.length
    ? freqs.map((f) => ({ value: f.freq_key, label: f.label }))
    : DEFAULT_FREQUENCIES;

export const mapDeliverySlots = (slots) =>
  slots.length
    ? slots.map((s) => ({ value: s.slot_key, label: s.label }))
    : DEFAULT_DELIVERY_SLOTS;

export const mapPaymentMethods = (methods) =>
  methods.length
    ? methods.map((m) => ({ value: m.pm_key, label: m.label }))
    : DEFAULT_PAYMENT_METHODS;

export const formatDate = (value) => {
  if (!value) return "Not set";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export const todayIso = () => new Date().toISOString().slice(0, 10);

export const tomorrowIso = () => {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return date.toISOString().slice(0, 10);
};

export const price = (value) => `Rs ${Number(value || 0).toFixed(2)}`;

export const labelFrom = (options, value) =>
  options.find((option) => option.value === value)?.label || value || "Not set";

export const getAddressId = (address) =>
  address?.address_id ?? address?.id ?? address?.customer_address_id;

export const formatVariantSize = (item = {}) => {
  const vName = String(
    item.variant_name ||
    item.product_variant?.variant_name ||
    item.variant?.variant_name ||
    item.size ||
    ""
  ).trim();

  const uName = String(
    item.unit_name ||
    item.product_variant?.unit_name ||
    item.variant?.unit_name ||
    item.quantity_unit ||
    ""
  ).trim();

  if (!vName && !uName) return "";
  if (!uName) return vName;
  if (!vName) return uName;

  if (vName.toLowerCase().includes(uName.toLowerCase())) {
    return vName;
  }
  return `${vName} ${uName}`;
};

export const formatCleanQty = (qty) => {
  const num = Number.parseFloat(qty);
  return Number.isFinite(num) ? num : (qty || 1);
};
