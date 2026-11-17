import React, { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { apiFetch } from "../utils/apiFetch";
import useStore from "../store/useStore";
import {
  FaHeadset,
  FaRobot,
  FaUser,
  FaWhatsapp,
  FaSpinner,
  FaTimes,
  FaRedoAlt,
  FaBoxOpen,
  FaClock,
  FaPaperPlane,
} from "react-icons/fa";

/* --- Helper Utilities --- */

const getCustomerDetails = (user) => {
  const customer = user?.customer || user || {};
  const name =
    customer.name ||
    customer.full_name ||
    [customer.first_name, customer.last_name].filter(Boolean).join(" ");
  const mobile =
    customer.mobile ||
    customer.customer_mobile ||
    customer.phone ||
    customer.phone_number ||
    customer.mobile_number ||
    "";
  const id =
    customer.customer_id ??
    customer.id ??
    customer.user_id ??
    user?.customer_id ??
    user?.id ??
    null;

  return {
    id,
    name: String(name || "").trim(),
    mobile: String(mobile || "").trim(),
  };
};

const makeMessage = (sender, text, extras = {}) => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
  sender,
  text,
  ...extras,
});

const getQuickOptions = (options) =>
  Array.isArray(options)
    ? options.filter((option) => option && option.id && option.label)
    : [];

const isValidWhatsAppUrl = (value) => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname === "wa.me";
  } catch {
    return false;
  }
};

/* --- Order Status Action Card --- */

