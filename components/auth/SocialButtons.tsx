"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { GithubIcon, GoogleIcon } from "./BrandIcons";
import type { SocialProvider } from "@/lib/providers";

const BRANDS = {
  google: { label: "Google", Mark: GoogleIcon },
  github: { label: "GitHub", Mark: GithubIcon },
} as const;

/** One button per provider that is configured on the server. Renders nothing when none are. */
export function SocialButtons({ providers, callbackUrl }: { providers: SocialProvider[]; callbackUrl: string }) {
  const [pending, setPending] = useState<SocialProvider | null>(null);
  const [error, setError] = useState<string | null>(null);
  if (providers.length === 0) return null;

  return (
    <div>
      <div className={providers.length > 1 ? "grid grid-cols-2 gap-3" : "grid gap-3"}>
        {providers.map((id) => {
          const { label, Mark } = BRANDS[id];
          return (
            <button
              key={id}
              type="button"
              disabled={pending !== null}
              aria-label={`Continue with ${label}`}
              onClick={async () => {
                setError(null);
                setPending(id);
                try {
                  await signIn(id, { callbackUrl });
                } catch {
                  setPending(null);
                  setError(`Couldn't start ${label} sign-in. Check your connection and try again.`);
                }
              }}
              className="btn-outline disabled:cursor-progress disabled:opacity-70"
            >
              {pending === id ? <span className="spinner" aria-hidden /> : <Mark className="size-5" />}
              {label}
            </button>
          );
        })}
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
    </div>
  );
}

export function OrDivider({ children }: { children: string }) {
  return (
    <div className="my-6 flex items-center gap-3 text-xs font-semibold text-mute">
      <span aria-hidden className="h-px flex-1 bg-line" />
      {children}
      <span aria-hidden className="h-px flex-1 bg-line" />
    </div>
  );
}
