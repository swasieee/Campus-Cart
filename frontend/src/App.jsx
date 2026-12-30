import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { CheckCircle2, LogOut, Moon, Plus, ShieldCheck, Store, Sun } from "lucide-react";
import { getConfig } from "./api.js";
import AmbientBackground from "./components/AmbientBackground.jsx";
import GroupSettingsModal from "./components/GroupSettingsModal.jsx";
import Marketplace from "./components/Marketplace.jsx";
import NegotiationDrawer from "./components/NegotiationDrawer.jsx";
import PostItemForm from "./components/PostItemForm.jsx";
import PrivateGate from "./components/PrivateGate.jsx";

function loadUser() {
  try {
    return JSON.parse(localStorage.getItem("user"));
  } catch {
    return null;
  }
}

function loadDark() {
  const saved = localStorage.getItem("cc_theme");
  if (saved) return saved === "dark";
  return true; // Default to premium dark theme
}

function loadInviteFromUrl() {
  try {
    return new URLSearchParams(window.location.search).get("invite") || "";
  } catch {
    return "";
  }
}

export default function App() {
  const [user, setUser] = useState(loadUser);
  const [config, setConfig] = useState({
    collegeName: "Campus Circle",
    privateMode: true,
    requiresInviteCode: true,
    allowedDomains: [],
    serverMode: "private-local",
  });
  const [view, setView] = useState("market");
  const [dark, setDark] = useState(loadDark);
  const [activeListing, setActiveListing] = useState(null);
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [toast, setToast] = useState("");
  const [initialInvite] = useState(loadInviteFromUrl);

  const notify = useCallback((message) => {
    setToast(message);
    window.clearTimeout(window.__ccToastTimer);
    window.__ccToastTimer = window.setTimeout(() => setToast(""), 2800);
  }, []);

  const refreshConfig = useCallback(async () => {
    try {
      const cfg = await getConfig();
      if (cfg) setConfig((prev) => ({ ...prev, ...cfg }));
    } catch {
      // keep safe defaults
    }
  }, []);

  useEffect(() => {
    refreshConfig();
  }, [refreshConfig, user]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("cc_theme", dark ? "dark" : "light");
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", dark ? "#06070B" : "#F5F6FA");
  }, [dark]);

  function handleAuthSuccess(authedUser) {
    setUser(authedUser);
    setView("market");
    if (window.location.search.includes("invite=")) {
      window.history.replaceState({}, "", window.location.pathname);
    }
    notify(`Welcome to ${config.collegeName || "Campus Circle"}, ${authedUser.name.split(" ")[0]}`);
  }

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    setActiveListing(null);
    setShowGroupModal(false);
    setView("market");
  }

  const isLocked = config.privateMode !== false && !user;

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen text-ink dark:text-zinc-100">
        <AmbientBackground />

        {/* Sleek floating glass header */}
        <header className="sticky top-0 z-30 border-b border-rule/70 bg-white/75 backdrop-blur-xl dark:border-white/[0.07] dark:bg-[#06070B]/75">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <button
              type="button"
              className="group flex items-center gap-3 text-left"
              onClick={() => setView("market")}
            >
              <span className="relative grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-cyan-500 text-white shadow-[0_8px_24px_-8px_rgba(99,102,241,0.75)] transition-transform duration-300 group-hover:scale-105">
                <Store size={17} />
              </span>
              <span>
                <span className="flex items-center gap-2 font-display text-[15px] font-extrabold tracking-tight text-ink dark:text-white">
                  {config.collegeName || "Campus Circle"}
                </span>
                <span className="hidden items-center gap-1.5 text-[11px] font-medium text-slate2 dark:text-zinc-400 sm:flex">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Private College Marketplace
                </span>
              </span>
            </button>

            <nav className="flex items-center gap-2">
              {/* Theme toggle with spring icon swap */}
              <motion.button
                type="button"
                whileTap={{ scale: 0.9 }}
                onClick={() => setDark((d) => !d)}
                className="btn-ghost h-9 w-9 p-0"
                aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
                title={dark ? "Switch to light mode" : "Switch to dark mode"}
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={dark ? "sun" : "moon"}
                    initial={{ rotate: -60, opacity: 0, scale: 0.7 }}
                    animate={{ rotate: 0, opacity: 1, scale: 1 }}
                    exit={{ rotate: 60, opacity: 0, scale: 0.7 }}
                    transition={{ duration: 0.18 }}
                  >
                    {dark ? <Sun size={15} className="text-amber-300" /> : <Moon size={15} />}
                  </motion.span>
                </AnimatePresence>
              </motion.button>

              {user ? (
                <>
                  {/* Private Circle / Admin modal button */}
                  <button
                    type="button"
                    onClick={() => setShowGroupModal(true)}
                    className="btn-ghost h-9 gap-1.5 px-3 text-xs"
                    title="Private server settings"
                  >
                    <ShieldCheck size={14} className="text-emerald-500 dark:text-emerald-400" />
                    <span className="hidden sm:inline">
                      {user.role === "ADMIN" ? "Group Admin" : "Private Group"}
                    </span>
                  </button>

                  {view !== "market" && (
                    <button type="button" className="btn-ghost h-9 text-xs" onClick={() => setView("market")}>
                      Browse
                    </button>
                  )}

                  <span className="hidden items-center gap-2 rounded-xl border border-rule bg-slate-100/70 px-3 py-1.5 text-xs font-medium text-slate2 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-400 lg:inline-flex">
                    <span className="h-2 w-2 rounded-full bg-indigo-400" />
                    <span className="text-ink dark:text-white">{user.name.split(" ")[0]}</span>
                    <span className="opacity-40">·</span>
                    <span>
                      {user.department} S{user.semester}
                    </span>
                  </span>

                  <button type="button" className="btn-primary h-9 px-3.5 text-xs" onClick={() => setView("post")}>
                    <Plus size={14} /> <span className="hidden sm:inline">Post item</span>
                  </button>

                  <button
                    type="button"
                    className="btn-ghost h-9 w-9 p-0"
                    onClick={logout}
                    aria-label="Log out"
                    title="Log out"
                  >
                    <LogOut size={15} />
                  </button>
                </>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                  <ShieldCheck size={12} /> Members Only
                </span>
              )}
            </nav>
          </div>
        </header>

        {/* Main view transitions */}
        <main className="pb-20">
          <AnimatePresence mode="wait">
            {isLocked ? (
              <motion.div
                key="gate"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25 }}
              >
                <PrivateGate config={config} onAuth={handleAuthSuccess} initialInvite={initialInvite} />
              </motion.div>
            ) : view === "market" ? (
              <motion.div
                key="market"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25 }}
              >
                <Marketplace
                  user={user}
                  config={config}
                  onOpenChat={setActiveListing}
                  onRequireAuth={logout}
                  onNotify={notify}
                />
              </motion.div>
            ) : (
              <motion.div
                key="post"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25 }}
              >
                <PostItemForm user={user} onPosted={() => setView("market")} onNotify={notify} />
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* Slide-over Negotiation Drawer */}
        <AnimatePresence>
          {activeListing && (
            <NegotiationDrawer
              listing={activeListing}
              user={user}
              onClose={() => setActiveListing(null)}
              onRequireAuth={logout}
            />
          )}
        </AnimatePresence>

        {/* Private Group Control Center Modal */}
        {showGroupModal && user && (
          <GroupSettingsModal
            user={user}
            config={config}
            onClose={() => setShowGroupModal(false)}
            onConfigUpdated={refreshConfig}
            onNotify={notify}
          />
        )}

        {/* Toast Notification */}
        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 14, scale: 0.96 }}
              transition={{ type: "spring", stiffness: 420, damping: 32 }}
              className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border border-emerald-500/30 bg-[#0C111B]/95 px-4 py-2.5 text-xs font-semibold text-white shadow-2xl backdrop-blur-xl"
            >
              <CheckCircle2 size={14} className="text-emerald-400" />
              <span>{toast}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
