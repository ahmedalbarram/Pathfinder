export function AdminWelcome() {
  return (
    <section role="status" aria-live="polite" className="admin-welcome relative isolate flex min-h-72 flex-col items-center justify-center overflow-hidden rounded-3xl border border-accent/20 bg-surface px-6 py-12 text-center">
      <span aria-hidden className="admin-welcome-orb admin-welcome-orb-one" />
      <span aria-hidden className="admin-welcome-orb admin-welcome-orb-two" />
      <span aria-hidden className="admin-welcome-mark grid size-20 place-items-center rounded-3xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-3xl text-white shadow-xl">✦</span>
      <p className="admin-welcome-kicker mt-7 text-xs font-black uppercase tracking-[.24em] text-accent">Pathfinder Control Center</p>
      <h1 className="admin-welcome-title mt-3 text-3xl font-black tracking-tight sm:text-4xl">Welcome, Administrator</h1>
      <p className="admin-welcome-copy mt-3 text-sm text-mute">Your workspace is ready. Opening the admin console…</p>
      <span aria-hidden className="admin-welcome-loader mt-7 h-1 w-40 overflow-hidden rounded-full bg-tint"><span className="block h-full rounded-full bg-gradient-to-r from-indigo-600 to-cyan-500" /></span>
    </section>
  );
}
