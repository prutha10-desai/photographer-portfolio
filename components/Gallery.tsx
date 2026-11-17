"use client";

import { useCallback, useEffect, useImperativeHandle, type CSSProperties, type Ref } from "react";
import type { Project } from "@/types/project";
import { useHorizontalGallery, wrap } from "@/hooks/useHorizontalGallery";
import { ProjectCard } from "./ProjectCard";

export interface GalleryHandle {
  /** Centre the project with this index straight away. */
  show: (index: number) => void;
  focus: () => void;
}

interface Props {
  projects: Project[];
  enabled: boolean;
  resetKey: string;
  onOpen: (project: Project) => void;
  /** The current (enlarged) project: hovered card, otherwise the centred one. */
  onActiveChange: (project: Project | null) => void;
  /** Called on ArrowUp, or a scroll up while the first card is centred. */
  onLeave?: () => void;
  ref?: Ref<GalleryHandle>;
}

export function Gallery({ projects, enabled, resetKey, onOpen, onActiveChange, onLeave, ref }: Props) {
  const n = projects.length;
  const g = useHorizontalGallery({ count: n, enabled, resetKey, onLeaveStart: onLeave });

  const { consumeDragClick, step, hoverOn, jumpTo, stageRef } = g;
  const active = n ? projects[g.activeIndex] : null;
  useEffect(() => onActiveChange(active), [active, onActiveChange]);

  useImperativeHandle(
    ref,
    () => ({
      show: (index: number) => jumpTo(index),
      focus: () => stageRef.current?.focus({ preventScroll: true }),
    }),
    [jumpTo, stageRef],
  );

  const handleOpen = useCallback(
    (p: Project) => {
      if (consumeDragClick()) return;
      onOpen(p);
    },
    [consumeDragClick, onOpen],
  );

  // keyboard: ← → to browse, Enter to open the active project, ↑ to leave
  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        step(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        step(-1);
      } else if (e.key === "ArrowUp" && onLeave) {
        e.preventDefault();
        onLeave();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [enabled, step, onLeave]);

  const style = {
    "--lw": `${g.dims.lw}px`,
    "--lh": `${g.dims.lh}px`,
  } as CSSProperties;

  return (
    <section
      className={`gallery ${g.isDragging ? "is-dragging" : ""}`}
      ref={stageRef}
      style={style}
      tabIndex={-1}
      aria-label="Selected works"
      aria-roledescription="carousel"
    >
      {n === 0 ? (
        <p className="gallery__empty">No projects yet</p>
      ) : (
        <div className="gallery__track">
          {g.slots.map((i) => (
            <ProjectCard
              key={i}
              slot={i}
              slotRef={g.slotRef(i)}
              project={projects[wrap(i, n)]}
              active={enabled && i === g.current}
              onOpen={handleOpen}
              onHover={hoverOn}
            />
          ))}
        </div>
      )}
      <p className="sr-only" aria-live="polite">
        {enabled && active ? `${active.title}, ${active.category}` : ""}
      </p>
    </section>
  );
}
