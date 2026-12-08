import { useState } from "react";
import { BookOpen, LogOut, PlusCircle, Sparkles } from "lucide-react";
import AuthForm from "./components/AuthForm.jsx";
import Marketplace from "./components/Marketplace.jsx";
import PostItemForm from "./components/PostItemForm.jsx";
import ProfileView, { Avatar } from "./components/ProfileView.jsx";

function loadUser() {
  try { return JSON.parse(localStorage.getItem("user")); } catch { return null; }
}

export default function App() {
  const [user, setUser] = useState(loadUser);
  const [view, setView] = useState("market");
  const [selectedSellerId, setSelectedSellerId] = useState(null);

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    setSelectedSellerId(null);
    setView("market");
  }

  function openSeller(sellerId) {
    if (user && Number(sellerId) === Number(user.id)) {
      setView("profile");
    } else {
      setSelectedSellerId(sellerId);
      setView("seller");
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-rule/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <button
            className="flex items-center gap-2.5 text-left"
            onClick={() => setView("market")}
          >
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-mark text-ink shadow-sm ring-1 ring-ink/10">
              <BookOpen size={19} strokeWidth={2.4} />
            </span>
            <span>
              <span className="block font-display text-lg font-extrabold leading-tight tracking-tight text-ink">
                Campus Exchange
              </span>
              <span className="hidden text-[11px] font-medium text-slate2 sm:block">
                Verified Student Marketplace
              </span>
            </span>
          </button>

          <nav className="flex items-center gap-2">
            {user ? (
              <>
                <button
                  className={`btn-ghost ${view === "profile" ? "border-ink bg-chalk" : ""}`}
                  onClick={() => setView("profile")}
                  aria-label="My profile"
                >
                  <Avatar name={user.name} avatarUrl={user.avatarUrl} size="sm" />
                  <span className="hidden sm:inline">{user.name?.split(" ")[0] ?? "Profile"}</span>
                </button>
                <button className="btn" onClick={() => setView("post")}>
                  <PlusCircle size={16} /> Post item
                </button>
                <button className="btn-ghost px-2.5" onClick={logout} aria-label="Log out" title="Log out">
                  <LogOut size={16} />
                </button>
              </>
            ) : (
              <button className="btn" onClick={() => setView("auth")}>
                <Sparkles size={15} /> Log in
              </button>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {view === "market" && (
          <Marketplace
            currentUser={user}
            onSelectSeller={openSeller}
            onPostItem={() => setView(user ? "post" : "auth")}
          />
        )}
        {view === "auth" && <AuthForm onAuth={(u) => { setUser(u); setView("market"); }} />}
        {view === "post" && (user ? <PostItemForm user={user} onPosted={() => setView("market")} /> : <AuthForm onAuth={(u) => { setUser(u); setView("post"); }} />)}
        {view === "profile" && (
          user ? (
            <ProfileView
              currentUser={user}
              onBack={() => setView("market")}
              onPostItem={() => setView("post")}
              onUserUpdated={setUser}
              onSelectSeller={openSeller}
            />
          ) : (
            <AuthForm onAuth={(u) => { setUser(u); setView("profile"); }} />
          )
        )}
        {view === "seller" && selectedSellerId != null && (
          <ProfileView
            currentUser={user}
            sellerId={selectedSellerId}
            onBack={() => setView("market")}
            onSelectSeller={openSeller}
          />
        )}
      </main>

      <footer className="mt-12 border-t border-rule bg-white/80">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-slate2 sm:flex-row">
          <span className="font-medium text-ink">Campus Exchange · Semesters 1–8</span>
          <span>@college.edu verified accounts · Direct WhatsApp handoff on campus</span>
        </div>
      </footer>
    </div>
  );
}
