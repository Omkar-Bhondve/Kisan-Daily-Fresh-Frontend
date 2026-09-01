import React from 'react';
import { FaBolt, FaCalendarAlt, FaClock } from 'react-icons/fa';
import { formatCurrency } from '../../../utils/cartTotals';
import {
  EXPRESS_DELIVERY_SETTINGS,
  SCHEDULED_DELIVERY_SETTINGS,
} from '../checkoutConstants';

const DeliveryStep = ({ deliveryType, selectedSlotId, onDeliveryTypeChange, onSlotChange, onNext }) => {
  const isExpress = deliveryType === 'express';

  return (
    <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-xl shadow-black/5 sm:p-8">
      <h2 className="mb-2 flex items-center gap-3 text-xl font-extrabold text-gray-900">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-100 text-sm font-black text-primary-600">
          3
        </span>
        Choose Delivery
      </h2>
      <p className="mb-6 text-sm text-gray-500">Select when you would like your order delivered.</p>

      <div className="space-y-4">
        <button
          type="button"
          onClick={() => onDeliveryTypeChange('express')}
          className={`flex w-full items-start gap-4 rounded-2xl border-2 p-4 text-left transition-all ${
            isExpress
              ? 'border-primary-500 bg-primary-50 shadow-md shadow-primary-500/10'
              : 'border-gray-100 bg-gray-50 hover:border-primary-200'
          }`}
        >
          <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${isExpress ? 'bg-primary-600 text-white' : 'bg-white text-primary-600'}`}>
            <FaBolt className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <span className="font-bold text-gray-900">Express Delivery</span>
              <span className="font-extrabold text-primary-700">{formatCurrency(EXPRESS_DELIVERY_SETTINGS.deliveryCharge)}</span>
            </span>
            <span className="mt-1 flex items-center gap-1.5 text-xs text-gray-500">
              <FaClock className="h-3 w-3" />
              Delivery within {EXPRESS_DELIVERY_SETTINGS.estimatedMinutes} minutes of placing the order.
            </span>
          </span>
          <span className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${isExpress ? 'border-primary-500 bg-primary-500' : 'border-gray-300'}`}>
            {isExpress && <span className="h-2 w-2 rounded-full bg-white" />}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onDeliveryTypeChange('scheduled')}
          className={`flex w-full items-start gap-4 rounded-2xl border-2 p-4 text-left transition-all ${
            !isExpress
              ? 'border-primary-500 bg-primary-50 shadow-md shadow-primary-500/10'
              : 'border-gray-100 bg-gray-50 hover:border-primary-200'
          }`}
        >
          <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${!isExpress ? 'bg-primary-600 text-white' : 'bg-white text-primary-600'}`}>
            <FaCalendarAlt className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <span className="font-bold text-gray-900">Scheduled Time Slot</span>
              <span className="font-extrabold text-primary-700">{formatCurrency(SCHEDULED_DELIVERY_SETTINGS.deliveryCharge)}</span>
            </span>
            <span className="mt-1 block text-xs text-gray-500">Choose a delivery window that suits you.</span>
          </span>
          <span className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${!isExpress ? 'border-primary-500 bg-primary-500' : 'border-gray-300'}`}>
            {!isExpress && <span className="h-2 w-2 rounded-full bg-white" />}
          </span>
        </button>

        {!isExpress && (
          <div className="rounded-2xl border border-primary-100 bg-primary-50/50 p-4">
            <p className="mb-3 text-sm font-bold text-gray-800">Available time slots</p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {SCHEDULED_DELIVERY_SETTINGS.timeSlots.map((slot) => {
                const isSelected = selectedSlotId === slot.id;
                return (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() => onSlotChange(slot.id)}
                    className={`flex items-center justify-between rounded-xl border px-3 py-3 text-left text-sm font-semibold transition-colors ${
                      isSelected
                        ? 'border-primary-500 bg-white text-primary-700'
                        : 'border-transparent bg-white/70 text-gray-600 hover:border-primary-200'
                    }`}
                    aria-pressed={isSelected}
                  >
                    {slot.label}
                    {isSelected && <FaClock className="h-3.5 w-3.5 shrink-0 text-primary-600" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onNext}
        className="mt-8 w-full rounded-2xl bg-primary-600 py-4 text-base font-bold text-white shadow-lg shadow-primary-600/30 transition-all hover:-translate-y-0.5 hover:bg-primary-700 active:scale-95"
      >
        Continue to Payment →
      </button>
    </div>
  );
};

export default DeliveryStep;
