import React from 'react';
import { FaCheckCircle, FaLock, FaUndo, FaTruck, FaBolt, FaCalendarAlt } from 'react-icons/fa';
import { formatCurrency } from '../../utils/cartTotals';

const TRUST_BADGES = [
  { Icon: FaLock,        label: '100% Secure Payments' },
  { Icon: FaUndo,        label: 'Easy Returns & Refunds' },
  { Icon: FaCheckCircle, label: 'Fresh Quality Guaranteed' },
];

const DELIVERY_ICONS = {
  STANDARD:  FaTruck,
  EXPRESS:   FaBolt,
  SCHEDULED: FaCalendarAlt,
};

const getItemKey = (item) =>
  `${item.product_id}-${item.product_variant_id ?? 'base'}-${item.variant_id ?? 'base'}`;

// Best line total: server item_total → discount_price × qty → price × qty
const lineTotal = (item) => {
  if (item.item_total && parseFloat(item.item_total) > 0) return parseFloat(item.item_total);
  const price = parseFloat(item.discount_price ?? item.price ?? 0);
  return price * parseInt(item.quantity || 1, 10);
};

// MRP line total (original_price × qty)
const lineMrp = (item) => {
  const mrp = parseFloat(item.originalPrice ?? item.original_price ?? 0);
  const qty = parseInt(item.quantity || 1, 10);
  return mrp > 0 ? mrp * qty : lineTotal(item);
};

const Row = ({ label, value, className = '', valueClass = '' }) => (
  <div className={`flex items-center justify-between text-sm ${className}`}>
    <span className="text-gray-500">{label}</span>
    <span className={`font-semibold ${valueClass || 'text-gray-800'}`}>{value}</span>
  </div>
);

