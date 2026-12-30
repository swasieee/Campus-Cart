import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeftRight, ArrowRight, ImagePlus, Tag, X } from "lucide-react";
import { createListing, uploadImages } from "../api.js";
import { CATEGORIES, DEPARTMENTS, SEMESTERS } from "../lib/constants.js";

const MAX_PHOTOS = 4;

export default function PostItemForm({ user, onPosted, onNotify }) {
  const [form, setForm] = useState({
    title: "",
    description: "",
    priceMin: "",
    priceMax: "",
    listingType: "SELL",
    category: "Books",
    department: user?.department || "CSE",
    semester: user?.semester || 3,
  });
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  useEffect(() => {
    const urls = files.map((file) => URL.createObjectURL(file));
    setPreviews(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [files]);

  function addFiles(fileList) {
    const chosen = [...fileList].filter((f) => /image\/(jpeg|png|webp)/.test(f.type));
    if (!chosen.length) return;
    setFiles((prev) => [...prev, ...chosen].slice(0, MAX_PHOTOS));
  }

  function removeFile(index) {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  }

  async function submit(e) {
    e.preventDefault();
    setError("");

    const minVal = form.priceMin === "" ? 0 : Number(form.priceMin);
    const maxVal = form.priceMax === "" ? minVal : Number(form.priceMax);

    if (form.listingType === "SELL" && form.priceMin === "") {
      return setError("Enter at least a starting price (use 0 for free items).");
    }
    if (minVal < 0 || maxVal < 0) {
      return setError("Price cannot be negative.");
    }
    if (form.priceMax !== "" && maxVal < minVal) {
      return setError("Maximum price must be greater than or equal to minimum price.");
    }

    setBusy(true);
    try {
      const imageUrls = files.length ? await uploadImages(files) : [];
      await createListing({
        title: form.title.trim(),
        description: form.description.trim(),
        listingType: form.listingType,
        category: form.category,
        department: form.department,
        semester: Number(form.semester),
        price: minVal,
        priceMin: minVal,
        priceMax: maxVal,
        imageUrls,
      });
      onNotify?.("Listing published to your college circle");
      onPosted();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
      className="mx-auto mt-8 max-w-2xl px-4"
    >
      <form onSubmit={submit} className="glass-panel relative space-y-5 overflow-hidden p-6 sm:p-8">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-indigo-400/70 to-transparent" />

        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink dark:text-white">
            Post to your college circle
          </h1>
          <p className="mt-1 text-sm text-slate2 dark:text-zinc-400">
            Only verified classmates in your private group can view and negotiate on this item.
          </p>
        </div>

        {/* Animated Sell / Exchange switcher */}
        <div>
          <span className="label">Listing Type</span>
          <div className="relative grid grid-cols-2 rounded-xl border border-rule bg-slate-100/80 p-1 dark:border-white/[0.08] dark:bg-black/40">
            {[
              { id: "SELL", label: "Sell Item", icon: Tag },
              { id: "EXCHANGE", label: "Exchange / Swap", icon: ArrowLeftRight },
            ].map((opt) => {
              const Icon = opt.icon;
              const active = form.listingType === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setForm({ ...form, listingType: opt.id })}
                  className={`relative z-10 flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition-colors ${
                    active
                      ? "text-ink dark:text-white"
                      : "text-slate2 hover:text-ink dark:text-zinc-400 dark:hover:text-zinc-200"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="post-type-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 -z-10 rounded-lg bg-white shadow-sm dark:bg-white/[0.1] dark:shadow-[0_1px_0_0_rgba(255,255,255,0.08)_inset]"
                    />
                  )}
                  <Icon size={14} /> {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="label" htmlFor="post-title">
            Item title
          </label>
          <input
            id="post-title"
            className="field"
            placeholder="e.g. Morris Mano Digital Design (5th ed.)"
            value={form.title}
            onChange={set("title")}
            required
            maxLength={120}
          />
        </div>

        <div>
          <label className="label" htmlFor="post-desc">
            Description
          </label>
          <textarea
            id="post-desc"
            className="field min-h-24 resize-y"
            placeholder="Condition, edition, included accessories, or campus meetup spot"
            value={form.description}
            onChange={set("description")}
            required
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="label" htmlFor="post-branch">
              B.Tech Branch
            </label>
            <select id="post-branch" className="field" value={form.department} onChange={set("department")}>
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="post-sem">
              Semester
            </label>
            <select id="post-sem" className="field" value={form.semester} onChange={set("semester")}>
              {SEMESTERS.map((s) => (
                <option key={s} value={s}>
                  Semester {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="post-cat">
              Category
            </label>
            <select id="post-cat" className="field" value={form.category} onChange={set("category")}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="post-min">
              {form.listingType === "SELL" ? "Min price (₹)" : "Est. min value (₹)"}
            </label>
            <input
              id="post-min"
              className="field font-mono"
              type="number"
              min="0"
              placeholder="e.g. 250"
              value={form.priceMin}
              onChange={set("priceMin")}
              required={form.listingType === "SELL"}
            />
          </div>
          <div>
            <label className="label" htmlFor="post-max">
              Max price (₹, optional)
            </label>
            <input
              id="post-max"
              className="field font-mono"
              type="number"
              min="0"
              placeholder="e.g. 400"
              value={form.priceMax}
              onChange={set("priceMax")}
            />
          </div>
        </div>

        {/* Drag and drop upload */}
        <div>
          <span className="label">Photos (optional, up to {MAX_PHOTOS})</span>
          <label
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              addFiles(e.dataTransfer.files);
            }}
            className={`flex w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed px-4 py-6 text-center transition-all ${
              dragging
                ? "border-indigo-400 bg-indigo-500/10"
                : "border-rule bg-slate-50/60 hover:border-indigo-400/60 hover:bg-indigo-500/[0.04] dark:border-white/[0.12] dark:bg-white/[0.02]"
            }`}
          >
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-500/15 text-indigo-500 dark:text-indigo-300">
              <ImagePlus size={18} />
            </div>
            <span className="text-xs font-semibold text-ink dark:text-zinc-200">
              {files.length
                ? `${files.length} / ${MAX_PHOTOS} photo(s) selected — drop or click to add more`
                : "Drag & drop photos here, or click to browse"}
            </span>
            <span className="text-[11px] text-slate2 dark:text-zinc-500">JPEG, PNG, or WebP</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              hidden
              onChange={(e) => {
                addFiles(e.target.files);
                e.target.value = "";
              }}
            />
          </label>

          {previews.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2.5">
              {previews.map((src, idx) => (
                <motion.div
                  key={src}
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="group relative h-20 w-20 overflow-hidden rounded-xl border border-rule dark:border-white/[0.12]"
                >
                  <img src={src} alt="" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removeFile(idx)}
                    aria-label="Remove photo"
                    className="absolute right-1.5 top-1.5 grid h-5 w-5 place-items-center rounded-full bg-black/75 text-white transition hover:bg-rose-500"
                  >
                    <X size={11} />
                  </button>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-rose-300/70 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
          >
            {error}
          </p>
        )}

        <button className="btn-primary w-full py-3" disabled={busy}>
          <span>{busy ? "Publishing to circle…" : "Publish Private Listing"}</span>
          {!busy && <ArrowRight size={15} />}
        </button>
      </form>
    </motion.div>
  );
}
