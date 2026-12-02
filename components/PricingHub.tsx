"use client";

import Link from "next/link";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { DomainBadge } from "@/components/DomainIcon";
import { Reveal } from "@/components/motion/Reveal";
import { DOMAINS } from "@/lib/config";
import { useLang } from "@/lib/i18n";
import { computePlanPrice, computeSingleTrackPrice, type BillingCycle, type PaidPlanId, type PaymentMethod, type PricingSettings, type UserEntitlements } from "@/lib/pricing-shared";
import { DOMAIN_IDS, type DomainId } from "@/lib/types";
import { useAuth } from "@/lib/use-auth";

type PaymentItem = {
  id: string;
  kind: string;
  planId: string | null;
  billingCycle: string | null;
  selectedTracks: string[];
  amountEgp: number;
  method: string;
  senderPhone: string;
  referenceCode: string | null;
  status: string;
  adminNote: string | null;
  createdAt: string;
};

type CheckoutTarget =
  | { kind: "plan"; planId: PaidPlanId; cycle: BillingCycle }
  | { kind: "single_track"; tracks: DomainId[] };

async function compressReceipt(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Choose an image file (PNG, JPG, WEBP).");
  const source = await createImageBitmap(file);
  const scale = Math.min(1, 1080 / Math.max(source.width, source.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(source.width * scale));
  canvas.height = Math.max(1, Math.round(source.height * scale));
  canvas.getContext("2d")!.drawImage(source, 0, 0, canvas.width, canvas.height);
  source.close();
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((val) => (val ? resolve(val) : reject(new Error("Could not process image."))), "image/jpeg", 0.8),
  );
  if (blob.size > 480_000) throw new Error("Receipt image is too large. Choose a smaller screenshot.");
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read receipt image."));
    reader.readAsDataURL(blob);
  });
}

