import type { Metadata } from "next";
import { APP_NAME } from "@/lib/config";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: `Terms and community guidelines for using ${APP_NAME}.`,
};

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-3xl space-y-8 py-6">
      <header className="space-y-2">
        <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-accent">Legal</p>
        <h1 className="text-3xl font-extrabold tracking-tight">Terms of Service</h1>
        <p className="text-sm text-mute">Last updated: December 2026</p>
      </header>

      <section className="card space-y-4 p-6 text-sm leading-7 text-mute">
        <h2 className="text-base font-extrabold text-ink">1. Educational purpose</h2>
        <p>
          {APP_NAME} provides structured tech learning roadmaps, curated third-party resources, practice labs, and community collaboration tools.
          Completing a learning path does not constitute formal accreditation or guarantee employment.
        </p>

        <h2 className="text-base font-extrabold text-ink">2. Responsible use &amp; security labs</h2>
        <p>
          Cybersecurity, networking, and systems skills taught on {APP_NAME} must only be practiced in authorized, legal lab environments.
          Any misuse, harassment in Study Rooms, or abuse of Peer Review / AI endpoints may result in account suspension.
        </p>

        <h2 className="text-base font-extrabold text-ink">3. User-submitted content</h2>
        <p>
          You retain ownership of the projects, code links, and writeups you submit. By sharing content in public portfolios, Study Rooms,
          or Peer Review, you grant {APP_NAME} permission to display it to other learners as part of those features.
        </p>
      </section>
    </main>
  );
}
