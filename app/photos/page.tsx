import type { Metadata } from "next";
import { Suspense } from "react";
import { PhotosFromUrl, PhotosView } from "@/components/catpage/PhotosView";
import "@/styles/catpage.css";

export const metadata: Metadata = { title: "Photos" };

/**
 * The photos rooms (data/photos.ts), served from Cloudinary, as
 * categories. ?c=<room slug> picks one; the prerendered HTML shows ALL
 * (empty frames until the client shuffles) and hydration reads the URL.
 */
export default function PhotosPage() {
  return (
    <Suspense fallback={<PhotosView urlSlug={null} />}>
      <PhotosFromUrl />
    </Suspense>
  );
}
