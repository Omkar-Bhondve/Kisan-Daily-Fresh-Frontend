import { useState, useEffect, useRef, useCallback } from 'react';
import { apiFetch } from './apiFetch';

/**
 * usePincodeCheck
 * Calls the real serviceability API — GET /api/v1/customer/check-serviceability?pincode=XXXXXX
 *
 * Returns:
 *   status   — 'idle' | 'checking' | 'serviceable' | 'not_serviceable' | 'error'
 *   message  — Human-readable result message
 *   data     — Full API response data (area_name, city_name, state, delivery_charge, etc.) or null
 *   checkNow — Imperative function to force a check for a given pincode
 */
const usePincodeCheck = (pincode) => {
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');
  const [data, setData] = useState(null);
  const timerRef = useRef(null);
  const abortRef = useRef(null);

  const check = useCallback(async (pin) => {
    if (!pin || pin.length !== 6 || /\D/.test(pin)) {
      setStatus('idle');
      setMessage('');
      setData(null);
      return;
    }

    // Cancel any in-flight request
    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setStatus('checking');
    setMessage('');
    setData(null);

    try {
      const json = await apiFetch(
        `api/v1/customer/check-serviceability?pincode=${pin}`,
        { method: 'GET', auth: false },
      );

      if (controller.signal.aborted) return;

      const result = json.data ?? {};
      setData(result);

      if (result.serviceable || result.delivery_available) {
        setStatus('serviceable');
        setMessage(
          json.message ||
          `Delivery available — ${result.area_name ? `${result.area_name}, ` : ''}${result.city_name || 'Your area'}${result.state ? `, ${result.state}` : ''}`,
        );
      } else {
        setStatus('not_serviceable');
        setMessage(json.message || 'Delivery not available for this pincode. Coming soon!');
      }
    } catch (err) {
      if (controller.signal.aborted) return;
      setStatus('error');
      setMessage(err.message || 'Unable to check serviceability. Please try again.');
      setData(null);
    }
  }, []);

  useEffect(() => {
    clearTimeout(timerRef.current);
    if (!pincode || pincode.length !== 6) {
      setStatus('idle');
      setMessage('');
      setData(null);
      return;
    }
    // Debounce 400ms so we don't fire on every keystroke
    timerRef.current = setTimeout(() => check(pincode), 400);
    return () => {
      clearTimeout(timerRef.current);
      if (abortRef.current) abortRef.current.abort();
    };
  }, [pincode, check]);

  return { status, message, data, checkNow: check };
};

export default usePincodeCheck;
