"use client";

import { signOut as authSignOut, useSession } from "next-auth/react";
import { useCallback, useMemo } from "react";
import type { AuthUser } from "./auth";

interface AuthState {
  user: AuthUser | null;
  /** True until the first session check finishes. */
  loading: boolean;
  signOut: () => Promise<void>;
}

/** The signed-in user, read from the Auth.js session. Same selector style as a zustand store. */
export function useAuth<T>(select: (s: AuthState) => T): T {
  const { data, status } = useSession();
  const u = data?.user;
  const hasUser = Boolean(u);
  const name = u?.name ?? u?.email?.split("@")[0] ?? "Learner";
  const email = u?.email ?? "";
  const id = u?.id ?? "";
  const isAdmin = u?.isAdmin === true;
  const user = useMemo<AuthUser | null>(() => hasUser ? { id, name, email, isAdmin } : null, [hasUser, id, name, email, isAdmin]);
  const signOut = useCallback(async () => { await authSignOut({ redirect: false }); }, []);
  const state = useMemo(() => ({ user, loading: status === "loading", signOut }), [user, status, signOut]);
  return select(state);
}
