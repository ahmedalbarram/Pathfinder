import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { SignupForm } from "@/components/auth/SignupForm";
import { enabledProviders } from "@/lib/providers";

export const metadata: Metadata = { title: "Sign up" };

export default function SignupPage({ searchParams }: { searchParams: { next?: string } }) {
  return (
    <AuthShell variant="signup">
      <SignupForm next={searchParams.next} providers={enabledProviders()} />
    </AuthShell>
  );
}
