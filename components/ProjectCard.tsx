"use client";

import { memo } from "react";
import type { Project } from "@/types/project";
import { MediaImage } from "./Media";

interface Props {
  project: Project;
  slot: number;
  slotRef: (el: HTMLElement | null) => void;
  active: boolean;
  onOpen: (project: Project) => void;
  /** Called when this card is pointed at with a mouse or focused with the keyboard. */
  onHover: (slot: number) => void;
}

/**
 * One gallery card. Its position and scale are driven from the gallery hook
 * through CSS variables (--s, --focus) — nothing here re-renders on scroll.
 */
export const ProjectCard = memo(function ProjectCard({ project, slot, slotRef, active, onOpen, onHover }: Props) {
  return (
    <div className={`slot ${active ? "is-active" : ""}`} ref={slotRef}>
      <button
        type="button"
        className="card"
        onClick={() => onOpen(project)}
        onPointerEnter={(e) => e.pointerType === "mouse" && onHover(slot)}
        onFocus={() => onHover(slot)}
        tabIndex={active ? 0 : -1}
        aria-label={`Open ${project.title} — ${project.category}`}
      >
        <span className="card__inner">
          <MediaImage
            src={project.thumbnail}
            alt=""
            seed={project.id}
            tone={project.placeholderColor}
            className="card__media"
            sizes="(max-width: 640px) 70vw, 30vw"
          />
          <span className="card__cue" aria-hidden="true">
            {project.type === "video" ? "Play" : "View"}
          </span>
        </span>
      </button>
      <span className="slot__label" aria-hidden="true">
        {project.category}
      </span>
    </div>
  );
});
