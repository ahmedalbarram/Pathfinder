/** Shown for a moment after a successful log in or sign up, before the redirect. */
export function AuthSuccess({ title, body }: { title: string; body: string }) {
  return (
    <div role="status" className="flex flex-col items-center py-12 text-center">
      <span className="pop grid size-20 place-items-center rounded-full bg-brand text-on-brand shadow-lg">
        <svg viewBox="0 0 24 24" className="size-10" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path className="draw" pathLength={24} d="M5 13l4 4L19 7" />
        </svg>
      </span>
      <h1 className="mt-6 text-2xl font-extrabold tracking-tight">{title}</h1>
      <p className="mt-2 text-mute">{body}</p>
    </div>
  );
}
