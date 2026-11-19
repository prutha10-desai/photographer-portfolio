import type { Metadata } from "next";
import { ExhibitionView } from "@/components/ExhibitionView";
import { projectService } from "@/lib/projectService";

export const metadata: Metadata = { title: "Photography" };

export default async function PhotographyPage() {
  const projects = await projectService.getProjectsByType("photography");
  return <ExhibitionView type="photography" projects={projects} transition="rack" />;
}
