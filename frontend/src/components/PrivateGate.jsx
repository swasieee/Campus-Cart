import { motion } from "framer-motion";
import { BookOpen, Lock, ShieldCheck, Users, Zap } from "lucide-react";
import AuthForm from "./AuthForm.jsx";

const FEATURES = [
  {
    icon: ShieldCheck,
    title: "Strictly Invite-Only",
    desc: "All listings, chats, and phone numbers are hidden from outsiders.",
  },
  {
    icon: Users,
    title: "Single-College Locked",
    desc: "Dedicated server isolates your college — no other colleges can post here.",
  },
  {
    icon: Zap,
    title: "Instant Negotiation",
    desc: "Send offers directly, swap lab kits, and meet on campus.",
  },
];

export default function PrivateGate({ config, onAuth, initialInvite }) {
  const collegeName = config?.collegeName || "Campus Circle";
  const serverLabel =
    config?.serverMode === "private-lan"
      ? "Private College Wi-Fi LAN"
      : config?.serverMode === "private-local"
      ? "Dedicated Local Server"
      : "Dedicated College Server";

  return (
    <section className="mx-auto grid min-h-[calc(100vh-82px)] max-w-6xl items-center gap-12 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:py-14">
      {/* Left Hero Column */}
      <div className="space-y-8 lg:col-span-7">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="inline-flex items-center gap-2 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-3.5 py-1.5 text-xs font-medium text-indigo-700 dark:text-indigo-300"
        >
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          <span>{serverLabel}</span>
          <span className="opacity-40">•</span>
          <span className="font-mono text-[11px]">PRIVATE</span>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
        >
          <h1 className="font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-ink dark:text-white sm:text-5xl lg:text-[3.5rem]">
            {collegeName}
            <span className="mt-1 block bg-gradient-to-r from-indigo-500 via-violet-400 to-cyan-400 bg-clip-text text-transparent">
              Built Strictly For Us.
            </span>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-slate2 dark:text-zinc-400 sm:text-lg">
            Your own isolated campus server to buy, sell, and swap textbooks, notes, calculators, and lab
            kits — zero other colleges, zero public exposure.
          </p>
        </motion.div>

        {/* Feature highlights with scroll reveal + hover float */}
        <div className="grid gap-3.5 sm:grid-cols-3">
          {FEATURES.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                whileHover={{ y: -4, scale: 1.02 }}
                transition={{ duration: 0.42, delay: idx * 0.08, ease: [0.16, 1, 0.3, 1] }}
                className="glass-card p-4"
              >
                <div className="mb-2.5 grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-indigo-500/20 to-violet-500/20 text-indigo-600 dark:text-indigo-300">
                  <Icon size={16} />
                </div>
                <h3 className="text-xs font-semibold text-ink dark:text-white">{item.title}</h3>
                <p className="mt-1 text-[11px] leading-relaxed text-slate2 dark:text-zinc-400">{item.desc}</p>
              </motion.div>
            );
          })}
        </div>

        {/* Floating locked preview strip */}
        <motion.div
          initial={{ opacity: 0, y: 22 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
          className="animate-float-slow relative hidden overflow-hidden rounded-2xl border border-rule/80 bg-white/60 p-4 backdrop-blur-md dark:border-white/[0.07] dark:bg-white/[0.02] sm:block"
        >
          <div className="flex select-none items-center justify-between gap-4 opacity-70 blur-[2.5px]">
            {[
              { tag: "CSE · Sem 3", title: "Digital Design Textbook", price: "₹300" },
              { tag: "ECE · Sem 2", title: "Arduino Uno Lab Kit", price: "Swap" },
              { tag: "IT · Sem 3", title: "DSA Handwritten Notes", price: "₹120" },
            ].map((preview) => (
              <div
                key={preview.title}
                className="flex flex-1 items-center gap-3 rounded-xl border border-rule bg-white p-3 dark:border-white/[0.08] dark:bg-[#0D111C]"
              >
                <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-indigo-500/15 text-indigo-400">
                  <BookOpen size={16} />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-ink dark:text-zinc-100">{preview.title}</p>
                  <p className="text-[10px] text-slate2 dark:text-zinc-400">
                    {preview.tag} · {preview.price}
                  </p>
                </div>
              </div>
            ))}
          </div>
          <div className="absolute inset-0 flex items-center justify-center bg-white/35 dark:bg-[#06070B]/45">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-rule bg-white/95 px-3.5 py-1.5 text-xs font-semibold text-ink shadow-sm dark:border-white/[0.12] dark:bg-[#0E121D]/95 dark:text-zinc-100">
              <Lock size={12} className="text-indigo-500 dark:text-indigo-400" />
              Sign in with your college invite to unlock listings
            </span>
          </div>
        </motion.div>
      </div>

      {/* Right Auth Column */}
      <div className="lg:col-span-5">
        <AuthForm onAuth={onAuth} config={config} initialInvite={initialInvite} />
      </div>
    </section>
  );
}
