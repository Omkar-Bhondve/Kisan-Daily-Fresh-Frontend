import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import WestOutlinedIcon from '@mui/icons-material/WestOutlined';
import RefreshOutlinedIcon from '@mui/icons-material/RefreshOutlined';
import AccessTimeOutlinedIcon from '@mui/icons-material/AccessTimeOutlined';
import useStore from '../../store/useStore';
import OrderHistoryList from './OrderHistoryList';
import OrderDetailCard from './OrderDetailCard';
import OrderTimeline from './OrderTimeline';

const fmtDateTime = (iso) => {
  if (!iso) return null;
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
};

const TrackOrderPage = () => {
  const navigate = useNavigate();

  // ── Auth ──
  const isAuthenticated = useStore((s) => s.isAuthenticated);

  // ── Orders ──
  const orders        = useStore((s) => s.orders);
  const orders_loading = useStore((s) => s.orders_loading);
  const orders_error   = useStore((s) => s.orders_error);
  const fetchOrders    = useStore((s) => s.fetchOrders);
  const cancelOrder    = useStore((s) => s.cancelOrder);

  // ── Tracking ──
  const order_tracking  = useStore((s) => s.order_tracking);
  const tracking_loading = useStore((s) => s.tracking_loading);
  const tracking_error   = useStore((s) => s.tracking_error);
  const fetchOrderTracking = useStore((s) => s.fetchOrderTracking);

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const selectedOrderId = selectedOrder?.order_id ?? selectedOrder?.id;

  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([
        fetchOrders(),
        selectedOrderId ? fetchOrderTracking(selectedOrderId) : Promise.resolve(),
      ]);
    } catch (err) {
      console.error('Failed to refresh tracking:', err);
    } finally {
      setIsRefreshing(false);
    }
  };

  // ── Fetch orders on mount ──
  useEffect(() => {
    if (isAuthenticated) {
      fetchOrders();
    }
  }, [isAuthenticated]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Auto-select first order & keep synced ──
  useEffect(() => {
    if (orders.length > 0) {
      if (!selectedOrder) {
        setSelectedOrder(orders[0]);
      } else {
        const updated = orders.find(
          (o) => String(o.order_id ?? o.id) === String(selectedOrder.order_id ?? selectedOrder.id)
        );
        if (updated && (updated.status !== selectedOrder.status || updated.order_status !== selectedOrder.order_status)) {
          setSelectedOrder(updated);
        }
      }
    }
  }, [orders]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Fetch tracking whenever selected order changes ──
  useEffect(() => {
    if (selectedOrderId) {
      fetchOrderTracking(selectedOrderId);
    }
  }, [selectedOrderId]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Auto-sync timer (every 10s) while component is mounted / rendering ──
  useEffect(() => {
    if (!selectedOrderId) return;

    const syncTracking = () => {
      fetchOrderTracking(selectedOrderId, { silent: true });
      fetchOrders({ silent: true });
    };

    const intervalId = setInterval(() => {
      if (document.visibilityState === 'visible') {
        syncTracking();
      }
    }, 10000);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        syncTracking();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [selectedOrderId, fetchOrderTracking, fetchOrders]);

  const handleSelectOrder = useCallback((order) => {
    setSelectedOrder(order);
  }, []);

  const handleCancel = async (orderId) => {
    if (!window.confirm('Are you sure you want to cancel this order?')) return;
    setCancelling(true);
    try {
      await cancelOrder(orderId, 'Cancelled by customer');
      setSelectedOrder((prev) => {
        if (String(prev?.order_id ?? prev?.id) !== String(orderId)) return prev;
        return {
          ...prev,
          status: 'CANCELLED',
          order_status: 'CANCELLED',
          // Explicitly keep financial fields unchanged
          total:        prev.total        ?? prev.total_amount ?? 0,
          total_amount: prev.total_amount ?? prev.total        ?? 0,
          subtotal:     prev.subtotal     ?? 0,
          delivery_fee: prev.delivery_fee ?? 0,
          tax_amount:   prev.tax_amount   ?? 0,
        };
      });
      if (orderId) fetchOrderTracking(orderId);
    } finally {
      setCancelling(false);
    }
  };

  /* ── Not logged in ── */
  if (!isAuthenticated) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-4">
        <div className="max-w-sm text-center">
          <div className="mb-4 flex justify-center text-gray-300">
            <LockOutlinedIcon style={{ fontSize: 64 }} />
          </div>
          <h2 className="mb-2 text-2xl font-extrabold text-gray-900">Login Required</h2>
          <p className="mb-8 text-gray-500">Please log in to view and track your orders.</p>
          <button
            onClick={() => navigate('/')}
            className="rounded-2xl bg-primary-600 px-8 py-3.5 font-bold text-white shadow-lg shadow-primary-600/30 transition-all hover:bg-primary-700"
          >
            Go to Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">

        {/* ── Header ── */}
        <div className="mb-10">
          <button
            onClick={() => navigate('/')}
            className="mb-4 flex items-center gap-2 text-sm font-semibold text-gray-500 transition-colors hover:text-primary-600"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            Back to Home
          </button>
          <div className="flex items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight text-gray-900">My Orders</h1>
              <p className="mt-1 text-sm text-gray-500">View and track all your past orders</p>
            </div>
            <button
              onClick={handleManualRefresh}
              disabled={orders_loading || isRefreshing}
              className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-600 shadow-sm transition-all hover:border-primary-300 hover:text-primary-600 disabled:opacity-50"
            >
              <RefreshOutlinedIcon style={{ fontSize: 16 }} className={orders_loading || isRefreshing ? 'animate-spin' : ''} />
              Refresh
            </button>
          </div>
        </div>

        {/* ── Loading ── */}
        {orders_loading && (
          <div className="flex items-center justify-center py-20">
            <div className="flex flex-col items-center gap-4">
              <div className="h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-primary-600" />
              <p className="text-sm font-semibold text-gray-500">Loading your orders…</p>
            </div>
          </div>
        )}

        {/* ── Error ── */}
        {orders_error && !orders_loading && (
          <div className="rounded-2xl border border-red-100 bg-red-50 p-6 text-center">
            <p className="font-semibold text-red-600">Failed to load orders</p>
            <p className="mt-1 text-sm text-red-400">{orders_error}</p>
            <button
              onClick={() => fetchOrders()}
              className="mt-4 rounded-xl bg-red-600 px-6 py-2 text-sm font-bold text-white hover:bg-red-700"
            >
              Retry
            </button>
          </div>
        )}

        {/* ── Main content ── */}
        {!orders_loading && !orders_error && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">

            {/* Left – order history list */}
            <div className="lg:col-span-1">
              <OrderHistoryList
                orders={orders}
                selectedId={selectedOrder?.order_id ?? selectedOrder?.id}
                onSelect={handleSelectOrder}
              />
            </div>

            {/* Right – selected order details + timeline */}
            <div className="space-y-6 lg:col-span-2">
              {selectedOrder ? (
                <>
                  <OrderDetailCard
                    order={selectedOrder}
                    onCancel={cancelling ? undefined : handleCancel}
                  />
                  <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-xl shadow-black/5 sm:p-8">
                    <div className="mb-6 flex items-center justify-between">
                      <h2 className="text-lg font-extrabold text-gray-900">
                        Delivery Progress
                      </h2>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                        <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                        Live Updates (10s)
                      </span>
                    </div>

                    {/* Tracking loading */}
                    {tracking_loading && (
                      <div className="flex items-center gap-3 py-4 text-sm text-gray-500">
                        <div className="h-5 w-5 animate-spin rounded-full border-2 border-gray-200 border-t-primary-600" />
                        Fetching live tracking…
                      </div>
                    )}

                    {/* Tracking error – fall back to order status */}
                    {!tracking_loading && (
                      <>
                        {/* Order Placed At — from tracking API */}
                        {order_tracking?.timeline?.order_placed_at && (
                          <div className="mb-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5">
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
                              <AccessTimeOutlinedIcon style={{ fontSize: 14 }} />
                            </span>
                            <div className="min-w-0">
                              <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-600">Order Placed At</p>
                              <p className="text-xs font-extrabold text-emerald-900">{fmtDateTime(order_tracking.timeline.order_placed_at)}</p>
                            </div>
                          </div>
                        )}
                        <OrderTimeline
                          status={selectedOrder.status}
                          tracking={order_tracking}
                          trackingError={tracking_error}
                        />
                      </>
                    )}
                  </div>
                </>
              ) : (
                <div className="flex items-center justify-center rounded-3xl border border-gray-100 bg-white py-20 shadow-xl shadow-black/5">
                  <div className="text-center">
                    <div className="mb-3 flex justify-center text-gray-300">
                      <WestOutlinedIcon style={{ fontSize: 40 }} />
                    </div>
                    <p className="font-semibold text-gray-500">Select an order to view details</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TrackOrderPage;
