import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useScroll, useTransform } from "framer-motion";
import { ArrowLeftRight, Lock, Package, RotateCcw, Search, Sparkles, X } from "lucide-react";
import { deleteListing, getListings, rankTitles, updateListingStatus } from "../api.js";
import { CATEGORIES, DEPARTMENTS, SEMESTERS } from "../lib/constants.js";
import ListingCard from "./ListingCard.jsx";

const EMPTY_FILTERS = {
  department: "",
  semester: "",
  category: "",
  minPrice: "",
  maxPrice: "",
};

function AnimatedCounter({ value }) {
  const [display, setDisplay] = useState(value);
  useEffect(() => {
    const controls = animate(display, value, {
      duration: 0.45,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    });
    return () => controls.stop();
  }, [value]);
  return <>{display}</>;
}

function matchesPriceRange(item, minPrice, maxPrice) {
  const itemLow = Number(item.priceMin ?? item.price ?? 0);
  const itemHigh = Number(item.priceMax ?? item.price ?? itemLow);
  if (minPrice !== "" && itemHigh < Number(minPrice)) return false;
  if (maxPrice !== "" && itemLow > Number(maxPrice)) return false;
  return true;
}

export default function Marketplace({ user, config, onOpenChat, onRequireAuth, onNotify, onPreviewImage }) {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [query, setQuery] = useState("");
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const heroRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroY = useTransform(scrollYProgress, [0, 1], [0, -24]);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.9], [1, 0.4]);

  const setFilter = (k) => (e) => setFilters({ ...filters, [k]: e.target.value });
  const hasActiveFilters = query.trim() !== "" || Object.values(filters).some(Boolean);

  function resetAll() {
    setQuery("");
    setFilters(EMPTY_FILTERS);
  }

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        let data = await getListings({
          department: filters.department,
          semester: filters.semester,
          category: filters.category,
        });
        if (filters.minPrice !== "" || filters.maxPrice !== "") {
          data = data.filter((item) => matchesPriceRange(item, filters.minPrice, filters.maxPrice));
        }
        if (query.trim() && data.length) {
          try {
            const { ids } = await rankTitles(query.trim(), data);
            const byId = new Map(data.map((l) => [l.id, l]));
            data = ids.map((id) => byId.get(id)).filter(Boolean);
          } catch {
            const q = query.trim().toLowerCase();
            data = data.filter(
              (l) => l.title.toLowerCase().includes(q) || l.description?.toLowerCase().includes(q),
            );
          }
        }
        if (!cancelled) setListings(data);
      } catch (err) {
        if (err.status === 401 || err.status === 403) {
          onRequireAuth?.();
          return;
        }
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 180);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [filters, query]);

  async function handleToggleStatus(id, status) {
    try {
      const updated = await updateListingStatus(id, status);
      setListings((prev) => prev.map((item) => (Number(item.id) === Number(id) ? updated : item)));
      onNotify?.(status === "SOLD" ? "Listing marked as sold" : "Listing relisted");
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    try {
      await deleteListing(id);
      setListings((prev) => prev.filter((item) => Number(item.id) !== Number(id)));
      onNotify?.("Listing removed from circle");
    } catch (err) {
      setError(err.message);
    }
  }

  const stats = useMemo(() => {
    const active = listings.filter((l) => !l.status || l.status === "AVAILABLE");
    const swaps = active.filter((l) => l.listingType === "EXCHANGE");
    const myBranch = user ? active.filter((l) => l.department === user.department) : [];
    return { active: active.length, swaps: swaps.length, myBranch: myBranch.length };
  }, [listings, user]);

  const firstName = user?.name?.split(" ")[0] || "Student";

  return (
    <section className="mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-9">
      {/* Parallax hero header */}
      <motion.div
        ref={heroRef}
        style={{ y: heroY, opacity: heroOpacity }}
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="mb-7 flex flex-col justify-between gap-5 lg:flex-row lg:items-end"
      >
        <div>
          <div className="mb-2.5 inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
            <Lock size={11} />
            <span>{config?.collegeName || "Campus Circle"} · Single-College Server</span>
          </div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink dark:text-white sm:text-4xl">
            Hey {firstName}, find what you need
          </h1>
          <p className="mt-1.5 text-sm text-slate2 dark:text-zinc-400">
            Isolated strictly for your college — no outside listings or other campuses can appear here.
          </p>
        </div>

        {/* Animated counter stat pills */}
        <div className="flex flex-wrap gap-2.5">
          <motion.div whileHover={{ y: -2 }} className="glass-card flex items-center gap-2.5 px-3.5 py-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-indigo-500/15 text-indigo-600 dark:text-indigo-300">
              <Package size={15} />
            </span>
            <div>
              <p className="font-mono text-sm font-bold text-ink dark:text-white">
                <AnimatedCounter value={stats.active} />
              </p>
              <p className="text-[10px] uppercase tracking-wider text-slate2 dark:text-zinc-400">Available</p>
            </div>
          </motion.div>
          <motion.div whileHover={{ y: -2 }} className="glass-card flex items-center gap-2.5 px-3.5 py-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
              <ArrowLeftRight size={15} />
            </span>
            <div>
              <p className="font-mono text-sm font-bold text-ink dark:text-white">
                <AnimatedCounter value={stats.swaps} />
              </p>
              <p className="text-[10px] uppercase tracking-wider text-slate2 dark:text-zinc-400">Swaps</p>
            </div>
          </motion.div>
          {user && (
            <motion.div whileHover={{ y: -2 }} className="glass-card flex items-center gap-2.5 px-3.5 py-2.5">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-violet-500/15 text-violet-600 dark:text-violet-300">
                <Sparkles size={15} />
              </span>
              <div>
                <p className="font-mono text-sm font-bold text-ink dark:text-white">
                  <AnimatedCounter value={stats.myBranch} />
                </p>
                <p className="text-[10px] uppercase tracking-wider text-slate2 dark:text-zinc-400">
                  {user.department}
                </p>
              </div>
            </motion.div>
          )}
        </div>
      </motion.div>

      {/* Glass filter panel */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.45, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
        className="glass-panel mb-7 space-y-3.5 p-4"
      >
        {/* Animated category pills */}
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {["", ...CATEGORIES].map((cat) => {
            const active = filters.category === cat;
            return (
              <motion.button
                key={cat || "all"}
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => setFilters({ ...filters, category: cat })}
                className={`relative shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "text-white dark:text-obsidian"
                    : "text-slate2 hover:text-ink dark:text-zinc-400 dark:hover:text-white"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="category-active-pill"
                    transition={{ type: "spring", stiffness: 450, damping: 34 }}
                    className="absolute inset-0 -z-10 rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 shadow-sm dark:from-white dark:to-zinc-200"
                  />
                )}
                {cat || "All items"}
              </motion.button>
            );
          })}
        </div>

        {/* Inputs row */}
        <div className="grid gap-2.5 md:grid-cols-6">
          <label className="relative md:col-span-2">
            <Search
              size={15}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate2 dark:text-zinc-500"
            />
            <input
              className="field pl-10 pr-9"
              placeholder="Search books, notes, kits…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate2 hover:text-ink dark:text-zinc-500 dark:hover:text-white"
              >
                <X size={14} />
              </button>
            )}
          </label>

          <select
            className="field"
            value={filters.department}
            onChange={setFilter("department")}
            aria-label="B.Tech Branch"
          >
            <option value="">All branches</option>
            {DEPARTMENTS.map((d) => (
              <option key={d} value={d}>
                B.Tech {d}
              </option>
            ))}
          </select>

          <select
            className="field"
            value={filters.semester}
            onChange={setFilter("semester")}
            aria-label="Semester"
          >
            <option value="">All semesters</option>
            {SEMESTERS.map((s) => (
              <option key={s} value={s}>
                Semester {s}
              </option>
            ))}
          </select>

          <div className="grid grid-cols-2 gap-2 md:col-span-2">
            <input
              className="field font-mono text-xs"
              type="number"
              min="0"
              placeholder="Min ₹"
              aria-label="Minimum price"
              value={filters.minPrice}
              onChange={setFilter("minPrice")}
            />
            <input
              className="field font-mono text-xs"
              type="number"
              min="0"
              placeholder="Max ₹"
              aria-label="Maximum price"
              value={filters.maxPrice}
              onChange={setFilter("maxPrice")}
            />
          </div>
        </div>

        {hasActiveFilters && (
          <div className="flex items-center justify-between border-t border-rule pt-2.5 text-xs dark:border-white/[0.06]">
            <span className="text-slate2 dark:text-zinc-400">
              Showing <strong className="font-mono text-ink dark:text-white">{listings.length}</strong>{" "}
              matching {listings.length === 1 ? "item" : "items"}
            </span>
            <button
              type="button"
              onClick={resetAll}
              className="inline-flex items-center gap-1 font-semibold text-indigo-600 transition hover:text-indigo-500 dark:text-indigo-300 dark:hover:text-indigo-200"
            >
              <RotateCcw size={12} /> Reset filters
            </button>
          </div>
        )}
      </motion.div>

      {/* Error */}
      <AnimatePresence>
        {error && (
          <motion.div
            role="alert"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="mb-6 rounded-xl border border-rose-300/70 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
          >
            {error}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Shimmer Skeletons */}
      {loading && (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="glass-card overflow-hidden">
              <div className="skeleton aspect-[16/10] w-full" />
              <div className="space-y-3 p-4">
                <div className="skeleton h-4 w-3/4 rounded-md" />
                <div className="skeleton h-3 w-full rounded-md" />
                <div className="skeleton h-3 w-2/3 rounded-md" />
                <div className="grid grid-cols-2 gap-2 pt-2">
                  <div className="skeleton h-9 rounded-xl" />
                  <div className="skeleton h-9 rounded-xl" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && listings.length === 0 && (
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass-panel py-16 text-center"
        >
          <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl border border-rule bg-slate-100 text-slate2 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-400">
            <Package size={22} />
          </div>
          <p className="font-display text-base font-bold text-ink dark:text-white">
            No listings match your filters yet
          </p>
          <p className="mt-1 text-xs text-slate2 dark:text-zinc-400">
            Try clearing a filter or be the first classmate to post in this category.
          </p>
          {hasActiveFilters && (
            <button type="button" onClick={resetAll} className="btn-ghost mt-5">
              <RotateCcw size={13} /> Clear all filters
            </button>
          )}
        </motion.div>
      )}

      {/* Animated Grid */}
      {!loading && listings.length > 0 && (
        <motion.div layout className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {listings.map((l, idx) => (
              <ListingCard
                key={l.id}
                listing={l}
                index={idx}
                user={user}
                onOpenChat={onOpenChat}
                onToggleStatus={handleToggleStatus}
                onDelete={handleDelete}
                onPreviewImage={onPreviewImage}
              />
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Footer note reinforcing single-college isolation */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.5 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="mt-12 flex flex-wrap items-center justify-center gap-2 text-center text-xs text-slate2 dark:text-zinc-500"
      >
        <Lock size={12} className="text-emerald-500/80" />
        <span>
          Dedicated instance for <strong className="text-ink dark:text-zinc-300">{config?.collegeName || "Campus Circle"}</strong>
        </span>
        {config?.collegeId && (
          <span className="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-[10px] dark:bg-white/[0.06]">
            id:{config.collegeId}
          </span>
        )}
      </motion.div>
    </section>
  );
}
