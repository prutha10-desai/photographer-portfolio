import type { Metadata } from "next";
import { Suspense } from "react";
import { PhotographyFromUrl, PhotographyView } from "@/components/catpage/PhotographyView";
import "@/styles/catpage.css";

export const metadata: Metadata = { title: "Photography" };

/**
 * The photography rooms (data/photography.ts), served from Cloudinary, as
 * categories. ?c=<room slug> picks one; the prerendered HTML shows ALL
 * (empty frames until the client shuffles) and hydration reads the URL.
 */
export default function PhotographyPage() {
  return (
    <Suspense fallback={<PhotographyView urlSlug={null} />}>
      <PhotographyFromUrl />
    </Suspense>
  );
}
