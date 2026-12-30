export default function AmbientBackground() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {/* Subtle architectural grid */}
      <div className="bg-grid absolute inset-0 opacity-70 dark:opacity-100" />

      {/* Top-left indigo/violet aurora orb */}
      <div className="animate-aurora absolute -left-[18%] -top-[22%] h-[58vw] max-h-[760px] w-[58vw] max-w-[760px] rounded-full bg-indigo-500/[0.08] blur-[110px] dark:bg-indigo-600/[0.16]" />

      {/* Right-center cyan/blue aurora orb */}
      <div className="animate-aurora-reverse absolute -right-[14%] top-[10%] h-[48vw] max-h-[640px] w-[48vw] max-w-[640px] rounded-full bg-sky-400/[0.08] blur-[120px] dark:bg-violet-600/[0.13]" />

      {/* Bottom ambient emerald/cyan glow */}
      <div className="animate-aurora absolute -bottom-[26%] left-[22%] h-[46vw] max-h-[580px] w-[46vw] max-w-[580px] rounded-full bg-emerald-400/[0.05] blur-[120px] dark:bg-cyan-500/[0.08]" />

      {/* Soft edge vignette */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(245,246,250,0.6)_100%)] dark:bg-[radial-gradient(ellipse_at_center,transparent_25%,rgba(6,7,11,0.78)_100%)]" />
    </div>
  );
}
