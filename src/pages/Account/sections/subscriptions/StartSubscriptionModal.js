import React, { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import { FaSpinner } from "react-icons/fa";
import ModalShell from "./ModalShell";
import { Field, SelectField, inputClass } from "./FormFields";
import {
  PLAN_TYPES,
  todayIso,
  price,
  labelFrom,
  getAddressId,
} from "./subscriptionUtils";

const StartSubscriptionModal = ({
  products,
  addresses,
  frequencies,
  deliverySlots,
  paymentMethods,
  initialProductId,
  initialVariantId,
  loading,
  onSubmit,
  onClose,
}) => {
  const [form, setForm] = useState({
    product_id: initialProductId || "",
    product_variant_id: initialVariantId || "",
    address_id: "",
    quantity: 1,
    quantity_unit: "litre",
    frequency: "daily",
    plan_type: "monthly",
    delivery_slot: "06:00-08:00",
    payment_method: "monthly_billing",
    start_date: todayIso(),
  });

  const selectedProduct = useMemo(
    () =>
      products.find(
        (product) => String(product.product_id) === String(form.product_id),
      ),
    [products, form.product_id],
  );

  const selectedVariant = useMemo(
    () =>
      selectedProduct?.variants?.find(
        (variant) =>
          String(variant.product_variant_id) ===
          String(form.product_variant_id),
      ),
    [selectedProduct, form.product_variant_id],
  );

  useEffect(() => {
    const selectedProductExists = products.some(
      (product) => String(product.product_id) === String(form.product_id),
    );
    if (products.length > 0 && (!form.product_id || !selectedProductExists)) {
      setForm((current) => ({
        ...current,
        product_id: products[0].product_id,
      }));
    }
  }, [products, form.product_id]);

  useEffect(() => {
    if (!selectedProduct?.variants?.length) return;
    const hasVariant = selectedProduct.variants.some(
      (variant) =>
        String(variant.product_variant_id) ===
        String(form.product_variant_id),
    );
    if (!hasVariant) {
      setForm((current) => ({
        ...current,
        product_variant_id: selectedProduct.variants[0].product_variant_id,
      }));
    }
  }, [selectedProduct, form.product_variant_id]);

  useEffect(() => {
    if (!form.address_id && addresses.length > 0) {
      const defaultAddress =
        addresses.find((address) => address.is_default) || addresses[0];
      setForm((current) => ({
        ...current,
        address_id: getAddressId(defaultAddress),
      }));
    }
  }, [addresses, form.address_id]);

  // Whenever the selected variant changes, reset quantity to 1 and sync the unit
  useEffect(() => {
    if (!selectedVariant) return;
    setForm((current) => ({
      ...current,
      quantity: 1,
      quantity_unit: selectedVariant.unit_name || current.quantity_unit,
    }));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedVariant?.product_variant_id]);

  const update = (name, value) =>
    setForm((current) => ({ ...current, [name]: value }));

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!selectedProduct || !selectedVariant) {
      toast.error("Select a subscription product and size");
      return;
    }
    if (!form.address_id) {
      toast.error("Add a delivery address first");
      return;
    }
    if (Number(form.quantity) <= 0) {
      toast.error("Quantity must be greater than zero");
      return;
    }
    onSubmit(form);
  };

  const unitLabel = selectedVariant?.unit_name || "unit";

  return (
    <ModalShell
      title="Start Milk Subscription"
      onClose={onClose}
      footer={
        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-bold text-gray-600 transition hover:bg-gray-50 sm:flex-1"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="start-subscription-form"
            disabled={loading}
            className="rounded-xl bg-primary-600 px-5 py-3 text-sm font-extrabold text-white shadow-md shadow-primary-600/20 transition hover:bg-primary-700 disabled:opacity-60 sm:flex-1"
          >
            {loading ? (
              <FaSpinner className="mx-auto h-4 w-4 animate-spin" />
            ) : (
              "Activate Subscription"
            )}
          </button>
        </div>
      }
    >
      <form id="start-subscription-form" onSubmit={handleSubmit}>
        <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="space-y-5">
            <Field label={`Product (${products.length})`}>
              <div className="max-h-72 overflow-y-auto space-y-2 pr-0.5">
                {products.map((product) => {
                  const selected =
                    String(product.product_id) === String(form.product_id);
                  return (
                    <button
                      key={product.product_id}
                      type="button"
                      onClick={() => update("product_id", product.product_id)}
                      className={`flex w-full min-h-[88px] gap-3 rounded-2xl border p-3 text-left transition ${
                        selected
                          ? "border-primary-500 bg-primary-50 shadow-md shadow-primary-100"
                          : "border-gray-200 bg-white hover:border-primary-300"
                      }`}
                    >
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gray-50">
                        {product.image ? (
                          <img
                            src={product.image}
                            alt={product.name}
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <Inventory2OutlinedIcon className="text-gray-300" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 text-sm font-extrabold text-gray-900">
                          {product.name}
                        </p>
                        {product.category_name && (
                          <p className="mt-0.5 text-xs font-semibold text-gray-400">
                            {product.category_name}
                          </p>
                        )}
                        {product.variants?.length > 0 && (
                          <p className="mt-1 text-xs font-semibold text-primary-500">
                            {product.variants.length} size{product.variants.length > 1 ? "s" : ""} available
                          </p>
                        )}
                      </div>
                      {selected && (
                        <span className="shrink-0 self-center text-lg font-extrabold text-primary-600">✓</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </Field>

            <Field label="Size / Variant">
              <div className="flex flex-wrap gap-2">
                {(selectedProduct?.variants || []).map((variant) => {
                  const selected =
                    String(variant.product_variant_id) ===
                    String(form.product_variant_id);
                  return (
                    <button
                      key={variant.product_variant_id}
                      type="button"
                      onClick={() => {
                        update("product_variant_id", variant.product_variant_id);
                        update("quantity_unit", variant.unit_name || "litre");
                      }}
                      className={`rounded-xl border px-4 py-3 text-left transition ${
                        selected
                          ? "border-primary-500 bg-primary-50 text-primary-700"
                          : "border-gray-200 bg-white text-gray-700 hover:border-primary-300"
                      }`}
                    >
                      <p className="text-sm font-extrabold">
                        {variant.variant_name}
                        {variant.unit_name ? ` ${variant.unit_name}` : ""}
                      </p>
                      <p className="mt-0.5 text-xs font-bold">
                        {price(variant.discount_price)}
                        {Number(variant.original_price) >
                          Number(variant.discount_price) && (
                          <span className="ml-2 text-gray-400 line-through">
                            {price(variant.original_price)}
                          </span>
                        )}
                      </p>
                    </button>
                  );
                })}
              </div>
            </Field>

            {selectedVariant && (() => {
              const days = form.plan_type === "weekly" ? 7 : 30;
              const estDeliveries =
                form.frequency === "daily"
                  ? days
                  : form.frequency === "alternate_day"
                  ? Math.round(days / 2)
                  : form.frequency === "weekly"
                  ? Math.max(1, Math.floor(days / 7))
                  : days;
              const unitPrice = Number(selectedVariant.discount_price || 0);
              const qty = Number(form.quantity || 1);
              const estTotal = unitPrice * qty * estDeliveries;

              // Build a meaningful label for the variant size (e.g. "500 ml" or "1 kg")
              const variantSizeLabel = [
                selectedVariant.variant_name,
                selectedVariant.unit_name,
              ]
                .filter(Boolean)
                .join(" ") || unitLabel;

              // Qty per delivery display: "2 × 500 ml" or just "500 ml" when qty=1
              const qtyPerDeliveryLabel =
                qty > 1
                  ? `${qty} × ${variantSizeLabel}`
                  : variantSizeLabel;

              return (
                <div className="rounded-2xl border border-primary-100 bg-gradient-to-br from-primary-50 to-blue-50 p-4">
                  <p className="mb-2.5 text-xs font-bold uppercase tracking-wide text-primary-700">
                    Estimated Plan Cost
                  </p>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between text-gray-600">
                      <span>Unit price</span>
                      <span className="font-bold text-gray-800">
                        {price(selectedVariant.discount_price)} / {variantSizeLabel}
                      </span>
                    </div>
                    <div className="flex justify-between text-gray-600">
                      <span>Qty per delivery</span>
                      <span className="font-bold text-gray-800">
                        {qtyPerDeliveryLabel}
                      </span>
                    </div>
                    <div className="flex justify-between text-gray-600">
                      <span>
                        Est. deliveries ({labelFrom(PLAN_TYPES, form.plan_type)})
                      </span>
                      <span className="font-bold text-gray-800">
                        ~{estDeliveries}
                      </span>
                    </div>
                    <div className="mt-1 flex justify-between border-t border-primary-200/70 pt-2">
                      <span className="font-bold text-gray-800">Est. Plan Total</span>
                      <span className="font-extrabold text-primary-700">
                        {price(estTotal)}
                      </span>
                    </div>
                  </div>
                  <p className="mt-2 text-[10px] text-gray-400">
                    * Estimate only. Actual amount billed based on deliveries made.
                  </p>
                </div>
              );
            })()}
          </div>

          <div className="space-y-4">
            <Field label="Delivery Address">
              {addresses.length === 0 ? (
                <div className="rounded-xl border border-dashed border-gray-200 py-5 text-center text-xs font-semibold text-gray-400">
                  No saved addresses. Add one from My Addresses.
                </div>
              ) : (
                <div className="max-h-48 space-y-2 overflow-y-auto pr-0.5">
                  {addresses.map((address) => {
                    const addrId = getAddressId(address);
                    const isSelected =
                      String(form.address_id) === String(addrId);
                    return (
                      <button
                        key={addrId}
                        type="button"
                        onClick={() => update("address_id", addrId)}
                        className={`w-full rounded-xl border p-3 text-left transition ${
                          isSelected
                            ? "border-primary-500 bg-primary-50 shadow-sm"
                            : "border-gray-200 bg-white hover:border-primary-300"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-gray-800">
                              {address.address_type || "Home"}
                              {address.is_default && (
                                <span className="ml-1.5 text-[10px] font-bold text-primary-500">
                                  ★ Default
                                </span>
                              )}
                            </p>
                            <p className="mt-0.5 line-clamp-2 text-xs text-gray-500">
                              {[address.address, address.city, address.pincode]
                                .filter(Boolean)
                                .join(", ")}
                            </p>
                          </div>
                          {isSelected && (
                            <span className="shrink-0 text-sm font-extrabold text-primary-600">
                              ✓
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </Field>

            <Field label="Quantity">
              <input
                type="number"
                min="0.5"
                step="0.5"
                value={form.quantity}
                onChange={(event) => update("quantity", event.target.value)}
                className={inputClass}
                required
              />
            </Field>

            <Field label="Frequency">
              <SelectField
                value={form.frequency}
                onChange={(event) => update("frequency", event.target.value)}
              >
                {frequencies.map((option) => (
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
                    {option.label} ({option.value === "weekly" ? "7 days" : "30 days"})
                  </option>
                ))}
              </SelectField>
            </Field>

            <Field label="Delivery Slot">
              <SelectField
                value={form.delivery_slot}
                onChange={(event) => update("delivery_slot", event.target.value)}
              >
                {deliverySlots.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </SelectField>
            </Field>

            {/* Payment Method + contextual info banner */}
            <div>
              <Field label="Payment Method">
                <SelectField
                  value={form.payment_method}
                  onChange={(event) =>
                    update("payment_method", event.target.value)
                  }
                >
                  {paymentMethods.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </SelectField>
              </Field>
              {form.payment_method === "monthly_billing" && (
                <div className="mt-2 rounded-xl border border-blue-100 bg-blue-50 px-3 py-2.5 text-xs font-semibold text-blue-800">
                  <span className="font-extrabold">Monthly Billing: </span>
                  You'll receive a consolidated bill at the end of each delivery
                  month. Pay via UPI, card, or cash.
                </div>
              )}
              {form.payment_method === "wallet" && (
                <div className="mt-2 rounded-xl border border-violet-100 bg-violet-50 px-3 py-2.5 text-xs font-semibold text-violet-800">
                  <span className="font-extrabold">Wallet: </span>
                  Amount is deducted from your KisanFresh Wallet before each
                  delivery. Please ensure sufficient wallet balance to avoid
                  missed deliveries.
                </div>
              )}
              {form.payment_method === "upi_autopay" && (
                <div className="mt-2 rounded-xl border border-emerald-100 bg-emerald-50 px-3 py-2.5 text-xs font-semibold text-emerald-800">
                  <span className="font-extrabold">UPI AutoPay: </span>
                  After activation, you'll receive a UPI mandate request in your
                  UPI app. Approve it to enable automatic daily deductions — no
                  manual payment needed each day.
                </div>
              )}
            </div>

            {/* Start Date — minimum = today */}
            <Field label="Start Date">
              <input
                type="date"
                min={todayIso()}
                value={form.start_date}
                onChange={(event) => update("start_date", event.target.value)}
                className={inputClass}
              />
            </Field>
          </div>
        </div>
      </form>
    </ModalShell>
  );
};

export default StartSubscriptionModal;
