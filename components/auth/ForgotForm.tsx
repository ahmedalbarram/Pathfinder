"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { AuthField } from "./AuthField";
import { Icon } from "../icons";
import { postJson, validateEmail } from "@/lib/auth";

export function ForgotForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;
    const problem = validateEmail(email);
    if (problem) return setError(problem);
    setError(undefined);
    setLoading(true);
    const res = await postJson("/api/auth/forgot", { email });
    setLoading(false);
    if (!res.ok) return setError(res.data.message ?? "Something went wrong. Try again.");
    setSent(true);
  }

  if (sent) {
    return (
      <div role="status" className="flex flex-col items-center py-10 text-center">
        <span className="pop grid size-20 place-items-center rounded-full bg-brand text-on-brand shadow-lg"><Icon name="mail" className="size-9" /></span>
        <h1 className="mt-6 text-2xl font-extrabold tracking-tight">Check your email</h1>
        <p className="mt-2 text-mute">If an account exists for <strong className="text-ink">{email.trim()}</strong>, a reset link is on its way. It works once and expires in an hour.</p>
        <Link href="/login" className="btn-outline mt-8">Back to log in</Link>
      </div>
    );
  }

  return (
    <>
      <header>
        <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">Forgot your password?</h1>
        <p className="mt-2 text-mute">Enter your email and we&rsquo;ll send you a link to choose a new one.</p>
      </header>
      <form noValidate onSubmit={onSubmit} className="mt-8 space-y-4">
        <AuthField id="email" type="email" label="Email" icon="mail" autoComplete="email" inputMode="email"
          value={email} onChange={(e) => setEmail(e.target.value)} error={error} />
        <button className="btn flex w-full items-center justify-center gap-2.5 !py-3.5 text-base" disabled={loading}>
          {loading ? (<><span className="spinner" aria-hidden />Sending…</>) : (<>Send reset link <Icon name="arrow" className="size-4" /></>)}
        </button>
      </form>
      <p className="mt-8 text-center text-sm text-mute">
        Remembered it? <Link href="/login" className="font-semibold text-accent underline-offset-4 hover:underline">Log in</Link>
      </p>
    </>
  );
}