// Props:
//   selectedDelivery  — the fee number the user picked, or null (owned by CheckoutPage)
//   onDeliveryChange  — callback(fee: number) when user clicks a delivery option
const OrderSummary = ({ cart, cartMeta = {}, selectedDelivery = null, onDeliveryChange }) => {
  const {
    subtotal               = 0,
    tax_amount             = 0,
    delivery_fee           = 0,
    delivery_options       = [],
    total_items            = 0,
    total_quantity         = 0,
    discount_amount        = 0,
    applied_coupon         = null,
    free_delivery_min_amount        = 0,
    amount_needed_for_free_delivery = 0,
    applied_pincode        = null,
  } = cartMeta;

  // Compute totals from cart items for MRP and Selling Price rows
  const totalMrp          = (cart || []).reduce((s, item) => s + lineMrp(item), 0);
  const totalSellingPrice = (cart || []).reduce((s, item) => s + lineTotal(item), 0);
  const displaySellingPrice = totalSellingPrice > 0 ? totalSellingPrice : parseFloat(subtotal || 0);
  const displayMrp = totalMrp > 0 ? totalMrp : displaySellingPrice;
  const itemDiscount      = displayMrp > displaySellingPrice ? displayMrp - displaySellingPrice : 0;

  // Coupon discount (from applied coupon or cart-level discount_amount minus item discount)
  const couponDiscount    = applied_coupon
    ? parseFloat(applied_coupon.discount_amount ?? discount_amount ?? 0)
    : Math.max(0, parseFloat(discount_amount) - itemDiscount);

  // Active delivery fee: user-selected > server default
  const activeFee = selectedDelivery != null ? selectedDelivery : parseFloat(delivery_fee);
  // Always compute from parts so it stays accurate when delivery option changes
  const displayTotal = parseFloat(subtotal) + parseFloat(tax_amount) + activeFee;

  const freeDeliveryProgress = free_delivery_min_amount > 0
    ? Math.min(100, Math.round(((free_delivery_min_amount - amount_needed_for_free_delivery) / free_delivery_min_amount) * 100))
    : 100;

  return (
    <div className="sticky top-6 rounded-3xl border border-gray-100 bg-white p-6 shadow-xl shadow-black/5">
      <h2 className="mb-1 text-lg font-extrabold text-gray-900">Order Summary</h2>

      {/* Item / quantity summary */}
      {(total_items > 0 || total_quantity > 0) && (
        <p className="mb-4 text-xs text-gray-400">
          {total_items > 0 && <span>{total_items} {total_items === 1 ? 'product' : 'products'}</span>}
          {total_items > 0 && total_quantity > 0 && <span className="mx-1">·</span>}
          {total_quantity > 0 && <span>{total_quantity} {total_quantity === 1 ? 'item' : 'items'} total</span>}
          {applied_pincode && <span className="ml-2 rounded-full bg-primary-50 px-2 py-0.5 text-[10px] font-bold text-primary-600">📍 {applied_pincode}</span>}
        </p>
      )}

      {/* Cart item list */}
      <div className="mb-5 max-h-52 space-y-3 overflow-y-auto pr-1">
        {cart.length === 0 ? (
          <p className="text-xs text-gray-400 italic">No items</p>
        ) : (
          cart.map((item) => (
            <div key={getItemKey(item)} className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gray-50">
                {item.image ? (
                  <img src={item.image} alt={item.name} className="h-full w-full object-contain" />
                ) : (
                  <span className="text-[10px] text-gray-400">img</span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                {/* Name gets full width — no truncation, wraps freely */}
                <p className="text-xs font-semibold text-gray-800 leading-snug break-words">{item.name}</p>
                <div className="mt-0.5 flex items-center justify-between gap-2">
                  <p className="text-[11px] text-gray-400">
                    x{item.quantity}
                    {(() => {
                      if (typeof item.variant === 'string' && item.variant.trim()) return ` · ${item.variant.trim()}`;
                      const vn = item.variant_name ?? '';
                      const un = item.unit_name ?? item.variant_unit ?? '';
                      const label = `${vn} ${un}`.trim();
                      return label ? ` · ${label}` : '';
                    })()}
                  </p>
                  <p className="shrink-0 text-xs font-bold text-gray-800">
                    {formatCurrency(lineTotal(item))}
                  </p>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Delivery Options */}
      {delivery_options.length > 0 && (
        <div className="mb-5">
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-400">Delivery Options</p>
          <div className="space-y-2">
            {delivery_options.map((opt) => {
              const Icon = DELIVERY_ICONS[opt.type] ?? FaTruck;
              const isSelected = selectedDelivery === opt.fee || (selectedDelivery === null && opt.fee === delivery_fee);
              return (
                <button
                  key={opt.type}
                  type="button"
                  onClick={() => onDeliveryChange && onDeliveryChange(opt.fee)}
                  className={[
                    'flex w-full items-center gap-3 rounded-2xl border-2 px-3 py-2.5 text-left transition-all duration-200',
                    isSelected
                      ? 'border-primary-500 bg-primary-50'
                      : 'border-gray-100 bg-gray-50 hover:border-primary-200',
                  ].join(' ')}
                >
                  <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${isSelected ? 'bg-primary-100 text-primary-600' : 'bg-white text-gray-400'}`}>
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="flex-1 text-xs font-semibold text-gray-700 capitalize">
                    {opt.type.charAt(0) + opt.type.slice(1).toLowerCase()} Delivery
                  </span>
                  <span className={`text-xs font-extrabold ${opt.fee === 0 ? 'text-green-600' : 'text-gray-800'}`}>
                    {opt.fee === 0 ? 'FREE' : formatCurrency(opt.fee)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Free delivery progress */}
      {free_delivery_min_amount > 0 && (
        <div className="mb-5 rounded-2xl bg-green-50 px-3 py-2.5">
          {amount_needed_for_free_delivery > 0 ? (
            <p className="mb-1.5 text-[11px] font-semibold text-green-700">
              Add <span className="font-extrabold">{formatCurrency(amount_needed_for_free_delivery)}</span> more for FREE delivery
            </p>
          ) : (
            <p className="mb-1.5 text-[11px] font-extrabold text-green-700">🎉 You qualify for FREE delivery!</p>
          )}
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-green-200">
            <div
              className="h-full rounded-full bg-green-500 transition-all duration-500"
              style={{ width: `${freeDeliveryProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* Price Breakdown */}
      <div className="space-y-2.5 border-t border-gray-100 pt-4">
        {/* MRP row */}
        <Row
          label="MRP"
          value={
            itemDiscount > 0 ? (
              <span className="line-through text-gray-400">{formatCurrency(displayMrp)}</span>
            ) : (
              formatCurrency(displayMrp)
            )
          }
        />

        {/* Selling Price row */}
        <Row label="Selling Price" value={formatCurrency(displaySellingPrice)} />

        {/* Discount Amount row */}
        <Row
          label="Discount Amount"
          value={itemDiscount > 0 ? `-${formatCurrency(itemDiscount)}` : formatCurrency(0)}
          valueClass={itemDiscount > 0 ? "text-emerald-600" : "text-gray-800"}
        />

        {couponDiscount > 0 && (
          <Row
            label={`Coupon${applied_coupon?.code ? ` (${applied_coupon.code})` : ''}`}
            value={`-${formatCurrency(couponDiscount)}`}
            valueClass="text-emerald-600"
          />
        )}

        {tax_amount > 0 && (
          <Row label="Tax / GST" value={formatCurrency(tax_amount)} />
        )}

        <Row
          label="Delivery"
          value={activeFee === 0 ? 'FREE' : formatCurrency(activeFee)}
          valueClass={activeFee === 0 ? 'text-green-600' : 'text-gray-800'}
        />

        <div className="flex items-center justify-between border-t border-gray-100 pt-3 text-base font-extrabold text-gray-900">
          <span>Total</span>
          <span className="text-primary-600">{formatCurrency(displayTotal)}</span>
        </div>

        {(itemDiscount > 0 || couponDiscount > 0) && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-100 px-3 py-2 text-xs font-bold text-emerald-700 text-center">
            🎉 You save {formatCurrency(itemDiscount + couponDiscount)} on this order!
          </div>
        )}
      </div>

      {/* Trust badges */}
      <div className="mt-5 space-y-2 border-t border-gray-100 pt-4">
        {TRUST_BADGES.map(({ Icon, label }) => (
          <div key={label} className="flex items-center gap-2 text-xs font-medium text-gray-500">
            <Icon className="h-3.5 w-3.5 shrink-0 text-primary-600" aria-hidden="true" />
            <span>{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default OrderSummary;
