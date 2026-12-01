"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { PricingSettings } from "@/lib/pricing-shared";

type AdminPayment = {
  id: string;
  userId: string;
  user: { id: string; name: string | null; email: string | null };
  kind: string;
  planId: string | null;
  billingCycle: string | null;
  selectedTracks: string[];
  amountEgp: number;
  method: string;
  senderPhone: string;
  referenceCode: string | null;
  receiptData: string | null;
  status: string;
  adminNote: string | null;
  createdAt: string;
  reviewedAt: string | null;
};

export function AdminPaymentsManager() {
  const [requests, setRequests] = useState<AdminPayment[]>([]);
  const [pricing, setPricing] = useState<PricingSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingPricing, setSavingPricing] = useState(false);
  const [pricingMsg, setPricingMsg] = useState("");
  const [filter, setFilter] = useState<"pending" | "all">("pending");
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [previewReceipt, setPreviewReceipt] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch("/api/admin/payments")
      .then(async (res) => {
        const body = await res.json();
        if (!res.ok) throw new Error(body.message ?? "Could not load payments.");
        if (!active) return;
        setRequests(body.requests ?? []);
        setPricing(body.pricing ?? null);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Could not load payments.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  async function savePricing(e: FormEvent) {
    e.preventDefault();
    if (!pricing) return;
    setSavingPricing(true);
    setPricingMsg("");
    try {
      const res = await fetch("/api/admin/pricing", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(pricing),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message ?? "Could not save pricing.");
      setPricingMsg("Pricing & payment details saved.");
    } catch (err) {
      setPricingMsg(err instanceof Error ? err.message : "Could not save pricing.");
    } finally {
      setSavingPricing(false);
    }
  }

  async function reviewPayment(id: string, action: "approve" | "reject") {
    setActionBusyId(id);
    setError("");
    try {
      const res = await fetch(`/api/admin/payments/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, adminNote: notesById[id] || undefined }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message ?? "Could not update payment.");
      setRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status: body.status, adminNote: notesById[id] || null, reviewedAt: new Date().toISOString() } : r)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update payment.");
    } finally {
      setActionBusyId(null);
    }
  }

  const visible = filter === "pending" ? requests.filter((r) => r.status === "pending") : requests;
  const pendingCount = requests.filter((r) => r.status === "pending").length;

  return (
    <div className="admin-view-enter space-y-6">
      {pricing && (
        <form onSubmit={savePricing} className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
            <div>
              <p className="admin-section-kicker">Pricing &amp; Wallets</p>
              <h2 className="mt-1 text-xl font-extrabold">Live plan prices &amp; payment accounts</h2>
              <p className="mt-1 text-xs text-mute">Changes update the public /pricing page and server checkout totals immediately.</p>
            </div>
            <button type="submit" disabled={savingPricing} className="btn px-4 py-2 text-xs disabled:opacity-50">
              {savingPricing ? "Saving…" : "Save pricing"}
            </button>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="text-xs font-bold">Plus Monthly (EGP)<input type="number" min={10} value={pricing.plusMonthly} onChange={(e) => setPricing({ ...pricing, plusMonthly: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm" /></label>
            <label className="text-xs font-bold">Plus Quarterly (EGP)<input type="number" min={10} value={pricing.plusQuarterly} onChange={(e) => setPricing({ ...pricing, plusQuarterly: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm" /></label>
            <label className="text-xs font-bold">Pro Monthly (EGP)<input type="number" min={10} value={pricing.proMonthly} onChange={(e) => setPricing({ ...pricing, proMonthly: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm" /></label>
            <label className="text-xs font-bold">Pro Quarterly (EGP)<input type="number" min={10} value={pricing.proQuarterly} onChange={(e) => setPricing({ ...pricing, proQuarterly: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm" /></label>
            <label className="text-xs font-bold">Career Plus Monthly (EGP)<input type="number" min={10} value={pricing.careerPlusMonthly} onChange={(e) => setPricing({ ...pricing, careerPlusMonthly: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm" /></label>
            <label className="text-xs font-bold">Career Plus Quarterly (EGP)<input type="number" min={10} value={pricing.careerPlusQuarterly} onChange={(e) => setPricing({ ...pricing, careerPlusQuarterly: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm" /></label>
            <label className="text-xs font-bold">Single Track 1st (EGP)<input type="number" min={10} value={pricing.singleTrackFirst} onChange={(e) => setPricing({ ...pricing, singleTrackFirst: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm" /></label>
            <label className="text-xs font-bold">Single Track Extra (EGP)<input type="number" min={10} value={pricing.singleTrackExtra} onChange={(e) => setPricing({ ...pricing, singleTrackExtra: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm" /></label>
            <label className="text-xs font-bold sm:col-span-2">Vodafone Cash Number<input value={pricing.vodafoneCashNumber} onChange={(e) => setPricing({ ...pricing, vodafoneCashNumber: e.target.value })} className="mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm font-mono" /></label>
            <label className="text-xs font-bold sm:col-span-2">InstaPay Handle (IPA)<input value={pricing.instapayHandle} onChange={(e) => setPricing({ ...pricing, instapayHandle: e.target.value })} className="mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm font-mono" /></label>
          </div>
          {pricingMsg && <p className="mt-3 text-xs font-semibold text-accent">{pricingMsg}</p>}
        </form>
      )}

      <section className="overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line p-5 sm:p-6">
          <div>
            <p className="admin-section-kicker">Receipts &amp; Activations</p>
            <h2 className="mt-1 text-xl font-extrabold">Payment requests ({pendingCount} pending)</h2>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setFilter("pending")} className={`rounded-xl px-4 py-2 text-xs font-bold ${filter === "pending" ? "bg-accent text-white" : "border border-line"}`}>Pending ({pendingCount})</button>
            <button type="button" onClick={() => setFilter("all")} className={`rounded-xl px-4 py-2 text-xs font-bold ${filter === "all" ? "bg-accent text-white" : "border border-line"}`}>All ({requests.length})</button>
          </div>
        </div>

        {error && <p role="alert" className="m-5 rounded-xl bg-red-500/10 p-4 text-sm text-red-700">{error}</p>}
        {loading ? (
          <p className="p-6 text-sm text-mute">Loading payment requests…</p>
        ) : visible.length === 0 ? (
          <p className="p-8 text-center text-sm text-mute">No payment requests in this view.</p>
        ) : (
          <div className="divide-y divide-line">
            {visible.map((req) => (
              <article key={req.id} className="grid gap-4 p-5 lg:grid-cols-[1fr_auto] lg:items-center">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`admin-status-${req.status === "approved" ? "complete" : "muted"}`}>{req.status}</span>
                    <span className="font-extrabold">{req.amountEgp} EGP</span>
                    <span className="rounded-full bg-tint px-2.5 py-0.5 text-xs font-bold">
                      {req.method === "vodafone_cash" ? "Vodafone Cash" : "InstaPay"}
                    </span>
                    <time className="text-xs text-mute">{new Date(req.createdAt).toLocaleString()}</time>
                  </div>
                  <p className="text-sm font-bold">
                    {req.user.name || "Learner"} <span className="font-normal text-mute">({req.user.email})</span>
                  </p>
                  <p className="text-xs text-mute">
                    {req.kind === "single_track"
                      ? `Single Track(s): ${req.selectedTracks.join(", ")}`
                      : `Plan: ${req.planId?.toUpperCase()} · ${req.billingCycle}`}
                    {" · "}Sender: <span className="font-mono font-semibold text-ink">{req.senderPhone}</span>
                    {req.referenceCode ? ` · Ref: ${req.referenceCode}` : ""}
                  </p>
                  {req.receiptData && (
                    <button type="button" onClick={() => setPreviewReceipt(req.receiptData)} className="mt-1 inline-flex items-center gap-1.5 text-xs font-bold text-accent underline">
                      View transfer receipt screenshot ↗
                    </button>
                  )}
                  {req.status === "pending" && (
                    <input
                      value={notesById[req.id] ?? ""}
                      onChange={(e) => setNotesById((prev) => ({ ...prev, [req.id]: e.target.value }))}
                      placeholder="Optional note to learner (e.g. reason if rejected)…"
                      className="mt-2 w-full max-w-md rounded-lg border border-line bg-bg px-3 py-1.5 text-xs"
                    />
                  )}
                  {req.adminNote && req.status !== "pending" && (
                    <p className="text-xs text-mute">Admin note: {req.adminNote}</p>
                  )}
                </div>

                {req.status === "pending" && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={actionBusyId === req.id}
                      onClick={() => void reviewPayment(req.id, "approve")}
                      className="btn px-4 py-2 text-xs disabled:opacity-50"
                    >
                      Approve &amp; Activate
                    </button>
                    <button
                      type="button"
                      disabled={actionBusyId === req.id}
                      onClick={() => void reviewPayment(req.id, "reject")}
                      className="btn-outline px-4 py-2 text-xs text-danger disabled:opacity-50"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      {previewReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" onClick={() => setPreviewReceipt(null)}>
          <div className="max-h-[90vh] max-w-2xl overflow-auto rounded-2xl bg-surface p-4" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-extrabold">Transfer Receipt</h3>
              <button type="button" onClick={() => setPreviewReceipt(null)} className="rounded-lg px-2 py-1 text-xs font-bold hover:bg-tint">Close ✕</button>
            </div>
            <img src={previewReceipt} alt="Payment receipt" className="max-h-[75vh] w-full rounded-xl object-contain" />
          </div>
        </div>
      )}
    </div>
  );
}
