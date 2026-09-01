import React from "react";
import CheckoutField from "../../CheckoutField";
import PincodeStatus from "../components/PincodeStatus";
import { MAX_ADDRESS_LENGTH } from "../utils/addressValidation";

const ManualAddressFields = ({
  form,
  onChange,
  field,
  touched,
  pincodeCityState,
  pincodeStatus,
  pincodeMessage,
}) => {
  return (
    <>
      <div className="sm:col-span-2">
        <CheckoutField
          label="Address Line 1"
          id="addressLine1"
          placeholder="House / Flat no., Building, Street"
          required
          maxLength={MAX_ADDRESS_LENGTH}
          {...field("addressLine1")}
        />
      </div>
      <div className="sm:col-span-2">
        <CheckoutField
          label="Address Line 2"
          id="addressLine2"
          name="addressLine2"
          value={form.addressLine2 || ""}
          onChange={onChange}
          placeholder="Area, Colony (optional)"
        />
      </div>
      <div className="flex flex-col gap-1.5 sm:col-span-2">
        <CheckoutField
          label="PIN Code"
          id="pincode"
          placeholder="411001"
          required
          {...field("pincode")}
        />
        {form.pincode?.length === 6 && (
          <PincodeStatus
            status={pincodeStatus}
            message={pincodeMessage}
          />
        )}
      </div>
      <CheckoutField
        label={`City ${pincodeCityState.city && !touched.city ? "(Auto)" : "*"}`}
        id="city"
        placeholder="Pune"
        required
        {...field("city")}
        className={pincodeCityState.city && !touched.city ? "bg-emerald-50 focus:ring-emerald-500/10 focus:border-emerald-500" : ""}
      />
      <CheckoutField
        label={`State ${pincodeCityState.state && !touched.state ? "(Auto)" : "*"}`}
        id="state"
        placeholder="Maharashtra"
        required
        {...field("state")}
        className={pincodeCityState.state && !touched.state ? "bg-emerald-50 focus:ring-emerald-500/10 focus:border-emerald-500" : ""}
      />
    </>
  );
};

export default ManualAddressFields;