const OrderStatusCard = ({ card }) => {
  if (!card || typeof card !== "object") return null;
  const items = Array.isArray(card.items)
    ? card.items.filter((item) => item && typeof item === "object")
    : [];
  const amount = Number(card.total_amount);

  return (
    <div className="mt-2.5 overflow-hidden rounded-xl border border-emerald-100 bg-white text-gray-800 shadow-sm">
      <div className="flex items-center gap-2 bg-emerald-50 px-3 py-2">
        <FaBoxOpen className="shrink-0 text-xs text-emerald-700" />
        <span className="min-w-0 flex-1 truncate text-xs font-bold text-gray-900">
          Order {card.order_number || (card.order_id ? `#${card.order_id}` : "status")}
        </span>
        {card.status && (
          <span className="rounded-full border border-emerald-200 bg-white px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-800">
            {String(card.status).replace(/_/g, " ")}
          </span>
        )}
      </div>
      <div className="space-y-1.5 p-2.5 text-xs">
        {Number.isFinite(amount) && (
          <div className="flex justify-between gap-3 text-gray-600">
            <span>Order total</span>
            <span className="font-bold text-gray-900">₹{amount.toFixed(2)}</span>
          </div>
        )}
        {card.delivery_slot && (
          <div className="flex items-center gap-1.5 text-gray-600">
            <FaClock className="shrink-0 text-[11px] text-emerald-700" />
            <span>{card.delivery_slot}</span>
          </div>
        )}
        {(card.delivery_boy_name || card.delivery_boy_mobile) && (
          <div className="border-t border-gray-100 pt-1.5 text-[11px]">
            <p className="font-semibold text-gray-700">
              Partner: {card.delivery_boy_name || "Assigned"}
            </p>
            {card.delivery_boy_mobile && (
              <a
                href={`tel:${String(card.delivery_boy_mobile).replace(/[^\d+]/g, "")}`}
                className="font-bold text-emerald-700 hover:underline"
              >
                {card.delivery_boy_mobile}
              </a>
            )}
          </div>
        )}
        {items.length > 0 && (
          <ul className="space-y-1 border-t border-gray-100 pt-1.5 text-[11px]">
            {items.map((item, index) => (
              <li key={`${item.product_name || "item"}-${index}`} className="flex justify-between gap-2 text-gray-600">
                <span className="truncate">{item.product_name || "Item"}</span>
                <span className="shrink-0 font-semibold text-gray-800">x{item.quantity ?? 1}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

/* --- Main Floating Chatbot Component --- */

const FloatingChatbot = () => {
  const location = useLocation();
  const user = useStore((state) => state.user);
  const customer = getCustomerDetails(user);

  const [isOpen, setIsOpen] = useState(false);
  const [hasOpenedBefore, setHasOpenedBefore] = useState(false);
  const [tooltipVisible, setTooltipVisible] = useState(true);

  // Chat State
  const [messages, setMessages] = useState([]);
  const [quickOptions, setQuickOptions] = useState([]);
  const [chatRef, setChatRef] = useState("");
  const [sessionToken, setSessionToken] = useState("");
  const [draft, setDraft] = useState("");
  const [initializing, setInitializing] = useState(false);
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState("");

  // Transfer to Human Agent State
  const [showTransferForm, setShowTransferForm] = useState(false);
  const [transferName, setTransferName] = useState(customer.name);
  const [transferMobile, setTransferMobile] = useState(customer.mobile);
  const [transferNote, setTransferNote] = useState("");
  const [transferError, setTransferError] = useState("");

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Auto-hide tooltip after 8 seconds
  useEffect(() => {
    const timer = setTimeout(() => setTooltipVisible(false), 8000);
    return () => clearTimeout(timer);
  }, []);

  // Update transfer prefill when customer profile changes
  useEffect(() => {
    setTransferName(customer.name);
    setTransferMobile(customer.mobile);
  }, [customer.name, customer.mobile]);

  // Scroll to bottom when messages update
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [messages, showTransferForm, isOpen]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 250);
    }
  }, [isOpen]);

  // Initialize session on demand when user first opens the floating chat
  const initSession = async () => {
    setInitializing(true);
    setChatError("");
    try {
      const body = {
        session_token: sessionToken || "",
        customer_name: customer.name,
        customer_mobile: customer.mobile,
        ...(customer.id != null ? { customer_id: customer.id } : {}),
      };
      const response = await apiFetch("api/v1/chatbot/session/init", {
        method: "POST",
        auth: false,
        body,
      });
      const data = response.data || {};
      if (!data.session_token) {
        throw new Error("Chat session could not be started. Please try again.");
      }
      setSessionToken(data.session_token);
      setChatRef(data.chat_ref || "");
      setMessages(
        (Array.isArray(data.messages) ? data.messages : [])
          .filter((message) => message && message.message)
          .map((message) =>
            makeMessage(message.sender === "user" ? "user" : "bot", message.message, {
              metadata: message.metadata || {},
            })
          )
      );
      setQuickOptions(getQuickOptions(data.quick_options));
    } catch (error) {
      setChatError(error.message || "Could not connect to support chat.");
    } finally {
      setInitializing(false);
    }
  };

  const handleToggleOpen = () => {
    if (!isOpen) {
      setIsOpen(true);
      setTooltipVisible(false);
      if (!hasOpenedBefore || !sessionToken) {
        setHasOpenedBefore(true);
        initSession();
      }
    } else {
      setIsOpen(false);
    }
  };

  const sendMessage = async (message, quickOption = null, displayText = message) => {
    if (!sessionToken || sending) return;
    const text = String(message || "").trim();
    if (!quickOption && !text) return;

    setSending(true);
    setChatError("");
    if (displayText) {
      setMessages((current) => [...current, makeMessage("user", displayText)]);
    }

    try {
      const response = await apiFetch("api/v1/chatbot/message", {
        method: "POST",
        auth: false,
        body: {
          session_token: sessionToken,
          message: text,
          quick_option: quickOption,
        },
      });
      const data = response.data || {};
      if (data.reply || data.action_card) {
        setMessages((current) => [
          ...current,
          makeMessage("bot", data.reply || "Here are the details you requested.", {
            actionCard: data.action_card || null,
            actionType: data.action_type || null,
          }),
        ]);
      } else {
        throw new Error("Support sent an empty reply. Please try again.");
      }
      if (data.chat_ref) setChatRef(data.chat_ref);
      if (Array.isArray(data.quick_options)) {
        setQuickOptions(getQuickOptions(data.quick_options));
      }
    } catch (error) {
      setChatError(error.message || "Message could not be sent. Please try again.");
    } finally {
      setSending(false);
    }
  };

  const handleQuickOption = (option) => {
    if (option.id === "human_agent") {
      setShowTransferForm(true);
      setTransferError("");
      setQuickOptions([]);
      setMessages((current) => [...current, makeMessage("user", option.label)]);
      return;
    }
    sendMessage("", option.id, option.label);
  };

  const handleTransfer = async (event) => {
    event.preventDefault();
    const name = transferName.trim();
    const mobile = transferMobile.trim();
    const digits = mobile.replace(/\D/g, "");
    if (!name || digits.length < 10 || digits.length > 15) {
      setTransferError("Enter your name and a valid phone number so our team can reach you.");
      return;
    }
    if (!sessionToken) {
      setTransferError("Chat session is not ready yet. Please retry in a moment.");
      return;
    }

    setSending(true);
    setTransferError("");
    try {
      const response = await apiFetch("api/v1/chatbot/transfer", {
        method: "POST",
        auth: false,
        body: {
          session_token: sessionToken,
          customer_name: name,
          customer_mobile: mobile,
          query_note: transferNote.trim(),
        },
      });
      const data = response.data || {};
      const whatsappUrl = isValidWhatsAppUrl(data.whatsapp_url) ? data.whatsapp_url : "";
      if (!data.message) {
        throw new Error("Support handoff could not be confirmed. Please try again.");
      }
      setMessages((current) => [
        ...current,
        makeMessage(
          "bot",
          whatsappUrl
            ? data.message
            : `${data.message} Please continue with our team on WhatsApp or email.`,
          { transferUrl: whatsappUrl }
        ),
      ]);
      if (data.chat_ref) setChatRef(data.chat_ref);
      setShowTransferForm(false);
      setQuickOptions([]);
    } catch (error) {
      setTransferError(error.message || "Could not connect you to support. Please try again.");
    } finally {
      setSending(false);
    }
  };

  // If user is already on dedicated Help & Support page (/account/help),
  // hide floating chatbot to avoid redundant duplicate chat interfaces.
  if (location.pathname === "/account/help") {
    return null;
  }

  return (
    <div className="pointer-events-none fixed bottom-5 right-4 z-50 flex flex-col items-end sm:bottom-6 sm:right-6">
      {/* Floating Chat Window Modal */}
      {isOpen && (
        <div
          role="dialog"
          aria-label="Kisan Daily Fresh Support Assistant"
          className="pointer-events-auto mb-3 flex h-[520px] max-h-[82vh] w-[calc(100vw-32px)] flex-col overflow-hidden rounded-3xl border border-emerald-100 bg-white shadow-2xl transition-all duration-300 animate-in fade-in slide-in-from-bottom-6 sm:w-[380px]"
        >
          {/* Header */}
          <div className="flex items-center justify-between bg-gradient-to-r from-[#046a38] via-emerald-700 to-teal-800 px-4 py-3.5 text-white shadow-md">
            <div className="flex items-center gap-3">
              <div className="relative flex h-10 w-10 items-center justify-center rounded-2xl bg-white/20 shadow-inner">
                <FaHeadset className="text-lg text-white" />
                <span className="absolute -bottom-0.5 -right-0.5 flex h-3 w-3">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-75" />
                  <span className="relative inline-flex h-3 w-3 rounded-full border-2 border-emerald-900 bg-emerald-400" />
                </span>
              </div>
              <div>
                <h3 className="text-sm font-extrabold leading-tight tracking-wide">
                  Kisan Fresh Support
                </h3>
                <p className="flex items-center gap-1.5 text-[11px] text-emerald-100 font-medium">
                  {initializing
                    ? "Connecting…"
                    : chatRef
                    ? `Online · Ref #${chatRef}`
                    : "Instant AI & Order Help"}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close Chat"
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20 active:scale-95"
            >
              <FaTimes className="text-sm" />
            </button>
          </div>

          {/* Chat Messages Body */}
          <div className="flex flex-1 flex-col overflow-hidden bg-[#f8faf9]">
            <div className="flex-1 space-y-3.5 overflow-y-auto p-3.5 sm:p-4 text-xs">
              {initializing && messages.length === 0 && (
                <div className="flex h-full flex-col items-center justify-center gap-2.5 text-gray-500">
                  <FaSpinner className="animate-spin text-2xl text-emerald-700" />
                  <span className="text-xs font-semibold">Connecting to support assistant…</span>
                </div>
              )}

              {!initializing && chatError && messages.length === 0 && (
                <div className="flex h-full flex-col items-center justify-center p-4 text-center">
                  <div className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-full bg-amber-100 text-amber-700 shadow-sm">
                    <FaHeadset className="text-lg" />
                  </div>
                  <p className="text-xs text-gray-600">{chatError}</p>
                  <button
                    type="button"
                    onClick={initSession}
                    className="mt-3.5 inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-800 transition active:scale-95"
                  >
                    <FaRedoAlt className="text-[10px]" /> Try again
                  </button>
                </div>
              )}

              {messages.map((message) => {
                const isUser = message.sender === "user";
                return (
                  <div
                    key={message.id}
                    className={`flex items-end gap-2 ${isUser ? "justify-end" : "justify-start"}`}
                  >
                    {!isUser && (
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800 shadow-xs">
                        <FaRobot className="text-xs" />
                      </span>
                    )}

                    <div
                      className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-sm ${
                        isUser
                          ? "rounded-br-xs bg-[#046a38] text-white"
                          : "rounded-bl-xs border border-gray-100 bg-white text-gray-800"
                      }`}
                    >
                      <p className="whitespace-pre-wrap break-words">{message.text}</p>
                      <OrderStatusCard card={message.actionCard} />
                      {message.transferUrl && (
                        <a
                          href={message.transferUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-[#25D366] px-3 py-1.5 text-[11px] font-bold text-white shadow-xs transition hover:bg-[#20ba59]"
                        >
                          <FaWhatsapp className="text-sm" />
                          Chat on WhatsApp
                        </a>
                      )}
                    </div>

                    {isUser && (
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-gray-200 text-gray-600 shadow-xs">
                        <FaUser className="text-[10px]" />
                      </span>
                    )}
                  </div>
                );
              })}

              {sending && (
                <div className="flex items-end gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
                    <FaRobot className="text-xs" />
                  </span>
                  <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-xs border border-gray-100 bg-white px-3.5 py-2 text-xs text-gray-500 shadow-sm">
                    <FaSpinner className="animate-spin text-emerald-600" />
                    <span>Thinking…</span>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* In-chat error alert */}
            {chatError && messages.length > 0 && (
              <div className="mx-3 mb-2 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-[11px] text-red-700">
                {chatError}
              </div>
            )}

            {/* Human agent WhatsApp handoff form */}
            {showTransferForm && (
              <form
                onSubmit={handleTransfer}
                className="mx-3 mb-2.5 rounded-2xl border border-emerald-100 bg-white p-3 shadow-md"
              >
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-extrabold text-gray-900">Talk to Support Team</p>
                  <button
                    type="button"
                    onClick={() => {
                      setShowTransferForm(false);
                      setTransferError("");
                    }}
                    className="p-1 text-gray-400 hover:text-gray-700"
                  >
                    <FaTimes className="text-xs" />
                  </button>
                </div>
                <div className="space-y-1.5">
                  <input
                    value={transferName}
                    onChange={(e) => setTransferName(e.target.value)}
                    placeholder="Your Name"
                    className="w-full rounded-xl border border-gray-200 px-2.5 py-1.5 text-xs text-gray-900 outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
                    required
                  />
                  <input
                    value={transferMobile}
                    onChange={(e) => setTransferMobile(e.target.value)}
                    placeholder="Mobile Number"
                    type="tel"
                    className="w-full rounded-xl border border-gray-200 px-2.5 py-1.5 text-xs text-gray-900 outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
                    required
                  />
                  <textarea
                    value={transferNote}
                    onChange={(e) => setTransferNote(e.target.value)}
                    rows={2}
                    placeholder="Briefly describe your question (optional)"
                    className="w-full resize-none rounded-xl border border-gray-200 px-2.5 py-1.5 text-xs text-gray-900 outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
                  />
                </div>
                {transferError && (
                  <p className="mt-1 text-[11px] font-medium text-red-600">{transferError}</p>
                )}
                <div className="mt-2.5 flex justify-end">
                  <button
                    type="submit"
                    disabled={sending}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#25D366] px-3.5 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-[#20ba59] disabled:opacity-60"
                  >
                    {sending ? <FaSpinner className="animate-spin" /> : <FaWhatsapp />}
                    {sending ? "Connecting…" : "Chat on WhatsApp"}
                  </button>
                </div>
              </form>
            )}

            {/* Quick Suggestions Carousel */}
            {!showTransferForm && quickOptions.length > 0 && (
              <div className="flex gap-1.5 overflow-x-auto px-3 pb-2 scrollbar-none">
                {quickOptions.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    disabled={initializing || sending}
                    onClick={() => handleQuickOption(option)}
                    className="shrink-0 rounded-full border border-emerald-200 bg-white px-3 py-1.5 text-[11px] font-bold text-emerald-800 shadow-xs transition hover:border-emerald-500 hover:bg-emerald-50 active:scale-95 disabled:opacity-50"
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            )}

            {/* Input Bar */}
            {!showTransferForm && sessionToken && (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  const text = draft.trim();
                  if (!text) return;
                  setDraft("");
                  sendMessage(text);
                }}
                className="flex items-center gap-2 border-t border-gray-200 bg-white p-2.5 sm:p-3"
              >
                <input
                  ref={inputRef}
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  disabled={sending}
                  placeholder="Ask about orders, refunds, delivery…"
                  className="flex-1 rounded-xl border border-gray-200 bg-gray-50/70 px-3 py-2 text-xs text-gray-900 outline-none transition focus:border-emerald-600 focus:bg-white focus:ring-1 focus:ring-emerald-600 disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  aria-label="Send message"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-sm transition hover:bg-emerald-800 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <FaPaperPlane className="text-xs" />
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Welcoming Greeting Tooltip */}
      {tooltipVisible && !isOpen && (
        <div className="pointer-events-auto mb-2 flex items-center gap-2 rounded-2xl bg-white px-3 py-2 text-xs font-bold text-gray-800 shadow-xl border border-emerald-100 animate-in fade-in slide-in-from-bottom-2">
          <span>Need help? Chat with us 👋</span>
          <button
            type="button"
            onClick={() => setTooltipVisible(false)}
            aria-label="Dismiss tooltip"
            className="text-gray-400 hover:text-gray-600"
          >
            <FaTimes className="text-[10px]" />
          </button>
        </div>
      )}

      {/* Floating Action Button */}
      <button
        type="button"
        onClick={handleToggleOpen}
        aria-label={isOpen ? "Close customer support chat" : "Open customer support chat"}
        className="pointer-events-auto group relative flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-tr from-[#046a38] via-emerald-600 to-emerald-500 text-white shadow-xl shadow-emerald-900/25 transition-all duration-300 hover:scale-105 active:scale-95 focus:outline-none focus:ring-4 focus:ring-emerald-300/40"
      >
        {/* Animated Beacon Ring */}
        {!isOpen && (
          <span className="absolute -inset-1 -z-10 rounded-full bg-emerald-500/30 opacity-75 blur-sm animate-pulse" />
        )}

        {isOpen ? (
          <FaTimes className="text-xl transition-transform duration-200" />
        ) : (
          <>
            <FaHeadset className="text-2xl transition-transform duration-200 group-hover:scale-110" />
            <span className="absolute bottom-1 right-1 flex h-3.5 w-3.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-75" />
              <span className="relative inline-flex h-3.5 w-3.5 rounded-full border-2 border-white bg-emerald-400" />
            </span>
          </>
        )}
      </button>
    </div>
  );
};

export default FloatingChatbot;
