import type { Metadata } from "next";
import { Suspense } from "react";
import { VideosFromUrl, VideosView } from "@/components/catpage/VideosView";
import "@/styles/catpage.css";

export const metadata: Metadata = { title: "Videos" };

/**
 * The videos (data/videos.ts), served from Cloudinary, as categories.
 * ?c=<category slug> picks one; the prerendered HTML shows ALL and
 * hydration reads the URL.
 */
export default function VideosPage() {
  return (
    <Suspense fallback={<VideosView urlSlug={null} />}>
      <VideosFromUrl />
    </Suspense>
  );
}