export function PricingHub({ initialPricing }: { initialPricing: PricingSettings }) {
  const { lang } = useLang();
  const ar = lang === "ar";
  const user = useAuth((s) => s.user);
  const [pricing] = useState<PricingSettings>(initialPricing);
  const [cycle, setCycle] = useState<BillingCycle>("monthly");
  const [selectedTracks, setSelectedTracks] = useState<DomainId[]>([]);
  const [entitlements, setEntitlements] = useState<UserEntitlements | null>(null);
  const [requests, setRequests] = useState<PaymentItem[]>([]);

  const [checkout, setCheckout] = useState<CheckoutTarget | null>(null);
  const [method, setMethod] = useState<PaymentMethod>("vodafone_cash");
  const [senderPhone, setSenderPhone] = useState("");
  const [referenceCode, setReferenceCode] = useState("");
  const [receiptData, setReceiptData] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [copied, setCopied] = useState("");

  useEffect(() => {
    if (!user) return;
    fetch("/api/billing/me")
      .then(async (res) => {
        if (!res.ok) return;
        const body = (await res.json()) as { entitlements?: UserEntitlements; requests?: PaymentItem[] };
        if (body.entitlements) setEntitlements(body.entitlements);
        if (body.requests) setRequests(body.requests);
      })
      .catch(() => {});
  }, [user]);

  const toggleTrack = (id: DomainId) => {
    setSelectedTracks((prev) => (prev.includes(id) ? prev.filter((t) => t !== id) : prev.length >= 10 ? prev : [...prev, id]));
  };

  const singlePrice = computeSingleTrackPrice(pricing, selectedTracks.length);

  const checkoutAmount = checkout
    ? checkout.kind === "plan"
      ? computePlanPrice(pricing, checkout.planId, checkout.cycle)
      : computeSingleTrackPrice(pricing, checkout.tracks.length)
    : 0;

  async function onReceiptChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setNotice("");
    try {
      setReceiptData(await compressReceipt(file));
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Invalid receipt image.");
    }
    e.target.value = "";
  }

  async function submitCheckout(e: FormEvent) {
    e.preventDefault();
    if (!checkout) return;
    setBusy(true);
    setNotice("");
    try {
      const payload =
        checkout.kind === "plan"
          ? { kind: "plan", planId: checkout.planId, billingCycle: checkout.cycle, method, senderPhone, referenceCode, receiptData }
          : { kind: "single_track", selectedTracks: checkout.tracks, method, senderPhone, referenceCode, receiptData };
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = (await res.json()) as { message?: string };
      if (!res.ok) throw new Error(body.message ?? "Could not submit payment.");
      setCheckout(null);
      setSenderPhone("");
      setReferenceCode("");
      setReceiptData("");
      setNotice(ar ? "تم إرسال طلب الدفع بنجاح! هيتم مراجعة الإيصال وتفعيل اشتراكك من الإدارة." : "Payment request submitted! An admin will review your receipt and activate your plan shortly.");
      const me = await fetch("/api/billing/me");
      if (me.ok) {
        const meBody = (await me.json()) as { requests?: PaymentItem[] };
        if (meBody.requests) setRequests(meBody.requests);
      }
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Could not submit payment.");
    } finally {
      setBusy(false);
    }
  }

  function copyText(text: string, label: string) {
    void navigator.clipboard?.writeText(text);
    setCopied(label);
    setTimeout(() => setCopied(""), 2000);
  }

  const plans: Array<{
    id: "free" | PaidPlanId;
    name: string;
    badge?: string;
    price: number;
    desc: string;
    highlight?: boolean;
    features: string[];
  }> = [
    {
      id: "free",
      name: "Free",
      price: 0,
      desc: ar ? "ابدأ وجرّب المنصة مجانًا" : "Start learning and test the platform",
      features: ar
        ? ["تراك واحد (الأساسيات والتطبيق العملي والتخصص — مرحلة Portfolio مقفولة)", "تصفح خريطة الـ 30 تراك بالكامل (بدون المصادر)", "5 رسائل AI يوميًا", "تصفح التحديات الأسبوعية"]
        : ["1 Track (Foundations, Practice & Specialization — Portfolio locked)", "Browse all 30 track roadmaps (resources locked)", "5 AI Coach messages / day", "Browse weekly challenges"],
    },
    {
      id: "plus",
      name: "Plus",
      price: computePlanPrice(pricing, "plus", cycle),
      desc: ar ? "للمتعلم الجاد في أكتر من مجال" : "For serious learners across multiple skills",
      features: ar
        ? ["فتح حتى 10 تراكات بكل المراحل", "غرف المذاكرة (شات + ملفات + مكالمات)", "دوائر المذاكرة (Study Circles)", "30 رسالة AI يوميًا"]
        : ["Access up to 10 tracks (all 4 phases)", "Study Rooms (chat, files & calls)", "Study Circles & group tasks", "30 AI Coach messages / day"],
    },
    {
      id: "pro",
      name: "Pro",
      badge: ar ? "الأكثر شعبية" : "Most Popular",
      highlight: true,
      price: computePlanPrice(pricing, "pro", cycle),
      desc: ar ? "تجربة كاملة مع الـ AI والبورتفوليو" : "Full AI coaching, Peer Review & Portfolio",
      features: ar
        ? ["فتح حتى 20 تراك بكل المراحل", "تصحيح الكويزات والمشاريع بالـ AI", "المحادثة الصوتية مع الـ AI (Voice)", "مراجعة الأقران + بورتفوليو عام للمشاركة", "60 رسالة AI يوميًا"]
        : ["Access up to 20 tracks (all 4 phases)", "AI essay grading & project review", "Voice AI Coach mode", "Peer Review + Public Portfolio link", "60 AI Coach messages / day"],
    },
    {
      id: "career_plus",
      name: "Career Plus",
      badge: ar ? "الأقوى لسوق العمل" : "Career Ready",
      price: computePlanPrice(pricing, "career_plus", cycle),
      desc: ar ? "توجيه ومراجعة بشرية حقيقية لمشاريعك" : "All 30 tracks + real human mentor reviews",
      features: ar
        ? ["كل الـ 30 تراك مفتوحين بالكامل", "مراجعة بشرية حقيقية لمشاريع الـ Portfolio", "أولوية في مراجعة الأقران (Peer Review)", "شارة توثيق (Verified) على البورتفوليو", "120 رسالة AI يوميًا"]
        : ["All 30 tracks unlocked completely", "Human portfolio project review by Admins", "Priority in Peer Review queue", "Verified badge on Public Portfolio", "120 AI Coach messages / day"],
    },
  ];

  return (
    <div className="space-y-16 pb-16">
      <Reveal className="relative isolate overflow-hidden rounded-[2rem] border border-line bg-gradient-to-br from-tint via-surface to-surface px-6 py-12 text-center shadow-lg sm:px-10 sm:py-14">
        <div aria-hidden className="footer-glow-line absolute inset-x-0 top-0 h-[2px] opacity-80" />
        <div aria-hidden className="home-hero-dotgrid pointer-events-none absolute inset-0 -z-10 opacity-45" />
        <div aria-hidden className="home-cta-ring pointer-events-none absolute left-1/2 top-1/2 size-[32rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-accent/15 -z-10" />
        <div aria-hidden className="home-hero-blob home-hero-blob-1" />
        <div aria-hidden className="home-hero-blob home-hero-blob-2" />
        <div className="relative mx-auto max-w-3xl space-y-5">
          <span className="inline-flex items-center gap-2 rounded-full border border-accent/25 bg-surface/85 px-4 py-1.5 text-xs font-extrabold uppercase tracking-[0.16em] text-accent shadow-sm backdrop-blur-md">
            <span className="home-live-dot size-1.5 rounded-full" />
            {ar ? "الباقات والأسعار · الدفع بفودافون كاش وإنستا باي" : "PLANS & PRICING · VODAFONE CASH & INSTAPAY"}
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl md:text-6xl">
            {ar ? "استثمر في " : "Invest in "}
            <span className="hero-shimmer">{ar ? "إنهاء مسارك" : "finishing your path"}</span>
          </h1>
          <p className="mx-auto max-w-2xl text-sm leading-6 text-mute sm:text-base sm:leading-7">
            {ar
              ? "ابدأ مجانًا في تراك واحد، أو افتح لحد 30 تراك مع مدرب الذكاء الاصطناعي وغرف المذاكرة والمراجعة البشرية. ادفع بسهولة عبر فودافون كاش أو إنستا باي."
              : "Start free with 1 track, or unlock up to all 30 tracks with AI coaching, study rooms, peer review, and human project feedback."}
          </p>

          <div className="pt-1">
            <div className="inline-flex items-center gap-1 rounded-2xl border border-line bg-surface/90 p-1.5 shadow-md backdrop-blur-md">
              <button
                type="button"
                onClick={() => setCycle("monthly")}
                className={`rounded-xl px-5 py-2.5 text-xs font-extrabold transition duration-200 ${cycle === "monthly" ? "bg-brand text-on-brand shadow-sm" : "text-mute hover:text-ink"}`}
              >
                {ar ? "شهري" : "Monthly"}
              </button>
              <button
                type="button"
                onClick={() => setCycle("quarterly")}
                className={`rounded-xl px-5 py-2.5 text-xs font-extrabold transition duration-200 ${cycle === "quarterly" ? "bg-brand text-on-brand shadow-sm" : "text-mute hover:text-ink"}`}
              >
                {ar ? "كل 3 شهور (خصم ~20%)" : "Quarterly (Save ~20%)"}
              </button>
            </div>
          </div>

          <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-center gap-2.5 pt-2 text-xs font-semibold text-mute">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line/80 bg-surface/75 px-3 py-1.5 backdrop-blur-sm">
              <span className="size-1.5 rounded-full bg-red-500" />
              {ar ? "فودافون كاش وإنستا باي" : "Vodafone Cash & InstaPay"}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line/80 bg-surface/75 px-3 py-1.5 backdrop-blur-sm">
              <span className="size-1.5 rounded-full bg-indigo-500" />
              {ar ? "30 تراك مهني متكامل" : "30 Career Tracks"}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line/80 bg-surface/75 px-3 py-1.5 backdrop-blur-sm">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              {ar ? "تفعيل سريع خلال مراجعة الإيصال" : "Fast Receipt Activation"}
            </span>
          </div>

          {entitlements && entitlements.active && (
            <div className="mx-auto mt-3 inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
              <span>✓ {ar ? `باقتك الحالية: ${entitlements.planId.toUpperCase()}` : `Current plan: ${entitlements.planId.toUpperCase()}`}</span>
              {entitlements.expiresAt && <span>· {ar ? "ساري حتى" : "Active until"} {new Date(entitlements.expiresAt).toLocaleDateString()}</span>}
            </div>
          )}
        </div>
      </Reveal>

      {notice && !checkout && (
        <div role="status" className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-center text-sm font-semibold text-emerald-700 dark:text-emerald-300">
          {notice}
        </div>
      )}

      <section className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        {plans.map((plan, idx) => {
          const isCurrent = entitlements?.planId === plan.id && entitlements.active;
          return (
            <Reveal key={plan.id} delay={idx * 70} className="h-full">
              <article
                className={`card relative flex h-full flex-col rounded-3xl p-6 transition duration-300 hover:-translate-y-1.5 hover:shadow-xl ${
                  plan.highlight ? "border-2 border-accent bg-gradient-to-b from-accent/10 via-surface to-surface shadow-lg" : ""
                }`}
              >
                {plan.badge && (
                  <span className={`mb-3 inline-flex w-fit rounded-full px-3 py-1 text-[11px] font-extrabold ${plan.highlight ? "bg-brand text-on-brand" : "bg-amber-500/15 text-amber-700 dark:text-amber-300"}`}>
                    {plan.badge}
                  </span>
                )}
                <h2 className="text-xl font-extrabold">{plan.name}</h2>
                <p className="mt-1 text-xs leading-5 text-mute">{plan.desc}</p>
                <div className="mt-5 flex items-baseline gap-1.5">
                  <span className="text-4xl font-extrabold tracking-tight">{plan.price}</span>
                  <span className="text-sm font-bold text-mute">{ar ? "ج.م" : "EGP"}</span>
                  {plan.price > 0 && <span className="text-xs text-mute">/ {cycle === "quarterly" ? (ar ? "3 شهور" : "3 mo") : (ar ? "شهر" : "mo")}</span>}
                </div>

                <ul className="mt-6 flex-1 space-y-2.5 border-t border-line/70 pt-5 text-sm">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5">
                      <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-emerald-500/15 text-xs font-bold text-emerald-600">✓</span>
                      <span className="leading-5 text-ink/90">{feat}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-6 pt-2">
                  {plan.id === "free" ? (
                    <Link href="/onboarding" className="btn-outline flex w-full justify-center">
                      {ar ? "ابدأ مجانًا" : "Start free"}
                    </Link>
                  ) : user ? (
                    <button
                      type="button"
                      onClick={() => { setNotice(""); setCheckout({ kind: "plan", planId: plan.id as PaidPlanId, cycle }); }}
                      className={`${plan.highlight ? "btn" : "btn-outline"} w-full justify-center`}
                    >
                      {isCurrent ? (ar ? "تجديد / ترقية" : "Renew / Upgrade") : (ar ? `اشترك في ${plan.name}` : `Choose ${plan.name}`)}
                    </button>
                  ) : (
                    <Link href="/login?next=%2Fpricing" className={`${plan.highlight ? "btn" : "btn-outline"} flex w-full justify-center`}>
                      {ar ? "سجل دخول للاشتراك" : "Log in to subscribe"}
                    </Link>
                  )}
                </div>
              </article>
            </Reveal>
          );
        })}
      </section>

      <Reveal>
        <section id="single-track" className="card overflow-hidden rounded-[2rem] border-accent/20 p-6 sm:p-8">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-[0.16em] text-accent">
                {ar ? "اختيار حر · Single Track Pass" : "À LA CARTE · SINGLE TRACK PASS"}
              </span>
              <h2 className="mt-2 text-2xl font-extrabold">{ar ? "اشتري تراك واحد أو أكتر بالقطعة" : "Buy one or more tracks individually"}</h2>
              <p className="mt-1 max-w-2xl text-sm text-mute">
                {ar
                  ? `لو عايز تراك معين بعيد عن الباقات: التراك الأول بـ ${pricing.singleTrackFirst} ج.م، وكل تراك إضافي بـ ${pricing.singleTrackExtra} ج.م (يفتح التراك بكل مراحله لمدة 6 شهور).`
                  : `Prefer a specific track without a monthly plan? First track is ${pricing.singleTrackFirst} EGP and each additional track is ${pricing.singleTrackExtra} EGP (unlocked for 6 months).`}
              </p>
            </div>
            <div className="rounded-2xl border border-line bg-tint/60 px-5 py-3 text-end">
              <p className="text-xs font-bold text-mute">{ar ? `المحدد (${selectedTracks.length})` : `Selected (${selectedTracks.length})`}</p>
              <p className="text-2xl font-extrabold text-accent">{singlePrice} <span className="text-sm">{ar ? "ج.م" : "EGP"}</span></p>
            </div>
          </div>

          <div className="mt-6 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {DOMAIN_IDS.map((id) => {
              const active = selectedTracks.includes(id);
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => toggleTrack(id)}
                  className={`flex items-center justify-between gap-3 rounded-2xl border p-3 text-start transition ${
                    active ? "border-accent bg-accent/10 shadow-sm" : "border-line bg-bg/60 hover:border-accent/40"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <DomainBadge id={id} size="size-9" />
                    <span className="truncate text-sm font-bold">{DOMAINS[id].title}</span>
                  </div>
                  <span className={`grid size-6 shrink-0 place-items-center rounded-full border text-xs font-bold ${active ? "border-transparent bg-brand text-on-brand" : "border-line text-mute"}`}>
                    {active ? "✓" : "+"}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
            <p className="text-xs text-mute">
              {selectedTracks.length >= 3
                ? (ar ? "ملحوظة: باقة Plus أو Pro بتفتحلك 10–20 تراك بسعر أوفر!" : "Tip: Plus or Pro unlocks 10–20 tracks for even better value!")
                : (ar ? "اختر التراكات اللي حابب تفتحها، واضغط إتمام الدفع." : "Select the tracks you want to unlock, then proceed to checkout.")}
            </p>
            {user ? (
              <button
                type="button"
                disabled={selectedTracks.length === 0}
                onClick={() => { setNotice(""); setCheckout({ kind: "single_track", tracks: selectedTracks }); }}
                className="btn disabled:opacity-45"
              >
                {ar ? `ادفع ${singlePrice} ج.م للتراكات المحددة` : `Unlock ${selectedTracks.length} track(s) · ${singlePrice} EGP`}
              </button>
            ) : (
              <Link href="/login?next=%2Fpricing" className="btn">
                {ar ? "سجل دخول للشراء" : "Log in to buy"}
              </Link>
            )}
          </div>
        </section>
      </Reveal>

      {user && requests.length > 0 && (
        <section className="card space-y-4 rounded-3xl p-6">
          <h2 className="text-lg font-extrabold">{ar ? "طلبات الدفع الخاصة بك" : "Your payment requests"}</h2>
          <div className="divide-y divide-line text-sm">
            {requests.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-bold">
                    {r.kind === "single_track"
                      ? `${ar ? "شراء تراكات" : "Single Track Pass"} (${r.selectedTracks.join(", ")})`
                      : `${r.planId?.toUpperCase()} (${r.billingCycle})`}
                  </p>
                  <p className="text-xs text-mute">
                    {r.amountEgp} EGP · {r.method === "vodafone_cash" ? "Vodafone Cash" : "InstaPay"} · {new Date(r.createdAt).toLocaleString()}
                  </p>
                  {r.adminNote && <p className="mt-1 text-xs text-accent">{r.adminNote}</p>}
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-extrabold ${
                  r.status === "approved"
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                    : r.status === "rejected"
                      ? "bg-danger/15 text-danger"
                      : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                }`}>
                  {r.status}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {checkout && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="card relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-accent">
                  {ar ? "الدفع اليدوي الآمن" : "MANUAL CHECKOUT"}
                </p>
                <h2 className="mt-1 text-xl font-extrabold">
                  {checkout.kind === "plan" ? `${checkout.planId.toUpperCase()} (${checkout.cycle})` : `${ar ? "تراكات محددة" : "Selected Tracks"} (${checkout.tracks.length})`}
                </h2>
              </div>
              <button type="button" onClick={() => setCheckout(null)} className="rounded-lg px-2.5 py-1 text-sm font-bold text-mute hover:bg-tint">✕</button>
            </div>

            <div className="mt-4 rounded-2xl border border-accent/20 bg-accent/10 p-4 text-center">
              <p className="text-xs font-bold text-mute">{ar ? "المبلغ المطلوب تحويله" : "Amount to transfer"}</p>
              <p className="mt-1 text-3xl font-extrabold text-accent">{checkoutAmount} {ar ? "ج.م" : "EGP"}</p>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMethod("vodafone_cash")}
                className={`rounded-xl border p-3 text-sm font-bold transition ${method === "vodafone_cash" ? "border-red-500 bg-red-500/10 text-red-600 dark:text-red-300" : "border-line"}`}
              >
                Vodafone Cash
              </button>
              <button
                type="button"
                onClick={() => setMethod("instapay")}
                className={`rounded-xl border p-3 text-sm font-bold transition ${method === "instapay" ? "border-violet-500 bg-violet-500/10 text-violet-600 dark:text-violet-300" : "border-line"}`}
              >
                InstaPay
              </button>
            </div>

            <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-line bg-tint/60 p-4">
              <div>
                <p className="text-xs text-mute">
                  {method === "vodafone_cash" ? (ar ? "حوّل على رقم فودافون كاش:" : "Transfer to Vodafone Cash:") : (ar ? "حوّل على عنوان إنستا باي:" : "Transfer to InstaPay:")}
                </p>
                <p className="mt-1 font-mono text-base font-extrabold">
                  {method === "vodafone_cash" ? pricing.vodafoneCashNumber : pricing.instapayHandle}
                </p>
                {method === "instapay" && pricing.instapayHandle === "ahmed7mahmoud7@instapay" && (
                  <a
                    href="https://ipn.eg/S/ahmed7mahmoud7/instapay/8QEUy7"
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-block text-xs font-bold text-accent underline underline-offset-4"
                  >
                    {ar ? "افتح رابط الدفع المباشر في InstaPay ↗" : "Open direct InstaPay link ↗"}
                  </a>
                )}
              </div>
              <button
                type="button"
                onClick={() => copyText(method === "vodafone_cash" ? pricing.vodafoneCashNumber : pricing.instapayHandle, "dest")}
                className="btn-outline px-3 py-2 text-xs"
              >
                {copied === "dest" ? (ar ? "تم النسخ ✓" : "Copied ✓") : (ar ? "نسخ" : "Copy")}
              </button>
            </div>

            <form onSubmit={submitCheckout} className="mt-5 space-y-4">
              <label className="block text-sm font-semibold">
                <span>{method === "vodafone_cash" ? (ar ? "الرقم اللي حوّلت منه" : "Sender phone number") : (ar ? "حساب/رقم إنستا باي المحوّل منه" : "Sender InstaPay handle / phone")}</span>
                <input
                  required
                  minLength={6}
                  maxLength={80}
                  value={senderPhone}
                  onChange={(e) => setSenderPhone(e.target.value)}
                  placeholder={method === "vodafone_cash" ? "010xxxxxxxx" : "name@instapay"}
                  className="mt-1.5 w-full rounded-xl border border-line bg-bg p-3 text-sm outline-none focus:border-accent"
                />
              </label>

              <label className="block text-sm font-semibold">
                <span>{ar ? "رقم العملية المرجعي (اختياري)" : "Transaction reference (optional)"}</span>
                <input
                  maxLength={80}
                  value={referenceCode}
                  onChange={(e) => setReferenceCode(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-line bg-bg p-3 text-sm outline-none focus:border-accent"
                />
              </label>

              <div className="space-y-2">
                <label className="block text-sm font-semibold">{ar ? "صورة إيصال التحويل (Screenshot)" : "Transfer receipt screenshot"}</label>
                <label className="btn-outline flex w-full cursor-pointer justify-center">
                  {receiptData ? (ar ? "تغيير صورة الإيصال" : "Change receipt image") : (ar ? "رفع صورة الإيصال" : "Upload receipt image")}
                  <input type="file" accept="image/*" onChange={onReceiptChange} className="sr-only" />
                </label>
                {receiptData && (
                  <img src={receiptData} alt="Receipt preview" className="max-h-40 w-full rounded-xl border border-line object-contain bg-bg" />
                )}
              </div>

              {notice && <p role="alert" className="text-xs font-semibold text-danger">{notice}</p>}

              <button type="submit" disabled={busy || !receiptData} className="btn w-full justify-center disabled:opacity-50">
                {busy ? (ar ? "جاري الإرسال…" : "Submitting…") : (ar ? "تأكيد وإرسال الإيصال" : "Submit payment for review")}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
