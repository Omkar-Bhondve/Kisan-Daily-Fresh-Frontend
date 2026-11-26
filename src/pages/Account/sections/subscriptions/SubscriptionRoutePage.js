import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { FaSpinner } from "react-icons/fa";
import useStore from "../../../../store/useStore";
import StatusPill from "./StatusPill";
import { Field, SelectField, inputClass } from "./FormFields";
import {
  PAUSE_REASONS,
  PLAN_TYPES,
  formatDate,
  formatDeliverySlot,
  formatMeasure,
  getSubscriptionDailyQuantity,
  formatSubscriptionFrequency,
  formatSubscriptionPayment,
  formatVariantSize,
  labelFrom,
  price,
  tomorrowIso,
} from "./subscriptionUtils";

const panelClass = "rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6";
const buttonClass = "rounded-xl px-4 py-2.5 text-sm font-bold transition disabled:opacity-50";
const hasValue = (value) =>
  value != null &&
  (typeof value !== "string" || value.trim() !== "") &&
  (!Array.isArray(value) || value.length > 0);

const SubscriptionRoutePage = () => {
  const { subscriptionId, action = "view" } = useParams();
  const navigate = useNavigate();
  const {
    subscription_detail: subscription,
    subscription_detail_loading: detailLoading,
    subscription_deliveries: deliveryPage,
    subscription_deliveries_loading: deliveriesLoading,
    subscription_action_loading: actionLoading,
    subscriptions_error: detailError,
    subscription_config: config,
    fetchSubscriptionDetail,
    fetchSubscriptionDeliveries,
    fetchSubscriptionConfig,
    sendSubscriptionModifyOtp,
    changeSubscriptionQuantity,
    changeSubscriptionPlan,
    pauseSubscription,
  } = useStore();
  const [activeTab, setActiveTab] = useState("details");
  const [otpRequested, setOtpRequested] = useState(false);
  const [otpSending, setOtpSending] = useState(false);
  const [otpError, setOtpError] = useState(false);
  const [form, setForm] = useState(null);
  const [formSubscriptionId, setFormSubscriptionId] = useState(null);
  const [pauseForm, setPauseForm] = useState({
    pause_from: tomorrowIso(),
    pause_to: tomorrowIso(),
    reason: "temporary_pause",
    comments: "",
  });

  useEffect(() => {
    fetchSubscriptionDetail(subscriptionId).catch((error) =>
      toast.error(error.message || "Could not load this subscription"),
    );
    fetchSubscriptionConfig();
  }, [fetchSubscriptionDetail, fetchSubscriptionConfig, subscriptionId]);

  useEffect(() => {
    if (!subscription || String(subscription.subscription_id) !== String(subscriptionId)) return;
    if (String(formSubscriptionId) === String(subscriptionId)) return;
    setForm({
      quantity: Math.max(1, Math.round(Number(subscription.quantity || 1))),
      morning_quantity: Math.max(1, Math.round(Number(subscription.morning_quantity || 1))),
      evening_quantity: Math.max(1, Math.round(Number(subscription.evening_quantity || 1))),
      plan_type: subscription.plan_type || "monthly",
      otp: "",
    });
    setFormSubscriptionId(subscriptionId);
  }, [subscription, subscriptionId, formSubscriptionId]);

  useEffect(() => {
    if (activeTab === "deliveries") {
      fetchSubscriptionDeliveries(subscriptionId, { page: 1, limit: 20 }).catch((error) =>
        toast.error(error.message || "Could not load delivery history"),
      );
    }
  }, [activeTab, fetchSubscriptionDeliveries, subscriptionId]);

  const plans = useMemo(() => {
    const rows = (config?.plans || []).map((item) => ({
      value: String(item.plan_key || item.value || "monthly").toLowerCase(),
      label: item.plan_name || item.label || item.plan_key || "Monthly",
    }));
    return rows.length ? rows : PLAN_TYPES;
  }, [config?.plans]);
  const goToList = () => navigate("/account/subscriptions");
  const updateForm = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const handleSendOtp = async () => {
    setOtpSending(true);
    setOtpRequested(false);
    setOtpError(false);
    updateForm("otp", "");
    try {
      const result = await sendSubscriptionModifyOtp(subscriptionId);
      setOtpRequested(true);
      toast.success(result?.message || "Verification code sent to your registered mobile");
    } catch (error) {
      toast.error(error.message || "Could not send verification code");
    } finally {
      setOtpSending(false);
    }
  };

  const isTwiceADay = String(subscription?.frequency || "").toLowerCase() === "twice_a_day";

  const handleEditSubmit = async (event) => {
    event.preventDefault();
    if (!otpRequested || !form?.otp?.trim()) {
      setOtpError(true);
      toast.error("Request and enter the verification OTP first");
      return;
    }
    const quantityChanged = isTwiceADay
      ? Number(form.morning_quantity) !== Number(subscription.morning_quantity) ||
        Number(form.evening_quantity) !== Number(subscription.evening_quantity)
      : Number(form.quantity) !== Number(subscription.quantity);
    const planChanged = form.plan_type !== subscription.plan_type;
    if (!quantityChanged && !planChanged) {
      toast("There are no changes to save");
      return;
    }
    try {
      if (quantityChanged) {
        await changeSubscriptionQuantity(subscriptionId,
          isTwiceADay
            ? {
                morning_quantity: Math.max(1, Math.round(Number(form.morning_quantity || 1))),
                evening_quantity: Math.max(1, Math.round(Number(form.evening_quantity || 1))),
                otp: form.otp,
              }
            : {
                quantity: Math.max(1, Math.round(Number(form.quantity || 1))),
                otp: form.otp,
              }
        );
      }
      if (planChanged) {
        await changeSubscriptionPlan(subscriptionId, {
          plan_type: form.plan_type,
          otp: form.otp,
        });
      }
      const refreshedSubscription = await fetchSubscriptionDetail(subscriptionId);
      setForm({
        quantity: Math.max(1, Math.round(Number(refreshedSubscription.quantity || 1))),
        morning_quantity: Math.max(1, Math.round(Number(refreshedSubscription.morning_quantity || 1))),
        evening_quantity: Math.max(1, Math.round(Number(refreshedSubscription.evening_quantity || 1))),
        plan_type: refreshedSubscription.plan_type || "monthly",
        otp: "",
      });
      setOtpRequested(false);
      toast.success("Subscription updated");
      navigate(`/account/subscriptions/${subscriptionId}/view`, { replace: true });
    } catch (error) {
      toast.error(error.message || "Could not update subscription");
    }
  };

  const handlePauseSubmit = async (event) => {
    event.preventDefault();
    if (pauseForm.pause_to < pauseForm.pause_from) {
      toast.error("Pause end date must be on or after the start date");
      return;
    }
    try {
      const response = await pauseSubscription(subscriptionId, pauseForm);
      toast.success(response?.message || "Subscription paused");
      goToList();
    } catch (error) {
      toast.error(error.message || "Could not pause subscription");
    }
  };

  const changePage = (page) =>
    fetchSubscriptionDeliveries(subscriptionId, { page, limit: deliveryPage.limit || 20 }).catch((error) =>
      toast.error(error.message || "Could not load delivery history"),
    );

  const isCorrectSubscription = subscription && String(subscription.subscription_id) === String(subscriptionId);
  const loading = detailLoading || (!isCorrectSubscription && !detailError);
  const pageTitle = action === "edit" ? "Edit subscription" : action === "pause" ? "Pause subscription" : "Subscription details";
  const address = subscription?.address;
  const addressText = [
    ...(typeof address === "string" ? [address] : [address?.address_line, address?.address]),
    subscription?.city,
    subscription?.state,
    subscription?.pincode,
  ].filter(hasValue).join(", ");
  const deliveryName =
    subscription?.name ||
    subscription?.customer_name ||
    subscription?.recipient_name ||
    address?.name;
  const deliveryPhone =
    subscription?.mobile ||
    subscription?.phone ||
    subscription?.customer_mobile ||
    address?.mobile;
  const deliveryAddressText =
    addressText ||
    (hasValue(subscription?.delivery_address) ? subscription.delivery_address : "");
  const hasDeliveryAddress = [
    deliveryAddressText,
    deliveryName,
    deliveryPhone,
  ].some(hasValue);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 py-2 sm:py-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to="/account/subscriptions" className="text-sm font-bold text-primary-700 hover:text-primary-800">← My subscriptions</Link>
          <h1 className="mt-2 text-2xl font-extrabold text-gray-900">{pageTitle}</h1>
          {isCorrectSubscription && <p className="mt-1 text-sm text-gray-500">{subscription.product_name} · {subscription.subscription_code || subscription.subscription_number || `#${subscription.subscription_id}`}</p>}
        </div>
        {isCorrectSubscription && <StatusPill status={subscription.status} />}
      </div>

      {loading ? (
        <div className={`${panelClass} flex min-h-48 items-center justify-center`}><FaSpinner className="h-6 w-6 animate-spin text-primary-600" /></div>
      ) : !isCorrectSubscription ? (
        <div className={`${panelClass} text-center`}>
          <p className="text-sm font-semibold text-red-600">{detailError || "This subscription could not be found."}</p>
          <button type="button" onClick={goToList} className={`${buttonClass} mt-4 bg-primary-600 text-white`}>Back to subscriptions</button>
        </div>
      ) : (
        <>
          {action === "view" && (
            <div className="flex flex-wrap gap-2">
              <button className={`${buttonClass} bg-primary-600 text-white hover:bg-primary-700`} onClick={() => navigate(`/account/subscriptions/${subscriptionId}/edit`)}>Edit subscription</button>
              {String(subscription.status).toLowerCase() === "active" && <button className={`${buttonClass} bg-amber-100 text-amber-800 hover:bg-amber-200`} onClick={() => navigate(`/account/subscriptions/${subscriptionId}/pause`)}>Pause</button>}
              {String(subscription.status).toLowerCase() === "paused" && <button className={`${buttonClass} bg-primary-50 text-primary-700`} onClick={() => navigate(`/account/subscriptions/${subscriptionId}/edit`)}>Edit subscription</button>}
            </div>
          )}

          {action === "edit" && form && (
            <div className="space-y-5">
              <form onSubmit={handleEditSubmit} className={`${panelClass} space-y-5`}>
                <div>
                  <h2 className="text-lg font-extrabold text-gray-900">Edit quantity or plan</h2>
                  <p className="mt-1 text-xs text-gray-500">Adjust your delivery quantity or choose a plan that works better for you.</p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                {isTwiceADay ? (
                  <>
                    {[["morning_quantity", "Morning Quantity"], ["evening_quantity", "Evening Quantity"]].map(([field, label]) => (
                      <Field key={field} label={`${label} (${subscription.quantity_unit || subscription.unit_name || "unit"})`}>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => updateForm(field, Math.max(1, Number(form[field] || 1) - 1))}
                            disabled={Number(form[field]) <= 1}
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white text-base font-bold text-gray-700 transition hover:bg-gray-100 disabled:opacity-40"
                          >−</button>
                          <input
                            type="number"
                            min="1"
                            step="1"
                            required
                            value={form[field]}
                            onChange={(event) => {
                              const val = event.target.value;
                              if (val === "") { updateForm(field, ""); return; }
                              const parsed = parseInt(val, 10);
                              updateForm(field, isNaN(parsed) ? 1 : Math.max(1, parsed));
                            }}
                            onBlur={() => { if (!form[field] || Number(form[field]) < 1) updateForm(field, 1); }}
                            className={`${inputClass} text-center font-bold`}
                          />
                          <button
                            type="button"
                            onClick={() => updateForm(field, Number(form[field] || 1) + 1)}
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white text-base font-bold text-gray-700 transition hover:bg-gray-100"
                          >+</button>
                        </div>
                      </Field>
                    ))}
                  </>
                ) : (
                  <Field label={`Quantity (${subscription.quantity_unit || subscription.unit_name || "unit"})`}>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateForm("quantity", Math.max(1, Number(form.quantity || 1) - 1))}
                        disabled={Number(form.quantity) <= 1}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white text-base font-bold text-gray-700 transition hover:bg-gray-100 disabled:opacity-40"
                      >−</button>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        required
                        value={form.quantity}
                        onChange={(event) => {
                          const val = event.target.value;
                          if (val === "") { updateForm("quantity", ""); return; }
                          const parsed = parseInt(val, 10);
                          updateForm("quantity", isNaN(parsed) ? 1 : Math.max(1, parsed));
                        }}
                        onBlur={() => { if (!form.quantity || Number(form.quantity) < 1) updateForm("quantity", 1); }}
                        className={`${inputClass} text-center font-bold`}
                      />
                      <button
                        type="button"
                        onClick={() => updateForm("quantity", Number(form.quantity || 1) + 1)}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white text-base font-bold text-gray-700 transition hover:bg-gray-100"
                      >+</button>
                    </div>
                  </Field>
                )}
                <Field label="Plan"><SelectField value={form.plan_type} onChange={(event) => updateForm("plan_type", event.target.value)}>{plans.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</SelectField></Field>
                </div>
                <div className="rounded-xl border border-primary-100 bg-primary-50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div><p className="text-sm font-extrabold text-gray-900">Verify your changes</p><p className="mt-1 text-xs text-gray-600">For your security, enter the verification code sent to your registered mobile number.</p></div>
                    <button type="button" onClick={handleSendOtp} disabled={otpSending || actionLoading} className={`${buttonClass} bg-white text-primary-700`}>{otpSending ? "Sending…" : otpRequested ? "Resend OTP" : "Send OTP"}</button>
                  </div>
                  <input
                    className={`${inputClass} mt-3 max-w-sm ${otpError ? "!border-red-500 focus:!border-red-500 focus:!ring-red-100" : ""}`}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={8}
                    placeholder="Enter OTP"
                    value={form.otp}
                    aria-invalid={otpError}
                    aria-describedby={otpError ? "subscription-otp-error" : undefined}
                    onChange={(event) => {
                      const otp = event.target.value.replace(/\D/g, "");
                      updateForm("otp", otp);
                      if (otpRequested && otp.trim()) setOtpError(false);
                    }}
                  />
                  {otpError && (
                    <p id="subscription-otp-error" className="mt-1 text-xs font-medium text-red-600" role="alert">
                      Request and enter the verification code before saving.
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2"><button type="button" onClick={() => navigate(`/account/subscriptions/${subscriptionId}/view`)} className={`${buttonClass} border border-gray-200 text-gray-700`}>Back</button><button type="submit" disabled={actionLoading} className={`${buttonClass} bg-primary-600 text-white hover:bg-primary-700`}>{actionLoading ? "Saving…" : "Save changes"}</button></div>
              </form>
            </div>
          )}

          {action === "pause" && (
            <form onSubmit={handlePauseSubmit} className={`${panelClass} space-y-5`}>
              <p className="text-sm text-gray-600">Choose the dates when deliveries should be paused. Your subscription details will update once the pause is confirmed.</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Pause from"><input type="date" min={tomorrowIso()} value={pauseForm.pause_from} onChange={(event) => setPauseForm((current) => ({ ...current, pause_from: event.target.value, pause_to: current.pause_to < event.target.value ? event.target.value : current.pause_to }))} className={inputClass} required /></Field>
                <Field label="Pause to"><input type="date" min={pauseForm.pause_from || tomorrowIso()} value={pauseForm.pause_to} onChange={(event) => setPauseForm((current) => ({ ...current, pause_to: event.target.value }))} className={inputClass} required /></Field>
                <Field label="Reason"><SelectField value={pauseForm.reason} onChange={(event) => setPauseForm((current) => ({ ...current, reason: event.target.value }))}>{PAUSE_REASONS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</SelectField></Field>
                <Field label="Comments"><textarea rows={3} maxLength={200} value={pauseForm.comments} onChange={(event) => setPauseForm((current) => ({ ...current, comments: event.target.value }))} className={inputClass} placeholder="Optional note" /></Field>
              </div>
              <div className="flex flex-wrap gap-2"><button type="button" onClick={() => navigate(`/account/subscriptions/${subscriptionId}/view`)} className={`${buttonClass} border border-gray-200 text-gray-700`}>Back</button><button type="submit" disabled={actionLoading} className={`${buttonClass} bg-amber-500 text-white hover:bg-amber-600`}>{actionLoading ? "Pausing…" : "Confirm pause"}</button></div>
            </form>
          )}

          {action === "view" && (
            <>
              <div className={panelClass}>
                <div className="mb-4 flex flex-wrap gap-2">
                  {[{ key: "details", label: "Details" }, { key: "deliveries", label: "Delivery history" }].map((tab) => <button type="button" key={tab.key} onClick={() => setActiveTab(tab.key)} className={`${buttonClass} ${activeTab === tab.key ? "bg-primary-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}>{tab.label}</button>)}
                </div>
                {activeTab === "details" ? (
                  <div className="space-y-5">
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {[
                        ["Product", subscription.product_name],
                        ["Variant", formatVariantSize(subscription)],
                        [
                          String(subscription.frequency).toLowerCase() === "twice_a_day" ? "Daily total" : "Quantity per delivery",
                          hasValue(getSubscriptionDailyQuantity(subscription))
                            ? formatMeasure(getSubscriptionDailyQuantity(subscription))
                            : null,
                        ],
                        ["Frequency", hasValue(subscription.frequency) ? formatSubscriptionFrequency(subscription.frequency) : null],
                        ["Plan", hasValue(subscription.plan_type) ? labelFrom(plans, subscription.plan_type) : null],
                        ["Delivery slot", hasValue(subscription.delivery_slot) ? formatDeliverySlot(subscription.delivery_slot) : null],
                        ["Payment method", hasValue(subscription.payment_method) ? formatSubscriptionPayment(subscription.payment_method) : null],
                        [
                          "Morning delivery",
                          [
                            hasValue(subscription.morning_quantity)
                              ? formatMeasure(subscription.morning_quantity, subscription.quantity_unit || subscription.unit_name)
                              : null,
                            hasValue(subscription.morning_slot) ? formatDeliverySlot(subscription.morning_slot) : null,
                          ].filter(hasValue).join(" · "),
                        ],
                        [
                          "Evening delivery",
                          [
                            hasValue(subscription.evening_quantity)
                              ? formatMeasure(subscription.evening_quantity, subscription.quantity_unit || subscription.unit_name)
                              : null,
                            hasValue(subscription.evening_slot) ? formatDeliverySlot(subscription.evening_slot) : null,
                          ].filter(hasValue).join(" · "),
                        ],
                        ["Start date", hasValue(subscription.start_date) ? formatDate(subscription.start_date) : null],
                        ["End date", hasValue(subscription.end_date) ? formatDate(subscription.end_date) : null],
                        ["Created", hasValue(subscription.created_at) ? formatDate(subscription.created_at) : null],
                        ["Next delivery", hasValue(subscription.next_delivery) ? formatDate(subscription.next_delivery) : null],
                        ["Unit price", hasValue(subscription.unit_price) ? price(subscription.unit_price) : null],
                        ["Next billing", hasValue(subscription.next_billing_date) ? formatDate(subscription.next_billing_date) : null],
                        [
                          "AutoPay status",
                          hasValue(subscription.cf_subscription_status)
                            ? String(subscription.cf_subscription_status).replace(/_/g, " ").toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase())
                            : null,
                        ],
                        ["Cashfree subscription", subscription.cf_subscription_id],
                        ["UPI mandate reference", subscription.cf_mandate_id],
                        ["Plan amount", hasValue(subscription.total_plan_amount) ? price(subscription.total_plan_amount) : null],
                        ["Delivered", subscription.delivered_count],
                        ["Pending", subscription.pending_count],
                      ]
                        .filter(([, value]) => hasValue(value))
                        .map(([label, value]) => (
                          <div key={label} className="rounded-xl bg-gray-50 px-4 py-3">
                            <p className="text-xs font-bold uppercase tracking-wide text-gray-400">{label}</p>
                            <p className="mt-1 break-words text-sm font-extrabold text-gray-900">{value}</p>
                          </div>
                        ))}
                    </div>
                    {hasDeliveryAddress && (
                      <div className="rounded-xl bg-primary-50 px-4 py-3">
                        <p className="text-xs font-bold uppercase tracking-wide text-primary-700">Delivery address</p>
                        {(hasValue(deliveryName) || hasValue(deliveryPhone)) && (
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 text-sm font-bold text-gray-900">
                            {hasValue(deliveryName) && <span>{deliveryName}</span>}
                            {hasValue(deliveryPhone) && (
                              <span className="font-semibold text-gray-600">
                                • {deliveryPhone}
                              </span>
                            )}
                          </div>
                        )}
                        {hasValue(deliveryAddressText) && (
                          <p className="mt-0.5 whitespace-pre-line text-sm font-semibold text-gray-800">{deliveryAddressText}</p>
                        )}
                      </div>
                    )}
                    {subscription.active_pause && [
                      subscription.active_pause.pause_from,
                      subscription.active_pause.pause_to,
                      subscription.active_pause.reason,
                      subscription.active_pause.comments,
                    ].some(hasValue) && (
                      <div className="rounded-xl border border-amber-100 bg-amber-50 px-4 py-3">
                        {[subscription.active_pause.pause_from, subscription.active_pause.pause_to].some(hasValue) && (
                          <p className="text-sm font-extrabold text-amber-900">
                            Paused {[subscription.active_pause.pause_from, subscription.active_pause.pause_to]
                              .filter(hasValue)
                              .map(formatDate)
                              .join(" – ")}
                          </p>
                        )}
                        {[subscription.active_pause.reason, subscription.active_pause.comments].some(hasValue) && (
                          <p className="text-xs text-amber-800">
                            {[
                              hasValue(subscription.active_pause.reason)
                                ? String(subscription.active_pause.reason).replace(/_/g, " ")
                                : null,
                              subscription.active_pause.comments,
                            ].filter(hasValue).join(" — ")}
                          </p>
                        )}
                      </div>
                    )}
                    {subscription.pause_history?.some((pause) =>
                      [pause.pause_from, pause.pause_to, pause.reason, pause.comments].some(hasValue)
                    ) && (
                      <div>
                        <h2 className="mb-2 text-sm font-extrabold text-gray-900">Pause history</h2>
                        <div className="space-y-2">
                          {subscription.pause_history.filter((pause) =>
                            [pause.pause_from, pause.pause_to, pause.reason, pause.comments].some(hasValue)
                          ).map((pause, index) => (
                            <div key={pause.pause_id || `${pause.pause_from}-${index}`} className="rounded-xl border border-gray-100 px-4 py-3 text-sm">
                              {[pause.pause_from, pause.pause_to].some(hasValue) && (
                                <span className="font-bold">
                                  {[pause.pause_from, pause.pause_to].filter(hasValue).map(formatDate).join(" – ")}
                                </span>
                              )}
                              {[pause.reason, pause.comments].some(hasValue) && (
                                <span className="ml-2 text-gray-500">
                                  {[
                                    hasValue(pause.reason) ? String(pause.reason).replace(/_/g, " ") : null,
                                    pause.comments,
                                  ].filter(hasValue).join(" — ")}
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div>
                    {deliveriesLoading && <div className="flex justify-center py-10"><FaSpinner className="h-5 w-5 animate-spin text-primary-600" /></div>}
                    {!deliveriesLoading && !deliveryPage.deliveries?.length && <p className="py-10 text-center text-sm text-gray-500">No delivery history found.</p>}
                    {!deliveriesLoading && deliveryPage.deliveries?.length > 0 && <div className="space-y-2">{deliveryPage.deliveries.map((delivery, index) => <div key={delivery.delivery_id || delivery.id || index} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-gray-50 px-4 py-3"><div><p className="text-sm font-bold text-gray-900">{formatDate(delivery.delivery_date || delivery.scheduled_date || delivery.date)}</p><p className="text-xs text-gray-500">{delivery.delivery_slot || delivery.slot || "Scheduled delivery"}</p></div><span className="rounded-full bg-white px-3 py-1 text-xs font-bold capitalize text-gray-700">{String(delivery.status || "scheduled").replace(/_/g, " ")}</span></div>)}</div>}
                    {deliveryPage.total > deliveryPage.limit && <div className="mt-4 flex items-center justify-between"><button type="button" disabled={deliveryPage.page <= 1 || deliveriesLoading} onClick={() => changePage(deliveryPage.page - 1)} className={`${buttonClass} bg-gray-100 text-gray-700`}>Previous</button><span className="text-xs font-bold text-gray-500">Page {deliveryPage.page}</span><button type="button" disabled={deliveryPage.page * deliveryPage.limit >= deliveryPage.total || deliveriesLoading} onClick={() => changePage(deliveryPage.page + 1)} className={`${buttonClass} bg-gray-100 text-gray-700`}>Next</button></div>}
                  </div>
                )}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
};

export default SubscriptionRoutePage;
