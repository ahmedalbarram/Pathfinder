"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

function VerifyEmailInner() {
  const params = useSearchParams();
  const email = params.get("email") ?? "";
  const token = params.get("token") ?? "";
  const [status, setStatus] = useState<"loading" | "ok" | "error">("loading");
  const [message, setMessage] = useState("Verifying your email…");

  useEffect(() => {
    if (!email || !token) {
      setStatus("error");
      setMessage("This verification link is incomplete.");
      return;
    }
    fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, token }),
    })
      .then(async (res) => {
        const body = (await res.json()) as { message?: string };
        if (!res.ok) throw new Error(body.message ?? "Could not verify email.");
        setStatus("ok");
        setMessage(body.message ?? "Your email is verified.");
      })
      .catch((err) => {
        setStatus("error");
        setMessage(err instanceof Error ? err.message : "Could not verify email.");
      });
  }, [email, token]);

  return (
    <main className="mx-auto max-w-md py-12">
      <section className="card space-y-4 rounded-3xl p-7 text-center">
        <span className={`mx-auto grid size-12 place-items-center rounded-2xl text-xl font-bold ${status === "ok" ? "bg-emerald-500/15 text-emerald-600" : status === "error" ? "bg-danger/15 text-danger" : "bg-accent/10 text-accent"}`}>
          {status === "ok" ? "✓" : status === "error" ? "!" : "…"}
        </span>
        <h1 className="text-2xl font-extrabold">{status === "ok" ? "Email verified" : status === "error" ? "Verification failed" : "Verifying email"}</h1>
        <p className="text-sm text-mute">{message}</p>
        <div className="pt-2">
          <Link href="/profile" className="btn inline-flex">Go to profile</Link>
        </div>
      </section>
    </main>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<main className="mx-auto max-w-md py-12"><section className="card rounded-3xl p-7 text-center text-sm text-mute">Verifying your email…</section></main>}>
      <VerifyEmailInner />
    </Suspense>
  );
}
