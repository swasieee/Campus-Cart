import { useEffect, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { createListing, uploadImages } from "../api.js";
import { CATEGORIES, DEPARTMENTS, LISTING_TYPES, SEMESTERS } from "../lib/constants.js";

const MAX_PHOTOS = 4;

export default function PostItemForm({ user, onPosted }) {
  const [form, setForm] = useState({
    title: "",
    description: "",
    price: "",
    listingType: "SELL",
    category: "Books",
    department: user?.department ?? "CSE",
    semester: user?.semester ?? 3,
  });
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  useEffect(() => {
    const urls = files.map((f) => URL.createObjectURL(f));
    setPreviews(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [files]);

  function pickFiles(e) {
    const picked = [...e.target.files];
    setFiles((prev) => [...prev, ...picked].slice(0, MAX_PHOTOS));
    e.target.value = "";
  }

  function removeFile(idx) {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  }

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const imageUrls = files.length ? await uploadImages(files) : [];
      await createListing({
        ...form,
        price: form.listingType === "SELL" ? Number(form.price) : 0,
        semester: Number(form.semester),
        imageUrls,
      });
      onPosted();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mx-auto mt-8 max-w-xl space-y-4 rounded-2xl border border-rule bg-white p-6 shadow-sm sm:p-7">
      <div>
        <span className="inline-block rounded-full bg-mark px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-ink">
          New Listing
        </span>
        <h2 className="mt-2 font-display text-2xl font-extrabold text-ink">Post an item</h2>
      </div>

      <input className="field" placeholder="Title, e.g. Morris Mano Digital Design (5th ed.)" value={form.title} onChange={set("title")} required maxLength={120} />
      <textarea className="field min-h-24" placeholder="Condition, edition, anything a buyer should know" value={form.description} onChange={set("description")} required />

      <div className="grid grid-cols-2 gap-3">
        <select className="field" value={form.listingType} onChange={set("listingType")}>
          {LISTING_TYPES.map((t) => <option key={t} value={t}>{t === "SELL" ? "Sell" : "Exchange"}</option>)}
        </select>
        {form.listingType === "SELL" && (
          <input className="field" type="number" min="0" placeholder="Price in ₹" value={form.price} onChange={set("price")} required />
        )}
        <select className="field" value={form.category} onChange={set("category")}>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select className="field" value={form.department} onChange={set("department")}>
          {DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}
        </select>
        <select className="field" value={form.semester} onChange={set("semester")}>
          {SEMESTERS.map((s) => <option key={s} value={s}>Semester {s}</option>)}
        </select>
      </div>

      <label className="btn-ghost cursor-pointer">
        <ImagePlus size={16} /> {files.length ? `${files.length} / ${MAX_PHOTOS} photo(s) selected` : `Add up to ${MAX_PHOTOS} photos`}
        <input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={pickFiles} disabled={files.length >= MAX_PHOTOS} />
      </label>
      {previews.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {previews.map((src, i) => (
            <div key={src} className="relative">
              <img src={src} alt={`Selected photo ${i + 1}`} className="h-16 w-16 rounded-lg border border-rule object-cover" />
              <button
                type="button"
                aria-label={`Remove photo ${i + 1}`}
                onClick={() => removeFile(i)}
                className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-ink text-white hover:bg-red-700"
              >
                <X size={12} />
              </button>
            </div>
          ))}
        </div>
      )}

      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button className="btn w-full" disabled={busy}>{busy ? "Publishing…" : "Publish listing"}</button>
    </form>
  );
}
