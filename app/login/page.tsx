import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/LoginForm";
import { enabledProviders } from "@/lib/providers";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage({ searchParams }: { searchParams: { next?: string; error?: string } }) {
  return (
    <AuthShell variant="login">
      <LoginForm next={searchParams.next} error={searchParams.error} providers={enabledProviders()} />
    </AuthShell>
  );
}
