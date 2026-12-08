import { useEffect, useState } from "react";
import { ArrowLeft, Camera, Edit3, MessageCircle, PlusCircle } from "lucide-react";
import {
  deleteListing,
  getListings,
  getMyProfile,
  getSellerProfile,
  updateListingStatus,
  updateMyProfile,
  uploadImages,
} from "../api.js";
import { DEPARTMENTS, SEMESTERS } from "../lib/constants.js";
import ListingCard from "./ListingCard.jsx";

function Avatar({ name, avatarUrl, size = "lg" }) {
  const initials = (name || "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");
  const dim = size === "lg" ? "h-20 w-20 text-2xl" : "h-7 w-7 text-xs";

  if (avatarUrl) {
    return <img src={avatarUrl} alt={name} className={`${dim} shrink-0 rounded-full border-2 border-white object-cover shadow-sm`} />;
  }
  return (
    <div className={`${dim} grid shrink-0 place-items-center rounded-full border-2 border-white bg-mark font-display font-bold text-ink shadow-sm`}>
      {initials}
    </div>
  );
}

export { Avatar };

export default function ProfileView({ currentUser, sellerId, onBack, onPostItem, onUserUpdated, onSelectSeller }) {
  const isOwn = !sellerId || (currentUser && Number(sellerId) === Number(currentUser.id));

  const [profile, setProfile] = useState(isOwn ? currentUser : null);
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: "", department: "CSE", semester: 3, phone: "", bio: "" });
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");

  useEffect(() => {
    if (!avatarFile) {
      setAvatarPreview("");
      return;
    }
    const url = URL.createObjectURL(avatarFile);
    setAvatarPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [avatarFile]);

  async function load() {
    setLoading(true);
    setError("");
    try {
      if (isOwn) {
        const [me, myItems] = await Promise.all([
          getMyProfile(),
          getListings({ sellerId: currentUser.id }),
        ]);
        setProfile(me);
        setListings(myItems);
        setForm({
          name: me.name ?? "",
          department: me.department ?? "CSE",
          semester: me.semester ?? 3,
          phone: me.phone ?? "",
          bio: me.bio ?? "",
        });
      } else {
        const data = await getSellerProfile(sellerId);
        setProfile(data.user);
        setListings(data.listings ?? []);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setEditing(false);
    setSaveMsg("");
    setAvatarFile(null);
    load();
  }, [sellerId, currentUser?.id]);

  async function saveProfile(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSaveMsg("");
    try {
      let avatarUrl = profile?.avatarUrl ?? "";
      if (avatarFile) {
        const [uploaded] = await uploadImages([avatarFile]);
        avatarUrl = uploaded;
      }
      const updated = await updateMyProfile({
        name: form.name,
        department: form.department,
        semester: Number(form.semester),
        phone: form.phone,
        bio: form.bio,
        avatarUrl,
      });
      localStorage.setItem("user", JSON.stringify(updated));
      onUserUpdated?.(updated);
      setProfile(updated);
      setAvatarFile(null);
      setEditing(false);
      setSaveMsg("Profile updated.");
      const refreshed = await getListings({ sellerId: updated.id });
      setListings(refreshed);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleSold(listing) {
    const nextStatus = listing.status === "SOLD" ? "AVAILABLE" : "SOLD";
    const updated = await updateListingStatus(listing.id, nextStatus);
    setListings((prev) => prev.map((l) => (l.id === listing.id ? updated : l)));
  }

  async function handleDelete(listing) {
    await deleteListing(listing.id);
    setListings((prev) => prev.filter((l) => l.id !== listing.id));
  }

  const activeCount = listings.filter((l) => l.status !== "SOLD").length;
  const soldCount = listings.length - activeCount;

  return (
    <section className="mx-auto max-w-6xl px-4 py-6">
      <button type="button" className="btn-ghost mb-4" onClick={onBack}>
        <ArrowLeft size={16} /> Back to marketplace
      </button>

      {error && <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {saveMsg && <p className="mb-4 rounded-lg border border-rule bg-white px-4 py-2.5 text-sm font-medium text-ink shadow-sm">{saveMsg}</p>}

      {loading && !profile ? (
        <div className="h-52 animate-pulse rounded-2xl border border-rule bg-white" />
      ) : profile ? (
        <>
          <div className="mb-8 overflow-hidden rounded-2xl border border-rule bg-white shadow-sm">
            <div className="hero-grid h-24 bg-ink" />
            <div className="px-6 pb-6">
              <div className="-mt-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:gap-4">
                  <Avatar name={profile.name} avatarUrl={avatarPreview || profile.avatarUrl} size="lg" />
                  <div className="space-y-1 pt-1">
                    <h1 className="font-display text-2xl font-extrabold text-ink">{profile.name}</h1>
                    <p className="text-sm text-slate2">
                      {profile.department} · Semester {profile.semester}
                      {isOwn && profile.email ? ` · ${profile.email}` : ""}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {isOwn ? (
                    <>
                      <button type="button" className="btn-ghost" onClick={() => { setEditing((v) => !v); setSaveMsg(""); }}>
                        <Edit3 size={15} /> {editing ? "Cancel" : "Edit profile"}
                      </button>
                      {onPostItem && (
                        <button type="button" className="btn" onClick={onPostItem}>
                          <PlusCircle size={15} /> Post item
                        </button>
                      )}
                    </>
                  ) : profile.phone ? (
                    <a
                      className="btn"
                      href={`https://wa.me/${String(profile.phone).replace(/\D/g, "")}?text=${encodeURIComponent(`Hi ${profile.name}, I saw your profile on Campus Exchange.`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <MessageCircle size={16} /> Message on WhatsApp
                    </a>
                  ) : null}
                </div>
              </div>

              <div className="mt-4 space-y-2 border-t border-rule/70 pt-4">
                <p className="text-sm text-ink/90">
                  {profile.bio || (isOwn ? "Add a short campus bio so buyers know what you study or trade." : "Campus Exchange student member.")}
                </p>
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                  {profile.phone && (
                    <span className="rounded-md bg-chalk px-2.5 py-1 text-slate2">WhatsApp: +{profile.phone}</span>
                  )}
                  <span className="rounded-md bg-mark/30 px-2.5 py-1 text-ink">{activeCount} active</span>
                  <span className="rounded-md bg-chalk px-2.5 py-1 text-slate2">{soldCount} sold</span>
                </div>
              </div>

              {isOwn && editing && (
                <form onSubmit={saveProfile} className="mt-6 space-y-4 border-t border-rule pt-5">
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="btn-ghost cursor-pointer">
                      <Camera size={15} /> {avatarFile ? "Change selected photo" : "Upload profile photo"}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        hidden
                        onChange={(e) => setAvatarFile(e.target.files?.[0] ?? null)}
                      />
                    </label>
                    {avatarFile && <span className="text-xs text-slate2">{avatarFile.name}</span>}
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate2">Full name</label>
                      <input
                        className="field"
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate2">WhatsApp number (with country code)</label>
                      <input
                        className="field"
                        inputMode="numeric"
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate2">Department</label>
                      <select
                        className="field"
                        value={form.department}
                        onChange={(e) => setForm({ ...form, department: e.target.value })}
                      >
                        {DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate2">Semester</label>
                      <select
                        className="field"
                        value={form.semester}
                        onChange={(e) => setForm({ ...form, semester: e.target.value })}
                      >
                        {SEMESTERS.map((s) => <option key={s} value={s}>Semester {s}</option>)}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate2">Bio</label>
                    <textarea
                      className="field min-h-20"
                      maxLength={240}
                      placeholder="Courses, hostel/block, or what items you're looking to swap"
                      value={form.bio}
                      onChange={(e) => setForm({ ...form, bio: e.target.value })}
                    />
                  </div>

                  <button className="btn" disabled={saving}>{saving ? "Saving…" : "Save changes"}</button>
                </form>
              )}
            </div>
          </div>

          <h2 className="mb-4 font-display text-xl font-bold text-ink">
            {isOwn ? "My Listings" : `Listings by ${profile.name}`}
          </h2>

          {listings.length === 0 ? (
            <div className="rounded-xl border border-dashed border-rule bg-white p-8 text-center text-sm text-slate2">
              {isOwn ? "You haven't posted any items yet." : "No listings posted yet."}
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {listings.map((l) => (
                <ListingCard
                  key={l.id}
                  listing={l}
                  currentUserId={currentUser?.id}
                  onSelectSeller={isOwn ? undefined : onSelectSeller}
                  onToggleSold={isOwn ? handleToggleSold : undefined}
                  onDelete={isOwn ? handleDelete : undefined}
                />
              ))}
            </div>
          )}
        </>
      ) : null}
    </section>
  );
}
