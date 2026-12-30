import { useEffect, useState } from "react";
import { LogOut, Moon, Plus, Store, Sun } from "lucide-react";
import AuthForm from "./components/AuthForm.jsx";
import Marketplace from "./components/Marketplace.jsx";
import NegotiationDrawer from "./components/NegotiationDrawer.jsx";
import PostItemForm from "./components/PostItemForm.jsx";

function loadUser() {
  try {
    return JSON.parse(localStorage.getItem("user"));
  } catch {
    return null;
  }
}

function loadDark() {
  try {
    const saved = localStorage.getItem("cc_theme");
    if (saved) return saved === "dark";
  } catch {
    // ignore storage errors
  }
  return true;
}

export default function App() {
  const [user, setUser] = useState(loadUser);
  const [view, setView] = useState("market");
  const [dark, setDark] = useState(loadDark);
  const [activeListing, setActiveListing] = useState(null);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", dark);
    root.style.colorScheme = dark ? "dark" : "light";
    try {
      localStorage.setItem("cc_theme", dark ? "dark" : "light");
    } catch {
      // ignore storage errors
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", dark ? "#09090b" : "#FAFAFA");
  }, [dark]);

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    setView("market");
  }

  return (
    <div className="min-h-screen bg-chalk text-ink transition-colors duration-200 dark:bg-zinc-950 dark:text-zinc-100">
      <header className="sticky top-0 z-20 border-b border-rule bg-white/85 backdrop-blur-md dark:border-zinc-800/80 dark:bg-zinc-950/85">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <button
            type="button"
            className="group flex items-center gap-2.5 text-left"
            onClick={() => setView("market")}
          >
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-ink text-white transition-transform duration-200 group-hover:scale-105 dark:bg-zinc-100 dark:text-zinc-950">
              <Store size={16} />
            </span>
            <span>
              <span className="block font-display text-base font-bold tracking-tight">Campus Cart</span>
              <span className="hidden text-[11px] text-slate2 dark:text-zinc-400 sm:block">
                B.Tech student marketplace
              </span>
            </span>
          </button>

          <nav className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDark((d) => !d)}
              className="btn-ghost px-2.5"
              aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
              title={dark ? "Light mode" : "Dark mode"}
            >
              {dark ? <Sun size={15} /> : <Moon size={15} />}
            </button>

            {view !== "market" && (
              <button type="button" className="btn-ghost" onClick={() => setView("market")}>
                Browse
              </button>
            )}

            {user ? (
              <>
                <span className="hidden items-center gap-1.5 rounded-full border border-rule bg-chalk px-3 py-1 text-xs font-medium text-slate2 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 md:inline-flex">
                  <span className="text-ink dark:text-zinc-100">{user.name}</span>
                  <span>·</span>
                  <span>B.Tech {user.department}</span>
                  <span>·</span>
                  <span>Sem {user.semester}</span>
                </span>
                <button type="button" className="btn" onClick={() => setView("post")}>
                  <Plus size={15} /> Post item
                </button>
                <button
                  type="button"
                  className="btn-ghost px-2.5"
                  onClick={logout}
                  aria-label="Log out"
                  title="Log out"
                >
                  <LogOut size={15} />
                </button>
              </>
            ) : (
              <>
                <button type="button" className="btn-ghost" onClick={() => setView("post")}>
                  <Plus size={15} /> Sell item
                </button>
                <button type="button" className="btn" onClick={() => setView("auth")}>
                  Log in
                </button>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="pb-16">
        {view === "market" && <Marketplace onOpenChat={setActiveListing} />}
        {view === "auth" && (
          <AuthForm
            onAuth={(u) => {
              setUser(u);
              setView("market");
            }}
          />
        )}
        {view === "post" &&
          (user ? (
            <PostItemForm user={user} onPosted={() => setView("market")} />
          ) : (
            <AuthForm
              notice="Log in or create an account with your Gmail or college email to post an item."
              onAuth={(u) => {
                setUser(u);
                setView("post");
              }}
            />
          ))}
      </main>

      {activeListing && (
        <NegotiationDrawer
          listing={activeListing}
          user={user}
          onClose={() => setActiveListing(null)}
          onRequireAuth={() => {
            setActiveListing(null);
            setView("auth");
          }}
        />
      )}
    </div>
  );
}
