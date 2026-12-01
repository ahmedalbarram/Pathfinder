"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useAuth } from "@/lib/use-auth";
import { PageSkeleton } from "@/components/Skeleton";
import { Reveal } from "@/components/motion/Reveal";
import { AccountSecurity } from "@/components/AccountSecurity";

type SocialLink = { label: string; url: string };
type Profile = { fullName: string; age: number | null; college: string; department: string; phone: string; linkedin: string; socialLinks: SocialLink[]; photoData: string; shareSocials: boolean; email: string; emailVerified?: boolean; hasPassword?: boolean };
const empty: Profile = { fullName: "", age: null, college: "", department: "", phone: "", linkedin: "", socialLinks: [], photoData: "", shareSocials: false, email: "" };

async function compressPhoto(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Choose an image file.");
  const source = await createImageBitmap(file);
  const scale = Math.min(1, 384 / Math.max(source.width, source.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(source.width * scale)); canvas.height = Math.max(1, Math.round(source.height * scale));
  canvas.getContext("2d")!.drawImage(source, 0, 0, canvas.width, canvas.height); source.close();
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((value) => value ? resolve(value) : reject(new Error("Could not process this image.")), "image/jpeg", 0.82));
  if (blob.size > 250_000) throw new Error("This photo is still too large. Choose another image.");
  return new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(new Error("Could not read this image.")); reader.readAsDataURL(blob); });
}

const fieldClass = "w-full rounded-xl border border-line bg-bg p-3.5 font-normal transition duration-200 placeholder:text-mute/60 focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/10";

