import React from 'react';
import { buildAssetUrl } from '../../utils/api';
import { ORDER_STATUSES } from './trackOrderConstants';
import { fetchAndDownloadInvoice } from '../../utils/invoiceGenerator';
import toast from 'react-hot-toast';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import ImageNotSupportedOutlinedIcon from '@mui/icons-material/ImageNotSupportedOutlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import PaymentOutlinedIcon from '@mui/icons-material/PaymentOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';

const STATUS_COLORS = {
  PENDING:    'bg-emerald-100 text-emerald-700',
  CONFIRMED:  'bg-blue-100 text-blue-700',
  PROCESSING: 'bg-purple-100 text-purple-700',
  SHIPPED:    'bg-cyan-100 text-cyan-700',
  DELIVERED:  'bg-green-100 text-green-700',
  CANCELLED:  'bg-red-100 text-red-700',
  // Lowercase aliases
  pending:    'bg-emerald-100 text-emerald-700',
  confirmed:  'bg-blue-100 text-blue-700',
  processing: 'bg-purple-100 text-purple-700',
  shipped:    'bg-cyan-100 text-cyan-700',
  delivered:  'bg-green-100 text-green-700',
  cancelled:  'bg-red-100 text-red-700',
};

const PAYMENT_STATUS_COLORS = {
  PAID:    'text-green-600 bg-green-50 border-green-200',
  UNPAID:  'text-amber-600 bg-amber-50 border-amber-200',
  FAILED:  'text-red-600 bg-red-50 border-red-200',
  REFUNDED:'text-blue-600 bg-blue-50 border-blue-200',
};

const InfoRow = ({ label, value }) =>
  value ? (
    <div className="flex items-start justify-between gap-3 py-1.5">
      <p className="text-xs font-semibold text-gray-400 shrink-0">{label}</p>
      <p className="text-xs font-bold text-gray-700 text-right">{value}</p>
    </div>
  ) : null;

