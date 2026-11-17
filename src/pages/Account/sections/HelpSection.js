import React, { useEffect, useRef, useState } from "react";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import PhoneOutlinedIcon from "@mui/icons-material/PhoneOutlined";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import ChatOutlinedIcon from "@mui/icons-material/ChatOutlined";
import {
  FaBoxOpen,
  FaClock,
  FaHeadset,
  FaPaperPlane,
  FaRedoAlt,
  FaRobot,
  FaSpinner,
  FaTimes,
  FaUser,
  FaWhatsapp,
} from "react-icons/fa";
import useStore from "../../../store/useStore";
import { apiFetch } from "../../../utils/apiFetch";

const FAQS = [
  {
    question: "How do I track my order?",
    answer:
      'Choose "Track My Order" in the chat or visit the Track Order section in your account.',
  },
  {
    question: "How do I check a refund?",
    answer:
      'Choose "Refund Status" in the chat. The assistant can look up refunds associated with your account.',
  },
  {
    question: "When will my order arrive?",
    answer:
      'Ask the assistant about your order or choose "Delivery Timings" to get help with delivery slots.',
  },
  {
    question: "How can I get help from a person?",
    answer:
      'Choose "Talk to Support" in the chat, confirm your contact details and continue with our team on WhatsApp.',
  },
];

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

