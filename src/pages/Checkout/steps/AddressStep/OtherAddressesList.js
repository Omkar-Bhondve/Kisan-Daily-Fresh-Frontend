import React, { useState } from "react";
import SavedAddressCard from "../components/SavedAddressCard";

const OtherAddressesList = ({
  otherAddresses,
  selectedId,
  showForm,
  onSelect,
  onEdit,
  onDelete,
  onAddNew,
}) => {
  const [showOtherAddresses, setShowOtherAddresses] = useState(false);

  if (otherAddresses.length === 0) return null;

  return (
    <div className="mb-6">
      <button
        type="button"
        onClick={() => setShowOtherAddresses(!showOtherAddresses)}
        className="mb-3 flex w-full items-center justify-between rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 transition-all hover:border-primary-300 hover:bg-primary-50"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-600 text-white">
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
          </div>
          <div className="text-left">
            <p className="text-sm font-bold text-gray-900">
              Saved Addresses ({otherAddresses.length})
            </p>
            <p className="text-xs text-gray-500">
              {showOtherAddresses ? "Tap to collapse" : "Tap to view"}
            </p>
          </div>
        </div>
        <div className={`transform transition-transform duration-300 ${showOtherAddresses ? "rotate-180" : ""}`}>
          <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </button>

      <div
        className={`overflow-hidden transition-all duration-300 ease-in-out ${
          showOtherAddresses ? "max-h-[2000px] opacity-100" : "max-h-0 opacity-0"
        }`}
      >
        <div className="space-y-3">
          {otherAddresses.map((addr) => (
            <SavedAddressCard
              key={addr.id}
              addr={addr}
              selectedId={selectedId}
              showForm={showForm}
              onSelect={() => onSelect(addr)}
              onEdit={() => onEdit(addr)}
              onDelete={() => onDelete(addr.id)}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            setShowOtherAddresses(false);
            onAddNew();
          }}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed py-3 text-sm font-bold transition-all
            border-primary-400 bg-primary-50 text-primary-600 hover:border-primary-500 hover:bg-primary-100"
        >
          <svg
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 4v16m8-8H4"
            />
          </svg>
          Add New Address
        </button>
      </div>
    </div>
  );
};

export default OtherAddressesList;
