import React from 'react';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import AccessTimeOutlinedIcon from '@mui/icons-material/AccessTimeOutlined';
import SupportAgentOutlinedIcon from '@mui/icons-material/SupportAgentOutlined';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { buildAssetUrl } from '../../utils/api';

/**
 * Maps the API `data` object from GET /orders/:id/tracking
 *
 * API shape:
 * {
 *   order_id, delivery_partner, delivery_latitude, delivery_longitude,
 *   last_updated_at, distance_to_customer, eta_minutes,
 *   timeline: {
 *     order_placed_at, order_confirmed_at, order_packed_at,
 *     order_assigned_at, order_dispatched_at, out_for_delivery_at, delivered_at
 *   },
 *   delivery_status, delivery_status_text, progress_percentage,
 *   support: { phone, email }
 * }
 */

// Each step maps to its timeline key from the API
const TIMELINE_STEPS = [
  { key: 'order_placed_at',     label: 'Order Placed',      description: 'Your order has been received' },
  { key: 'order_confirmed_at',  label: 'Order Confirmed',   description: 'Your order has been confirmed' },
  { key: 'order_packed_at',     label: 'Being Prepared',    description: 'Your order is being packed' },
  { key: 'order_assigned_at',   label: 'Agent Assigned',    description: 'A delivery partner is assigned' },
  { key: 'order_dispatched_at', label: 'Dispatched',        description: 'Your order is on its way' },
  { key: 'out_for_delivery_at', label: 'Out for Delivery',  description: 'Your order is out for delivery' },
  { key: 'delivered_at',        label: 'Delivered',         description: 'Your order has been delivered' },
];

const fmt = (iso) => {
  if (!iso) return null;
  return new Date(iso).toLocaleString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
};

