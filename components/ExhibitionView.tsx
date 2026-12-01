"use client";

import { useCallback, useEffect, useState } from "react";
import type { Project, ProjectType } from "@/types/project";
import type { Room } from "@/data/photography";
import type { Video, Wall as VideoWall } from "@/data/videos";
import { VideoModal, type VideoOpen } from "./VideoModal";
import { INDEX_EVENT } from "@/lib/session";
import { Exhibition } from "./Exhibition";
import { ExhibitionIndex } from "./ExhibitionIndex";
import { ProjectModal } from "./ProjectModal";

interface Props {
  type: ProjectType;
  projects: Project[];
  /** Photography: the rooms from data/photography.ts. */
  rooms?: Room[];
  /** Videos: the walls from data/videos.ts. */
  videoWalls?: VideoWall[];
  /** Passed through to Exhibition: "reel" on Videos, "rack" on Photography. */
  transition?: "snap" | "reel" | "rack";
}

/** Videos or Photography exhibition, with its Index and the same project modal as the home page. */
export function ExhibitionView({ type, projects, rooms, videoWalls, transition }: Props) {
  const [open, setOpen] = useState<{ project: Project; index: number } | null>(null);
  const [indexOpen, setIndexOpen] = useState(false);
  const [video, setVideo] = useState<VideoOpen | null>(null);
  const [jump, setJump] = useState<{ key: string; n: number } | null>(null);

  // INDEX lives in the global navbar
  useEffect(() => {
    const openIndex = () => setIndexOpen(true);
    window.addEventListener(INDEX_EVENT, openIndex);
    return () => window.removeEventListener(INDEX_EVENT, openIndex);
  }, []);

  const openProject = useCallback((project: Project, index = 0) => setOpen({ project, index }), []);
  const close = useCallback(() => setOpen(null), []);
  const openVideo = useCallback((videos: Video[], index: number) => setVideo({ videos, index }), []);
  const closeVideo = useCallback(() => setVideo(null), []);
  const closeIndex = useCallback(() => setIndexOpen(false), []);
  const selectFromIndex = useCallback((key: string) => {
    setIndexOpen(false);
    setJump((j) => ({ key, n: (j?.n ?? 0) + 1 }));
  }, []);

  const covered = !!open || indexOpen || !!video;

  return (
    <>
      <div className="app app--exhibition is-ready" data-type={type} aria-hidden={covered ? true : undefined}>
        <Exhibition
          type={type}
          projects={projects}
          rooms={rooms}
          videoWalls={videoWalls}
          onOpenVideo={openVideo}
          enabled={!covered}
          onOpen={openProject}
          jump={jump}
          transition={transition}
        />
      </div>

      <ExhibitionIndex open={indexOpen} type={type} projects={projects} rooms={rooms} videoWalls={videoWalls} onClose={closeIndex} onSelect={selectFromIndex} />
      <ProjectModal project={open?.project ?? null} startIndex={open?.index ?? 0} onClose={close} />
      <VideoModal open={video} onClose={closeVideo} />
    </>
  );
}
