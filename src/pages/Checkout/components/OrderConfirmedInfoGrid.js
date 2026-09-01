import React from "react";
import {
  FaMapMarkerAlt,
  FaTruck,
  FaMotorcycle,
  FaCalendarAlt,
  FaBolt,
  FaHeadset,
  FaFileInvoice,
} from "react-icons/fa";

const OrderConfirmedInfoGrid = ({ order, onDownloadInvoice, onChatSupport }) => {
  const deliveryName =
    order?.delivery_name ||
    order?.delivery_address?.name ||
    order?.address?.name ||
    "";
  const deliveryAddress =
    typeof order?.delivery_address === "string"
      ? order.delivery_address
      : order?.delivery_address?.address || order?.address?.address || "";
  const deliveryCity =
    order?.delivery_city ||
    order?.delivery_address?.city ||
    order?.address?.city ||
    "";
  const deliveryState =
    order?.delivery_state ||
    order?.delivery_address?.state ||
    order?.address?.state ||
    "";
  const deliveryPincode =
    order?.delivery_pincode ||
    order?.delivery_address?.pincode ||
    order?.address?.pincode ||
    "";
  const deliveryMobile =
    order?.delivery_mobile ||
    order?.delivery_address?.mobile ||
    order?.address?.mobile ||
    "";

  // Dynamic delivery option details
  const rawDeliveryType = String(order?.delivery_type || "STANDARD").toUpperCase();
  const deliveryFeeNum = parseFloat(order?.delivery_fee ?? 0);
  const slotText =
    order?.delivery_slot_name ||
    order?.slot_name ||
    (order?.notes?.startsWith("Time slot:")
      ? order.notes.replace("Time slot:", "").trim()
      : "");

  const getDeliveryConfig = (type) => {
    switch (type) {
      case "EXPRESS":
        return {
          title: "Express Delivery (30 Min)",
          Icon: FaMotorcycle,
          colorClass: "text-amber-600",
        };
      case "SCHEDULED":
        return {
          title: "Scheduled Delivery",
          Icon: FaCalendarAlt,
          colorClass: "text-purple-600",
        };
      case "STANDARD":
        return {
          title: "Standard Delivery",
          Icon: FaTruck,
          colorClass: "text-emerald-600",
        };
      default:
        return {
          title: `${type.charAt(0) + type.slice(1).toLowerCase()} Delivery`,
          Icon: FaTruck,
          colorClass: "text-emerald-600",
        };
    }
  };

  const { title: deliveryTitle, Icon: DeliveryIcon, colorClass } =
    getDeliveryConfig(rawDeliveryType);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      {/* 1. Delivery Address Card */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-gray-900 mb-2">
            <FaMapMarkerAlt className="h-4 w-4 text-[#046a38]" />
            <span>Delivery Address</span>
          </div>
          <p className="text-xs text-gray-700 leading-relaxed font-medium">
            {deliveryName ? (
              <span className="block font-bold text-gray-900">{deliveryName}</span>
            ) : null}
            {deliveryAddress}
            {deliveryCity ? `, ${deliveryCity}` : ""}
            {deliveryState ? `, ${deliveryState}` : ""}
            {deliveryPincode ? ` - ${deliveryPincode}` : ""}
          </p>
          {deliveryMobile && (
            <p className="text-[11px] text-gray-500 mt-1 font-semibold">
              Ph: {deliveryMobile}
            </p>
          )}
        </div>
      </div>

      {/* 2. Dynamic Delivery Option Card */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-gray-900 mb-2">
            <DeliveryIcon className={`h-4 w-4 ${colorClass}`} />
            <span>Delivery Option</span>
          </div>
          <p className={`text-xs font-bold ${colorClass}`}>{deliveryTitle}</p>
          {slotText && (
            <p className="text-[11px] font-semibold text-gray-700 mt-1">
              🗓️ {slotText}
            </p>
          )}
          <p className="text-[11px] text-gray-500 mt-1 font-medium">
            {deliveryFeeNum === 0
              ? "FREE Delivery"
              : `Delivery Fee: ₹${deliveryFeeNum.toFixed(2)}`}
          </p>
        </div>
      </div>

      {/* 3. Need Help Card */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-gray-900 mb-2">
            <FaHeadset className="h-4 w-4 text-[#046a38]" />
            <span>Need Help?</span>
          </div>
          <p className="text-xs text-gray-500">
            Have questions about your order or delivery?
          </p>
        </div>
        <button
          onClick={onChatSupport}
          className="mt-3 w-full rounded-lg border border-[#046a38] py-1.5 text-xs font-bold text-[#046a38] hover:bg-emerald-50 transition"
        >
          Chat with Us
        </button>
      </div>

      {/* 4. Invoice Card */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-gray-900 mb-2">
            <FaFileInvoice className="h-4 w-4 text-[#046a38]" />
            <span>Invoice</span>
          </div>
          <p className="text-xs text-gray-500">
            Download your tax invoice for this order.
          </p>
        </div>
        <button
          onClick={onDownloadInvoice}
          className="mt-3 w-full rounded-lg bg-[#046a38] py-1.5 text-xs font-bold text-white hover:bg-[#03522b] transition shadow-sm"
        >
          Download Invoice
        </button>
      </div>
    </div>
  );
};

export default OrderConfirmedInfoGrid;
