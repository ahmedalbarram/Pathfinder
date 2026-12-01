"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { AuthField } from "./AuthField";
import { AuthSuccess } from "./AuthSuccess";
import { Icon } from "../icons";
import { passwordStrength, postJson, validateNewPassword } from "@/lib/auth";

export function ResetForm({ token }: { token?: string }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => router.push("/login"), 1800);
    return () => clearTimeout(t);
  }, [done, router]);

  if (!token) {
    return (
      <div className="py-10 text-center" role="alert">
        <h1 className="text-2xl font-extrabold tracking-tight">This link isn&rsquo;t valid</h1>
        <p className="mt-2 text-mute">Open the link from your email again, or ask for a new one.</p>
        <Link href="/forgot-password" className="btn mt-8">Get a new link</Link>
      </div>
    );
  }
  if (done) return <AuthSuccess title="Password updated" body="Taking you to log in…" />;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;
    const problem = validateNewPassword(password);
    if (problem) return setError(problem);
    setError(undefined);
    setFormError(undefined);
    setLoading(true);
    const res = await postJson("/api/auth/reset", { token, password });
    setLoading(false);
    if (!res.ok) return setFormError(res.data.message ?? "Something went wrong. Try again.");
    setDone(true);
  }

  const { label } = passwordStrength(password);
  return (
    <>
      <header>
        <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">Choose a new password</h1>
        <p className="mt-2 text-mute">Use at least 8 characters. A longer phrase is stronger.</p>
      </header>
      <form noValidate onSubmit={onSubmit} className="mt-8 space-y-4">
        <AuthField id="password" type="password" label="New password" icon="lock" autoComplete="new-password"
          value={password} onChange={(e) => setPassword(e.target.value)} error={error} />
        {label && <p className="text-xs font-semibold text-mute" aria-live="polite">Strength: {label}</p>}
        {formError && (
          <p role="alert" className="field-error flex items-start gap-2 rounded-xl border border-danger bg-tint px-3.5 py-3 text-sm text-danger">
            <Icon name="alert" className="mt-0.5 size-4 shrink-0" />
            {formError} <Link href="/forgot-password" className="font-semibold underline">Get a new link</Link>
          </p>
        )}
        <button className="btn flex w-full items-center justify-center gap-2.5 !py-3.5 text-base" disabled={loading}>
          {loading ? (<><span className="spinner" aria-hidden />Saving…</>) : (<>Update password <Icon name="arrow" className="size-4" /></>)}
        </button>
      </form>
    </>
  );
}
