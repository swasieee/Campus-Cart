import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Eye, EyeOff, KeyRound, Lock, ShieldCheck, Sparkles } from "lucide-react";
import { login, register } from "../api.js";
import { DEPARTMENTS, EMAIL_REGEX, SEMESTERS } from "../lib/constants.js";

export default function AuthForm({ onAuth, notice, config, initialInvite = "" }) {
  const [mode, setMode] = useState(initialInvite ? "register" : "login");
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    department: "CSE",
    semester: 3,
    phone: "",
    inviteCode: initialInvite || "",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (initialInvite) {
      setForm((prev) => ({ ...prev, inviteCode: initialInvite.toUpperCase() }));
      setMode("register");
    }
  }, [initialInvite]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const emailOk = EMAIL_REGEX.test(form.email.trim());
  const allowedDomains = config?.allowedDomains || [];

  async function completeAuth(authPromise) {
    setError("");
    setBusy(true);
    try {
      const data = await authPromise;
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      onAuth(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function submit(e) {
    e.preventDefault();
    if (!emailOk) {
      return setError("Please enter a valid email address.");
    }
    if (mode === "register" && form.inviteCode.trim().length < 4) {
      return setError("Enter your college group invite code to join.");
    }
    const email = form.email.trim();
    const action =
      mode === "login"
        ? login({ email, password: form.password })
        : register({
            ...form,
            email,
            semester: Number(form.semester),
            inviteCode: form.inviteCode.trim().toUpperCase(),
          });
    return completeAuth(action);
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="glass-panel relative overflow-hidden p-6 sm:p-7"
    >
      {/* Top specular accent bar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-indigo-400/70 to-transparent" />

      {/* Header */}
      <div className="mb-5">
        <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
          <ShieldCheck size={12} />
          <span>Invite-Only Access</span>
        </div>
        <h2 className="font-display text-xl font-bold tracking-tight text-ink dark:text-white">
          {mode === "login" ? "Member Sign In" : "Join Your College Circle"}
        </h2>
        <p className="mt-1 text-sm text-slate2 dark:text-zinc-400">
          {notice ||
            (mode === "login"
              ? `Enter ${config?.collegeName || "your private campus group"}.`
              : "Requires the private invite code shared by your college admin.")}
        </p>
      </div>

      {/* Animated segmented mode toggle */}
      <div className="relative mb-5 grid grid-cols-2 rounded-xl border border-rule bg-slate-100/80 p-1 dark:border-white/[0.08] dark:bg-black/40">
        {[
          { id: "login", label: "Sign In" },
          { id: "register", label: "Join with Code" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setError("");
              setMode(tab.id);
            }}
            className={`relative z-10 rounded-lg py-2 text-xs font-semibold transition-colors ${
              mode === tab.id
                ? "text-ink dark:text-white"
                : "text-slate2 hover:text-ink dark:text-zinc-400 dark:hover:text-zinc-200"
            }`}
          >
            {mode === tab.id && (
              <motion.span
                layoutId="auth-mode-pill"
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
                className="absolute inset-0 -z-10 rounded-lg bg-white shadow-sm dark:bg-white/[0.1] dark:shadow-[0_1px_0_0_rgba(255,255,255,0.08)_inset]"
              />
            )}
            {tab.label}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="space-y-4">
        <AnimatePresence mode="popLayout" initial={false}>
          {mode === "register" && (
            <motion.div
              key="register-fields"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-3.5 overflow-hidden"
            >
              <div>
                <label className="label" htmlFor="auth-invite">
                  Group Invite Code
                </label>
                <div className="relative">
                  <KeyRound
                    size={15}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-indigo-500 dark:text-indigo-400"
                  />
                  <input
                    id="auth-invite"
                    className="field pl-10 font-mono text-xs uppercase tracking-[0.14em]"
                    placeholder="e.g. CAMPUS-2026"
                    value={form.inviteCode}
                    onChange={(e) => setForm({ ...form, inviteCode: e.target.value.toUpperCase() })}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="label" htmlFor="auth-name">
                  Full name
                </label>
                <input
                  id="auth-name"
                  className="field"
                  placeholder="Your full name"
                  value={form.name}
                  onChange={set("name")}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label" htmlFor="auth-branch">
                    B.Tech Branch
                  </label>
                  <select id="auth-branch" className="field" value={form.department} onChange={set("department")}>
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="auth-sem">
                    Semester
                  </label>
                  <select id="auth-sem" className="field" value={form.semester} onChange={set("semester")}>
                    {SEMESTERS.map((s) => (
                      <option key={s} value={s}>
                        Semester {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="label" htmlFor="auth-phone">
                  WhatsApp number
                </label>
                <input
                  id="auth-phone"
                  className="field font-mono text-xs"
                  placeholder="919876543210"
                  value={form.phone}
                  onChange={set("phone")}
                  required
                  inputMode="numeric"
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label className="label mb-0" htmlFor="auth-email">
              Email address
            </label>
            {allowedDomains.length > 0 && (
              <span className="rounded bg-indigo-500/10 px-1.5 py-0.5 font-mono text-[10px] text-indigo-600 dark:text-indigo-300">
                @{allowedDomains[0]}
              </span>
            )}
          </div>
          <input
            id="auth-email"
            className="field"
            type="email"
            placeholder={allowedDomains.length ? `you@${allowedDomains[0]}` : "you@gmail.com"}
            value={form.email}
            onChange={set("email")}
            required
          />
          {form.email && !emailOk && (
            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
              Enter a valid email address.
            </p>
          )}
        </div>

        <div>
          <label className="label" htmlFor="auth-password">
            Password
          </label>
          <div className="relative">
            <Lock
              size={15}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate2 dark:text-zinc-500"
            />
            <input
              id="auth-password"
              className="field pl-10 pr-10"
              type={showPassword ? "text" : "password"}
              placeholder="At least 8 characters"
              value={form.password}
              onChange={set("password")}
              required
              minLength={8}
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate2 transition hover:text-ink dark:text-zinc-500 dark:hover:text-zinc-200"
            >
              {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {error && (
            <motion.p
              role="alert"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="rounded-xl border border-rose-300/70 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
            >
              {error}
            </motion.p>
          )}
        </AnimatePresence>

        <button className="btn-primary w-full py-2.5" disabled={busy}>
          <span>{busy ? "Verifying access…" : mode === "login" ? "Unlock Marketplace" : "Verify & Join Circle"}</span>
          {!busy && <ArrowRight size={15} />}
        </button>

        {mode === "login" && (
          <button
            type="button"
            disabled={busy}
            onClick={() => completeAuth(login({ email: "aarav@gmail.com", password: "campus1234" }))}
            className="btn-ghost w-full py-2 text-xs"
          >
            <Sparkles size={13} className="text-indigo-500 dark:text-indigo-400" />
            <span>Demo Admin Sign In (aarav@gmail.com)</span>
          </button>
        )}
      </form>
    </motion.div>
  );
}
