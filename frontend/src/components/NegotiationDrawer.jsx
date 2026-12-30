import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, MessageCircle, Send, ShieldCheck, Tag, X, XCircle } from "lucide-react";
import { getMessages, sendMessage, updateOfferStatus } from "../api.js";
import { formatPriceRange } from "../lib/constants.js";
import { buildWhatsAppUrl } from "../lib/whatsapp.js";

export default function NegotiationDrawer({ listing, user, onClose, onRequireAuth }) {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState("");
  const [offerAmount, setOfferAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef(null);

  const minPrice = Number(listing.priceMin ?? listing.price ?? 0);
  const isSeller = Boolean(
    user && (user.email === listing.sellerEmail || user.role === "ADMIN"),
  );

  useEffect(() => {
    let active = true;
    setLoading(true);
    getMessages(listing.id)
      .then((data) => {
        if (active) setMessages(data);
      })
      .catch((err) => {
        if (err.status === 401 || err.status === 403) {
          onRequireAuth?.();
          return;
        }
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [listing.id]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  async function handleSend(e, overrideOffer = null) {
    if (e) e.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }
    const finalOffer = overrideOffer !== null ? overrideOffer : offerAmount;
    if (!text.trim() && finalOffer === "") return;

    setError("");
    setBusy(true);
    try {
      const created = await sendMessage({
        listingId: listing.id,
        text: text.trim() || (finalOffer !== "" ? `Proposed an offer of ₹${finalOffer}` : ""),
        offerAmount: finalOffer !== "" ? Number(finalOffer) : null,
      });
      setMessages((prev) => [...prev, created]);
      setText("");
      setOfferAmount("");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleOfferDecision(messageId, status) {
    try {
      const updated = await updateOfferStatus({ messageId, offerStatus: status });
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, offerStatus: updated.offerStatus } : m)),
      );
    } catch (err) {
      setError(err.message);
    }
  }

  const quickOffers =
    minPrice > 0
      ? [
          { label: `Match ₹${minPrice}`, val: minPrice },
          { label: `-10% (₹${Math.max(1, Math.round(minPrice * 0.9))})`, val: Math.max(1, Math.round(minPrice * 0.9)) },
          { label: `-20% (₹${Math.max(1, Math.round(minPrice * 0.8))})`, val: Math.max(1, Math.round(minPrice * 0.8)) },
        ]
      : [];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22 }}
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.aside
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ type: "spring", stiffness: 360, damping: 34 }}
        className="relative flex h-full w-full max-w-md flex-col border-l border-rule bg-white/95 shadow-2xl backdrop-blur-2xl dark:border-white/[0.09] dark:bg-[#090C14]/95"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pointer-events-none absolute inset-y-0 left-0 w-px bg-gradient-to-b from-indigo-500/40 via-transparent to-violet-500/40" />

        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-rule px-5 py-4 dark:border-white/[0.08]">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.12em] text-indigo-600 dark:text-indigo-400">
              <ShieldCheck size={11} /> Private Negotiation
            </p>
            <h2 className="mt-0.5 truncate font-display text-base font-bold text-ink dark:text-white">
              {listing.title}
            </h2>
            <p className="mt-0.5 font-mono text-xs text-slate2 dark:text-zinc-400">
              {formatPriceRange(listing)} · {listing.sellerName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close negotiation drawer"
            className="btn-ghost px-2.5 py-2"
          >
            <X size={16} />
          </button>
        </div>

        {/* Sub bar */}
        <div className="flex items-center justify-between gap-2 border-b border-rule bg-slate-50/70 px-5 py-2.5 text-xs dark:border-white/[0.07] dark:bg-white/[0.02]">
          <span className="text-slate2 dark:text-zinc-400">
            B.Tech {listing.department} · Sem {listing.semester}
          </span>
          {listing.sellerPhone && (
            <a
              href={buildWhatsAppUrl({
                sellerPhone: listing.sellerPhone,
                sellerName: listing.sellerName,
                itemTitle: listing.title,
              })}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
            >
              <MessageCircle size={13} /> Open WhatsApp
            </a>
          )}
        </div>

        {/* Messages */}
        <div className="flex-1 space-y-3.5 overflow-y-auto px-5 py-4">
          {loading && (
            <div className="space-y-3">
              <div className="skeleton h-14 w-3/4 rounded-2xl" />
              <div className="skeleton ml-auto h-12 w-2/3 rounded-2xl" />
            </div>
          )}

          {!loading && messages.length === 0 && (
            <div className="rounded-2xl border border-dashed border-rule p-7 text-center dark:border-white/[0.1]">
              <p className="font-display text-sm font-bold text-ink dark:text-zinc-100">
                Start a private offer
              </p>
              <p className="mt-1 text-xs text-slate2 dark:text-zinc-400">
                Only members of your college group can see this thread.
              </p>
            </div>
          )}

          <AnimatePresence initial={false}>
            {messages.map((m) => {
              const mine = Boolean(user && m.senderEmail === user.email);
              return (
                <motion.div
                  key={m.id}
                  initial={{ opacity: 0, y: 12, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className={`flex flex-col ${mine ? "items-end" : "items-start"}`}
                >
                  <span className="mb-1 text-[10px] font-medium text-slate2 dark:text-zinc-500">
                    {mine ? "You" : m.senderName}
                  </span>
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm ${
                      mine
                        ? "bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-[0_8px_24px_-10px_rgba(99,102,241,0.65)]"
                        : "border border-rule bg-slate-100/90 text-ink dark:border-white/[0.08] dark:bg-white/[0.05] dark:text-zinc-100"
                    }`}
                  >
                    {m.offerAmount !== null && m.offerAmount !== undefined && (
                      <div className="mb-1.5 flex items-center gap-1.5 font-mono text-xs font-semibold">
                        <Tag size={12} />
                        <span>₹{m.offerAmount}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 font-sans text-[9px] font-bold uppercase tracking-wider ${
                            m.offerStatus === "ACCEPTED"
                              ? "bg-emerald-500/20 text-emerald-300"
                              : m.offerStatus === "DECLINED"
                              ? "bg-rose-500/20 text-rose-300"
                              : "bg-amber-400/20 text-amber-300"
                          }`}
                        >
                          {m.offerStatus || "PENDING"}
                        </span>
                      </div>
                    )}
                    <p className="leading-relaxed">{m.text}</p>

                    {isSeller && m.offerAmount !== null && m.offerStatus === "PENDING" && (
                      <div className="mt-2.5 flex gap-2 border-t border-white/15 pt-2.5">
                        <button
                          type="button"
                          onClick={() => handleOfferDecision(m.id, "ACCEPTED")}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-emerald-500"
                        >
                          <Check size={12} /> Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOfferDecision(m.id, "DECLINED")}
                          className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-rose-500"
                        >
                          <XCircle size={12} /> Decline
                        </button>
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
          <div ref={endRef} />
        </div>

        {/* Composer */}
        <form
          onSubmit={handleSend}
          className="space-y-2.5 border-t border-rule bg-white/80 p-4 backdrop-blur-md dark:border-white/[0.08] dark:bg-[#070910]/90"
        >
          {quickOffers.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {quickOffers.map((q) => (
                <motion.button
                  key={q.label}
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  disabled={busy}
                  onClick={() => handleSend(null, q.val)}
                  className="rounded-full border border-indigo-500/25 bg-indigo-500/[0.08] px-2.5 py-1 font-mono text-[11px] font-medium text-indigo-700 transition hover:bg-indigo-500/15 dark:text-indigo-300"
                >
                  {q.label}
                </motion.button>
              ))}
            </div>
          )}

          {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}

          <div className="flex gap-2">
            <input
              type="number"
              min="0"
              placeholder="₹ Offer"
              value={offerAmount}
              onChange={(e) => setOfferAmount(e.target.value)}
              className="field w-24 shrink-0 font-mono text-xs"
              aria-label="Offer amount in rupees"
            />
            <input
              type="text"
              placeholder="Message or counter-offer…"
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="field flex-1"
            />
            <button type="submit" disabled={busy} className="btn-primary px-3.5" aria-label="Send message">
              <Send size={15} />
            </button>
          </div>
        </form>
      </motion.aside>
    </motion.div>
  );
}
