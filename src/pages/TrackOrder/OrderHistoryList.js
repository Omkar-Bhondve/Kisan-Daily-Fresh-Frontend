import React from 'react';
import { ORDER_STATUSES } from './trackOrderConstants';
import { fetchAndDownloadInvoice } from '../../utils/invoiceGenerator';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import toast from 'react-hot-toast';

const STATUS_COLORS = {
  // Uppercase (API)
  PENDING:    'bg-emerald-50 text-emerald-700 border-emerald-200',
  CONFIRMED:  'bg-blue-50 text-blue-700 border-blue-200',
  PROCESSING: 'bg-purple-50 text-purple-700 border-purple-200',
  SHIPPED:    'bg-cyan-50 text-cyan-700 border-cyan-200',
  DELIVERED:  'bg-green-50 text-green-700 border-green-200',
  CANCELLED:  'bg-red-50 text-red-700 border-red-200',
  // Lowercase (legacy)
  pending:    'bg-emerald-50 text-emerald-700 border-emerald-200',
  confirmed:  'bg-blue-50 text-blue-700 border-blue-200',
  processing: 'bg-purple-50 text-purple-700 border-purple-200',
  shipped:    'bg-cyan-50 text-cyan-700 border-cyan-200',
  delivered:  'bg-green-50 text-green-700 border-green-200',
  cancelled:  'bg-red-50 text-red-700 border-red-200',
};

const handleDownloadInvoice = async (e, order) => {
  e.stopPropagation();
  const orderId = order?.order_id ?? order?.id;
  if (!orderId) { toast.error('Order ID not available for invoice'); return; }
  await fetchAndDownloadInvoice(orderId);
};

const OrderHistoryList = ({ orders, selectedId, onSelect }) => {
  if (!orders?.length) {
    return (
      <div className="rounded-3xl border border-gray-100 bg-white p-8 text-center shadow-xl shadow-black/5">
        <div className="mb-3 flex justify-center text-gray-300">
          <Inventory2OutlinedIcon style={{ fontSize: 52 }} />
        </div>
        <h3 className="mb-1 font-bold text-gray-900">No orders yet</h3>
        <p className="text-sm text-gray-500">Your order history will appear here.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {orders.map((order) => {
        const id = order.order_id ?? order.id;
        const statusLabel = ORDER_STATUSES[order.status]?.label ?? order.status;
        const statusColor = STATUS_COLORS[order.status] ?? 'bg-gray-50 text-gray-600 border-gray-200';
        const isSelected = id === selectedId;

        const displayTotal = order.total ?? order.total_amount ?? 0;
        const displayDate  = order.created_at;

        return (
          // Use div so we can place a real <button> inside (nested buttons are invalid HTML)
          <div
            key={id}
            role="button"
            tabIndex={0}
            onClick={() => onSelect(order)}
            onKeyDown={(e) => e.key === 'Enter' && onSelect(order)}
            className={[
              'w-full rounded-2xl border-2 p-4 text-left transition-all duration-200 cursor-pointer',
              isSelected
                ? 'border-primary-500 bg-primary-50 shadow-lg shadow-primary-600/10'
                : 'border-gray-100 bg-white hover:border-primary-200 hover:shadow-md',
            ].join(' ')}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-mono text-sm font-extrabold text-gray-900 truncate">
                  {order.order_number ?? `#${id}`}
                </p>
                <p className="mt-0.5 text-xs text-gray-500">
                  {displayDate
                    ? new Date(displayDate).toLocaleDateString('en-IN', {
                        day: 'numeric', month: 'short', year: 'numeric',
                      })
                    : '—'}
                </p>
                <p className="mt-1 text-sm font-bold text-gray-800">
                  ₹{Number(displayTotal).toFixed(2)}
                </p>
              </div>
              <span className={`shrink-0 rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${statusColor}`}>
                {statusLabel}
              </span>
            </div>

            {/* Item count hint */}
            {order.items?.length > 0 && (
              <p className="mt-2 text-[11px] text-gray-400">
                {order.items.length} item{order.items.length !== 1 ? 's' : ''}
              </p>
            )}

            {/* Download Invoice */}
            <button
              type="button"
              onClick={(e) => handleDownloadInvoice(e, order)}
              className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-primary-200 bg-white py-1.5 text-[11px] font-bold text-primary-700 transition-all hover:bg-primary-50 hover:border-primary-400 active:scale-95"
            >
              <svg className="h-3 w-3 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3M3 17v3a1 1 0 001 1h16a1 1 0 001-1v-3" />
              </svg>
              Download Invoice
            </button>
          </div>
        );
      })}
    </div>
  );
};

export default OrderHistoryList;
