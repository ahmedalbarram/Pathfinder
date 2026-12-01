import { signIn as authSignIn } from "next-auth/react";

export interface AuthUser {
  id?: string;
  name: string;
  email: string;
  isAdmin?: boolean;
}

export type AuthField = "name" | "email" | "password";
export type FieldErrors = Partial<Record<AuthField | "form", string>>;
export type AuthResult = { ok: true; user: AuthUser } | { ok: false; field?: AuthField; message: string };

export const MIN_PASSWORD_LENGTH = 8;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/* ------------------------------ Validation ------------------------------ */

export const normalizeEmail = (v: string) => v.trim().toLowerCase();

export function validateName(v: string): string | undefined {
  return v.trim().length < 2 ? "Enter your name." : undefined;
}

export function validateEmail(v: string): string | undefined {
  const email = v.trim();
  if (!email) return "Enter your email.";
  return EMAIL_RE.test(email) ? undefined : "Enter a valid email, like name@example.com.";
}

export function validateNewPassword(v: string): string | undefined {
  if (v.length > 72) return "Use at most 72 characters.";
  return v.length >= MIN_PASSWORD_LENGTH ? undefined : `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
}

/** A rough guide for the strength meter. Only the minimum length is enforced. */
export function passwordStrength(pw: string): { score: 0 | 1 | 2 | 3 | 4; label: string } {
  if (!pw) return { score: 0, label: "" };
  if (pw.length < MIN_PASSWORD_LENGTH) return { score: 1, label: "Too short" };
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((re) => re.test(pw)).length;
  const score = Math.min(4, 2 + (kinds >= 3 ? 1 : 0) + (pw.length >= 12 ? 1 : 0)) as 2 | 3 | 4;
  return { score, label: ["", "Too short", "Okay", "Good", "Strong"][score] };
}

/** Only follow internal paths, and never bounce back to an auth page. */
export function safeNext(next: string | undefined, fallback: string): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  if (next.startsWith("/login") || next.startsWith("/signup")) return fallback;
  return next;
}

export const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? name;

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase() || "?";
}

/* --------------------------------- API ---------------------------------- */

const NETWORK: AuthResult = { ok: false, message: "Can't reach the server. Check your connection and try again." };
const BAD_LOGIN: AuthResult = { ok: false, message: "That email and password don't match. Check them and try again." };
const THROTTLED: AuthResult = { ok: false, message: "Too many attempts. Try again in a few minutes." };

/** POST JSON to one of our auth routes. */
export async function postJson(url: string, body: unknown): Promise<{ ok: boolean; data: { field?: AuthField; message?: string } }> {
  try {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return { ok: res.ok, data: await res.json().catch(() => ({})) };
  } catch {
    return { ok: false, data: { message: "Can't reach the server. Check your connection and try again." } };
  }
}

async function credentialsLogin(email: string, password: string): Promise<boolean | "throttled"> {
  const res = await authSignIn("credentials", { email: normalizeEmail(email), password, redirect: false });
  if (res?.ok && !res.error) return true;
  return (res as { code?: string } | undefined)?.code === "rate_limited" ? "throttled" : false;
}

export async function signUp(input: { name: string; email: string; password: string }): Promise<AuthResult> {
  const created = await postJson("/api/auth/register", input);
  if (!created.ok) return { ok: false, field: created.data.field, message: created.data.message ?? "Something went wrong. Try again." };

  const login = await credentialsLogin(input.email, input.password);
  if (login !== true) return { ok: false, message: "Your account was created, but we couldn't log you in. Try logging in." };
  return { ok: true, user: { name: input.name.trim(), email: normalizeEmail(input.email) } };
}

export async function signIn(input: { email: string; password: string }): Promise<AuthResult> {
  try {
    const login = await credentialsLogin(input.email, input.password);
    if (login === "throttled") return THROTTLED;
    // The session holds the display name; the forms only need the email for the welcome message.
    return login ? { ok: true, user: { name: normalizeEmail(input.email).split("@")[0], email: normalizeEmail(input.email) } } : BAD_LOGIN;
  } catch {
    return NETWORK;
  }
}
