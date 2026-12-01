import type { Metadata, Viewport } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { SiteShell } from "@/components/SiteShell";
import { APP_NAME, APP_TAGLINE } from "@/lib/config";

export const metadata: Metadata = {
  title: { default: `${APP_NAME}: learning paths for tech careers`, template: `%s | ${APP_NAME}` },
  description: APP_TAGLINE,
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <noscript><style>{".reveal{opacity:1!important;transform:none!important}"}</style></noscript>
        <script dangerouslySetInnerHTML={{ __html: "try{var t=localStorage.getItem('pf-theme');if(t=='light'||t=='dark')document.documentElement.dataset.theme=t}catch(e){}" }} />
        <script dangerouslySetInnerHTML={{ __html: "try{var l=localStorage.getItem('pf-lang');if(l==='ar'){document.documentElement.lang='ar';document.documentElement.dir='rtl'}}catch(e){}" }} />
      </head>
      <body className="min-h-screen">
        <Providers>
          <SiteShell>{children}</SiteShell>
        </Providers>
      </body>
    </html>
  );
}
