import type { Metadata } from "next";
import { ExhibitionView } from "@/components/ExhibitionView";
import { projectService } from "@/lib/projectService";

export const metadata: Metadata = { title: "Videos" };

export default async function VideosPage() {
  const projects = await projectService.getProjectsByType("video");
  return <ExhibitionView type="video" projects={projects} transition="reel" />;
}
