"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import clsx from "clsx";
import { AuthField } from "./AuthField";
import { AuthSuccess } from "./AuthSuccess";
import { AdminWelcome } from "./AdminWelcome";
import { OrDivider, SocialButtons } from "./SocialButtons";
import { Icon } from "../icons";
import { firstName, safeNext, signIn, validateEmail, type FieldErrors } from "@/lib/auth";
import { useAuth } from "@/lib/use-auth";
import type { SocialProvider } from "@/lib/providers";
import { useHydrated } from "@/lib/hooks";
import { ADMIN_LOGIN_EMAIL, ADMIN_USERNAME } from "@/lib/admin-identity";

type Status = "idle" | "loading" | "success";

const OAUTH_ERRORS: Record<string, string> = {
  OAuthAccountNotLinked: "An account with this email already exists using a different sign-in method. Log in with that method first; accounts are not merged automatically.",
  AccessDenied: "Sign-in was cancelled or isn't allowed for this account.",
  Configuration: "Couldn't connect to the sign-in provider right now. Please try again or use email & password below.",
  OAuthSignin: "Couldn't start sign-in with that provider. Please try again.",
  OAuthCreateAccount: "We couldn't create an account with that provider. Please try again or use email & password.",
  Callback: "Sign-in was interrupted. Please try again or use email & password below.",
  OAuthCallbackError: "Sign-in was interrupted. Please try again or use email & password below.",
};

export function LoginForm({ next, providers, error, adminMode = false }: { next?: string; providers: SocialProvider[]; error?: string; adminMode?: boolean }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const user = useAuth((s) => s.user);
  const target = safeNext(next, user?.isAdmin ? "/admin" : "/profile");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<FieldErrors>(error ? { form: OAUTH_ERRORS[error] ?? "We couldn't sign you in. Try again." } : {});
  const [status, setStatus] = useState<Status>("idle");
  const [shake, setShake] = useState(false);
  const [welcome, setWelcome] = useState("");

  // Someone who is already signed in has nothing to do here.
  useEffect(() => {
    if (hydrated && user && status === "idle" && (!adminMode || user.isAdmin)) router.replace(target);
  }, [hydrated, user, status, router, target, adminMode]);

  useEffect(() => {
    if (status !== "success") return;
    const t = setTimeout(() => router.push(user?.isAdmin && !next ? "/admin" : target), adminMode ? 2400 : 1100);
    return () => clearTimeout(t);
  }, [status, router, target, user?.isAdmin, next, adminMode]);

  function fail(found: FieldErrors) {
    setErrors(found);
    setShake(true);
    const first = found.password && !found.email ? "password" : "email";
    requestAnimationFrame(() => document.getElementById(first)?.focus());
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (status !== "idle") return;
    const found: FieldErrors = {};
    const emailError = adminMode ? (email.trim() ? undefined : "Enter your admin username.") : validateEmail(email);
    if (emailError) found.email = emailError;
    if (!password) found.password = "Enter your password.";
    if (found.email || found.password) return fail(found);

    setErrors({});
    setStatus("loading");
    const loginEmail = adminMode && email.trim().toLowerCase() === ADMIN_USERNAME ? ADMIN_LOGIN_EMAIL : email;
    const res = await signIn({ email: loginEmail, password });
    if (!res.ok) {
      setStatus("idle");
      const failed: FieldErrors = {};
      failed[res.field ?? "form"] = res.message;
      return fail(failed);
    }
    if (adminMode) {
      try {
        const sessionResponse = await fetch("/api/auth/session", { cache: "no-store" });
        const session = await sessionResponse.json().catch(() => null);
        if (session?.user?.isAdmin === true) {
          setWelcome(firstName(res.user.name));
          setStatus("success");
          return;
        }
        setStatus("idle");
        return fail({ form: "This account does not have administrator access. Check the admin username and password." });
      } catch {
        setStatus("idle");
        return fail({ form: "We couldn't verify administrator access. Check your connection and try again." });
      }
    }
    setWelcome(firstName(res.user.name));
    setStatus("success");
  }

  if (status === "success") {
    if (adminMode) return <AdminWelcome />;
    return <AuthSuccess title={`Welcome back, ${user ? firstName(user.name) : welcome}`} body="Taking you to your path…" />;
  }

  const loading = status === "loading";
  const signupHref = next ? `/signup?next=${encodeURIComponent(next)}` : "/signup";

  return (
    <>
      <header>
        <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">{adminMode ? "Administrator sign in" : "Welcome back"}</h1>
        <p className="mt-2 text-mute">{adminMode ? "Use your private administrator username and password to open the control center." : "Log in to see this week&rsquo;s focus and keep your path moving."}</p>
      </header>

      <div className="mt-8">
        {!adminMode && <SocialButtons providers={providers} callbackUrl={target} />}
        {!adminMode && providers.length > 0 && <OrDivider>or continue with email</OrDivider>}

        <form
          noValidate
          onSubmit={onSubmit}
          onAnimationEnd={(e) => e.target === e.currentTarget && setShake(false)}
          className={clsx("space-y-4", shake && "shake")}
        >
          <AuthField id="email" type={adminMode ? "text" : "email"} label={adminMode ? "Admin username" : "Email"} icon={adminMode ? "user" : "mail"} autoComplete={adminMode ? "username" : "email"} inputMode={adminMode ? "text" : "email"}
            value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
          <div>
            <AuthField id="password" type="password" label="Password" icon="lock" autoComplete="current-password"
              value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} />
            <div className="mt-2 text-end">
              <Link href="/forgot-password" className="text-sm font-semibold text-accent underline-offset-4 hover:underline">Forgot password?</Link>
            </div>
          </div>

          {errors.form && (
            <p role="alert" className="field-error flex items-start gap-2 rounded-xl border border-danger bg-tint px-3.5 py-3 text-sm text-danger">
              <Icon name="alert" className="mt-0.5 size-4 shrink-0" />
              {errors.form}
            </p>
          )}

          <button className="btn flex w-full items-center justify-center gap-2.5 !py-3.5 text-base" disabled={loading}>
            {loading ? (<><span className="spinner" aria-hidden />Logging in…</>) : (<>Log in <Icon name="arrow" className="size-4" /></>)}
          </button>
        </form>
      </div>

      <p className="mt-8 text-center text-sm text-mute">
        New to Pathfinder?{" "}
        <Link href={signupHref} className="font-semibold text-accent underline-offset-4 hover:underline">Create an account</Link>
      </p>
      {adminMode && <p className="mt-3 text-center text-sm text-mute">This sign-in is for the private administrator account only.</p>}
    </>
  );
}