const OrderStatusCard = ({ card }) => {
  if (!card || typeof card !== "object") return null;
  const items = Array.isArray(card.items)
    ? card.items.filter((item) => item && typeof item === "object")
    : [];
  const amount = Number(card.total_amount);

  return (
    <div className="mt-3 overflow-hidden rounded-xl border border-emerald-100 bg-white text-gray-800 shadow-sm">
      <div className="flex items-center gap-2 bg-emerald-50 px-3 py-2.5">
        <FaBoxOpen className="shrink-0 text-emerald-700" />
        <span className="min-w-0 flex-1 truncate text-xs font-extrabold">
          Order {card.order_number || (card.order_id ? `#${card.order_id}` : "status")}
        </span>
        {card.status && (
          <span className="rounded-full bg-white px-2 py-1 text-[10px] font-bold uppercase text-emerald-800">
            {String(card.status).replace(/_/g, " ")}
          </span>
        )}
      </div>
      <div className="space-y-2 p-3 text-xs">
        {Number.isFinite(amount) && (
          <div className="flex justify-between gap-3">
            <span className="text-gray-500">Order total</span>
            <span className="font-bold">₹{amount.toFixed(2)}</span>
          </div>
        )}
        {card.delivery_slot && (
          <div className="flex items-start gap-2">
            <FaClock className="mt-0.5 shrink-0 text-emerald-700" />
            <span>{card.delivery_slot}</span>
          </div>
        )}
        {(card.delivery_boy_name || card.delivery_boy_mobile) && (
          <div className="border-t border-gray-100 pt-2">
            <p className="font-semibold text-gray-700">
              Delivery partner{card.delivery_boy_name ? ` · ${card.delivery_boy_name}` : ""}
            </p>
            {card.delivery_boy_mobile && (
              <a
                href={`tel:${String(card.delivery_boy_mobile).replace(/[^\d+]/g, "")}`}
                className="mt-1 inline-block font-semibold text-emerald-700 hover:underline"
              >
                {card.delivery_boy_mobile}
              </a>
            )}
          </div>
        )}
        {items.length > 0 && (
          <ul className="space-y-1 border-t border-gray-100 pt-2">
            {items.map((item, index) => (
              <li key={`${item.product_name || "item"}-${index}`} className="flex justify-between gap-3">
                <span>{item.product_name || "Item"}</span>
                <span className="shrink-0 text-gray-500">Qty {item.quantity ?? 1}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

const HelpSection = () => {
  const user = useStore((state) => state.user);
  const customer = getCustomerDetails(user);
  const customerKey = `${customer.id ?? "guest"}:${customer.name}:${customer.mobile}`;
  const [expandedFAQ, setExpandedFAQ] = useState(null);
  const [messages, setMessages] = useState([]);
  const [quickOptions, setQuickOptions] = useState([]);
  const [chatRef, setChatRef] = useState("");
  const [sessionToken, setSessionToken] = useState("");
  const [draft, setDraft] = useState("");
  const [initializing, setInitializing] = useState(true);
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState("");
  const [showTransferForm, setShowTransferForm] = useState(false);
  const [transferName, setTransferName] = useState(customer.name);
  const [transferMobile, setTransferMobile] = useState(customer.mobile);
  const [transferNote, setTransferNote] = useState("");
  const [transferError, setTransferError] = useState("");
  const messagesEndRef = useRef(null);
  const initRequestRef = useRef(null);

  useEffect(() => {
    setTransferName(customer.name);
    setTransferMobile(customer.mobile);
  }, [customer.name, customer.mobile]);

  useEffect(() => {
    let active = true;
    if (!initRequestRef.current || initRequestRef.current.customerKey !== customerKey) {
      const body = {
        session_token: "",
        customer_name: customer.name,
        customer_mobile: customer.mobile,
        ...(customer.id != null ? { customer_id: customer.id } : {}),
      };
      initRequestRef.current = {
        customerKey,
        promise: apiFetch("api/v1/chatbot/session/init", {
          method: "POST",
          auth: false,
          body,
        }),
      };
    }

    setInitializing(true);
    setChatError("");
    initRequestRef.current.promise
      .then((response) => {
        if (!active) return;
        const data = response.data || {};
        if (!data.session_token) {
          throw new Error("Chat session could not be started. Please try again.");
        }
        setSessionToken(data.session_token);
        setChatRef(data.chat_ref || "");
        setMessages(
          (Array.isArray(data.messages) ? data.messages : [])
            .filter((message) => message && message.message)
            .map((message) => makeMessage(message.sender === "user" ? "user" : "bot", message.message, {
              metadata: message.metadata || {},
            }))
        );
        setQuickOptions(getQuickOptions(data.quick_options));
      })
      .catch((error) => {
        if (active) setChatError(error.message || "Could not connect to support chat.");
      })
      .finally(() => {
        if (active) setInitializing(false);
      });

    return () => {
      active = false;
    };
  }, [customerKey, customer.id, customer.name, customer.mobile]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, showTransferForm]);

  const sendMessage = async (message, quickOption = null, displayText = message) => {
    if (!sessionToken || sending) return;
    const text = String(message || "").trim();
    if (!quickOption && !text) return;

    setSending(true);
    setChatError("");
    if (displayText) setMessages((current) => [...current, makeMessage("user", displayText)]);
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
      const whatsappUrl = isValidWhatsAppUrl(data.whatsapp_url)
        ? data.whatsapp_url
        : "";
      if (!data.message) {
        throw new Error("Support handoff could not be confirmed. Please try again.");
      }
      setMessages((current) => [
        ...current,
        makeMessage(
          "bot",
          whatsappUrl
            ? data.message
            : `${data.message} The WhatsApp link is unavailable right now. Please contact us using the email or phone options below.`,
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

  const retryChat = () => {
    initRequestRef.current = null;
    setSessionToken("");
    setMessages([]);
    setQuickOptions([]);
    setInitializing(true);
    setChatError("");
    const body = {
      session_token: "",
      customer_name: customer.name,
      customer_mobile: customer.mobile,
      ...(customer.id != null ? { customer_id: customer.id } : {}),
    };
    const promise = apiFetch("api/v1/chatbot/session/init", {
      method: "POST",
      auth: false,
      body,
    });
    initRequestRef.current = { customerKey, promise };
    promise
      .then((response) => {
        const data = response.data || {};
        if (!data.session_token) throw new Error("Chat session could not be started.");
        setSessionToken(data.session_token);
        setChatRef(data.chat_ref || "");
        setMessages(
          (Array.isArray(data.messages) ? data.messages : [])
            .filter((message) => message && message.message)
            .map((message) => makeMessage(message.sender === "user" ? "user" : "bot", message.message))
        );
        setQuickOptions(getQuickOptions(data.quick_options));
      })
      .catch((error) => setChatError(error.message || "Could not connect to support chat."))
      .finally(() => setInitializing(false));
  };

  const supportChannels = [
    {
      icon: EmailOutlinedIcon,
      title: "Email Support",
      description: "Send detailed questions to our team.",
      contact: "info@kisandailyfresh.in",
      action: () => { window.location.href = "mailto:info@kisandailyfresh.in"; },
    },
    {
      icon: PhoneOutlinedIcon,
      title: "Call Us",
      description: "Speak directly with the support team.",
      contact: "+91 9699664866",
      action: () => { window.location.href = "tel:+919699664866"; },
    },
    {
      icon: ChatOutlinedIcon,
      title: "Chat with us",
      description: "Track orders, check refunds and get delivery help.",
      contact: "Start a chat",
      action: () => document.getElementById("support-chat")?.scrollIntoView({ behavior: "smooth" }),
    },
    {
      icon: DescriptionOutlinedIcon,
      title: "FAQs",
      description: "Find quick answers to common questions.",
      contact: "Browse FAQs",
      action: () => document.getElementById("account-faqs")?.scrollIntoView({ behavior: "smooth" }),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="border-b border-gray-200 pb-4">
        <h1 className="text-lg font-semibold text-gray-900">Help &amp; Support</h1>
        <p className="mt-1 text-sm text-gray-500">
          Get order updates, refund information and delivery help from our support assistant.
        </p>
      </div>

      <section
        id="support-chat"
        className="overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-sm"
        aria-label="Customer support chat"
      >
        <div className="flex items-center gap-3 bg-gradient-to-r from-[#046a38] to-emerald-700 px-4 py-4 text-white sm:px-5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/15">
            <FaHeadset className="text-xl" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-bold">Kisan Daily Fresh Support</h2>
            <p className="mt-0.5 text-xs text-emerald-50">
              {initializing
                ? "Connecting you to support…"
                : chatRef
                  ? `Online · Reference ${chatRef}`
                  : "Order, refund and delivery assistance"}
            </p>
          </div>
          {chatRef && (
            <span className="hidden rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold sm:inline-flex">
              {chatRef}
            </span>
          )}
        </div>

        <div className="flex h-[440px] flex-col bg-[#f7faf8] sm:h-[500px]">
          <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5" aria-live="polite">
            {initializing && messages.length === 0 && (
              <div className="flex h-full flex-col items-center justify-center gap-3 text-sm text-gray-500">
                <FaSpinner className="animate-spin text-xl text-emerald-700" />
                <span>Starting a secure support session…</span>
              </div>
            )}
            {!initializing && chatError && messages.length === 0 && (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                  <FaHeadset />
                </div>
                <p className="max-w-xs text-sm text-gray-600">{chatError}</p>
                <button
                  type="button"
                  onClick={retryChat}
                  className="mt-4 inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-800"
                >
                  <FaRedoAlt /> Try again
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
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-800">
                      <FaRobot className="text-sm" />
                    </span>
                  )}
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-3 text-sm leading-6 shadow-sm sm:max-w-[75%] ${
                      isUser
                        ? "rounded-br-md bg-emerald-700 text-white"
                        : "rounded-bl-md border border-gray-100 bg-white text-gray-700"
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words">{message.text}</p>
                    <OrderStatusCard card={message.actionCard} />
                    {message.transferUrl && (
                      <a
                        href={message.transferUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 inline-flex items-center gap-2 rounded-lg bg-[#20a464] px-3.5 py-2.5 text-xs font-bold text-white transition hover:bg-[#188653]"
                      >
                        <FaWhatsapp className="text-base" />
                        Continue on WhatsApp
                      </a>
                    )}
                  </div>
                  {isUser && (
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-200 text-gray-600">
                      <FaUser className="text-xs" />
                    </span>
                  )}
                </div>
              );
            })}

            {sending && (
              <div className="flex items-end gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 text-emerald-800">
                  <FaRobot className="text-sm" />
                </span>
                <div className="rounded-2xl rounded-bl-md border border-gray-100 bg-white px-4 py-3 text-sm text-gray-500 shadow-sm">
                  <FaSpinner className="inline animate-spin" /> <span className="ml-1">Working on that…</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {chatError && messages.length > 0 && (
            <div role="alert" className="mx-4 mb-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {chatError}
            </div>
          )}

          {showTransferForm && (
            <form onSubmit={handleTransfer} className="mx-3 mb-3 rounded-xl border border-emerald-100 bg-white p-3 shadow-sm sm:mx-4">
              <div className="mb-3 flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-gray-900">Connect with a person</p>
                  <p className="mt-0.5 text-xs text-gray-500">Confirm your details and we’ll prepare a WhatsApp handoff.</p>
                </div>
                <button
                  type="button"
                  onClick={() => { setShowTransferForm(false); setTransferError(""); }}
                  aria-label="Close support handoff form"
                  className="rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                >
                  <FaTimes />
                </button>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <label className="text-xs font-semibold text-gray-600">
                  Your name
                  <input
                    value={transferName}
                    onChange={(event) => setTransferName(event.target.value)}
                    maxLength={100}
                    autoComplete="name"
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-normal text-gray-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                    required
                  />
                </label>
                <label className="text-xs font-semibold text-gray-600">
                  Mobile number
                  <input
                    value={transferMobile}
                    onChange={(event) => setTransferMobile(event.target.value)}
                    maxLength={20}
                    type="tel"
                    autoComplete="tel"
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-normal text-gray-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                    required
                  />
                </label>
              </div>
              <label className="mt-2 block text-xs font-semibold text-gray-600">
                What do you need help with? <span className="font-normal">(optional)</span>
                <textarea
                  value={transferNote}
                  onChange={(event) => setTransferNote(event.target.value)}
                  rows={2}
                  maxLength={500}
                  placeholder="Briefly describe your issue"
                  className="mt-1 w-full resize-y rounded-lg border border-gray-300 px-3 py-2 text-sm font-normal text-gray-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                />
              </label>
              {transferError && <p role="alert" className="mt-2 text-xs font-medium text-red-600">{transferError}</p>}
              <div className="mt-3 flex justify-end">
                <button
                  type="submit"
                  disabled={sending}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {sending ? <FaSpinner className="animate-spin" /> : <FaWhatsapp />}
                  {sending ? "Connecting…" : "Continue to WhatsApp"}
                </button>
              </div>
            </form>
          )}

          {!showTransferForm && quickOptions.length > 0 && (
            <div className="flex gap-2 overflow-x-auto px-3 pb-3 sm:px-4" aria-label="Suggested support topics">
              {quickOptions.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  disabled={initializing || sending}
                  onClick={() => handleQuickOption(option)}
                  className="shrink-0 rounded-full border border-emerald-200 bg-white px-3 py-2 text-xs font-semibold text-emerald-800 transition hover:border-emerald-500 hover:bg-emerald-50 disabled:opacity-50"
                >
                  {option.label}
                </button>
              ))}
            </div>
          )}

          {!showTransferForm && sessionToken && (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                const text = draft.trim();
                if (!text) return;
                setDraft("");
                sendMessage(text);
              }}
              className="flex items-end gap-2 border-t border-gray-200 bg-white p-3 sm:p-4"
            >
              <label className="sr-only" htmlFor="support-chat-message">Message support</label>
              <textarea
                id="support-chat-message"
                rows={1}
                maxLength={1000}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    event.currentTarget.form?.requestSubmit();
                  }
                }}
                disabled={sending}
                placeholder="Ask about an order, refund or delivery…"
                className="max-h-24 min-h-11 flex-1 resize-y rounded-xl border border-gray-300 px-3 py-2.5 text-sm outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 disabled:bg-gray-50"
              />
              <button
                type="submit"
                disabled={sending || !draft.trim()}
                aria-label="Send message"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <FaPaperPlane />
              </button>
            </form>
          )}
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2">
        {supportChannels.map((channel) => {
          const Icon = channel.icon;
          return (
            <button
              key={channel.title}
              type="button"
              onClick={channel.action}
              className="rounded-xl border border-gray-200 bg-white p-4 text-left transition hover:border-emerald-200 hover:bg-emerald-50/40"
            >
              <Icon className="text-emerald-700" style={{ fontSize: 22 }} />
              <h2 className="mt-3 text-sm font-semibold text-gray-900">{channel.title}</h2>
              <p className="mt-1 text-sm text-gray-500">{channel.description}</p>
              <p className="mt-2 break-words text-sm font-semibold text-emerald-800">{channel.contact}</p>
            </button>
          );
        })}
      </section>

      <section id="account-faqs" className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="border-b border-gray-200 px-4 py-3">
          <h2 className="text-sm font-semibold text-gray-900">Frequently Asked Questions</h2>
        </div>
        <div className="divide-y divide-gray-200">
          {FAQS.map((faq, index) => (
            <div key={faq.question}>
              <button
                type="button"
                aria-expanded={expandedFAQ === index}
                onClick={() => setExpandedFAQ(expandedFAQ === index ? null : index)}
                className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left hover:bg-gray-50"
              >
                <span className="text-sm font-medium text-gray-900">{faq.question}</span>
                <span className="shrink-0 text-gray-500">{expandedFAQ === index ? "−" : "+"}</span>
              </button>
              {expandedFAQ === index && (
                <div className="px-4 pb-4 text-sm leading-6 text-gray-600">{faq.answer}</div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default HelpSection;