export default function ProfilePage() {
  const router = useRouter();
  const { update: updateSession } = useSession();
  const user = useAuth((s) => s.user); const loading = useAuth((s) => s.loading);
  const [profile, setProfile] = useState<Profile>(empty); const [busy, setBusy] = useState(false); const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!user) return;
    if (user.isAdmin) { router.replace("/admin"); return; }
    fetch("/api/profile").then(async (response) => { if (response.ok) setProfile(await response.json()); }).catch(() => setNotice("Could not load your profile."));
  }, [user, router]);
  if (loading) return <PageSkeleton label="Loading your profile…" />;
  if (!user) return <main className="mx-auto max-w-3xl space-y-4"><h1 className="text-3xl font-extrabold">Your profile</h1><p>Log in to create your profile.</p><Link href="/login?next=%2Fprofile" className="btn inline-flex">Log in</Link></main>;

  const update = (key: keyof Profile, value: Profile[keyof Profile]) => setProfile((current) => ({ ...current, [key]: value }));
  const completeness = Math.round(([profile.fullName, profile.age, profile.college, profile.department, profile.photoData, profile.linkedin || profile.socialLinks.some((link) => link.url)].filter(Boolean).length / 6) * 100);
  const onPhoto = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]; if (!file) return; setNotice("");
    try { update("photoData", await compressPhoto(file)); } catch (error) { setNotice(error instanceof Error ? error.message : "Could not use this photo."); }
    event.target.value = "";
  };
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setBusy(true); setNotice("");
    try {
      const response = await fetch("/api/profile", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...profile, socialLinks: profile.socialLinks.filter((link) => link.label.trim() && link.url.trim()) }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.message ?? "Could not save your profile.");
      await updateSession(); setNotice("Profile saved. Your name and photo now appear in your portfolio.");
    } catch (error) { setNotice(error instanceof Error ? error.message : "Could not save your profile."); } finally { setBusy(false); }
  };

  return <main className="mx-auto max-w-4xl space-y-6 pb-12">
    <Reveal className="relative overflow-hidden rounded-3xl border border-line bg-gradient-to-br from-tint via-surface to-surface p-6 shadow-sm sm:p-8">
      <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-24 size-64 rounded-full bg-accent/10 blur-3xl" />
      <div className="relative flex flex-wrap items-end justify-between gap-6"><div><p className="text-xs font-extrabold uppercase tracking-[0.18em] text-accent">Your Pathfinder account</p><h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">Build your profile</h1><p className="mt-3 max-w-xl text-sm leading-6 text-mute">Add the details that help your portfolio feel like yours. You control what visitors can see.</p></div>
        <div className="min-w-44 rounded-2xl border border-line bg-surface/80 p-4"><div className="flex items-center justify-between gap-4"><span className="text-xs font-bold text-mute">PROFILE STRENGTH</span><span className="text-lg font-extrabold text-accent">{completeness}%</span></div><div className="mt-3 h-2 overflow-hidden rounded-full bg-tint"><div className="h-full rounded-full bg-gradient-to-r from-accent to-sky-400 transition-[width] duration-700 ease-out" style={{ width: `${completeness}%` }} /></div></div>
      </div>
    </Reveal>
    <form onSubmit={save} className="space-y-5">
      <Reveal delay={50} className="card group relative overflow-hidden p-5 transition duration-300 hover:-translate-y-0.5 hover:shadow-lg sm:p-6"><div className="flex flex-wrap items-center gap-5">
        <div className="rounded-full bg-gradient-to-br from-accent via-indigo-400 to-sky-400 p-[3px] shadow-lg shadow-accent/15 transition-transform duration-300 group-hover:scale-105">{profile.photoData ? <img src={profile.photoData} alt="Profile photo preview" className="size-24 rounded-full border-2 border-surface object-cover" /> : <span className="grid size-24 place-items-center rounded-full border-2 border-surface bg-tint text-3xl font-extrabold text-accent">{profile.fullName.trim().charAt(0).toUpperCase() || "?"}</span>}</div>
        <div className="min-w-0 flex-1 space-y-2"><div><p className="text-xs font-bold uppercase tracking-wider text-accent">Your identity</p><h2 className="mt-1 text-lg font-extrabold">Profile photo</h2><p className="mt-1 text-sm text-mute">A clear photo helps people recognize your portfolio. Images are resized to 384 × 384.</p></div><div className="flex flex-wrap gap-3"><label className="btn-outline cursor-pointer transition hover:-translate-y-0.5">{profile.photoData ? "Change photo" : "Upload photo"}<input type="file" accept="image/*" onChange={onPhoto} className="sr-only" /></label>{profile.photoData && <button type="button" onClick={() => update("photoData", "")} className="rounded-xl px-3 text-sm font-semibold text-danger transition hover:bg-danger/10">Remove photo</button>}</div></div>
      </div></Reveal>
      <Reveal delay={100} className="card space-y-5 p-5 sm:p-6"><div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-accent/10 text-sm font-extrabold text-accent">01</span><div><h2 className="font-extrabold">About you</h2><p className="text-sm text-mute">Your personal and education details.</p></div></div><div className="grid gap-4 sm:grid-cols-2">
        <label className="flex min-w-0 flex-col gap-2 text-sm font-semibold leading-5 text-ink"><span className="px-0.5">Full name</span><input required minLength={2} maxLength={80} value={profile.fullName} onChange={(e) => update("fullName", e.target.value)} autoComplete="name" className={`${fieldClass} min-h-12`} /></label>
        <label className="flex min-w-0 flex-col gap-2 text-sm font-semibold leading-5 text-ink"><span className="px-0.5">Age</span><input type="number" min={13} max={100} value={profile.age ?? ""} onChange={(e) => update("age", e.target.value ? Number(e.target.value) : null)} className={`${fieldClass} min-h-12`} /></label>
        <label className="flex min-w-0 flex-col gap-2 text-sm font-semibold leading-5 text-ink"><span className="px-0.5">University / college</span><input maxLength={120} value={profile.college} onChange={(e) => update("college", e.target.value)} autoComplete="organization" className={`${fieldClass} min-h-12`} /></label>
        <label className="flex min-w-0 flex-col gap-2 text-sm font-semibold leading-5 text-ink"><span className="px-0.5">Department / major</span><input maxLength={120} value={profile.department} onChange={(e) => update("department", e.target.value)} className={`${fieldClass} min-h-12`} /></label>
      </div></Reveal>
      <Reveal delay={140} className="card space-y-5 p-5 sm:p-6"><div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-sky-500/10 text-sm font-extrabold text-sky-600">02</span><div><h2 className="font-extrabold">Contact details</h2><p className="text-sm text-mute">Choose how people can find you.</p></div></div><div className="grid gap-4 sm:grid-cols-2">
        <label className="flex min-w-0 flex-col gap-2 text-sm font-semibold leading-5 text-ink"><span className="px-0.5">Phone number</span><input type="tel" maxLength={30} value={profile.phone} onChange={(e) => update("phone", e.target.value)} autoComplete="tel" className={`${fieldClass} min-h-12`} /></label>
        <label className="flex min-w-0 flex-col gap-2 text-sm font-semibold leading-5 text-ink"><span className="px-0.5">LinkedIn URL</span><input type="url" value={profile.linkedin} onChange={(e) => update("linkedin", e.target.value)} placeholder="https://linkedin.com/in/…" className={`${fieldClass} min-h-12`} /></label>
        <label className="flex min-w-0 flex-col gap-2 text-sm font-semibold leading-5 text-ink sm:col-span-2"><span className="px-0.5">Account email</span><input readOnly value={profile.email || user.email} className={`${fieldClass} min-h-12 cursor-not-allowed bg-tint text-mute`} /></label>
      </div></Reveal>
      <Reveal delay={180} className="card space-y-4 p-5 sm:p-6"><div className="flex items-center justify-between gap-4"><div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-violet-500/10 text-sm font-extrabold text-violet-600">03</span><div><h2 className="font-extrabold">Social links</h2><p className="text-sm text-mute">GitHub, a personal website, or another profile.</p></div></div><button type="button" disabled={profile.socialLinks.length >= 6} onClick={() => update("socialLinks", [...profile.socialLinks, { label: "", url: "" }])} className="btn-outline transition hover:-translate-y-0.5">+ Add link</button></div>
        {profile.socialLinks.map((link, index) => <div key={index} className="grid animate-[drop_220ms_ease-out] gap-3 sm:grid-cols-[1fr_2fr_auto]"><input aria-label="Link name" placeholder="GitHub" maxLength={30} value={link.label} onChange={(e) => update("socialLinks", profile.socialLinks.map((item, i) => i === index ? { ...item, label: e.target.value } : item))} className={fieldClass} /><input aria-label="Social link URL" type="url" placeholder="https://…" value={link.url} onChange={(e) => update("socialLinks", profile.socialLinks.map((item, i) => i === index ? { ...item, url: e.target.value } : item))} className={fieldClass} /><button type="button" onClick={() => update("socialLinks", profile.socialLinks.filter((_, i) => i !== index))} className="rounded-xl px-3 text-sm font-semibold text-danger transition hover:bg-danger/10">Remove</button></div>)}
        <label className="flex items-start gap-3 rounded-xl border border-line bg-tint/50 p-4 text-sm transition hover:border-accent/40"><input type="checkbox" checked={profile.shareSocials} onChange={(e) => update("shareSocials", e.target.checked)} className="mt-0.5 size-4 accent-[var(--accent)]" /><span><strong>Show LinkedIn and social links on my public Portfolio.</strong><span className="mt-1 block text-mute">Age, college, department and phone stay private.</span></span></label>
      </Reveal>
      <div className="sticky bottom-3 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface/95 p-3 shadow-lg backdrop-blur print:hidden"><p role="status" aria-live="polite" className={`min-w-0 flex-1 text-sm ${notice.startsWith("Profile saved") ? "text-emerald-600" : "text-mute"}`}>{notice || "Your profile details are private unless you choose to share them."}</p><button className="btn min-w-36 transition hover:-translate-y-0.5" disabled={busy}>{busy ? "Saving…" : "Save profile"}</button></div>
    </form>
    <AccountSecurity email={profile.email || user.email} emailVerified={Boolean(profile.emailVerified)} hasPassword={Boolean(profile.hasPassword)} />
  </main>;
}
