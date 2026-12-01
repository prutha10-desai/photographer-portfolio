import type { Metadata } from "next";
import { ExhibitionView } from "@/components/ExhibitionView";
import { walls } from "@/data/videos";

export const metadata: Metadata = { title: "Videos" };

const NO_PROJECTS: never[] = [];

/** The Film Reel (data/videos.ts), served from Cloudinary. */
export default function VideosPage() {
  return <ExhibitionView type="video" projects={NO_PROJECTS} videoWalls={walls} transition="reel" />;
}
