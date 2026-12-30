import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  Copy,
  Globe,
  KeyRound,
  Link2,
  Lock,
  RefreshCw,
  Server,
  Shield,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { getGroupDetails, removeGroupMember, updateGroupSettings } from "../api.js";

export default function GroupSettingsModal({ user, config, onClose, onConfigUpdated, onNotify }) {
  const isAdmin = user?.role === "ADMIN";
  const [loading, setLoading] = useState(isAdmin);
  const [saving, setSaving] = useState(false);
  const [details, setDetails] = useState(null);
  const [error, setError] = useState("");
  const [copiedKey, setCopiedKey] = useState("");
  const [form, setForm] = useState({
    collegeName: config?.collegeName || "Campus Circle",
    inviteCode: "",
    allowedDomains: (config?.allowedDomains || []).join(", "),
    privateMode: config?.privateMode !== false,
  });

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    setLoading(true);
    getGroupDetails()
      .then((data) => {
        if (!active) return;
        setDetails(data);
        setForm({
          collegeName: data.settings.collegeName,
          inviteCode: data.settings.inviteCode,
          allowedDomains: (data.settings.allowedDomains || []).join(", "),
          privateMode: Boolean(data.settings.privateMode),
        });
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAdmin]);

  async function copyText(key, text, label) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      onNotify?.(`${label} copied to clipboard`);
      setTimeout(() => setCopiedKey(""), 2000);
    } catch {
      setError("Could not copy automatically.");
    }
  }

  async function handleSave(e) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const updated = await updateGroupSettings({
        collegeName: form.collegeName.trim(),
        inviteCode: form.inviteCode.trim().toUpperCase(),
        allowedDomains: form.allowedDomains,
        privateMode: form.privateMode,
      });
      setDetails(updated);
      setForm({
        collegeName: updated.settings.collegeName,
        inviteCode: updated.settings.inviteCode,
        allowedDomains: (updated.settings.allowedDomains || []).join(", "),
        privateMode: updated.settings.privateMode,
      });
      onConfigUpdated?.();
      onNotify?.("Private group settings saved");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleRegenerate() {
    setError("");
    setSaving(true);
    try {
      const updated = await updateGroupSettings({ regenerateCode: true });
      setDetails(updated);
      setForm((prev) => ({ ...prev, inviteCode: updated.settings.inviteCode }));
      onNotify?.("Generated new secret invite code");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleRemove(member) {
    setError("");
    try {
      const updated = await removeGroupMember(member.id);
      setDetails(updated);
      onConfigUpdated?.();
      onNotify?.(`Removed ${member.name} from circle`);
    } catch (err) {
      setError(err.message);
    }
  }

  const inviteLink = form.inviteCode
    ? `${window.location.origin}/?invite=${encodeURIComponent(form.inviteCode)}`
    : "";

  const modeLabel =
    (details?.serverMode || config?.serverMode) === "private-lan"
      ? "Private Wi-Fi LAN"
      : (details?.serverMode || config?.serverMode) === "private-local"
      ? "Private Local Host"
      : "Private Cloud";

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 10 }}
          transition={{ type: "spring", stiffness: 380, damping: 30 }}
          onClick={(e) => e.stopPropagation()}
          className="glass-panel relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden"
        >
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-indigo-400/70 to-transparent" />

          {/* Header */}
          <div className="flex items-start justify-between gap-4 border-b border-rule px-6 py-4 dark:border-white/[0.08]">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-indigo-500/20 to-violet-500/20 text-indigo-600 dark:text-indigo-300">
                <ShieldCheck size={20} />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold tracking-tight text-ink dark:text-white">
                  Private Server Control Center
                </h2>
                <p className="text-xs text-slate2 dark:text-zinc-400">
                  {isAdmin
                    ? "Manage invite codes, college email locks, and group members."
                    : "Your account is verified inside this private college group."}
                </p>
              </div>
            </div>
            <button type="button" onClick={onClose} className="btn-ghost px-2.5 py-2" aria-label="Close">
              <X size={16} />
            </button>
          </div>

          <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
            {/* Server status strip */}
            <div className="grid gap-2.5 sm:grid-cols-3">
              <div className="rounded-xl border border-rule bg-slate-50/70 p-3 dark:border-white/[0.07] dark:bg-white/[0.025]">
                <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate2 dark:text-zinc-400">
                  <Server size={11} /> Network Scope
                </p>
                <p className="mt-1 text-sm font-semibold text-ink dark:text-white">{modeLabel}</p>
              </div>
              <div className="rounded-xl border border-rule bg-slate-50/70 p-3 dark:border-white/[0.07] dark:bg-white/[0.025]">
                <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate2 dark:text-zinc-400">
                  <Lock size={11} /> Access Policy
                </p>
                <p className="mt-1 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                  {form.privateMode ? "Members Only" : "Open View"}
                </p>
              </div>
              <div className="rounded-xl border border-rule bg-slate-50/70 p-3 dark:border-white/[0.07] dark:bg-white/[0.025]">
                <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate2 dark:text-zinc-400">
                  <Users size={11} /> Verified Members
                </p>
                <p className="mt-1 text-sm font-semibold text-ink dark:text-white">
                  {details?.members?.length ?? config?.memberCount ?? "—"}
                </p>
              </div>
            </div>

            {error && (
              <p className="rounded-xl border border-rose-300/70 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
                {error}
              </p>
            )}

            {!isAdmin && (
              <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-4 text-sm text-ink dark:text-zinc-200">
                <p className="flex items-center gap-2 font-semibold">
                  <Shield size={15} className="text-indigo-500 dark:text-indigo-400" />
                  Verified Member of {config?.collegeName || "Campus Circle"}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate2 dark:text-zinc-400">
                  Listings, contact numbers, and price negotiations are strictly isolated to verified members of
                  your college group. Ask your group admin if you need to invite a classmate.
                </p>
              </div>
            )}

            {isAdmin && loading && (
              <div className="space-y-3">
                <div className="skeleton h-12 rounded-xl" />
                <div className="skeleton h-20 rounded-xl" />
              </div>
            )}

            {isAdmin && !loading && (
              <>
                <form onSubmit={handleSave} className="space-y-4">
                  <div>
                    <label className="label" htmlFor="grp-name">
                      College Group Name
                    </label>
                    <input
                      id="grp-name"
                      className="field"
                      value={form.collegeName}
                      onChange={(e) => setForm({ ...form, collegeName: e.target.value })}
                      placeholder="e.g. NIT CSE Batch '27"
                      required
                    />
                  </div>

                  {/* Invite Code box */}
                  <div className="rounded-xl border border-indigo-500/25 bg-indigo-500/[0.04] p-4 dark:bg-indigo-500/[0.07]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="label mb-0 flex items-center gap-1.5 text-indigo-700 dark:text-indigo-300">
                        <KeyRound size={12} /> Secret Invite Code
                      </label>
                      <button
                        type="button"
                        onClick={handleRegenerate}
                        disabled={saving}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 transition hover:text-indigo-500 dark:text-indigo-300 dark:hover:text-indigo-200"
                      >
                        <RefreshCw size={12} className={saving ? "animate-spin" : ""} /> Regenerate code
                      </button>
                    </div>

                    <div className="mt-2.5 flex flex-wrap gap-2">
                      <input
                        className="field flex-1 font-mono text-sm font-semibold uppercase tracking-[0.16em]"
                        value={form.inviteCode}
                        onChange={(e) =>
                          setForm({ ...form, inviteCode: e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, "") })
                        }
                        required
                      />
                      <button
                        type="button"
                        onClick={() => copyText("code", form.inviteCode, "Invite code")}
                        className="btn-ghost shrink-0"
                      >
                        {copiedKey === "code" ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                        <span>{copiedKey === "code" ? "Copied" : "Copy"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => copyText("link", inviteLink, "Private invite link")}
                        className="btn-ghost shrink-0"
                      >
                        {copiedKey === "link" ? <Check size={14} className="text-emerald-400" /> : <Link2 size={14} />}
                        <span>{copiedKey === "link" ? "Copied" : "Copy Link"}</span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="label flex items-center gap-1.5" htmlFor="grp-domains">
                      <Globe size={11} /> Allowed College Email Domains (optional)
                    </label>
                    <input
                      id="grp-domains"
                      className="field font-mono text-xs"
                      value={form.allowedDomains}
                      onChange={(e) => setForm({ ...form, allowedDomains: e.target.value })}
                      placeholder="e.g. mycollege.edu.in, alumni.mycollege.ac.in (leave blank for invite-code only)"
                    />
                  </div>

                  <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-rule bg-slate-50/70 px-4 py-3 dark:border-white/[0.08] dark:bg-white/[0.025]">
                    <div>
                      <span className="block text-sm font-semibold text-ink dark:text-white">
                        Strict Private Mode (Members Only)
                      </span>
                      <span className="block text-xs text-slate2 dark:text-zinc-400">
                        Hide all listings, seller contacts, and chats from logged-out visitors.
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={form.privateMode}
                      onChange={(e) => setForm({ ...form, privateMode: e.target.checked })}
                      className="h-4 w-4 accent-indigo-500"
                    />
                  </label>

                  <div className="flex justify-end">
                    <button type="submit" disabled={saving} className="btn-primary px-5">
                      {saving ? "Saving…" : "Save Group Settings"}
                    </button>
                  </div>
                </form>

                {/* Member directory */}
                <div className="border-t border-rule pt-5 dark:border-white/[0.08]">
                  <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate2 dark:text-zinc-400">
                    <Users size={13} /> Group Members ({details?.members?.length || 0})
                  </h3>
                  <div className="space-y-2">
                    {(details?.members || []).map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-rule bg-white/70 px-3.5 py-2.5 dark:border-white/[0.07] dark:bg-white/[0.02]"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 text-xs font-bold text-white">
                            {m.name?.[0]?.toUpperCase() || "?"}
                          </span>
                          <div className="min-w-0">
                            <p className="flex items-center gap-2 truncate text-sm font-semibold text-ink dark:text-white">
                              <span className="truncate">{m.name}</span>
                              <span
                                className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                                  m.role === "ADMIN"
                                    ? "bg-indigo-500/20 text-indigo-600 dark:text-indigo-300"
                                    : "bg-slate-200/70 text-slate-600 dark:bg-white/[0.08] dark:text-zinc-400"
                                }`}
                              >
                                {m.role || "MEMBER"}
                              </span>
                            </p>
                            <p className="truncate text-[11px] text-slate2 dark:text-zinc-400">
                              {m.email} · {m.department} Sem {m.semester}
                            </p>
                          </div>
                        </div>

                        {m.email !== user.email && (
                          <button
                            type="button"
                            onClick={() => handleRemove(m)}
                            title="Remove member"
                            className="rounded-lg p-1.5 text-slate2 transition hover:bg-rose-500/10 hover:text-rose-500 dark:text-zinc-500 dark:hover:text-rose-400"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