const OrderDetailCard = ({ order, onCancel }) => {
  const handleDownloadInvoice = async () => {
    const orderId = order?.order_id ?? order?.id;
    if (!orderId) { toast.error('Order ID not available for invoice'); return; }
    await fetchAndDownloadInvoice(orderId);
  };
  const statusLabel = ORDER_STATUSES[order.status]?.label ?? order.status;
  const statusColor = STATUS_COLORS[order.status] ?? 'bg-gray-100 text-gray-700';
  const canCancel   = !['DELIVERED', 'CANCELLED', 'SHIPPED', 'delivered', 'cancelled', 'shipped'].includes(order.status);

  const rawPlacedAt = order.placed_at ?? order.created_at ?? null;
  const formattedDate = rawPlacedAt
    ? new Date(rawPlacedAt).toLocaleDateString('en-IN', {
        day: 'numeric', month: 'long', year: 'numeric',
      })
    : '—';
  const formattedTime = rawPlacedAt
    ? new Date(rawPlacedAt).toLocaleTimeString('en-IN', {
        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true,
      })
    : null;

  // Resolve shipping address — API may return different shapes
  const addr = order.shipping_address ?? order.address ?? order.delivery_address ?? null;

  // Payment info
  const paymentStatus = order.payment_status ?? 'UNPAID';
  const paymentMethod = order.payment_method ?? '—';
  const paymentColor  = PAYMENT_STATUS_COLORS[paymentStatus] ?? 'text-gray-600 bg-gray-50 border-gray-200';

  // Totals
  const subtotal       = order.subtotal        ?? order.sub_total       ?? null;
  const deliveryCharge = order.delivery_charge ?? order.delivery_fee    ?? null;
  const discount       = order.discount        ?? order.discount_amount ?? null;
  const tax            = order.tax             ?? order.tax_amount      ?? null;
  const total          = order.total           ?? order.total_amount    ?? 0;

  // Items — API may return product info in different shapes
  const items = order.items ?? [];

  return (
    <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-xl shadow-black/5 sm:p-8">

      {/* ── Header ── */}
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-gray-400">Order ID</p>
          <p className="font-mono text-lg font-extrabold text-gray-900">
            {order.order_number ?? `#${order.order_id ?? order.id}`}
          </p>
          <p className="mt-1 text-sm text-gray-500">Placed on {formattedDate}</p>
          {formattedTime && (
            <p className="mt-0.5 flex items-center gap-1 text-[12px] font-semibold text-primary-600">
              <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <circle cx="12" cy="12" r="10" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6l4 2" />
              </svg>
              {formattedTime}
            </p>
          )}
        </div>
        <div className="flex flex-col items-end gap-2">
          <span className={`rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-wider ${statusColor}`}>
            {statusLabel}
          </span>
          <span className={`rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${paymentColor}`}>
            {paymentStatus} · {paymentMethod}
          </span>
        </div>
      </div>

      {/* ── Order meta info ── */}
      <div className="mb-5 rounded-2xl border border-gray-100 bg-gray-50 p-4 space-y-0.5">
        <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-gray-400">Order Info</p>
        <InfoRow label="Order Type"    value={order.order_type} />
        <InfoRow label="Notes"         value={order.notes} />
        <InfoRow label="Coupon"        value={order.coupon_code} />
        {order.expected_delivery_date && (
          <InfoRow
            label="Expected Delivery"
            value={new Date(order.expected_delivery_date).toLocaleDateString('en-IN', {
              day: 'numeric', month: 'short', year: 'numeric',
            })}
          />
        )}
        {order.delivered_at && (
          <InfoRow
            label="Delivered At"
            value={new Date(order.delivered_at).toLocaleDateString('en-IN', {
              day: 'numeric', month: 'short', year: 'numeric',
              hour: '2-digit', minute: '2-digit',
            })}
          />
        )}
      </div>

      {/* ── Delivery address ── */}
      {addr && (
        <div className="mb-6 rounded-2xl border border-gray-100 bg-gray-50 p-4">
          <div className="flex items-center gap-2 mb-2">
            <LocalShippingOutlinedIcon style={{ fontSize: 14 }} className="text-gray-400" />
            <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Delivering to</p>
          </div>
          <p className="font-semibold text-gray-900">
            {addr.fullName ?? addr.full_name ?? addr.name ?? ''}
          </p>
          <p className="text-sm text-gray-600">
            {addr.addressLine1 ?? addr.address_line_1 ?? addr.address ?? ''}
            {(addr.addressLine2 ?? addr.address_line_2)
              ? `, ${addr.addressLine2 ?? addr.address_line_2}`
              : ''}
          </p>
          <p className="text-sm text-gray-600">
            {[addr.city, addr.state].filter(Boolean).join(', ')}
            {addr.pincode ?? addr.pin_code ? ` – ${addr.pincode ?? addr.pin_code}` : ''}
          </p>
          {(addr.phone ?? addr.mobile) && (
            <p className="mt-1 text-sm text-gray-500">{addr.phone ?? addr.mobile}</p>
          )}
        </div>
      )}

      {/* ── Items ── */}
      {items.length > 0 && (
        <div className="mb-6 space-y-3">
          <div className="flex items-center gap-2 mb-1">
            <ReceiptLongOutlinedIcon style={{ fontSize: 14 }} className="text-gray-400" />
            <p className="text-[11px] font-bold uppercase tracking-widest text-gray-400">Items Ordered</p>
          </div>
          {items.map((item, idx) => {
            const itemId   = item.id ?? item.order_item_id ?? item.product_id ?? idx;
            const itemName = item.name ?? item.product_name ?? item.product?.name ?? 'Product';
            const itemImg  = buildAssetUrl(item.image ?? item.product_image ?? item.product?.image ?? item.thumbnail ?? null);
            const itemQty  = item.quantity ?? 1;
            const itemPrice = parseFloat(item.price ?? item.unit_price ?? item.selling_price ?? 0);
            const itemVariant = item.selectedVariant ?? item.variant_name ?? item.variant ?? null;

            return (
              <div
                key={`${itemId}-${idx}`}
                className="flex items-center gap-4 rounded-2xl border border-gray-100 p-3"
              >
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-gray-50 p-1.5">
                  {itemImg ? (
                    <img src={itemImg} alt={itemName} className="h-full w-full object-contain" />
                  ) : (
                    <ImageNotSupportedOutlinedIcon style={{ fontSize: 20 }} className="text-gray-300" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-1 font-semibold text-gray-900">{itemName}</p>
                  {itemVariant && (
                    <p className="text-xs text-gray-500">Variant: {itemVariant}</p>
                  )}
                  <p className="text-xs text-gray-400">Qty: {itemQty}</p>
                </div>
                <p className="shrink-0 font-bold text-gray-800">₹{(itemPrice * itemQty).toFixed(2)}</p>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Price breakdown ── */}
      <div className="rounded-2xl border border-gray-100 bg-gray-50 p-4 mb-4">
        <div className="flex items-center gap-2 mb-3">
          <PaymentOutlinedIcon style={{ fontSize: 14 }} className="text-gray-400" />
          <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Price Breakdown</p>
        </div>
        <div className="space-y-1.5 text-sm">
          {subtotal != null && (
            <div className="flex justify-between text-gray-600">
              <span>Subtotal</span>
              <span>₹{Number(subtotal).toFixed(2)}</span>
            </div>
          )}
          {deliveryCharge != null && (
            <div className="flex justify-between text-gray-600">
              <span>Delivery</span>
              <span>{Number(deliveryCharge) === 0 ? 'FREE' : `₹${Number(deliveryCharge).toFixed(2)}`}</span>
            </div>
          )}
          {discount != null && Number(discount) > 0 && (
            <div className="flex justify-between text-green-600">
              <span>Discount</span>
              <span>– ₹{Number(discount).toFixed(2)}</span>
            </div>
          )}
          {tax != null && Number(tax) > 0 && (
            <div className="flex justify-between text-gray-600">
              <span>Tax</span>
              <span>₹{Number(tax).toFixed(2)}</span>
            </div>
          )}
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-gray-200 pt-3">
          <p className="font-bold text-gray-700">Order Total</p>
          <p className="text-xl font-extrabold text-primary-600">₹{Number(total).toFixed(2)}</p>
        </div>
      </div>

      {/* ── Invoice button ── */}
      <button
        onClick={handleDownloadInvoice}
        className="mt-4 w-full rounded-2xl border-2 border-primary-200 bg-primary-50 py-3 text-sm font-bold text-primary-700 transition-all hover:bg-primary-100 active:scale-95 flex items-center justify-center gap-2"
      >
        <DownloadOutlinedIcon style={{ fontSize: 18 }} />
        Download Invoice
      </button>

      {/* ── Cancel button ── */}
      {canCancel && onCancel && (
        <button
          onClick={() => onCancel(order.order_id ?? order.id)}
          className="mt-2 w-full rounded-2xl border-2 border-red-200 bg-red-50 py-3 text-sm font-bold text-red-600 transition-all hover:bg-red-100 active:scale-95 flex items-center justify-center gap-2"
        >
          <CancelOutlinedIcon style={{ fontSize: 18 }} />
          Cancel Order
        </button>
      )}
    </div>
  );
};

export default OrderDetailCard;
