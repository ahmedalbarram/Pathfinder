"use client";

import { SessionProvider } from "next-auth/react";
import { LanguageProvider } from "@/lib/i18n";
import { CatalogSync } from "./CatalogSync";
import { ProgressSync } from "./ProgressSync";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <LanguageProvider>
      <SessionProvider>
        <CatalogSync />
        <ProgressSync />
        {children}
      </SessionProvider>
    </LanguageProvider>
  );
}
