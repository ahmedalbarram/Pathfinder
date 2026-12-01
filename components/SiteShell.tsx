"use client";

import { usePathname } from "next/navigation";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { AssistantLoader } from "./AssistantLoader";

/** Auth pages are full-screen, so they skip the site header, footer and page width. */
const BARE_ROUTES = ["/login", "/signup", "/forgot-password", "/reset-password"];

export function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (BARE_ROUTES.some((r) => pathname === r || pathname.startsWith(`${r}/`))) return <>{children}</>;
  return (
    <>
      <Header />
      <main className="site-main mx-auto w-full max-w-6xl px-5 pb-24 pt-10 sm:px-7 lg:px-8">{children}</main>
      <Footer />
      <AssistantLoader />
    </>
  );
}
