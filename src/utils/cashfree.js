import { load } from '@cashfreepayments/cashfree-js';

let cashfreePromise = null;

export const getCashfreeMode = () =>
  process.env.REACT_APP_CF_ENV === 'production' ? 'production' : 'sandbox';

export const loadCashfree = () => {
  if (!cashfreePromise) {
    cashfreePromise = load({ mode: getCashfreeMode() });
  }
  return cashfreePromise;
};

export const openCashfreeCheckout = async ({
  paymentSessionId,
  redirectTarget = '_modal',
  returnUrl,
}) => {
  const cashfree = await loadCashfree();
  return cashfree.checkout({
    paymentSessionId,
    redirectTarget,
    ...(returnUrl ? { returnUrl } : {}),
  });
};

/**
 * Redirect to the Cashfree UPI AutoPay mandate auth page.
 * payment_link is generated server-side via GET /subscriptions/{cf_subscription_id}/auth-link.
 */
export const openCashfreeSubscription = ({ paymentLink }) => {
  if (!paymentLink) throw new Error('No payment_link returned from server — backend must call Cashfree auth-link API');
  window.location.href = paymentLink;
};

export const shouldVerifyCashfreePayment = (result) =>
  Boolean(result?.paymentDetails || result?.redirect);
