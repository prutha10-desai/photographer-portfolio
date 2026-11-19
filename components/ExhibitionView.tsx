"use client";

import { useCallback, useEffect, useState } from "react";
import type { Project, ProjectType } from "@/types/project";
import { INDEX_EVENT } from "@/lib/session";
import { Exhibition } from "./Exhibition";
import { ExhibitionIndex } from "./ExhibitionIndex";
import { ProjectModal } from "./ProjectModal";

interface Props {
  type: ProjectType;
  projects: Project[];
  /** Passed through to Exhibition: "reel" on Videos, "rack" on Photography. */
  transition?: "snap" | "reel" | "rack";
}

/** Videos or Photography exhibition, with its Index and the same project modal as the home page. */
export function ExhibitionView({ type, projects, transition }: Props) {
  const [open, setOpen] = useState<{ project: Project; index: number } | null>(null);
  const [indexOpen, setIndexOpen] = useState(false);
  const [jump, setJump] = useState<{ key: string; n: number } | null>(null);

  // INDEX lives in the global navbar
  useEffect(() => {
    const openIndex = () => setIndexOpen(true);
    window.addEventListener(INDEX_EVENT, openIndex);
    return () => window.removeEventListener(INDEX_EVENT, openIndex);
  }, []);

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
      <div className="app app--exhibition is-ready" data-type={type} aria-hidden={covered ? true : undefined}>
        <Exhibition
          type={type}
          projects={projects}
          enabled={!covered}
          onOpen={openProject}
          jump={jump}
          transition={transition}
        />
      </div>

      <ExhibitionIndex open={indexOpen} type={type} projects={projects} onClose={closeIndex} onSelect={selectFromIndex} />
      <ProjectModal project={open?.project ?? null} startIndex={open?.index ?? 0} onClose={close} />
    </>
  );
}
