import React from "react";
import { FaTruck, FaBolt, FaCalendarAlt, FaMotorcycle } from "react-icons/fa";
import SlotDropdown from "../../../components/Products/SlotDropdown";

/**
 * CartDeliveryOptions
 * Dynamically displays delivery options (Standard, Express, Scheduled, etc.)
 * purely from the backend API response without static filler descriptions.
 */
const CartDeliveryOptions = ({
  deliveryOption = "",
  onSelectDeliveryOption,
  selectedTimeSlot = "",
  onSelectTimeSlot,
  deliveryOptions = [],
  deliveryFee = 0,
}) => {
  // Dynamic fallback matching backend API shape
  const defaultOptions = [
    { type: "STANDARD", fee: 0 },
    { type: "EXPRESS", fee: Number(deliveryFee) || 0 },
    { type: "SCHEDULED", fee: 0, slots: [] },
  ];

  const optionsToRender =
    Array.isArray(deliveryOptions) && deliveryOptions.length > 0
      ? deliveryOptions
      : defaultOptions;

  const getOptionMeta = (type) => {
    const upper = String(type || "").trim().toUpperCase();
    switch (upper) {
      case "EXPRESS":
        return {
          title: "Express Delivery",
          icon: FaBolt,
        };
      case "STANDARD":
        return {
          title: "Standard Delivery",
          icon: FaTruck,
        };
      case "SCHEDULED":
        return {
          title: "Scheduled Delivery",
          icon: FaCalendarAlt,
        };
      case "INSTANT":
      case "FAST":
        return {
          title: "Instant Delivery",
          icon: FaMotorcycle,
        };
      default:
        return {
          title: `${upper.charAt(0) + upper.slice(1).toLowerCase()} Delivery`,
          icon: FaTruck,
        };
    }
  };

  // Responsive grid class based on number of options
  const gridClass =
    optionsToRender.length >= 3
      ? "grid-cols-1 md:grid-cols-3"
      : optionsToRender.length === 2
      ? "grid-cols-1 md:grid-cols-2"
      : "grid-cols-1";

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5 shadow-xs">
      <div className="mb-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-[#046a38]">
            <FaTruck className="h-4 w-4" />
          </div>
          <h2 className="text-base font-bold text-gray-900">
            Delivery Options
          </h2>
        </div>
        <span className="text-xs font-semibold text-gray-500">
          {optionsToRender.length} {optionsToRender.length === 1 ? "Option" : "Options"} Available
        </span>
      </div>

      <div className={`grid gap-3.5 ${gridClass}`}>
        {optionsToRender.map((opt) => {
          const typeStr = String(opt.type || "").trim();
          const typeUpper = typeStr.toUpperCase();
          const typeLower = typeStr.toLowerCase();
          const isSelected =
            String(deliveryOption || "").trim().toLowerCase() === typeLower;
          const feeNum = Number(opt.fee ?? 0);
          const meta = getOptionMeta(typeUpper);
          const Icon = meta.icon;
          const slots = Array.isArray(opt.slots) ? opt.slots : [];

          // Use API label/name if provided, otherwise standard title
          const displayTitle = opt.label || opt.name || meta.title;

          return (
            <div
              key={typeUpper}
              onClick={() => {
                onSelectDeliveryOption(typeLower, feeNum);
                // If this option has slots and none selected, auto-pick first available
                if (slots.length > 0 && !selectedTimeSlot && onSelectTimeSlot) {
                  const firstSlot = slots[0];
                  const firstSlotVal = firstSlot.value || firstSlot.label;
                  const firstSlotId =
                    firstSlot.slot_id != null ? Number(firstSlot.slot_id) : 1;
                  if (firstSlotVal) onSelectTimeSlot(firstSlotVal, firstSlotId);
                }
              }}
              className={`group relative flex flex-col justify-between cursor-pointer rounded-xl border p-4 transition-all duration-200 ${
                isSelected
                  ? "border-2 border-[#046a38] bg-emerald-50/20 shadow-xs ring-1 ring-[#046a38]/20"
                  : "border-gray-200 bg-white hover:border-emerald-300 hover:shadow-xs"
              }`}
            >
              {/* Top Row: Radio + Title + Icon */}
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {/* Custom Radio Circle */}
                    <div
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors ${
                        isSelected
                          ? "border-[#046a38] bg-white"
                          : "border-gray-300 group-hover:border-gray-400"
                      }`}
                    >
                      {isSelected && (
                        <div className="h-2 w-2 rounded-full bg-[#046a38]" />
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-gray-900 leading-snug truncate">
                      {displayTitle}
                    </h3>
                  </div>

                  <div
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                      isSelected
                        ? "bg-[#046a38] text-white shadow-xs"
                        : "bg-gray-100 text-gray-600 group-hover:bg-emerald-50 group-hover:text-[#046a38]"
                    } transition-colors`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                </div>

                {/* Dynamic API description only if explicitly provided in backend payload */}
                {opt.description && (
                  <p className="mt-1 pl-6.5 text-[11px] text-gray-500">
                    {opt.description}
                  </p>
                )}
              </div>

              {/* Dynamic Time Slot Selector (for options with slots) */}
              {(slots.length > 0 || typeUpper === "SCHEDULED") && (
                <div className="mt-3 pl-6.5" onClick={(e) => e.stopPropagation()}>
                  <SlotDropdown
                    value={selectedTimeSlot}
                    slots={slots}
                    onChange={(slotVal, slotId) => {
                      if (onSelectTimeSlot) onSelectTimeSlot(slotVal, slotId);
                      onSelectDeliveryOption(typeLower, feeNum);
                    }}
                  />
                </div>
              )}

              {/* Bottom Row: Delivery Fee */}
              <div className="mt-3.5 flex items-center justify-between border-t border-gray-100 pt-2.5 pl-6.5">
                <span className="text-xs text-gray-500 font-medium">
                  Delivery Fee:
                </span>
                <span
                  className={`text-xs font-extrabold ${
                    feeNum === 0 ? "text-[#046a38]" : "text-gray-900"
                  }`}
                >
                  {feeNum === 0 ? "FREE" : `₹${feeNum.toFixed(2)}`}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default CartDeliveryOptions;
