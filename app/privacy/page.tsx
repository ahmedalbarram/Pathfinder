import type { Metadata } from "next";
import Link from "next/link";
import { APP_NAME } from "@/lib/config";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: `How ${APP_NAME} collects, stores, and protects learner data.`,
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl space-y-8 py-6">
      <header className="space-y-2">
        <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-accent">Legal</p>
        <h1 className="text-3xl font-extrabold tracking-tight">Privacy Policy</h1>
        <p className="text-sm text-mute">Last updated: December 2026</p>
      </header>

      <section className="card space-y-4 p-6 text-sm leading-7 text-mute">
        <h2 className="text-base font-extrabold text-ink">1. Information we collect</h2>
        <p>
          When you create a {APP_NAME} account, we store your name, email address, and (if you sign up with a password) a salted bcrypt hash.
          If you sign in with Google or GitHub, we receive your public profile name, email, and avatar from that provider.
        </p>

        <h2 className="text-base font-extrabold text-ink">2. Learning progress &amp; public portfolio</h2>
        <p>
          Your roadmaps, notes, practice lab scores, and quiz results are private to your account unless you explicitly turn on public Portfolio sharing
          or submit a project for Peer Review or Weekly Challenges.
        </p>

        <h2 className="text-base font-extrabold text-ink">3. Study rooms &amp; AI features</h2>
        <p>
          Messages and attachments shared in Study Rooms are visible to learners enrolled in the same track. Prompts sent to {APP_NAME} AI
          are processed solely to generate learning assistance and essay grading feedback.
        </p>

        <h2 className="text-base font-extrabold text-ink">4. Your rights &amp; account deletion</h2>
        <p>
          You can update your profile details, change your password, or permanently delete your account and associated data at any time from your{" "}
          <Link href="/profile" className="font-semibold text-accent underline underline-offset-4">Profile settings</Link>.
        </p>
      </section>
    </main>
  );
}
