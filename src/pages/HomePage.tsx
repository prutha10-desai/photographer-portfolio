import { useCallback, useEffect, useState } from "react";
import type { Project } from "../types/project";
import type { Theme } from "../hooks/useTheme";
import { useProjects } from "../hooks/useProjects";
import { Header } from "../components/Header";
import { ProjectGallery } from "../components/ProjectGallery";
import { Footer } from "../components/Footer";
import { ProjectModal } from "../components/ProjectModal";

export function HomePage({ theme, onToggleTheme }: { theme: Theme; onToggleTheme: () => void }) {
  const { projects, loading } = useProjects();

  const [openProject, setOpenProject] = useState<Project | null>(null);
  const [active, setActive] = useState<Project | null>(null);

  useEffect(() => {
    document.title = "Jainam Bhavsar — Photographer & Video Editor";
  }, []);

  const closeProject = useCallback(() => setOpenProject(null), []);
  const overlayOpen = !!openProject;

  return (
    <>
      <div className={`app ${loading ? "" : "is-ready"}`} aria-hidden={overlayOpen || undefined}>
        <Header theme={theme} onToggleTheme={onToggleTheme} />

        <main className="main">
          {!loading && (
            <ProjectGallery
              projects={projects}
              enabled={!overlayOpen}
              resetKey="all"
              onOpen={setOpenProject}
              onActiveChange={setActive}
            />
          )}
        </main>

        <Footer project={active} />
      </div>

      <ProjectModal project={openProject} onClose={closeProject} />
    </>
  );
}
