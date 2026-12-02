"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./icons";
import { firstName, initials, type AuthUser } from "@/lib/auth";
import { useAuth } from "@/lib/use-auth";
import { useHydrated } from "@/lib/hooks";
import { useLang } from "@/lib/i18n";

function UserMenu({ user }: { user: AuthUser }) {
  const { t } = useLang();
  const router = useRouter();
  const signOut = useAuth((s) => s.signOut);
  const [open, setOpen] = useState(false);
  const [photo, setPhoto] = useState("");
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    fetch("/api/profile").then(async (response) => { if (response.ok) { const profile = await response.json(); setPhoto(profile.photoData ?? ""); } }).catch(() => {});
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="fade-in relative">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="account-panel"
        aria-label="Account"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1.5 rounded-full p-0.5 transition hover:bg-tint sm:gap-2 sm:pe-2"
      >
        {photo ? <img src={photo} alt="" className="size-8 rounded-full object-cover" /> : <span className="grid size-8 place-items-center rounded-full bg-brand text-xs font-bold text-on-brand">{initials(user.name)}</span>}
        <span className="hidden max-w-[7rem] truncate text-sm font-semibold sm:block">{firstName(user.name)}</span>
        <Icon name="chevron" className={`size-4 text-mute transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div id="account-panel" className="menu-panel absolute end-0 top-full z-40 mt-2 w-64 rounded-2xl border border-line bg-surface p-2 shadow-xl">
          <div className="px-3 py-2">
            <p className="truncate text-sm font-bold">{user.name}</p>
            <p className="truncate text-xs text-mute">{user.email}</p>
          </div>
          <div className="my-1 h-px bg-line" />
          <Link href="/dashboard" onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold transition hover:bg-tint">
            <Icon name="flag" className="size-4 text-accent" /> {t.nav.myPath}
          </Link>
          <Link href="/portfolio" onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold transition hover:bg-tint">
            <Icon name="layers" className="size-4 text-accent" /> Portfolio
          </Link>
          <Link href="/profile" onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold transition hover:bg-tint">
            <Icon name="user" className="size-4 text-accent" /> Profile
          </Link>
          {user.isAdmin && <Link href="/admin" onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-extrabold text-accent transition hover:bg-tint"><Icon name="layers" className="size-4" /> Admin console</Link>}
          <button
            type="button"
            onClick={async () => {
              setOpen(false);
              await signOut();
              router.push("/");
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold transition hover:bg-tint"
          >
            <Icon name="logout" className="size-4 text-accent" /> Log out
          </button>
        </div>
      )}
    </div>
  );
}

/** Header account area: Log in / Sign up on desktop, an account menu once signed in. */
export function AuthNav() {
  const hydrated = useHydrated();
  const user = useAuth((s) => s.user);
  const loading = useAuth((s) => s.loading);
  if (!hydrated || loading) return <span aria-hidden className="hidden h-9 w-40 md:block" />;
  if (user) return <UserMenu user={user} />;
  return (
    <div className="fade-in hidden items-center gap-1 md:flex">
      <Link href="/login" className="rounded-lg px-3 py-2 text-sm font-semibold transition hover:bg-tint">Log in</Link>
      <Link href="/signup" className="btn !px-4 !py-2">Sign up</Link>
    </div>
  );
}

/** The same two actions inside the mobile menu. Renders nothing once signed in. */
export function MobileAuthLinks() {
  const hydrated = useHydrated();
  const user = useAuth((s) => s.user);
  const loading = useAuth((s) => s.loading);
  if (!hydrated || loading || user) return null;
  return (
    <div className="mt-3 grid grid-cols-2 gap-3 border-t border-line pt-4">
      <Link href="/login" className="btn-outline">Log in</Link>
      <Link href="/signup" className="btn text-center">Sign up</Link>
    </div>
  );
}
