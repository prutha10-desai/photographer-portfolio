import { HomeStage } from "@/components/HomeStage";
import { projectService } from "@/lib/projectService";
import { ENTERED_BOOT_SCRIPT } from "@/lib/session";

/** Home: the Contact Sheet hero and the Salon Wall, with the Depth Lift between them. */
export default async function HomePage() {
  const projects = await projectService.getAllProjects();
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: ENTERED_BOOT_SCRIPT }} />
      <HomeStage projects={projects} />
    </>
  );
}
