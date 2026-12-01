"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import clsx from "clsx";
import { AuthField } from "./AuthField";
import { AuthSuccess } from "./AuthSuccess";
import { OrDivider, SocialButtons } from "./SocialButtons";
import { Icon } from "../icons";
import {
  firstName, passwordStrength, safeNext, signUp, validateEmail, validateName, validateNewPassword, type FieldErrors,
} from "@/lib/auth";
import { useAuth } from "@/lib/use-auth";
import type { SocialProvider } from "@/lib/providers";
import { useHydrated } from "@/lib/hooks";

type Status = "idle" | "loading" | "success";

const METER_COLORS = ["", "var(--danger)", "var(--late)", "var(--accent2)", "var(--done)"];

function StrengthMeter({ password }: { password: string }) {
  const { score, label } = passwordStrength(password);
  return (
    <div className="mt-2.5 flex items-center gap-3" aria-live="polite">
      <div className="flex flex-1 gap-1.5" aria-hidden>
        {[1, 2, 3, 4].map((n) => (
          <span key={n} className="meter-seg" style={n <= score ? { backgroundColor: METER_COLORS[score] } : undefined} />
        ))}
      </div>
      <span className="w-16 text-end text-xs font-semibold text-mute">{label || "\u00a0"}</span>
    </div>
  );
}

export function SignupForm({ next, providers }: { next?: string; providers: SocialProvider[] }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const user = useAuth((s) => s.user);
  const target = safeNext(next, "/profile");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<Status>("idle");
  const [shake, setShake] = useState(false);
  const [welcome, setWelcome] = useState("");

  useEffect(() => {
    if (hydrated && user && status === "idle") router.replace("/profile");
  }, [hydrated, user, status, router]);

  useEffect(() => {
    if (status !== "success") return;
    const t = setTimeout(() => router.push(target), 1200);
    return () => clearTimeout(t);
  }, [status, router, target]);

  function fail(found: FieldErrors) {
    setErrors(found);
    setShake(true);
    const first = found.name ? "name" : found.email ? "email" : "password";
    requestAnimationFrame(() => document.getElementById(first)?.focus());
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (status !== "idle") return;
    const found: FieldErrors = {};
    const nameError = validateName(name);
    const emailError = validateEmail(email);
    const passwordError = validateNewPassword(password);
    if (nameError) found.name = nameError;
    if (emailError) found.email = emailError;
    if (passwordError) found.password = passwordError;
    if (nameError || emailError || passwordError) return fail(found);

    setErrors({});
    setStatus("loading");
    const res = await signUp({ name, email, password });
    if (!res.ok) {
      setStatus("idle");
      const failed: FieldErrors = {};
      failed[res.field ?? "form"] = res.message;
      return fail(failed);
    }
    setWelcome(firstName(res.user.name));
    setStatus("success");
  }

  if (status === "success") {
    return <AuthSuccess title={`You're in, ${welcome}`} body="Let's build your learning path…" />;
  }

  const loading = status === "loading";
  const loginHref = next ? `/login?next=${encodeURIComponent(next)}` : "/login";

  return (
    <>
      <header>
        <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">Create your account</h1>
        <p className="mt-2 text-mute">Free to start. Pick a track, get a plan and log evidence as you learn.</p>
      </header>

      <div className="mt-8">
        <SocialButtons providers={providers} callbackUrl={target} />
        {providers.length > 0 && <OrDivider>or sign up with email</OrDivider>}

        <form
          noValidate
          onSubmit={onSubmit}
          onAnimationEnd={(e) => e.target === e.currentTarget && setShake(false)}
          className={clsx("space-y-4", shake && "shake")}
        >
          <AuthField id="name" label="Full name" icon="user" autoComplete="name"
            value={name} onChange={(e) => setName(e.target.value)} error={errors.name} />
          <AuthField id="email" type="email" label="Email" icon="mail" autoComplete="email" inputMode="email"
            value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
          <div>
            <AuthField id="password" type="password" label="Password" icon="lock" autoComplete="new-password"
              value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} />
            <StrengthMeter password={password} />
            <p className="mt-1.5 text-xs text-mute">Use at least 8 characters. A longer phrase is stronger.</p>
          </div>

          {errors.form && (
            <p role="alert" className="field-error flex items-start gap-2 rounded-xl border border-danger bg-tint px-3.5 py-3 text-sm text-danger">
              <Icon name="alert" className="mt-0.5 size-4 shrink-0" />
              {errors.form}
            </p>
          )}

          <button className="btn flex w-full items-center justify-center gap-2.5 !py-3.5 text-base" disabled={loading}>
            {loading ? (<><span className="spinner" aria-hidden />Creating account…</>) : (<>Create account <Icon name="arrow" className="size-4" /></>)}
          </button>
        </form>
      </div>

      <p className="mt-8 text-center text-sm text-mute">
        Already have an account?{" "}
        <Link href={loginHref} className="font-semibold text-accent underline-offset-4 hover:underline">Log in</Link>
      </p>
    </>
  );
}
