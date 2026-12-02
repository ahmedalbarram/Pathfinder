"use client";

import Link from "next/link";
import { Icon } from "@/components/icons";
import { useLang } from "@/lib/i18n";
import type { AccessLockReason } from "@/lib/pricing-shared";

interface UpgradeGateCardProps {
  reason: AccessLockReason;
  trackTitle?: string;
  compact?: boolean;
}

export function UpgradeGateCard({ reason, trackTitle, compact = false }: UpgradeGateCardProps) {
  const { lang } = useLang();
  const ar = lang === "ar";

  const copy = {
    auth_required: {
      badge: ar ? "سجّل الدخول للمتابعة" : "Sign in to unlock",
      title: ar
        ? "سجّل الدخول للوصول إلى المصادر والتطبيق العملي"
        : "Sign in to access resources and hands-on labs",
      body: ar
        ? "يمكنك تصفح كل المسارات والمهارات مجانًا. سجّل دخولك الآن لفتح تراك مجاني كامل (الأساسيات والتطبيق العملي والتخصص)، أو استعرض باقات Plus و Pro."
        : "You can browse all 30 tracks and skill roadmaps for free. Sign in to unlock 1 full track (Foundations, Practice & Specialization), or explore Plus & Pro plans.",
      primaryHref: "/login",
      primaryLabel: ar ? "تسجيل الدخول / حساب مجاني" : "Sign in / Free account",
      secondaryHref: "/pricing",
      secondaryLabel: ar ? "عرض الباقات والأسعار" : "View Plans & Pricing",
    },
    track_limit: {
      badge: ar ? "وصلت للحد المجاني (تراك واحد)" : "Free track limit reached (1/1)",
      title: ar
        ? `محتوى ومصادر ${trackTitle ?? "هذا المسار"} متاحة في باقات Plus و Pro`
        : `${trackTitle ?? "This track"}'s resources & labs require Plus or Pro`,
      body: ar
        ? "باقتك الحالية (Free) تتيح لك تراكًا واحدًا فقط. تقدر تشوف خريطة التراك كاملة، ولفتح المصادر والتدريب العملي لأكثر من تراك انتقل لصفحة الباقات."
        : "Your Free plan includes 1 active track. You can preview the full roadmap here, and upgrade to Plus (10 tracks), Pro (20 tracks), or unlock a single track to access its resources and labs.",
      primaryHref: "/pricing",
      primaryLabel: ar ? "الترقية عبر صفحة الباقات" : "View Plans & Upgrade",
      secondaryHref: "/dashboard",
      secondaryLabel: ar ? "الرجوع لمساري" : "Back to My Path",
    },
    portfolio_locked: {
      badge: ar ? "مرحلة البورتفوليو — Plus / Pro" : "Portfolio Phase — Plus / Pro",
      title: ar
        ? "مرحلة الـ Portfolio مقفولة في الباقة المجانية"
        : "The Portfolio phase is locked on the Free plan",
      body: ar
        ? "الباقة المجانية تفتح لك الأساسيات والتطبيق العملي والتخصص. لفتح مشاريع البورتفوليو ومصادرها والحصول على إثبات موثق لأعمالك، اشترك في باقة Plus أو Pro."
        : "Your Free plan unlocks Foundations, Hands-on Practice, and Specialization. Upgrade to Plus or Pro to unlock Portfolio projects, resources, and verified proof of work.",
      primaryHref: "/pricing",
      primaryLabel: ar ? "فتح البورتفوليو (عرض الباقات)" : "Unlock Portfolio — View Plans",
      secondaryHref: "/dashboard",
      secondaryLabel: ar ? "الرجوع لمساري" : "Back to My Path",
    },
  }[reason];

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-accent/35 bg-gradient-to-br from-accent/10 via-surface to-accent2/10 shadow-sm ${
        compact ? "p-5" : "p-6 sm:p-8"
      }`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-xs font-extrabold text-accent">
            <Icon name="lock" className="size-3.5" />
            {copy.badge}
          </span>
          <h3 className={`font-extrabold tracking-tight text-ink ${compact ? "text-base sm:text-lg" : "text-lg sm:text-xl"}`}>
            {copy.title}
          </h3>
          <p className="max-w-2xl text-sm leading-6 text-mute">{copy.body}</p>
        </div>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Link href={copy.primaryHref} className="btn inline-flex items-center gap-2">
          {copy.primaryLabel}
          <Icon name="arrow" className="size-4" />
        </Link>
        <Link href={copy.secondaryHref} className="btn-outline inline-flex items-center gap-2">
          {copy.secondaryLabel}
        </Link>
      </div>
    </div>
  );
}
