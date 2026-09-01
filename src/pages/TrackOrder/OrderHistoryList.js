import React from 'react';
import { ORDER_STATUSES } from './trackOrderConstants';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';

const STATUS_COLORS = {
  // Uppercase (API)
  PENDING:    'bg-amber-50 text-amber-700 border-amber-200',
  CONFIRMED:  'bg-blue-50 text-blue-700 border-blue-200',
  PROCESSING: 'bg-purple-50 text-purple-700 border-purple-200',
  SHIPPED:    'bg-cyan-50 text-cyan-700 border-cyan-200',
  DELIVERED:  'bg-green-50 text-green-700 border-green-200',
  CANCELLED:  'bg-red-50 text-red-700 border-red-200',
  // Lowercase (legacy)
  pending:    'bg-amber-50 text-amber-700 border-amber-200',
  confirmed:  'bg-blue-50 text-blue-700 border-blue-200',
  processing: 'bg-purple-50 text-purple-700 border-purple-200',
  shipped:    'bg-cyan-50 text-cyan-700 border-cyan-200',
  delivered:  'bg-green-50 text-green-700 border-green-200',
  cancelled:  'bg-red-50 text-red-700 border-red-200',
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
          <button
            key={id}
            onClick={() => onSelect(order)}
            className={[
              'w-full rounded-2xl border-2 p-4 text-left transition-all duration-200',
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
          </button>
        );
      })}
    </div>
  );
};

export default OrderHistoryList;
