import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { DemoBanner, SiteHeader } from "@/components/layout/site-header";
import { themeScript } from "@/components/layout/theme";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Scoutline — hiring bounties for technical roles", template: "%s · Scoutline" },
  description: "Companies post hiring bounties. Vetted scouts introduce candidates and get paid on successful placements.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-full flex-col">
        <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-surface focus:px-3 focus:py-1">
          Skip to content
        </a>
        <DemoBanner />
        <SiteHeader />
        <div id="content" className="flex flex-1 flex-col">{children}</div>
        <footer className="border-t py-4 text-center text-[12px] text-fg-subtle">
          Scoutline (working name) · Privacy · Candidate data requests
        </footer>
      </body>
    </html>
  );
}
