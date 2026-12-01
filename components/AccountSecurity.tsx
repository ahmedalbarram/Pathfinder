"use client";

import { signOut } from "next-auth/react";
import { useState, type FormEvent } from "react";
import { useStore } from "@/lib/store";

const fieldClass = "w-full rounded-xl border border-line bg-bg p-3.5 font-normal transition duration-200 placeholder:text-mute/60 focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/10";

export function AccountSecurity({ email, emailVerified, hasPassword }: { email: string; emailVerified: boolean; hasPassword: boolean }) {
  const [resendMsg, setResendMsg] = useState("");
  const [resending, setResending] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwMsg, setPwMsg] = useState("");
  const [pwBusy, setPwBusy] = useState(false);

  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [deletePassword, setDeletePassword] = useState("");
  const [delMsg, setDelMsg] = useState("");
  const [delBusy, setDelBusy] = useState(false);

  async function resendVerification() {
    setResending(true);
    setResendMsg("");
    try {
      const res = await fetch("/api/auth/verify-email/resend", { method: "POST" });
      const body = (await res.json()) as { message?: string };
      setResendMsg(body.message ?? (res.ok ? "Verification email sent." : "Could not send email."));
    } catch {
      setResendMsg("Could not send verification email.");
    } finally {
      setResending(false);
    }
  }

  async function updatePassword(e: FormEvent) {
    e.preventDefault();
    setPwBusy(true);
    setPwMsg("");
    try {
      const res = await fetch("/api/account/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...(hasPassword ? { currentPassword } : {}), newPassword }),
      });
      const body = (await res.json()) as { message?: string };
      if (!res.ok) throw new Error(body.message ?? "Could not update password.");
      setCurrentPassword("");
      setNewPassword("");
      setPwMsg(body.message ?? "Password updated.");
    } catch (err) {
      setPwMsg(err instanceof Error ? err.message : "Could not update password.");
    } finally {
      setPwBusy(false);
    }
  }

  async function deleteAccount(e: FormEvent) {
    e.preventDefault();
    setDelBusy(true);
    setDelMsg("");
    try {
      const res = await fetch("/api/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmation: deleteConfirm, ...(hasPassword ? { password: deletePassword } : {}) }),
      });
      const body = (await res.json()) as { message?: string };
      if (!res.ok) throw new Error(body.message ?? "Could not delete account.");
      useStore.getState().reset();
      await signOut({ callbackUrl: "/" });
    } catch (err) {
      setDelMsg(err instanceof Error ? err.message : "Could not delete account.");
      setDelBusy(false);
    }
  }

  return (
    <section className="card space-y-6 p-5 sm:p-6" aria-labelledby="account-security-title">
      <div className="flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-xl bg-amber-500/10 text-sm font-extrabold text-amber-600">04</span>
        <div>
          <h2 id="account-security-title" className="font-extrabold">Account &amp; security</h2>
          <p className="text-sm text-mute">Verify your email, update your password, or permanently delete your account.</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-tint/50 p-4">
        <div className="space-y-1">
          <p className="text-sm font-semibold">{email || "Account email"}</p>
          <p className={`text-xs font-bold ${emailVerified ? "text-emerald-600" : "text-amber-600"}`}>
            {emailVerified ? "✓ Email verified" : "Email not verified yet"}
          </p>
          {resendMsg && <p className="text-xs text-mute">{resendMsg}</p>}
        </div>
        {!emailVerified && (
          <button type="button" onClick={resendVerification} disabled={resending} className="btn-outline">
            {resending ? "Sending…" : "Resend verification email"}
          </button>
        )}
      </div>

      <form onSubmit={updatePassword} className="space-y-4 rounded-2xl border border-line p-4">
        <h3 className="text-sm font-extrabold">{hasPassword ? "Change password" : "Set a password"}</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          {hasPassword && (
            <label className="flex flex-col gap-2 text-sm font-semibold">
              <span>Current password</span>
              <input type="password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} autoComplete="current-password" className={fieldClass} />
            </label>
          )}
          <label className="flex flex-col gap-2 text-sm font-semibold">
            <span>New password (8–72 chars)</span>
            <input type="password" required minLength={8} maxLength={72} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password" className={fieldClass} />
          </label>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-mute">{pwMsg}</p>
          <button type="submit" disabled={pwBusy} className="btn-outline">{pwBusy ? "Updating…" : "Update password"}</button>
        </div>
      </form>

      <form onSubmit={deleteAccount} className="space-y-4 rounded-2xl border border-danger/30 bg-danger/5 p-4">
        <div>
          <h3 className="text-sm font-extrabold text-danger">Delete account</h3>
          <p className="mt-1 text-xs text-mute">Permanently removes your account, saved paths, portfolio, and study data. This cannot be undone.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-2 text-sm font-semibold">
            <span>Type DELETE to confirm</span>
            <input required value={deleteConfirm} onChange={(e) => setDeleteConfirm(e.target.value)} placeholder="DELETE" className={fieldClass} />
          </label>
          {hasPassword && (
            <label className="flex flex-col gap-2 text-sm font-semibold">
              <span>Account password</span>
              <input type="password" required value={deletePassword} onChange={(e) => setDeletePassword(e.target.value)} autoComplete="current-password" className={fieldClass} />
            </label>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-danger">{delMsg}</p>
          <button type="submit" disabled={delBusy || deleteConfirm !== "DELETE"} className="rounded-xl bg-danger px-4 py-2.5 text-sm font-bold text-white transition hover:opacity-90 disabled:opacity-50">
            {delBusy ? "Deleting…" : "Delete my account"}
          </button>
        </div>
      </form>
    </section>
  );
}
