import { ContactSheetHero } from "@/components/ContactSheetHero";
import { projectService } from "@/lib/projectService";
import { ENTERED_BOOT_SCRIPT } from "@/lib/session";

/** Home: the Contact Sheet hero, with the horizontal gallery underneath it. */
export default async function HomePage() {
  const projects = await projectService.getAllProjects();
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: ENTERED_BOOT_SCRIPT }} />
      <ContactSheetHero projects={projects} />
    </>
  );
}
