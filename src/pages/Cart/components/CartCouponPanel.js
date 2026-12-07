import React, { useEffect, useState } from 'react';
import { FaCheckCircle, FaChevronDown, FaChevronUp, FaTicketAlt, FaTimes } from 'react-icons/fa';
import useStore from '../../../store/useStore';
import { SonnerSpinner } from '../../../components/Loader';

const money = (value) => `₹${Number(value || 0).toFixed(2)}`;

/** Normalise a coupon code for comparison */
const normCode = (val) => String(val ?? '').trim().toUpperCase();

const CartCouponPanel = ({ subtotal, deliveryType, addressId, isAuthenticated, onRequireAuth, initialCode = '' }) => {
  const {
    cart_meta,
    available_coupons,
    coupons_loading,
    coupon_action_loading,
    fetchAvailableCoupons,
    applyCartCoupon,
    removeCartCoupon,
  } = useStore();

  const [code, setCode] = useState('');
  const [showCoupons, setShowCoupons] = useState(false);

  const applied = cart_meta?.applied_coupon;
  const appliedCode = normCode(applied?.coupon_code ?? applied?.code ?? '');
  const appliedSavings = Number(cart_meta?.discount_amount ?? applied?.discount_amount ?? 0);
  const waivedDelivery = Number(applied?.delivery_fee_waived ?? 0);

  // Split available coupons: currently-applied one first, then the rest
  const appliedListCoupon = applied
    ? available_coupons.find((c) => normCode(c.coupon_code) === appliedCode) ?? null
    : null;
  const otherCoupons = available_coupons.filter(
    (c) => normCode(c.coupon_code) !== appliedCode,
  );

  useEffect(() => {
    if (initialCode) setCode(String(initialCode).toUpperCase());
  }, [initialCode]);

  useEffect(() => {
    const selectedType = String(deliveryType || 'STANDARD').toUpperCase();
    const orderType =
      selectedType === 'EXPRESS'
        ? 'express_delivery'
        : selectedType === 'SCHEDULED'
        ? 'normal_delivery'
        : 'STANDARD';
    fetchAvailableCoupons({ placement: 'checkout', subtotal, orderType });
  }, [fetchAvailableCoupons, subtotal, deliveryType]);

  const apply = async (value = code) => {
    if (!isAuthenticated) {
      onRequireAuth?.();
      return;
    }
    const appliedOk = await applyCartCoupon(value, deliveryType, addressId);
    if (appliedOk) { setCode(''); setShowCoupons(false); }
  };

  const remove = () => removeCartCoupon(deliveryType, addressId);

  // Label for the "See available offers" toggle
  const toggleLabel = (() => {
    if (coupons_loading) return 'Updating offers…';
    const count = available_coupons.length;
    if (!count) return '';
    const otherCount = otherCoupons.length;
    if (applied && otherCount > 0) return `Switch offer (${otherCount} more available)`;
    if (applied && otherCount === 0) return `${count} offer${count > 1 ? 's' : ''} available`;
    return `See available offers (${count})`;
  })();

  return (
    <section className="overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-sm">
      {/* ── Header ── */}
      <div className="flex items-center gap-3 border-b border-emerald-50 bg-[#f2faf5] px-4 py-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#046a38] shadow-sm">
          <FaTicketAlt />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-extrabold text-gray-900">Offers &amp; Coupons</h2>
          <p className="text-xs text-gray-500">
            {applied
              ? 'Coupon applied — or switch to another offer below'
              : 'Enter a code or choose from available offers'}
          </p>
        </div>
      </div>

      <div className="p-4 space-y-3">
        {/* ── Applied coupon banner ── */}
        {applied && (
          <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5">
            <FaCheckCircle className="shrink-0 text-base text-[#07834b]" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-extrabold text-emerald-900">
                {appliedCode} applied
              </p>
              <p className="text-xs text-emerald-700 mt-0.5">
                {applied.free_delivery || applied.discount_type === 'free_delivery'
                  ? `Free delivery${waivedDelivery > 0 ? ` · saved ${money(waivedDelivery)}` : ''}`
                  : `${applied.coupon_name || 'Coupon savings'} · saved ${money(appliedSavings)}`}
              </p>
            </div>
            <button
              type="button"
              disabled={coupon_action_loading}
              onClick={remove}
              className="flex items-center gap-1 text-xs font-bold text-red-600 hover:text-red-700 disabled:opacity-50 transition"
              title="Remove coupon"
            >
              {coupon_action_loading ? (
                <SonnerSpinner size={12} color="#dc2626" />
              ) : (
                <FaTimes className="text-[11px]" />
              )}
              Remove
            </button>
          </div>
        )}

        {/* ── Manual code entry (always visible so user can type a different code) ── */}
        {!applied && (
          <form
            onSubmit={(e) => { e.preventDefault(); apply(); }}
            className="flex gap-2"
          >
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Enter coupon code"
              aria-label="Coupon code"
              className="min-w-0 flex-1 rounded-xl border border-gray-300 px-3 py-2.5 text-sm font-semibold uppercase tracking-wide outline-none transition focus:border-[#07834b] focus:ring-2 focus:ring-emerald-100"
              maxLength={40}
            />
            <button
              type="submit"
              disabled={!code.trim() || coupon_action_loading || !subtotal}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-[#046a38] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#03572e] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {coupon_action_loading ? (
                <>
                  <SonnerSpinner size={14} color="#ffffff" />
                  <span>Applying…</span>
                </>
              ) : (
                'Apply'
              )}
            </button>
          </form>
        )}

        {/* ── Available coupons list ── */}
        {available_coupons.length > 0 && (
          <div>
            <button
              type="button"
              onClick={() => setShowCoupons((o) => !o)}
              className="flex w-full items-center justify-between py-1 text-left text-xs font-bold text-[#046a38] hover:text-[#03572e] transition"
            >
              <span>{toggleLabel}</span>
              {showCoupons ? (
                <FaChevronUp className="text-[10px]" />
              ) : (
                <FaChevronDown className="text-[10px]" />
              )}
            </button>

            {showCoupons && (
              <div className="mt-2 space-y-2">
                {/* ── Applied coupon card inside the list ── */}
                {appliedListCoupon && (
                  <CouponCard
                    coupon={appliedListCoupon}
                    isApplied
                    isLoading={coupon_action_loading}
                    onRemove={remove}
                  />
                )}

                {/* ── Other (unapplied) coupons ── */}
                {otherCoupons.map((coupon) => (
                  <CouponCard
                    key={coupon.coupon_id ?? coupon.coupon_code}
                    coupon={coupon}
                    isApplied={false}
                    isLoading={coupon_action_loading}
                    onApply={() => apply(coupon.coupon_code)}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {!isAuthenticated && (
          <p className="text-[11px] text-gray-500">Sign in to apply a coupon.</p>
        )}
      </div>
    </section>
  );
};

/* ── Individual coupon card ── */
const CouponCard = ({ coupon, isApplied, isLoading, onApply, onRemove }) => (
  <div
    className={`flex items-start gap-3 rounded-xl border p-3 transition-all ${
      isApplied
        ? 'border-emerald-300 bg-emerald-50/60'
        : 'border-dashed border-emerald-200 bg-white hover:border-emerald-300 hover:bg-emerald-50/30'
    }`}
  >
    <div className="min-w-0 flex-1">
      <div className="flex items-center gap-2 flex-wrap">
        <p className="text-sm font-extrabold text-gray-900">
          {coupon.coupon_name || coupon.coupon_code}
        </p>
        {isApplied && (
          <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white tracking-wide">
            APPLIED
          </span>
        )}
      </div>
      {coupon.description && (
        <p className="mt-0.5 text-xs text-gray-500 leading-relaxed">{coupon.description}</p>
      )}
      <p className="mt-1 text-[11px] font-bold uppercase tracking-widest text-[#046a38]">
        {coupon.coupon_code}
      </p>
      {!coupon.is_applicable && coupon.inapplicable_reason && (
        <p className="mt-1 text-[11px] text-amber-700 font-medium">{coupon.inapplicable_reason}</p>
      )}
    </div>

    {/* Action button */}
    <div className="shrink-0 mt-0.5">
      {isApplied ? (
        <button
          type="button"
          disabled={isLoading}
          onClick={onRemove}
          className="rounded-lg border border-red-300 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-100 disabled:opacity-50 transition"
        >
          {isLoading ? <SonnerSpinner size={12} color="#dc2626" /> : 'Remove'}
        </button>
      ) : (
        <button
          type="button"
          disabled={!coupon.is_applicable || isLoading}
          onClick={onApply}
          className="rounded-lg border border-[#046a38] bg-white px-3 py-1.5 text-xs font-extrabold text-[#046a38] hover:bg-emerald-50 disabled:border-gray-200 disabled:text-gray-400 disabled:bg-white transition"
        >
          {isLoading ? <SonnerSpinner size={12} color="#046a38" /> : 'Apply'}
        </button>
      )}
    </div>
  </div>
);

export default CartCouponPanel;
