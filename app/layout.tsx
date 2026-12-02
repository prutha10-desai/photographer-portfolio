import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Cormorant_Garamond, Geist_Mono, Instrument_Serif } from "next/font/google";
import { SiteNav } from "@/components/SiteNav";
import { ShutterIntro } from "@/components/intro/ShutterIntro";
import { INTRO_BOOT_SCRIPT } from "@/lib/intro/gate";
import "./globals.css";
import "@/styles/salon.css";
import "@/styles/modal.css";
import "@/styles/exhibition.css";
import "@/styles/hero.css";
import "@/styles/stage.css";
import "@/styles/info.css";
import "@/styles/categories.css";

const serif = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--serif",
  display: "swap",
  fallback: ["EB Garamond", "Garamond", "Times New Roman", "serif"],
});

// The intro HUD's fonts. Preloaded: the intro shows on every load, and a late swap makes the counter jump size.
const introSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-intro-serif",
  display: "swap",
  preload: true,
});
const introMono = Geist_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-intro-mono",
  display: "swap",
  preload: true,
});

const TITLE = "Jainam Bhavsar — Photographer & Video Editor";
const DESCRIPTION =
  "Portfolio of Jainam Bhavsar, photographer and video editor: selected films and photographs.";

export const metadata: Metadata = {
  // Set NEXT_PUBLIC_SITE_URL to the live address so share links resolve.
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: TITLE, template: "%s — Jainam Bhavsar" },
  description: DESCRIPTION,
  // The share image comes from app/opengraph-image.tsx (a placeholder until a real one is made).
  openGraph: { type: "website", siteName: "Jainam Bhavsar", title: TITLE, description: DESCRIPTION },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export const viewport: Viewport = {
  themeColor: "#0B0B0B",
  colorScheme: "dark",
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // suppressHydrationWarning: boot scripts add data-intro (and data-entered on the home page) before React loads
    <html lang="en" className={`${serif.variable} ${introSerif.variable} ${introMono.variable}`} suppressHydrationWarning>
      <head>
        {/* decides before first paint whether the first-visit intro shows */}
        <script dangerouslySetInnerHTML={{ __html: INTRO_BOOT_SCRIPT }} />
      </head>
      <body>
        <ShutterIntro />
        {/* the intro makes this inert while it covers the page */}
        <div id="site">
          <SiteNav />
          {children}
        </div>
      </body>
    </html>
  );
}
