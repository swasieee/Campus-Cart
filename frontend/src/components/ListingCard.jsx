import { useEffect, useState } from "react";
import { CheckCircle2, ChevronLeft, ChevronRight, MessageCircle, RotateCcw, Trash2 } from "lucide-react";
import { buildWhatsAppUrl } from "../lib/whatsapp.js";

export default function ListingCard({ listing, currentUserId, onSelectSeller, onToggleSold, onDelete }) {
  const {
    id, title, description, price, listingType, category, semester, department,
    imageUrls, sellerId, sellerName, sellerPhone, status,
  } = listing;

  const photos = Array.isArray(imageUrls) ? imageUrls.filter(Boolean) : [];
  const [photoIdx, setPhotoIdx] = useState(0);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setPhotoIdx(0);
    setConfirmDelete(false);
  }, [id, photos.length]);

  const sold = status && status !== "AVAILABLE";
  const isOwner = currentUserId != null && sellerId != null && Number(currentUserId) === Number(sellerId);
  const activePhoto = photos[photoIdx] ?? null;
  const sellerInitials = (sellerName || "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");

  async function handleToggle() {
    if (!onToggleSold || busy) return;
    setBusy(true);
    try {
      await onToggleSold(listing);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!onDelete || busy) return;
    setBusy(true);
    try {
      await onDelete(listing);
    } finally {
      setBusy(false);
      setConfirmDelete(false);
    }
  }

  return (
    <article
      className={`group flex flex-col overflow-hidden rounded-xl border border-rule bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${
        sold ? "opacity-75" : ""
      }`}
    >
      <div className="relative h-48 w-full overflow-hidden bg-chalk">
        {activePhoto ? (
          <img
            src={activePhoto}
            alt={title}
            className="h-48 w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            loading="lazy"
          />
        ) : (
          <div className="grid h-48 place-items-center text-sm text-slate2">No photo</div>
        )}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/35 to-transparent" />

        <span
          className={`absolute left-2.5 top-2.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide shadow-sm ${
            listingType === "EXCHANGE" ? "bg-teal2 text-white" : "bg-mark text-ink"
          }`}
        >
          {listingType === "EXCHANGE" ? "Swap" : `₹${price}`}
        </span>

        {sold && (
          <span className="absolute right-2.5 top-2.5 rounded-full bg-ink/90 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white shadow-sm">
            Sold
          </span>
        )}

        {photos.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous photo"
              onClick={() => setPhotoIdx((i) => (i - 1 + photos.length) % photos.length)}
              className="absolute left-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-ink shadow hover:bg-white"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              aria-label="Next photo"
              onClick={() => setPhotoIdx((i) => (i + 1) % photos.length)}
              className="absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-ink shadow hover:bg-white"
            >
              <ChevronRight size={16} />
            </button>
            <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full bg-ink/60 px-2.5 py-1 backdrop-blur-sm">
              {photos.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  aria-label={`View photo ${idx + 1}`}
                  onClick={() => setPhotoIdx(idx)}
                  className={`h-1.5 w-1.5 rounded-full transition ${idx === photoIdx ? "w-3 bg-mark" : "bg-white/70"}`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
          <span className="rounded-md bg-chalk px-2 py-0.5 text-ink">{category}</span>
          <span className="rounded-md bg-chalk px-2 py-0.5 text-slate2">{department}</span>
          <span className="rounded-md bg-mark/30 px-2 py-0.5 text-ink">Sem {semester}</span>
        </div>

        <h3 className="font-display text-lg font-bold leading-snug text-ink">{title}</h3>
        <p className="line-clamp-2 text-sm leading-relaxed text-slate2">{description}</p>

        <div className="mt-auto space-y-3 pt-2">
          {sellerName && (
            <div className="flex items-center justify-between border-t border-rule/70 pt-2.5 text-xs">
              {onSelectSeller && sellerId ? (
                <button
                  type="button"
                  onClick={() => onSelectSeller(sellerId)}
                  className="inline-flex items-center gap-2 font-semibold text-ink hover:underline"
                >
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-ink text-[10px] font-bold text-mark">
                    {sellerInitials}
                  </span>
                  <span>{sellerName}</span>
                </button>
              ) : (
                <span className="inline-flex items-center gap-2 font-medium text-slate2">
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-ink text-[10px] font-bold text-mark">
                    {sellerInitials}
                  </span>
                  <span>{sellerName}</span>
                </span>
              )}
              <span className="text-[11px] text-slate2">{listingType === "EXCHANGE" ? "Open to swap" : `₹${price}`}</span>
            </div>
          )}

          {isOwner && (onToggleSold || onDelete) ? (
            <div className="flex flex-wrap items-center gap-2">
              {onToggleSold && (
                <button type="button" className="btn-ghost flex-1 justify-center text-xs" onClick={handleToggle} disabled={busy}>
                  {sold ? <><RotateCcw size={14} /> Relist</> : <><CheckCircle2 size={14} /> Mark sold</>}
                </button>
              )}
              {onDelete && !confirmDelete && (
                <button
                  type="button"
                  aria-label={`Delete ${title}`}
                  className="btn-ghost text-xs text-red-700 hover:border-red-700"
                  onClick={() => setConfirmDelete(true)}
                  disabled={busy}
                >
                  <Trash2 size={14} /> Delete
                </button>
              )}
              {onDelete && confirmDelete && (
                <div className="flex items-center gap-1">
                  <button type="button" className="rounded-lg bg-red-700 px-2.5 py-2 text-xs font-semibold text-white" onClick={handleDelete} disabled={busy}>
                    Confirm
                  </button>
                  <button type="button" className="btn-ghost px-2 py-2 text-xs" onClick={() => setConfirmDelete(false)} disabled={busy}>
                    Cancel
                  </button>
                </div>
              )}
            </div>
          ) : sold ? (
            <span className="block rounded-lg bg-chalk py-2 text-center text-xs font-semibold text-slate2">
              No longer available
            </span>
          ) : (
            <a
              className="btn w-full"
              href={buildWhatsAppUrl({ sellerPhone, sellerName, itemTitle: title })}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle size={16} /> Message {sellerName?.split(" ")[0] ?? "seller"}
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
