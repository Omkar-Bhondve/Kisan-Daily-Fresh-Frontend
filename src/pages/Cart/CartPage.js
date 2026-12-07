import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import useStore from "../../store/useStore";
import Loader from "../../components/Loader";
import { FaShoppingBag, FaHeart, FaLock } from "react-icons/fa";
import toast from "react-hot-toast";
import usePincodeCheck from "../../utils/usePincodeCheck";
import { getActivePincode } from "../../utils/location";

import CartAddressCard from "./components/CartAddressCard";
import CartDeliveryOptions from "./components/CartDeliveryOptions";
import CartProductsList from "./components/CartProductsList";
import CartBillingSummary from "./components/CartBillingSummary";
import CartCouponPanel from "./components/CartCouponPanel";
import CartStickyFooter from "./components/CartStickyFooter";
import CartSkeleton from "./components/CartSkeleton";

const cartStockKey = (item) =>
  `${item.product_id ?? item.product?.product_id ?? item.id}-${item.product_variant_id ?? item.variant_id ?? "base"}`;

const isExplicitFalse = (value) => value === false || value === 0 || value === "0" || value === "false";
const isExplicitTrue = (value) => value === true || value === 1 || value === "1" || value === "true";
const isUnavailableStockResult = (item) => {
  const status = String(item.stock_status || "").toUpperCase();
  const available = item.available_stock == null ? null : Number(item.available_stock);
  const requested = Number(item.requested_quantity ?? item.quantity ?? 1);
  if (
    isExplicitTrue(item.is_out_of_stock) ||
    isExplicitFalse(item.is_available) ||
    isExplicitFalse(item.delivery_available) ||
    isExplicitFalse(item.in_stock) ||
    ["OUT_OF_STOCK", "NOT_SERVICEABLE", "UNAVAILABLE", "SOLD_OUT", "INSUFFICIENT_STOCK"].includes(status)
  ) {
    return true;
  }

  if (available != null && Number.isFinite(requested) && requested > available) return true;
  if (available != null && available > 0) return false;
  if (available === 0) return true;
  return status !== "" && !["IN_STOCK", "AVAILABLE", "LIMITED_STOCK", "LOW_STOCK"].includes(status);
};

const CartPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const locationState = location.state || {};

  const {
    cart,
    cart_count,
    cart_meta,
    cart_loading,
    cart_error,
    fetchCart,
    incrementItem,
    decrementItem,
    removeFromCart,
    clearCart,
    addToWishlist,
    isAuthenticated,
    openAuthModal,
    is_guest_cart,
    mergeGuestCartOnLogin,
    user_addresses,
    fetchUserAddresses,
    deleteAddress,
    updateAddress,
    addresses_loading,
    userLocation,
    enteredPincode,
    setSelectedAddressId: setStoreSelectedAddressId,
    checkCartStock,
    setActiveDeliveryContext,
  } = useStore();

  const [deliveryOption, setDeliveryOption] = useState("");
  const [selectedTimeSlot, setSelectedTimeSlot] = useState(
    locationState.selectedTimeSlot || ""
  );
  const [selectedTimeSlotId, setSelectedTimeSlotId] = useState(
    locationState.selectedTimeSlotId || null
  );
  const [selectedAddressId, setSelectedAddressId] = useState(
    locationState.selectedAddressId || null
  );
  const [checkingStock, setCheckingStock] = useState(false);
  const [stockAvailability, setStockAvailability] = useState({});
  const [stockCheckLoading, setStockCheckLoading] = useState(false);
  const [stockCheckError, setStockCheckError] = useState(false);

  const selectedAddress =
    isAuthenticated && selectedAddressId != null
      ? user_addresses.find(
          (address) => String(address.address_id ?? address.id) === String(selectedAddressId)
        )
      : null;
  const defaultAddress =
    selectedAddress ||
    (isAuthenticated && user_addresses.length > 0
      ? user_addresses.find((address) => address.is_default) || user_addresses[0]
      : null);

  const locationPincode =
    enteredPincode ||
    userLocation?.pincode ||
    userLocation?.location?.pincode ||
    getActivePincode() ||
    "";
  var activePincode = String(defaultAddress?.pincode || locationPincode || "").trim();
  var activeLatitude =
    defaultAddress?.latitude ??
    userLocation?.latitude ??
    userLocation?.location?.latitude ??
    null;
  var activeLongitude =
    defaultAddress?.longitude ??
    userLocation?.longitude ??
    userLocation?.location?.longitude ??
    null;
  const {
    status: pincodeStatus,
    message: pincodeMessage,
    data: pincodeData,
  } = usePincodeCheck(activePincode);

  const handleSelectDeliveryOption = (typeLower, feeNum) => {
    setDeliveryOption(typeLower);
    // Keep the slice in sync so mutations re-fetch with the correct delivery type
    if (typeof setActiveDeliveryContext === "function") {
      setActiveDeliveryContext({
        deliveryType: typeLower,
        addressId: selectedAddressId,
        pincode: activePincode,
      });
    }
  };

  const handleSelectTimeSlot = (slotName, slotId) => {
    setSelectedTimeSlot(slotName);
    if (slotId != null) {
      setSelectedTimeSlotId(slotId);
    }
  };

  const selectedDeliveryOption = deliveryOption;

  // ── Delivery fee resolution ────────────────────────────────────────────────
  // Source of truth for per-option fees is the `delivery_options` array
  // returned by the API — it already accounts for free-delivery thresholds.
  // `cart_meta.delivery_fee` only reflects the fee for the last delivery_type
  // sent to the backend, so we look up the selected option directly from the
  // array to stay accurate whenever items are added / removed.
  const deliveryOptionsFromApi = Array.isArray(cart_meta?.delivery_options)
    ? cart_meta.delivery_options
    : [];

  const selectedOptionFromApi = selectedDeliveryOption
    ? deliveryOptionsFromApi.find(
        (opt) =>
          String(opt.type || "").trim().toLowerCase() ===
          String(selectedDeliveryOption).trim().toLowerCase()
      )
    : null;

  // Fee from the matched delivery option in the API response.
  // Falls back to `cart_meta.delivery_fee` only when the options array is
  // empty (e.g. guest cart or first load before a delivery type is selected).
  const activeDeliveryFee = selectedDeliveryOption
    ? selectedOptionFromApi != null
      ? parseFloat(selectedOptionFromApi.fee ?? 0)
      : parseFloat(cart_meta?.delivery_fee ?? 0)
    : 0;

  // Total payable = API subtotal + tax + resolved delivery fee (not the
  // backend's total_amount which may embed a stale / different delivery fee).
  const apiSubtotal  = parseFloat(cart_meta?.subtotal ?? 0);
  const apiTax       = parseFloat(cart_meta?.tax_amount ?? 0);
  const apiDiscount  = parseFloat(cart_meta?.discount_amount ?? 0);

  // MRP total and Selling Price total — computed from cart items
  const mrpTotal = cart.reduce((sum, item) => {
    const mrp = parseFloat(item.originalPrice ?? item.original_price ?? 0);
    const sp  = parseFloat(item.price ?? 0);
    const qty = parseInt(item.quantity || 1, 10);
    return sum + (mrp > 0 ? mrp : sp) * qty;
  }, 0);
  const sellingPriceTotal = cart.reduce((sum, item) => {
    return sum + parseFloat(item.price ?? 0) * parseInt(item.quantity || 1, 10);
  }, 0);
  // Item-level discount = MRP − Selling Price (> 0 only when items have discounts)
  const itemDiscountTotal = mrpTotal > sellingPriceTotal ? +(mrpTotal - sellingPriceTotal).toFixed(2) : 0;

  const activeTotalAmount = selectedDeliveryOption
    ? apiSubtotal + apiTax + activeDeliveryFee - apiDiscount
    : apiSubtotal + apiTax - apiDiscount;

  const hasMountedRef = useRef(false);
  const hasInitializedAddressRef = useRef(false);
  const hasManuallySelectedAddressRef = useRef(false);
  // Track the last delivery type sent to the API so we avoid duplicate fetches.
  const lastFetchedDeliveryTypeRef = useRef(null);

  useEffect(() => {
    if (isAuthenticated) {
      if (is_guest_cart) {
        mergeGuestCartOnLogin();
      } else {
        fetchCart(null, deliveryOption || null, selectedAddressId);
      }
      if (typeof fetchUserAddresses === "function") {
        fetchUserAddresses();
      }
    } else {
      fetchCart(null, deliveryOption || null, selectedAddressId);
    }
    lastFetchedDeliveryTypeRef.current = deliveryOption;
    hasMountedRef.current = true;
  }, [isAuthenticated]); // eslint-disable-line react-hooks/exhaustive-deps

  // Re-fetch cart when the user switches delivery type.
  useEffect(() => {
    if (!hasMountedRef.current) return;
    if (lastFetchedDeliveryTypeRef.current === deliveryOption) return;
    if (isAuthenticated && !is_guest_cart) {
      lastFetchedDeliveryTypeRef.current = deliveryOption;
      fetchCart(activePincode || null, deliveryOption, selectedAddressId);
    }
  }, [deliveryOption]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keep the slice's active delivery context in sync so mutations (remove/
  // increment/decrement) always re-fetch with the correct delivery type,
  // address and pincode — keeping delivery fee display accurate at all times.
  useEffect(() => {
    if (!hasMountedRef.current) return;
    if (typeof setActiveDeliveryContext === "function") {
      setActiveDeliveryContext({
        deliveryType: selectedDeliveryOption || null,
        addressId: selectedAddressId,
        pincode: activePincode || null,
      });
    }
  }, [selectedDeliveryOption, selectedAddressId, activePincode]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!user_addresses || user_addresses.length === 0) return;
    const routeAddress = locationState.selectedAddressId
      ? user_addresses.find((address) => String(address.address_id ?? address.id) === String(locationState.selectedAddressId))
      : null;
    const currentAddress = selectedAddressId
      ? user_addresses.find((address) => String(address.address_id ?? address.id) === String(selectedAddressId))
      : null;

    if (hasInitializedAddressRef.current && (hasManuallySelectedAddressRef.current || currentAddress)) {
      return;
    }

    const initialAddress = routeAddress || user_addresses.find((address) => address.is_default) || user_addresses[0];
    if (!initialAddress) return;

    const initialAddressId = initialAddress.address_id ?? initialAddress.id;
    hasInitializedAddressRef.current = true;
    setStoreSelectedAddressId?.(initialAddressId);
    if (String(selectedAddressId) !== String(initialAddressId)) {
      setSelectedAddressId(initialAddressId);
      if (isAuthenticated && !is_guest_cart) {
        fetchCart(initialAddress.pincode || null, deliveryOption || null, initialAddressId);
      }
    }
  }, [user_addresses, selectedAddressId]); // eslint-disable-line react-hooks/exhaustive-deps

  const hasUnavailableCartItems = Object.values(stockAvailability).some((item) => item.is_unavailable);

  // Refresh per-item availability whenever the cart or selected delivery address changes.
  // This keeps the badges in sync with the same address that checkout will validate.
  useEffect(() => {
    if (cart_loading && cart.length === 0) {
      setStockAvailability({});
      setStockCheckLoading(false);
      return undefined;
    }

    const stockAddressId = isAuthenticated && !is_guest_cart ? selectedAddressId : null;
    const hasCoordinates =
      activeLatitude != null &&
      activeLatitude !== "" &&
      activeLongitude != null &&
      activeLongitude !== "";
    if (
      cart.length === 0 ||
      (!stockAddressId && !activePincode && !hasCoordinates)
    ) {
      setStockAvailability({});
      setStockCheckLoading(false);
      setStockCheckError(false);
      return undefined;
    }

    let active = true;
    setStockCheckLoading(true);
    setStockCheckError(false);

    checkCartStock({
      address_id: stockAddressId,
      pincode: activePincode,
      latitude: activeLatitude,
      longitude: activeLongitude,
      cart_items: cart,
    })
      .then((response) => {
        if (!active) return;
        const data = response?.data || {};
        const checkedItems = data.cart_items || data.items || [];
        const nextAvailability = {};

        checkedItems.forEach((checkedItem) => {
          const status = String(checkedItem.stock_status || "").toUpperCase();
          const requestedQuantity = Number(
            checkedItem.requested_quantity ?? checkedItem.quantity ??
            cart.find((item) => String(item.product_id ?? item.id) === String(checkedItem.product_id))?.quantity ?? 1
          );
          const availableStock = checkedItem.available_stock == null
            ? null
            : Number(checkedItem.available_stock);
          const isUnavailable = isUnavailableStockResult({
            ...checkedItem,
            available_stock: availableStock,
            requested_quantity: requestedQuantity,
          });
          const key = cartStockKey(checkedItem);

          nextAvailability[key] = {
            stock_status: status || (isUnavailable ? "OUT_OF_STOCK" : "IN_STOCK"),
            stock_message: checkedItem.stock_message || checkedItem.message || null,
            available_stock: availableStock,
            is_unavailable: isUnavailable,
          };
        });

        const hasGlobalStockBlock =
          data.all_items_available === false ||
          data.has_out_of_stock_items === true ||
          data.can_proceed_to_checkout === false ||
          data.is_pincode_serviceable === false ||
          data.serviceable === false;
        const hasItemStockBlock = Object.values(nextAvailability).some(
          (item) => item.is_unavailable
        );
        if (hasGlobalStockBlock && !hasItemStockBlock) {
          cart.forEach((item) => {
            nextAvailability[cartStockKey(item)] = {
              stock_status: data.is_pincode_serviceable === false || data.serviceable === false
                ? "NOT_SERVICEABLE"
                : "UNAVAILABLE",
              stock_message: "Unavailable for this delivery location",
              available_stock: null,
              is_unavailable: true,
            };
          });
        }

        setStockAvailability(nextAvailability);
      })
      .catch(() => {
        if (active) setStockCheckError(true);
      })
      .finally(() => {
        if (active) setStockCheckLoading(false);
      });

    return () => {
      active = false;
    };
  }, [
    cart,
    cart_loading,
    selectedAddressId,
    activePincode,
    activeLatitude,
    activeLongitude,
    isAuthenticated,
    is_guest_cart,
    checkCartStock,
  ]);

  const handleCheckout = async () => {
    if (!isAuthenticated) {
      openAuthModal();
      return;
    }
    if (!selectedAddress) {
      toast.error("Please select a delivery address.");
      return;
    }
    if (cart.length === 0) {
      toast.error("Your cart is empty");
      return;
    }
    if (!activePincode) {
      toast.error("Please add or select a delivery address.");
      return;
    }
    if (pincodeStatus === "checking") {
      toast("Checking delivery availability for your pincode, please wait…", { icon: "⏳" });
      return;
    }
    if (pincodeStatus === "not_serviceable" || pincodeStatus === "error") {
      toast.error(
        pincodeMessage ||
          `Delivery is not available for pincode ${activePincode}. Please change your delivery address.`
      );
      return;
    }
    if (selectedDeliveryOption === "scheduled" && !selectedTimeSlot) {
      toast.error("Please select a preferred time slot for scheduled delivery.");
      return;
    }
    if (!selectedDeliveryOption) {
      toast.error("Please select a delivery option to proceed.");
      return;
    }

    // ── Check Cart Stock API ──
    try {
      setCheckingStock(true);
      const stockRes = await checkCartStock({
        pincode: activePincode,
        address_id: selectedAddressId,
        cart_items: cart,
      });

      const stockData = stockRes?.data || {};

      if (stockData.is_pincode_serviceable === false || stockData.serviceable === false) {
        toast.error(
          `Delivery is not available for pincode ${activePincode}. Please change your delivery address.`,
          { id: "cart-pincode-not-serviceable" }
        );
        setCheckingStock(false);
        return;
      }

      const checkedStockItems = stockData.cart_items || stockData.items || [];
      const unavailableItems = checkedStockItems.filter(isUnavailableStockResult);
      const hasUnresolvedGlobalStockBlock =
        stockData.all_items_available === false ||
        stockData.can_proceed_to_checkout === false ||
        stockData.has_out_of_stock_items === true ||
        checkedStockItems.length === 0;

      if (unavailableItems.length > 0 || hasUnresolvedGlobalStockBlock) {
        const oosItems = unavailableItems;

        if (oosItems.length > 0) {
          const oosMessages = oosItems.map((ci) => {
            const matchCartItem = cart.find(
              (it) => String(it.product_id ?? it.id) === String(ci.product_id)
            );
            const itemName = matchCartItem?.name || `Product #${ci.product_id}`;
            const requestedQuantity = Number(
              ci.requested_quantity ?? ci.quantity ?? matchCartItem?.quantity ?? 1
            );
            if (String(ci.stock_status || "").toUpperCase() === "NOT_SERVICEABLE") {
              return `${itemName} is not serviceable at the selected location`;
            }
            if (
              ci.available_stock != null &&
              Number(ci.available_stock) > 0 &&
              Number(ci.available_stock) < requestedQuantity
            ) {
              return `${itemName}: only ${ci.available_stock} in stock (requested ${requestedQuantity})`;
            }
            return ci.stock_message || ci.message || `${itemName} is unavailable`;
          });

          toast.custom(
            (t) => (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                  background: "#fff",
                  border: "1.5px solid #fecaca",
                  borderRadius: "14px",
                  padding: "14px 16px",
                  boxShadow: "0 8px 32px rgba(0,0,0,0.13)",
                  maxWidth: "min(92vw, 400px)",
                  opacity: t.visible ? 1 : 0,
                  transform: t.visible ? "translateY(0) scale(1)" : "translateY(-8px) scale(0.97)",
                  transition: "all 0.25s ease",
                }}
              >
                {/* Header */}
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      width: "32px",
                      height: "32px",
                      borderRadius: "50%",
                      background: "#fee2e2",
                      color: "#dc2626",
                      fontSize: "16px",
                      flexShrink: 0,
                    }}
                  >
                    ⚠️
                  </span>
                  <div>
                    <p style={{ margin: 0, fontSize: "13px", fontWeight: "800", color: "#111" }}>
                      Items Unavailable
                    </p>
                    <p style={{ margin: 0, fontSize: "11px", color: "#6b7280" }}>
                      Please remove these items to proceed
                    </p>
                  </div>
                </div>

                {/* Item list */}
                <ul
                  style={{
                    margin: "2px 0 0 0",
                    padding: "0 0 0 4px",
                    listStyle: "none",
                    maxHeight: "140px",
                    overflowY: oosMessages.length > 4 ? "auto" : "visible",
                    display: "flex",
                    flexDirection: "column",
                    gap: "5px",
                  }}
                >
                  {oosMessages.map((msg, idx) => (
                    <li
                      key={idx}
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        gap: "6px",
                        fontSize: "12px",
                        color: "#374151",
                        lineHeight: "1.4",
                      }}
                    >
                      <span style={{ color: "#dc2626", fontWeight: "700", flexShrink: 0 }}>•</span>
                      <span>{msg}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ),
            { id: "cart-oos-items", duration: 6000 }
          );
        } else {
          toast.error(
            "Stock could not be confirmed for every cart item. Please update your cart and try again.",
            { id: "cart-cannot-deliver" }
          );
        }
        setCheckingStock(false);
        return;
      }
    } catch (err) {
      toast.error(err.message || "Failed to verify stock availability. Please try again.", { id: "cart-stock-check-error" });
      setCheckingStock(false);
      return;
    } finally {
      setCheckingStock(false);
    }

    navigate("/checkout", {
      state: {
        deliveryOption: selectedDeliveryOption,
        selectedTimeSlot,
        selectedTimeSlotId,
        selectedDeliveryFee: activeDeliveryFee,
        selectedAddressId,
      },
    });
  };

  const handleSelectAddress = (addr) => {
    const id = addr.address_id ?? addr.id;
    hasManuallySelectedAddressRef.current = true;
    setSelectedAddressId(id);
    setStoreSelectedAddressId?.(id);
    setStockAvailability({});
    setStockCheckLoading(true);
    setStockCheckError(false);
    if (addr.pincode) fetchCart(addr.pincode, selectedDeliveryOption, id);
  };

  const handleDeleteAddress = async (id) => {
    if (!window.confirm("Delete this address?")) return;
    try {
      await deleteAddress(id);
      if (String(selectedAddressId) === String(id)) {
        hasManuallySelectedAddressRef.current = false;
        setSelectedAddressId(null);
        setStoreSelectedAddressId?.(null);
      }
      toast.success("Address deleted");
    } catch (err) {
      toast.error(err.message || "Failed to delete address");
    }
  };

  const handleEditAddress = async (editingAddr, formData) => {
    const id = editingAddr.address_id ?? editingAddr.id;
    try {
      await updateAddress(id, formData);
      toast.success("Address updated!");
      await fetchUserAddresses();
    } catch (err) {
      toast.error(err.message || "Failed to update address");
    }
  };

  const handleAddNewAddress = (savedAddr) => {
    const fresh = useStore.getState().user_addresses;
    const savedId = savedAddr?.address_id ?? savedAddr?.id;
    const newlyAdded = savedId
      ? fresh.find((a) => String(a.address_id ?? a.id) === String(savedId)) ?? fresh[fresh.length - 1]
      : fresh[fresh.length - 1];
    if (newlyAdded) handleSelectAddress(newlyAdded);
  };

  const handleClearCart = async () => {
    try {
      await clearCart();
      toast.success("Cart cleared");
    } catch {
      toast.error("Failed to clear cart");
    }
  };

  const handleMoveToWishlist = async (item) => {
    if (!isAuthenticated) {
      toast("Please login to save items to wishlist", { icon: <FaLock /> });
      openAuthModal();
      return;
    }
    const pid = item.product_id ?? item.id;
    try {
      const alreadyInWishlist = useStore.getState().isInWishlist(pid);
      if (alreadyInWishlist) {
        // Already saved — just remove from cart, no duplicate API call
        await removeFromCart(item);
        toast.success("Removed from cart (already in wishlist)", {
          icon: <FaHeart className="text-rose-500" />,
        });
      } else {
        // Not in wishlist yet — add it, then remove from cart
        const added = await addToWishlist(pid);
        if (added !== false) {
          await removeFromCart(item);
          toast.success("Moved to wishlist", {
            icon: <FaHeart className="text-rose-500" />,
          });
        }
      }
    } catch {
      toast.error("Failed to move item to wishlist");
    }
  };

  if (cart_loading && cart.length === 0) {
    return <CartSkeleton />;
  }

  if (!cart_loading && cart.length === 0) {
    return (
      <div className="min-h-[70vh] bg-gray-50 py-12 px-4 flex items-center justify-center">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 text-center shadow-sm border border-gray-100">
          <div className="w-20 h-20 bg-emerald-100 text-[#046a38] rounded-full flex items-center justify-center mx-auto mb-4">
            <FaShoppingBag className="w-10 h-10" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Your cart is empty
          </h2>
          <p className="text-gray-500 text-sm mb-6">
            Looks like you haven't added any products to your cart yet.
          </p>
          <button
            onClick={() => navigate("/products")}
            className="w-full bg-[#046a38] text-white font-bold py-3.5 px-6 rounded-xl hover:bg-[#03522b] transition-all shadow-md active:scale-95 text-sm"
          >
            Browse Products
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50/50 pb-28 pt-4 sm:pt-6 font-sans">
      <div className="max-w-4xl mx-auto px-3 sm:px-4 lg:px-6">

        {/* Step Tracker */}
        <div className="mb-4 sm:mb-6 w-full overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
          <div className="flex items-center text-xs font-semibold sm:text-sm">
            <div className="relative flex flex-1 items-center justify-center gap-1.5 sm:gap-2 bg-[#046a38] py-2.5 sm:py-3 text-white pr-4">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-[11px] font-bold text-[#046a38]">
                1
              </span>
              <span className="truncate">Cart / Review</span>
              <div className="absolute -right-3 top-0 z-10 h-0 w-0 border-y-[20px] sm:border-y-[22px] border-l-[12px] border-y-transparent border-l-[#046a38]" />
            </div>

            <div className="relative flex flex-1 items-center justify-center gap-1.5 sm:gap-2 bg-gray-100 py-2.5 sm:py-3 text-gray-600 px-4">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gray-300 text-[11px] font-bold text-gray-700">
                2
              </span>
              <span className="truncate">Checkout</span>
              <div className="absolute -right-3 top-0 z-10 h-0 w-0 border-y-[20px] sm:border-y-[22px] border-l-[12px] border-y-transparent border-l-gray-100" />
            </div>

            <div className="flex flex-1 items-center justify-center gap-1.5 sm:gap-2 bg-gray-100 py-2.5 sm:py-3 text-gray-600 pl-4">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gray-300 text-[11px] font-bold text-gray-700">
                3
              </span>
              <span className="truncate">Order Placed</span>
            </div>
          </div>
        </div>

        {/* Error alert */}
        {cart_error && (
          <div className="mb-4 rounded-xl bg-red-50 p-3 text-xs sm:text-sm text-red-600 border border-red-200">
            {cart_error}
          </div>
        )}

        <div className="space-y-4">
          <CartAddressCard
            defaultAddress={defaultAddress}
            userAddresses={user_addresses}
            selectedAddressId={selectedAddressId}
            onSelectAddress={handleSelectAddress}
            onDeleteAddress={handleDeleteAddress}
            onEditAddress={handleEditAddress}
            onAddNewAddress={handleAddNewAddress}
            isAuthenticated={isAuthenticated}
            onRequireAuth={openAuthModal}
            addressesLoading={addresses_loading}
            pincodeStatus={pincodeStatus}
            pincodeMessage={pincodeMessage}
            pincodeData={pincodeData}
          />

          <CartProductsList
            cart={cart}
            cartCount={cart_count}
            cartLoading={cart_loading}
            stockAvailability={stockAvailability}
            stockCheckLoading={stockCheckLoading}
            stockCheckError={stockCheckError}
            onIncrement={incrementItem}
            onDecrement={decrementItem}
            onRemove={removeFromCart}
            onMoveToWishlist={handleMoveToWishlist}
            onClearCart={handleClearCart}
          />

          <CartDeliveryOptions
            deliveryOption={selectedDeliveryOption}
            onSelectDeliveryOption={handleSelectDeliveryOption}
            selectedTimeSlot={selectedTimeSlot}
            onSelectTimeSlot={handleSelectTimeSlot}
            deliveryOptions={cart_meta?.delivery_options || []}
            deliveryFee={activeDeliveryFee}
          />

          <CartCouponPanel
            subtotal={cart_meta?.subtotal ?? 0}
            deliveryType={selectedDeliveryOption}
            addressId={selectedAddressId}
            isAuthenticated={isAuthenticated}
            onRequireAuth={openAuthModal}
            initialCode={locationState.couponCode}
          />

          <CartBillingSummary
            subtotal={cart_meta?.subtotal ?? 0}
            taxAmount={cart_meta?.tax_amount ?? 0}
            deliveryFee={activeDeliveryFee}
            deliveryOptionSelected={Boolean(selectedDeliveryOption)}
            discountAmount={cart_meta?.discount_amount ?? 0}
            appliedCoupon={cart_meta?.applied_coupon}
            totalAmount={activeTotalAmount}
            freeDeliveryMinAmount={cart_meta?.free_delivery_min_amount ?? 0}
            amountNeededForFreeDelivery={cart_meta?.amount_needed_for_free_delivery ?? 0}
            totalItems={cart_meta?.total_items ?? 0}
            totalQuantity={cart_meta?.total_quantity ?? 0}
            mrpTotal={mrpTotal}
            sellingPriceTotal={sellingPriceTotal}
            itemDiscountTotal={itemDiscountTotal}
          />
        </div>

        <CartStickyFooter
          grandTotal={activeTotalAmount}
          cartCount={cart_meta?.total_items ?? cart_count}
          cartLoading={cart_loading}
          onCheckout={handleCheckout}
          loading={checkingStock}
          checkoutBlocked={hasUnavailableCartItems}
          isAuthenticated={isAuthenticated}
        />

      </div>
    </div>
  );
};

export default CartPage;
