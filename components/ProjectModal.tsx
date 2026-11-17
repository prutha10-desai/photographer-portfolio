"use client";

import { useCallback, useState } from "react";
import type { Project } from "@/types/project";
import { Overlay } from "./Overlay";
import { VideoPlayer } from "./VideoPlayer";
import { PhotoViewer } from "./PhotoViewer";

interface Props {
  project: Project | null;
  /** Photography: which photo to open on (defaults to the first). */
  startIndex?: number;
  onClose: () => void;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Full-screen project preview. */
export function ProjectModal({ project, startIndex = 0, onClose }: Props) {
  // keep the last project around so content stays visible during the fade-out
  const [last, setLast] = useState<Project | null>(project);
  if (project && project !== last) setLast(project);
  const p = project ?? last;

  const [counter, setCounter] = useState<{ id: string; i: number; total: number } | null>(null);
  const id = p?.id;
  const onIndexChange = useCallback((i: number, total: number) => id && setCounter({ id, i, total }), [id]);
  const count = counter && counter.id === id ? counter : null;

  return (
    <Overlay open={!!project} onClose={onClose} label={p ? `${p.title} — project preview` : "Project preview"} className="modal">
      {p && (
        <div className="modal__panel">
          <div className="modal__top">
            <h2 className="modal__title">{p.title}</h2>
            {p.type === "photography" && count && count.total > 1 && (
              <span className="modal__counter">
                {pad(count.i + 1)} / {pad(count.total)}
              </span>
            )}
            <button type="button" className="link link--light" onClick={onClose} data-autofocus>
              Close
            </button>
          </div>

          <div className="modal__stage">
            {/* keyed so each opening starts fresh (and stops any previous video) */}
            {project &&
              (p.type === "video" ? (
                <VideoPlayer key={p.id} project={p} />
              ) : (
                <PhotoViewer key={`${p.id}-${startIndex}`} project={p} startIndex={startIndex} onIndexChange={onIndexChange} />
              ))}
          </div>

          <div className="modal__bottom">
            <span>{p.client ?? ""}</span>
            <span>{p.director ? `Director: ${p.director}` : ""}</span>
            <span>{p.year ?? ""}</span>
          </div>
        </div>
      )}
    </Overlay>
  );
}
