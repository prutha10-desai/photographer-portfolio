import type { Metadata } from "next";
import { ExhibitionView } from "@/components/ExhibitionView";
import { rooms } from "@/data/photography";

export const metadata: Metadata = { title: "Photography" };

const NO_PROJECTS: never[] = [];

/** The photography rooms (data/photography.ts), served from Cloudinary. */
export default function PhotographyPage() {
  return <ExhibitionView type="photography" projects={NO_PROJECTS} rooms={rooms} transition="rack" />;
}
