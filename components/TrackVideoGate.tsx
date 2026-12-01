"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { DOMAINS } from "@/lib/config";
import { TRACK_VIDEOS } from "@/lib/content/track-videos";
import { useLang } from "@/lib/i18n";
import type { DomainId } from "@/lib/types";
import { DomainIcon } from "./DomainIcon";

const ARABIC_TRACK_NAMES: Record<DomainId, string> = {
  cybersecurity: "الأمن السيبراني",
  web: "تطوير الويب",
  data: "البيانات والذكاء الاصطناعي",
  cloud: "الحوسبة السحابية و DevOps",
  design: "تصميم UI/UX",
  mobile: "تطوير تطبيقات الموبايل",
  genai: "هندسة الذكاء الاصطناعي التوليدي",
  gamedev: "تطوير الألعاب",
  qa: "اختبار البرمجيات وضمان الجودة",
  dataengineering: "هندسة البيانات",
  itsupport: "دعم الأنظمة والشبكات",
  networkengineering: "هندسة الشبكات",
  embedded: "الأنظمة المدمجة وإنترنت الأشياء",
  productmanagement: "إدارة المنتجات التقنية",
  businessanalysis: "تحليل الأعمال",
  digitalmarketing: "التسويق الرقمي",
  graphicdesign: "التصميم الجرافيكي",
  videoediting: "تحرير الفيديو والمونتاج",
  humanresources: "الموارد البشرية",
  projectmanagement: "إدارة المشاريع",
  grc: "حوكمة تقنية المعلومات والمخاطر والامتثال",
  databaseadmin: "إدارة قواعد البيانات",
  technicalwriting: "الكتابة التقنية",
  threed: "النمذجة والتحريك ثلاثي الأبعاد",
  blockchain: "تطوير البلوكشين و Web3",
  mlops: "هندسة MLOps والبنية التحتية للذكاء الاصطناعي",
  automation: "أتمتة سير العمل والذكاء الاصطناعي",
  robotics: "هندسة الروبوتات و ROS 2",
  spatial: "الواقع المعزز والافتراضي والحوسبة المكانية",
  solutionseng: "هندسة الحلول والمبيعات التقنية",
};

export function TrackVideoGate({ domain, children }: { domain: DomainId; children: ReactNode }) {
  const [showRoadmap, setShowRoadmap] = useState(false);
  const { lang, t } = useLang();
  const video = TRACK_VIDEOS[domain];
  if (!video || showRoadmap) return <>{children}</>;
  const info = DOMAINS[domain];
  const trackTitle = lang === "ar" ? ARABIC_TRACK_NAMES[domain] : info.title;
  const videoTitle = lang === "ar" ? video.titleAr : video.title;

  if (showRoadmap) return <main className="fade-up space-y-10">{children}</main>;

  return <main className="fade-up mx-auto max-w-5xl space-y-8" dir={lang === "ar" ? "rtl" : "ltr"}>
    <header className="text-center">
      <span className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl text-white" style={{ backgroundImage: `linear-gradient(135deg, ${info.from}, ${info.to})` }}><DomainIcon id={domain} className="size-8" /></span>
      <p className="text-sm font-bold text-accent">{t.trackPreview.eyebrow}</p>
      <h1 className="mt-2 text-3xl font-extrabold md:text-4xl">{t.trackPreview.heading(trackTitle)}</h1>
      <p className="mx-auto mt-3 max-w-2xl text-mute">{t.trackPreview.description}</p>
    </header>
    <section aria-label={`${t.trackPreview.videoLabel}: ${videoTitle}`} className="mx-auto max-w-4xl overflow-hidden rounded-3xl border border-line bg-ink shadow-xl">
      <div className="aspect-video">
        <iframe
          className="size-full"
          src={`https://www.youtube-nocookie.com/embed/${video.id}?hl=${lang}&cc_lang_pref=ar&rel=0`}
          title={videoTitle}
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 bg-surface p-4">
        <p className="font-bold">{videoTitle}</p>
        <a href={`https://www.youtube.com/watch?v=${video.id}`} target="_blank" rel="noreferrer" className="text-sm font-semibold text-accent underline underline-offset-4">{t.trackPreview.openYoutube}</a>
      </div>
    </section>
    <p className="text-center text-xs text-mute">{t.trackPreview.videoFallback}</p>
    <p className="text-center text-sm text-mute">{t.trackPreview.rolesLabel}: {info.roles.join(" · ")}</p>
    <div className="flex flex-wrap justify-center gap-3">
      <button onClick={() => setShowRoadmap(true)} className="btn">{t.trackPreview.showRoadmap}</button>
      <Link href={`/onboarding?domain=${domain}`} className="rounded-xl border border-line bg-surface px-5 py-3 text-sm font-bold hover:border-accent">{t.trackPreview.chooseTrack}</Link>
      <Link href="/#tracks" className="rounded-xl border border-line bg-surface px-5 py-3 text-sm font-bold hover:border-accent">{t.trackPreview.exploreTracks}</Link>
    </div>
  </main>;
}
