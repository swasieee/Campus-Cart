import { motion } from "framer-motion";
import { CheckCircle2, Handshake, MessageCircle, Package, RotateCcw, Trash2 } from "lucide-react";
import { formatPriceRange } from "../lib/constants.js";
import { buildWhatsAppUrl } from "../lib/whatsapp.js";

export default function ListingCard({
  listing,
  index = 0,
  user,
  onOpenChat,
  onToggleStatus,
  onDelete,
}) {
  const {
    id,
    title,
    description,
    price,
    priceMin,
    priceMax,
    listingType,
    category,
    semester,
    department,
    imageUrls,
    sellerName,
    sellerEmail,
    sellerPhone,
    status,
  } = listing;

  const sold = status && status !== "AVAILABLE";
  const priceLabel = formatPriceRange({ price, priceMin, priceMax, listingType });
  const canManage = Boolean(user && (user.email === sellerEmail || user.role === "ADMIN"));

  function handlePointerMove(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - rect.top}px`);
  }

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 18, scale: 0.98 }}
      animate={{ opacity: sold ? 0.72 : 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.18 } }}
      transition={{
        duration: 0.4,
        delay: Math.min(index, 8) * 0.045,
        ease: [0.16, 1, 0.3, 1],
      }}
      onPointerMove={handlePointerMove}
      className="spotlight-card glass-card group flex flex-col overflow-hidden transition-transform duration-300 hover:-translate-y-1"
    >
      {/* Thumbnail */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100 dark:bg-[#090C14]">
        {imageUrls?.[0] ? (
          <img
            src={imageUrls[0]}
            alt={title}
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.06]"
            loading="lazy"
          />
        ) : (
          <div className="relative flex h-full w-full flex-col items-center justify-center gap-2 text-slate2/60 dark:text-zinc-500">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(99,102,241,0.12),transparent_65%)]" />
            <div className="relative grid h-11 w-11 place-items-center rounded-xl border border-rule/80 bg-white/70 transition-transform duration-300 group-hover:scale-110 dark:border-white/[0.08] dark:bg-white/[0.04]">
              <Package size={20} strokeWidth={1.6} />
            </div>
            <span className="relative text-[11px] font-medium tracking-wide">Campus Listing</span>
          </div>
        )}

        {/* Bottom gradient veil */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/35 to-transparent dark:from-[#0F131D]/80" />

        {/* Category pill */}
        <span className="absolute left-3 top-3 rounded-full border border-white/40 bg-white/85 px-2.5 py-0.5 text-[11px] font-semibold text-ink backdrop-blur-md dark:border-white/[0.12] dark:bg-[#06070B]/75 dark:text-zinc-100">
          {category}
        </span>

        {/* Sold badge */}
        {sold && (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-rose-500/90 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-md">
            <CheckCircle2 size={11} /> Sold
          </span>
        )}

        {/* Owner/Admin quick actions */}
        {canManage && !sold && (
          <div className="absolute right-3 top-3 flex items-center gap-1.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
            <button
              type="button"
              onClick={() => onToggleStatus?.(id, "SOLD")}
              title="Mark as sold"
              className="rounded-lg border border-white/20 bg-black/65 p-1.5 text-white backdrop-blur-md transition hover:bg-emerald-600"
            >
              <CheckCircle2 size={13} />
            </button>
            <button
              type="button"
              onClick={() => onDelete?.(id)}
              title="Delete listing"
              className="rounded-lg border border-white/20 bg-black/65 p-1.5 text-white backdrop-blur-md transition hover:bg-rose-600"
            >
              <Trash2 size={13} />
            </button>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-2.5">
          <h3 className="line-clamp-2 font-display text-[15px] font-bold leading-snug tracking-tight text-ink transition-colors group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-300">
            {title}
          </h3>
          <span
            className={`shrink-0 rounded-lg px-2.5 py-1 font-mono text-xs font-semibold ${
              listingType === "EXCHANGE"
                ? "border border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                : priceLabel === "Free"
                ? "border border-cyan-500/25 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300"
                : "border border-indigo-500/20 bg-indigo-500/10 text-indigo-700 dark:text-indigo-200"
            }`}
          >
            {priceLabel}
          </span>
        </div>

        <p className="line-clamp-2 text-[13px] leading-relaxed text-slate2 dark:text-zinc-400">
          {description}
        </p>

        {/* Meta tags + seller */}
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[11px] font-medium">
          <span className="rounded-md border border-rule bg-slate-100/80 px-2 py-0.5 text-slate-700 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-300">
            {department}
          </span>
          <span className="rounded-md border border-rule bg-slate-100/80 px-2 py-0.5 text-slate-700 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-300">
            Sem {semester}
          </span>
          {sellerName && (
            <span className="ml-auto inline-flex min-w-0 items-center gap-1.5 text-slate2 dark:text-zinc-400">
              <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 text-[9px] font-bold text-white">
                {sellerName[0]?.toUpperCase()}
              </span>
              <span className="truncate">{sellerName}</span>
            </span>
          )}
        </div>

        {/* Actions */}
        <div className="mt-auto grid grid-cols-2 gap-2 pt-2">
          {sold ? (
            canManage ? (
              <>
                <button
                  type="button"
                  onClick={() => onToggleStatus?.(id, "AVAILABLE")}
                  className="btn-ghost py-2 text-xs"
                >
                  <RotateCcw size={13} /> Relist
                </button>
                <button
                  type="button"
                  onClick={() => onDelete?.(id)}
                  className="btn-ghost py-2 text-xs text-rose-500 hover:border-rose-500/40 hover:bg-rose-500/10"
                >
                  <Trash2 size={13} /> Remove
                </button>
              </>
            ) : (
              <span className="col-span-2 block rounded-xl border border-rule bg-slate-100/70 py-2 text-center text-xs font-medium text-slate2 dark:border-white/[0.07] dark:bg-white/[0.03] dark:text-zinc-500">
                Sold in group
              </span>
            )
          ) : (
            <>
              <button
                type="button"
                onClick={() => onOpenChat?.(listing)}
                className="btn-primary px-3 py-2 text-xs"
              >
                <Handshake size={14} /> Negotiate
              </button>
              <a
                className="btn-ghost px-3 py-2 text-xs"
                href={buildWhatsAppUrl({ sellerPhone, sellerName, itemTitle: title })}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle size={14} className="text-emerald-500 dark:text-emerald-400" /> WhatsApp
              </a>
            </>
          )}
        </div>
      </div>
    </motion.article>
  );
}
