import { useEffect, useState } from "react";
import { GraduationCap, PlusCircle, RotateCcw, Search, ShieldCheck, Tag } from "lucide-react";
import { deleteListing, getListings, rankTitles, updateListingStatus } from "../api.js";
import { CATEGORIES, DEPARTMENTS, SEMESTERS } from "../lib/constants.js";
import ListingCard from "./ListingCard.jsx";

export default function Marketplace({ currentUser, onSelectSeller, onPostItem }) {
  const [filters, setFilters] = useState({ department: "", semester: "", category: "" });
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [query, setQuery] = useState("");
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const setFilter = (k) => (e) => setFilters({ ...filters, [k]: e.target.value });
  const hasFilters = Boolean(filters.department || filters.semester || filters.category || typeFilter !== "ALL" || query.trim());

  function clearAllFilters() {
    setFilters({ department: "", semester: "", category: "" });
    setTypeFilter("ALL");
    setQuery("");
  }

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        let data = await getListings(filters);
        if (typeFilter !== "ALL") {
          data = data.filter((l) => l.listingType === typeFilter);
        }
        if (query.trim() && data.length) {
          try {
            const { ids } = await rankTitles(query.trim(), data);
            const byId = new Map(data.map((l) => [l.id, l]));
            data = ids.map((id) => byId.get(id)).filter(Boolean);
          } catch {
            // Ranking service down: fall back to simple substring filter.
            data = data.filter((l) => l.title.toLowerCase().includes(query.trim().toLowerCase()));
          }
        }
        if (!cancelled) setListings(data);
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 250);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [filters, typeFilter, query]);

  async function handleToggleSold(listing) {
    const nextStatus = listing.status === "SOLD" ? "AVAILABLE" : "SOLD";
    const updated = await updateListingStatus(listing.id, nextStatus);
    setListings((prev) => prev.map((l) => (l.id === listing.id ? updated : l)));
  }

  async function handleDelete(listing) {
    await deleteListing(listing.id);
    setListings((prev) => prev.filter((l) => l.id !== listing.id));
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-6">
      {/* Hero Banner */}
      <div className="hero-grid relative mb-6 overflow-hidden rounded-2xl bg-ink p-6 text-white shadow-md sm:p-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-2xl space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-mark px-3 py-1 text-xs font-bold uppercase tracking-wide text-ink">
              <ShieldCheck size={14} /> Campus Peer Exchange
            </span>
            <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-4xl">
              Books, lab gear &amp; notes passed down across every semester.
            </h1>
            <p className="text-sm text-white/75 sm:text-base">
              Browse real listings from verified <span className="font-semibold text-mark">@college.edu</span> students and coordinate pickup directly on WhatsApp.
            </p>
          </div>
          <div className="flex shrink-0 flex-col gap-2 sm:flex-row md:flex-col">
            {onPostItem && (
              <button
                type="button"
                onClick={onPostItem}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-mark px-5 py-3 text-sm font-bold text-ink shadow transition hover:bg-mark/90"
              >
                <PlusCircle size={17} /> List an item
              </button>
            )}
            <div className="flex items-center justify-center gap-3 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs text-white/80">
              <span className="inline-flex items-center gap-1"><GraduationCap size={14} className="text-mark" /> Sem 1–8</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1"><Tag size={14} className="text-mark" /> Buy or Swap</span>
            </div>
          </div>
        </div>
      </div>

      {/* Category Quick Pills */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setFilters({ ...filters, category: "" })}
          className={`pill ${filters.category === "" ? "pill-active" : ""}`}
        >
          All categories
        </button>
        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setFilters({ ...filters, category: filters.category === c ? "" : c })}
            className={`pill ${filters.category === c ? "pill-active" : ""}`}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Search & Select Filters */}
      <div className="mb-4 rounded-xl border border-rule bg-white p-3 shadow-sm">
        <div className="grid gap-3 md:grid-cols-[2fr_1fr_1fr_1fr]">
          <label className="relative">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate2" />
            <input
              className="field pl-10"
              placeholder="Search books, notes, kits…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <select className="field" value={filters.department} onChange={setFilter("department")} aria-label="Department">
            <option value="">All departments</option>
            {DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}
          </select>
          <select className="field" value={filters.semester} onChange={setFilter("semester")} aria-label="Semester">
            <option value="">All semesters</option>
            {SEMESTERS.map((s) => <option key={s} value={s}>Semester {s}</option>)}
          </select>
          <select className="field" value={filters.category} onChange={setFilter("category")} aria-label="Category">
            <option value="">All categories</option>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>

        {/* Semester Quick-Strip + Sell/Swap Toggle */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-rule/70 pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-semibold text-slate2">Semester:</span>
            <button
              type="button"
              onClick={() => setFilters({ ...filters, semester: "" })}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                filters.semester === "" ? "bg-ink text-white" : "bg-chalk text-slate2 hover:text-ink"
              }`}
            >
              All
            </button>
            {SEMESTERS.map((s) => {
              const active = String(filters.semester) === String(s);
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => setFilters({ ...filters, semester: active ? "" : String(s) })}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                    active ? "bg-mark text-ink ring-1 ring-ink/20" : "bg-chalk text-slate2 hover:text-ink"
                  }`}
                >
                  Sem {s}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5">
            {["ALL", "SELL", "EXCHANGE"].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                  typeFilter === t ? "bg-ink text-white" : "bg-chalk text-slate2 hover:text-ink"
                }`}
              >
                {t === "ALL" ? "All types" : t === "SELL" ? "For Sale" : "Swap"}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Results Bar */}
      <div className="mb-4 flex items-center justify-between text-xs text-slate2">
        <span>
          {loading ? "Loading listings…" : `${listings.length} listing${listings.length === 1 ? "" : "s"} shown`}
        </span>
        {hasFilters && (
          <button type="button" onClick={clearAllFilters} className="inline-flex items-center gap-1 font-semibold text-ink hover:underline">
            <RotateCcw size={12} /> Clear filters
          </button>
        )}
      </div>

      {error && <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-80 animate-pulse rounded-xl border border-rule bg-white" />
          ))}
        </div>
      ) : !error && listings.length === 0 ? (
        <div className="rounded-xl border border-dashed border-rule bg-white p-10 text-center">
          <p className="font-display text-lg font-bold text-ink">No matching listings</p>
          <p className="mt-1 text-sm text-slate2">Try clearing a semester or category filter, or be the first to post this item.</p>
          {hasFilters && (
            <button type="button" onClick={clearAllFilters} className="btn-ghost mt-4">
              Reset filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((l) => (
            <ListingCard
              key={l.id}
              listing={l}
              currentUserId={currentUser?.id}
              onSelectSeller={onSelectSeller}
              onToggleSold={handleToggleSold}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}
    </section>
  );
}
