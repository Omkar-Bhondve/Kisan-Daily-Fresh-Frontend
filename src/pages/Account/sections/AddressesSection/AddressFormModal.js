import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { TypeIcon } from './AddressCard';
import {
  EMPTY_FORM,
  ADDRESS_TYPES,
  REQUIRED,
  MAX_ADDRESS_LENGTH,
  validateField,
} from './addressValidation';
import usePincodeCheck from '../../../../utils/usePincodeCheck';

const AddressFormModal = ({ initial = EMPTY_FORM, loading, onSubmit, onCancel, title }) => {
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  // Dynamic pincode serviceability check via real API
  const { status: pincodeStatus, message: pincodeApiMessage, data: pincodeData } = usePincodeCheck(form.pincode?.trim());

  // Derive city/state from API response
  const pincodeCity = pincodeData?.city_name || '';
  const pincodeState = pincodeData?.state || '';

  useEffect(() => {
    setForm(initial);
    setErrors({});
    setTouched({});
  }, [initial]);

  useEffect(() => {
    if (pincodeCity && !touched.city && !touched.state) {
      setForm((p) => ({ ...p, city: pincodeCity, state: pincodeState }));
    } else if (!form.pincode || form.pincode.length !== 6) {
      if (!pincodeCity) setForm((p) => ({ ...p, city: '', state: '' }));
    }
  }, [pincodeCity, pincodeState, touched.city, touched.state, form.pincode]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    let clean = value;
    if (name === 'pincode') clean = value.replace(/\D/g, '').slice(0, 6);
    else if (name === 'mobile') clean = value.replace(/\D/g, '').slice(0, 10);
    else if (name === 'city' || name === 'state') clean = value.replace(/[^a-zA-Z\s]/g, '');
    else if (name === 'address') clean = value.slice(0, MAX_ADDRESS_LENGTH);
    const final = type === 'checkbox' ? checked : clean;
    setForm((p) => ({ ...p, [name]: final }));
    if (touched[name]) setErrors((p) => ({ ...p, [name]: validateField(name, final) }));
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setTouched((p) => ({ ...p, [name]: true }));
    setErrors((p) => ({ ...p, [name]: validateField(name, value) }));
  };

  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setForm((p) => ({
          ...p,
          latitude: position.coords.latitude.toFixed(6),
          longitude: position.coords.longitude.toFixed(6),
        }));
        toast.success('Location detected!');
      },
      () => toast.error('Unable to get location. Please allow location access.'),
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (pincodeStatus === 'not_serviceable' || pincodeStatus === 'error') {
      toast.error('Cannot save address — delivery is not available for this pincode.');
      return;
    }
    if (pincodeStatus === 'checking') {
      toast('Checking pincode serviceability, please wait…', { icon: '⏳' });
      return;
    }
    const newErrors = {};
    const newTouched = {};
    REQUIRED.forEach((f) => { newTouched[f] = true; newErrors[f] = validateField(f, form[f] ?? ''); });
    setTouched(newTouched);
    setErrors(newErrors);
    if (Object.values(newErrors).some((e) => e)) return;
    onSubmit(form);
  };

  const ic = (name) =>
    `w-full rounded-xl border px-3 py-2.5 text-sm outline-none transition focus:ring-2 ${
      errors[name] && touched[name]
        ? 'border-red-300 bg-red-50/30 focus:border-red-400 focus:ring-red-100'
        : 'border-gray-200 bg-white focus:border-primary-400 focus:ring-primary-100'
    }`;

  const autoFilled = (name) =>
    (name === 'city' ? pincodeCity : name === 'state' ? pincodeState : '') &&
    !touched[name];

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/40 backdrop-blur-sm sm:items-start sm:pt-[72px] sm:px-4 sm:pb-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg flex flex-col rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
        style={{ maxHeight: 'calc(100dvh - 80px)', height: 'auto' }}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-100 bg-white px-6 py-4">
          <h2 className="text-base font-bold text-gray-900">{title}</h2>
          <button
            type="button"
            onClick={onCancel}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-gray-500 transition hover:bg-gray-200"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-4 p-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-gray-500">Full Name *</label>
              <input name="name" value={form.name} onChange={handleChange} onBlur={handleBlur}
                className={ic('name')} placeholder="Rahul Sharma" />
              {errors.name && touched.name && <p className="mt-1 text-xs text-red-500">{errors.name}</p>}
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-gray-500">Mobile Number *</label>
              <input name="mobile" value={form.mobile} onChange={handleChange} onBlur={handleBlur}
                className={ic('mobile')} placeholder="9876543210" type="tel" inputMode="numeric"
                autoComplete="tel-national" maxLength={10} />
              {errors.mobile && touched.mobile && <p className="mt-1 text-xs text-red-500">{errors.mobile}</p>}
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-gray-500">Email *</label>
              <input name="email" type="email" value={form.email} onChange={handleChange} onBlur={handleBlur}
                className={ic('email')} placeholder="rahul@email.com" />
              {errors.email && touched.email && <p className="mt-1 text-xs text-red-500">{errors.email}</p>}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-gray-500">Address Type</label>
            <div className="flex gap-2">
              {ADDRESS_TYPES.map((t) => (
                <button key={t} type="button"
                  onClick={() => setForm((p) => ({ ...p, address_type: t }))}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold transition ${
                    form.address_type === t
                      ? 'border-primary-500 bg-primary-50 text-primary-700'
                      : 'border-gray-200 text-gray-500 hover:border-primary-300 hover:bg-primary-50/50'
                  }`}
                >
                  <TypeIcon type={t} /> {t}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-gray-500">Street Address *</label>
            <textarea name="address" value={form.address} onChange={handleChange} onBlur={handleBlur}
              rows={2} maxLength={MAX_ADDRESS_LENGTH} className={ic('address')} placeholder="House no., Building, Street, Area" />
            <p className="mt-1 text-right text-xs text-gray-400">{form.address.length}/{MAX_ADDRESS_LENGTH}</p>
            {errors.address && touched.address && <p className="mt-1 text-xs text-red-500">{errors.address}</p>}
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-gray-500">Pincode *</label>
              <input name="pincode" value={form.pincode} onChange={handleChange} onBlur={handleBlur}
                className={`${ic('pincode')} ${
                  pincodeStatus === 'serviceable' ? '!border-emerald-400 !bg-emerald-50/30' :
                  pincodeStatus === 'not_serviceable' ? '!border-red-300 !bg-red-50/30' : ''
                }`}
                placeholder="411001" inputMode="numeric" />
              {errors.pincode && touched.pincode && <p className="mt-1 text-xs text-red-500">{errors.pincode}</p>}
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-gray-500">
                City * {autoFilled('city') && <span className="font-normal text-emerald-600">(auto)</span>}
              </label>
              <input name="city" value={form.city} onChange={handleChange} onBlur={handleBlur}
                className={`${ic('city')} ${autoFilled('city') ? '!border-emerald-300 !bg-emerald-50/40' : ''}`}
                placeholder="Pune" />
              {errors.city && touched.city && <p className="mt-1 text-xs text-red-500">{errors.city}</p>}
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-gray-500">
                State * {autoFilled('state') && <span className="font-normal text-emerald-600">(auto)</span>}
              </label>
              <input name="state" value={form.state} onChange={handleChange} onBlur={handleBlur}
                className={`${ic('state')} ${autoFilled('state') ? '!border-emerald-300 !bg-emerald-50/40' : ''}`}
                placeholder="Maharashtra" />
              {errors.state && touched.state && <p className="mt-1 text-xs text-red-500">{errors.state}</p>}
            </div>
          </div>

          {form.pincode?.length === 6 && pincodeStatus !== 'idle' && (
            <div className={`flex items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-semibold ${
              pincodeStatus === 'checking'
                ? 'bg-gray-50 text-gray-500'
                : pincodeStatus === 'serviceable'
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-amber-50 text-amber-700'
            }`}>
              {pincodeStatus === 'checking' ? (
                <>
                  <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Checking serviceability…
                </>
              ) : (
                <>
                  <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white ${
                    pincodeStatus === 'serviceable' ? 'bg-emerald-500' : 'bg-amber-400'
                  }`}>
                    <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      {pincodeStatus === 'serviceable'
                        ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                        : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 9v4m0 4h.01" />}
                    </svg>
                  </span>
                  {pincodeStatus === 'serviceable'
                    ? `Delivery available — ${pincodeData?.area_name ? `${pincodeData.area_name}, ` : ''}${pincodeData?.city_name || 'Your area'}${pincodeData?.state ? `, ${pincodeData.state}` : ''} 🎉`
                    : pincodeApiMessage || 'Delivery not available for this pincode. Coming soon!'}
                </>
              )}
            </div>
          )}

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold text-gray-500">GPS Coordinates <span className="font-normal text-gray-400">(optional)</span></label>
              <button
                type="button"
                onClick={handleUseLocation}
                className="flex items-center gap-1 rounded-lg bg-primary-50 px-2.5 py-1 text-[11px] font-bold text-primary-600 transition hover:bg-primary-100"
              >
                <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                Use My Location
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <input name="latitude" type="number" step="any" value={form.latitude} onChange={handleChange} onBlur={handleBlur}
                  className={ic('latitude')} placeholder="Latitude (18.5204)" />
                {errors.latitude && touched.latitude && <p className="mt-1 text-xs text-red-500">{errors.latitude}</p>}
              </div>
              <div>
                <input name="longitude" type="number" step="any" value={form.longitude} onChange={handleChange} onBlur={handleBlur}
                  className={ic('longitude')} placeholder="Longitude (73.8567)" />
                {errors.longitude && touched.longitude && <p className="mt-1 text-xs text-red-500">{errors.longitude}</p>}
              </div>
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-gray-100 bg-gray-50 px-4 py-3 transition hover:bg-primary-50/40">
            <input name="is_default" type="checkbox" checked={form.is_default} onChange={handleChange}
              className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500" />
            <div>
              <p className="text-sm font-semibold text-gray-800">Set as default address</p>
              <p className="text-xs text-gray-400">Used automatically at checkout</p>
            </div>
          </label>
        </div>

        <div className="sticky bottom-0 flex gap-3 border-t border-gray-100 bg-white px-6 py-4">
          <button type="button" onClick={onCancel}
            className="flex-1 rounded-xl border border-gray-200 py-3 text-sm font-semibold text-gray-600 transition hover:bg-gray-50">
            Cancel
          </button>
          <button
            type="submit"
            disabled={
              loading ||
              pincodeStatus === 'not_serviceable' ||
              pincodeStatus === 'checking' ||
              pincodeStatus === 'error'
            }
            className="flex-1 rounded-xl bg-primary-600 py-3 text-sm font-bold text-white shadow-md shadow-primary-600/20 transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading
              ? 'Saving…'
              : pincodeStatus === 'checking'
                ? 'Verifying pincode…'
                : 'Save Address'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddressFormModal;
