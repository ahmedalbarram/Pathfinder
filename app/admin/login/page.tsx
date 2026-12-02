import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/LoginForm";
import { enabledProviders } from "@/lib/providers";

export const metadata: Metadata = {
  title: "Administrator sign in",
  robots: { index: false, follow: false },
};

export default function AdminLoginPage({ searchParams }: { searchParams: { error?: string } }) {
  return <AuthShell variant="login">
    <div className="mb-5 rounded-xl border border-accent/20 bg-accent/5 px-4 py-3 text-sm font-semibold text-accent">Administrator sign in · approved account only</div>
    <LoginForm next="/admin" error={searchParams.error} providers={enabledProviders()} adminMode />
  </AuthShell>;
}
