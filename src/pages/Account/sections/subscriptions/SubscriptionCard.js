import React from "react";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import PauseCircleOutlineOutlinedIcon from "@mui/icons-material/PauseCircleOutlineOutlined";
import PlayCircleOutlineOutlinedIcon from "@mui/icons-material/PlayCircleOutlineOutlined";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import PaymentsOutlinedIcon from "@mui/icons-material/PaymentsOutlined";
import StatusPill from "./StatusPill";
import { PLAN_TYPES, formatDate, price, labelFrom } from "./subscriptionUtils";

const SubscriptionCard = ({
  subscription,
  onDetail,
  onPause,
  onResume,
  onEdit,
  onCancel,
  onSetupAutopay,
  actionLoading,
}) => {
  const status = String(subscription.status || "").toLowerCase();
  const canPause = status === "active";
  const canResume = status === "paused";
  const canEdit = ["active", "paused"].includes(status);
  const canCancel = !["completed", "cancelled"].includes(status);
  const canSetupAutopay =
    status === "pending_mandate" &&
    String(subscription.payment_method || "").toLowerCase() === "upi_autopay";

  return (
    <div className="overflow-hidden rounded-3xl border border-gray-100 bg-white p-3 shadow-md shadow-black/5 transition hover:shadow-lg sm:rounded-2xl sm:p-5">
      <div className="flex gap-3 sm:gap-4">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gray-50 sm:h-20 sm:w-20">
          {subscription.image1 ? (
            <img
              src={subscription.image1}
              alt={subscription.product_name}
              className="h-full w-full object-contain"
            />
          ) : (
            <Inventory2OutlinedIcon className="text-gray-300" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="mb-3 flex flex-wrap items-start justify-between gap-2 sm:mb-2">
            <div className="min-w-0">
              <h3 className="line-clamp-2 text-sm font-extrabold leading-snug text-gray-900 sm:text-base">
                {subscription.product_name || "Milk Subscription"}
              </h3>
              {(subscription.variant_name || subscription.unit_name) && (
                <span className="mt-1 inline-flex items-center gap-1 rounded-lg bg-primary-50 px-2 py-0.5 text-[11px] font-bold text-primary-700 sm:px-2.5 sm:text-xs">
                  <span className="text-primary-400">Size:</span>{" "}
                  {subscription.variant_name || subscription.unit_name}
                </span>
              )}
            </div>
            <StatusPill status={subscription.status} />
          </div>

          <div className="grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-4 sm:text-xs">
            <div className="rounded-xl bg-gray-50 px-2.5 py-2 sm:px-3">
              <p className="font-bold uppercase tracking-wide text-gray-400 sm:normal-case sm:tracking-normal">Qty</p>
              <p className="font-extrabold text-gray-800">
                {subscription.quantity} {subscription.quantity_unit}
              </p>
            </div>
            <div className="rounded-xl bg-gray-50 px-2.5 py-2 sm:px-3">
              <p className="font-bold uppercase tracking-wide text-gray-400 sm:normal-case sm:tracking-normal">Plan</p>
              <p className="font-extrabold text-gray-800">
                {labelFrom(PLAN_TYPES, subscription.plan_type)}
              </p>
            </div>
            <div className="rounded-xl bg-gray-50 px-2.5 py-2 sm:px-3">
              <p className="font-bold uppercase tracking-wide text-gray-400 sm:normal-case sm:tracking-normal">Next</p>
              <p className="font-extrabold text-gray-800">
                {formatDate(subscription.next_delivery)}
              </p>
            </div>
            <div className="rounded-xl bg-gray-50 px-2.5 py-2 sm:px-3">
              <p className="font-bold uppercase tracking-wide text-gray-400 sm:normal-case sm:tracking-normal">Amount</p>
              <p className="font-extrabold text-gray-800">
                {price(subscription.total_plan_amount)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {subscription.active_pause && (
        <div className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <p className="font-bold">
            Paused from {formatDate(subscription.active_pause.pause_from)} to{" "}
            {formatDate(subscription.active_pause.pause_to)}
          </p>
          {subscription.active_pause.reason && (
            <p className="text-xs font-semibold">
              {String(subscription.active_pause.reason).replace(/_/g, " ")}
            </p>
          )}
        </div>
      )}

      <div className="mt-3 grid grid-cols-2 gap-2 border-t border-gray-100 pt-3 sm:mt-4 sm:flex sm:flex-wrap sm:border-0 sm:pt-0">
        <button
          type="button"
          onClick={() => onDetail(subscription)}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-gray-200 px-3 py-2 text-xs font-bold text-gray-600 transition hover:bg-gray-50"
        >
          <VisibilityOutlinedIcon style={{ fontSize: 15 }} /> Details
        </button>
        {canEdit && (
          <button
            type="button"
            onClick={() => onEdit(subscription)}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-gray-200 px-3 py-2 text-xs font-bold text-gray-600 transition hover:bg-gray-50"
          >
            <EditOutlinedIcon style={{ fontSize: 15 }} /> Edit
          </button>
        )}
        {canPause && (
          <button
            type="button"
            onClick={() => onPause(subscription)}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-amber-50 px-3 py-2 text-xs font-bold text-amber-700 transition hover:bg-amber-100"
          >
            <PauseCircleOutlineOutlinedIcon style={{ fontSize: 15 }} /> Pause
          </button>
        )}
        {canResume && (
          <button
            type="button"
            onClick={() => onResume(subscription)}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-primary-50 px-3 py-2 text-xs font-bold text-primary-700 transition hover:bg-primary-100"
          >
            <PlayCircleOutlineOutlinedIcon style={{ fontSize: 15 }} /> Resume
          </button>
        )}
        {canSetupAutopay && (
          <button
            type="button"
            disabled={actionLoading}
            onClick={() => onSetupAutopay(subscription)}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50"
          >
            <PaymentsOutlinedIcon style={{ fontSize: 15 }} /> Setup AutoPay
          </button>
        )}
        {canCancel && (
          <button
            type="button"
            disabled={actionLoading}
            onClick={() => onCancel(subscription)}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-600 transition hover:bg-red-100 disabled:opacity-50 sm:ml-auto"
          >
            <DeleteOutlineOutlinedIcon style={{ fontSize: 15 }} /> Cancel
          </button>
        )}
      </div>
    </div>
  );
};

export default SubscriptionCard;