const OrderTimeline = ({ status, tracking, trackingError }) => {
  const isCancelled = status === 'CANCELLED' || status === 'cancelled';

  // Extract fields from the actual API response
  const timeline          = tracking?.timeline ?? {};
  const deliveryPartner   = tracking?.delivery_partner ?? null;
  const etaMinutes        = tracking?.eta_minutes ?? null;
  const distanceKm        = tracking?.distance_to_customer ?? null;
  const progressPct       = tracking?.progress_percentage ?? null;
  const statusText        = tracking?.delivery_status_text ?? null;
  const lastUpdated       = tracking?.last_updated_at ?? null;
  const support           = tracking?.support ?? null;

  // Derive which steps are done / active using the timeline timestamps
  // A step is "done" if its timestamp exists
  const stepStatuses = TIMELINE_STEPS.map((step) => ({
    ...step,
    timestamp: timeline[step.key] ?? null,
    done: !!timeline[step.key],
  }));

  // Active = last done step, or first step if nothing done
  const lastDoneIdx = stepStatuses.reduce((acc, s, i) => (s.done ? i : acc), -1);
  const activeIdx   = lastDoneIdx >= 0 ? lastDoneIdx : 0;

  /* ── Cancelled ── */
  if (isCancelled) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-4 rounded-2xl border border-red-100 bg-red-50 p-5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-500">
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </div>
          <div>
            <p className="font-bold text-red-700">Order Cancelled</p>
            <p className="text-sm text-red-400">This order has been cancelled.</p>
            {timeline.order_placed_at && (
              <p className="mt-1 text-xs text-red-400">Placed on {fmt(timeline.order_placed_at)}</p>
            )}
          </div>
        </div>
        {support && <SupportCard support={support} />}
      </div>
    );
  }

  return (
    <div className="space-y-5">

      {/* ── Status text + progress bar ── */}
      {(statusText || progressPct !== null) && (
        <div className="rounded-2xl border border-primary-100 bg-primary-50 p-4">
          <div className="flex items-center justify-between gap-3 mb-3">
            {statusText && (
              <p className="text-sm font-bold text-primary-800">{statusText}</p>
            )}
            {progressPct !== null && (
              <span className="shrink-0 text-xs font-extrabold text-primary-600">{progressPct}%</span>
            )}
          </div>
          {progressPct !== null && (
            <div className="h-2 w-full rounded-full bg-primary-200 overflow-hidden">
              <div
                className="h-full rounded-full bg-primary-600 transition-all duration-700"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          )}
        </div>
      )}

      {/* ── Delivery partner + ETA banner ── */}
      {(deliveryPartner || etaMinutes !== null || distanceKm !== null) && (() => {
        const isObj = deliveryPartner && typeof deliveryPartner === 'object';
        const partnerName = isObj ? (deliveryPartner.name || deliveryPartner.full_name || 'Delivery Partner') : (deliveryPartner || null);
        const partnerPhone = isObj ? (deliveryPartner.phone || deliveryPartner.mobile || null) : null;
        const partnerRating = isObj && deliveryPartner.rating != null ? Number(deliveryPartner.rating) : null;
        const partnerDeliveries = isObj ? deliveryPartner.total_deliveries : null;
        const partnerVehicle = isObj ? [deliveryPartner.vehicle, deliveryPartner.vehicle_number].filter(Boolean).join(' • ') : null;
        const partnerPhoto = isObj && deliveryPartner.photo_url ? buildAssetUrl(deliveryPartner.photo_url) : null;

        return (
          <div className="rounded-2xl border border-cyan-100 bg-gradient-to-br from-cyan-50 to-sky-50/40 p-4">
            <div className="flex items-start gap-3.5">
              {partnerPhoto ? (
                <img
                  src={partnerPhoto}
                  alt={partnerName || "Delivery Partner"}
                  className="h-12 w-12 rounded-full object-cover border border-cyan-200 shadow-sm shrink-0"
                  onError={(e) => { e.currentTarget.style.display = 'none'; }}
                />
              ) : (
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-cyan-100 text-cyan-700">
                  <LocalShippingOutlinedIcon style={{ fontSize: 24 }} />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    {partnerName && (
                      <p className="text-sm font-bold text-cyan-950">{partnerName}</p>
                    )}
                    {partnerRating != null && (
                      <span className="inline-flex items-center gap-0.5 rounded bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">
                        ★ {partnerRating.toFixed(1)}
                      </span>
                    )}
                    {partnerDeliveries != null && (
                      <span className="text-xs text-gray-500 font-medium">
                        ({partnerDeliveries} deliveries)
                      </span>
                    )}
                  </div>

                  {partnerPhone && (
                    <a
                      href={`tel:${partnerPhone}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 active:scale-95 transition"
                      title="Call delivery partner"
                    >
                      <PhoneOutlinedIcon style={{ fontSize: 13 }} />
                      Call Partner
                    </a>
                  )}
                </div>

                {partnerVehicle && (
                  <p className="mt-1 text-xs text-cyan-800 font-medium">
                    Vehicle: {partnerVehicle}
                  </p>
                )}

                {(etaMinutes !== null || distanceKm !== null) && (
                  <div className="flex flex-wrap gap-4 mt-2 pt-2 border-t border-cyan-100/70">
                    {etaMinutes !== null && (
                      <p className="flex items-center gap-1 text-xs text-cyan-700 font-medium">
                        <AccessTimeOutlinedIcon style={{ fontSize: 13 }} />
                        ETA: <span className="font-bold text-cyan-900">{etaMinutes} min</span>
                      </p>
                    )}
                    {distanceKm !== null && (
                      <p className="text-xs text-cyan-700 font-medium">
                        Distance: <span className="font-bold text-cyan-900">{distanceKm} km</span>
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* ── Tracking error notice ── */}
      {trackingError && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-100 bg-amber-50 px-3 py-2 text-xs text-amber-700">
          <InfoOutlinedIcon style={{ fontSize: 14 }} />
          Live tracking unavailable. Showing status-based progress.
        </div>
      )}

      {/* ── Timeline steps ── */}
      <div className="relative">
        {stepStatuses.map((step, idx) => {
          const isDone    = step.done;
          const isActive  = !isDone && idx === activeIdx + 1; // next pending after last done
          const isFirst   = idx === 0;
          // For first step: always "done" if placed
          const effectiveDone = isDone || (isFirst && !!timeline.order_placed_at);
          const effectiveActive = !effectiveDone && idx === lastDoneIdx + 1;
          const isPending = !effectiveDone && !effectiveActive;
          const isLast    = idx === stepStatuses.length - 1;

          return (
            <div key={step.key} className="flex gap-4">
              {/* Icon col */}
              <div className="flex flex-col items-center">
                <div className={[
                  'flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-all duration-300',
                  effectiveDone
                    ? 'bg-primary-600 shadow-md shadow-primary-600/30 text-white'
                    : effectiveActive
                    ? 'bg-primary-600 text-white ring-4 ring-primary-600/20 shadow-md shadow-primary-600/30'
                    : 'bg-gray-100 text-gray-300',
                ].join(' ')}>
                  {effectiveDone ? (
                    <CheckCircleIcon style={{ fontSize: 20, color: 'white' }} />
                  ) : effectiveActive ? (
                    <CheckCircleOutlinedIcon style={{ fontSize: 20, color: 'white' }} />
                  ) : (
                    <RadioButtonUncheckedIcon style={{ fontSize: 18, color: '#d1d5db' }} />
                  )}
                </div>
                {!isLast && (
                  <div
                    className={`my-1 w-0.5 flex-1 rounded-full transition-colors duration-500 ${
                      effectiveDone ? 'bg-primary-400' : 'bg-gray-200'
                    }`}
                    style={{ minHeight: 24 }}
                  />
                )}
              </div>

              {/* Label col */}
              <div className="pb-5 pt-1.5 flex-1 min-w-0">
                <p className={[
                  'font-bold text-sm',
                  effectiveDone || effectiveActive ? 'text-gray-900' : 'text-gray-400',
                ].join(' ')}>
                  {step.label}
                </p>

                {/* Timestamp if done */}
                {step.timestamp && (
                  <p className="mt-0.5 text-[11px] font-semibold text-primary-600">
                    {fmt(step.timestamp)}
                  </p>
                )}

                {/* Sub-label for active step */}
                {effectiveActive && !step.timestamp && (
                  <p className="mt-0.5 text-[11px] font-semibold text-primary-600 animate-pulse">
                    In progress…
                  </p>
                )}

                {/* Description for pending */}
                {isPending && (
                  <p className="mt-0.5 text-[11px] text-gray-300">{step.description}</p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Last updated ── */}
      {lastUpdated && (
        <p className="text-[11px] text-gray-400 text-right">
          Last updated: {fmt(lastUpdated)}
        </p>
      )}

      {/* ── Support card ── */}
      {support && <SupportCard support={support} />}
    </div>
  );
};

/* ── Support contact card ── */
const SupportCard = ({ support }) => (
  <div className="rounded-2xl border border-gray-100 bg-gray-50 p-4">
    <div className="flex items-center gap-2 mb-3">
      <SupportAgentOutlinedIcon style={{ fontSize: 16 }} className="text-gray-400" />
      <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Need Help?</p>
    </div>
    <div className="flex flex-wrap gap-4">
      {support.phone && (
        <a
          href={`tel:${support.phone}`}
          className="flex items-center gap-2 text-sm font-semibold text-primary-600 hover:text-primary-700 transition-colors"
        >
          <PhoneOutlinedIcon style={{ fontSize: 15 }} />
          {support.phone}
        </a>
      )}
      {support.email && (
        <a
          href={`mailto:${support.email}`}
          className="flex items-center gap-2 text-sm font-semibold text-primary-600 hover:text-primary-700 transition-colors"
        >
          <EmailOutlinedIcon style={{ fontSize: 15 }} />
          {support.email}
        </a>
      )}
    </div>
  </div>
);

export default OrderTimeline;
