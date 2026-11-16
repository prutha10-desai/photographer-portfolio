import { useCallback, useEffect, useState } from "react";
import type { Project, ProjectType } from "../types/project";
import type { Theme } from "../hooks/useTheme";
import { useProjects } from "../hooks/useProjects";
import { Header } from "../components/Header";
import { Exhibition } from "../components/Exhibition";
import { ExhibitionIndex } from "../components/ExhibitionIndex";
import { ProjectModal } from "../components/ProjectModal";

interface Props {
  type: ProjectType;
  theme: Theme;
  onToggleTheme: () => void;
}

/** Videos or Photography exhibition, with the same header and project modal as the home page. */
export function ExhibitionPage({ type, theme, onToggleTheme }: Props) {
  const { projects, loading } = useProjects(type);
  const [open, setOpen] = useState<{ project: Project; index: number } | null>(null);
  const [indexOpen, setIndexOpen] = useState(false);
  const [jump, setJump] = useState<{ key: string; n: number } | null>(null);

  useEffect(() => {
    document.title = `${type === "video" ? "Videos" : "Photography"} — Jainam Bhavsar`;
  }, [type]);

  const openProject = useCallback((project: Project, index = 0) => setOpen({ project, index }), []);
  const close = useCallback(() => setOpen(null), []);
  const closeIndex = useCallback(() => setIndexOpen(false), []);
  const selectFromIndex = useCallback((key: string) => {
    setIndexOpen(false);
    setJump((j) => ({ key, n: (j?.n ?? 0) + 1 }));
  }, []);

  const covered = !!open || indexOpen;

  return (
    <>
      <div className="app app--exhibition is-ready" aria-hidden={covered ? true : undefined}>
        <Header
          current={type}
          theme={theme}
          onToggleTheme={onToggleTheme}
          onIndex={() => setIndexOpen(true)}
          indexOpen={indexOpen}
        />
        {!loading && <Exhibition type={type} projects={projects} enabled={!covered} onOpen={openProject} jump={jump} />}
      </div>

      <ExhibitionIndex open={indexOpen} type={type} projects={projects} onClose={closeIndex} onSelect={selectFromIndex} />
      <ProjectModal project={open?.project ?? null} startIndex={open?.index ?? 0} onClose={close} />
    </>
  );
}
