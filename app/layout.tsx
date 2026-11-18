import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Cormorant_Garamond } from "next/font/google";
import { SiteNav } from "@/components/SiteNav";
import "./globals.css";
import "@/styles/salon.css";
import "@/styles/modal.css";
import "@/styles/exhibition.css";
import "@/styles/hero.css";
import "@/styles/stage.css";
import "@/styles/darkroom.css";

const serif = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--serif",
  display: "swap",
  fallback: ["EB Garamond", "Garamond", "Times New Roman", "serif"],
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
    // suppressHydrationWarning: the boot script on the home page may add data-entered before React loads
    <html lang="en" className={serif.variable} suppressHydrationWarning>
      <body>
        <SiteNav />
        {children}
      </body>
    </html>
  );
}
