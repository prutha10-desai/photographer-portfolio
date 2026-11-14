import { useCallback, useEffect, type CSSProperties } from "react";
import type { Project } from "../types/project";
import { useHorizontalGallery, wrap } from "../hooks/useHorizontalGallery";
import { ProjectCard } from "./ProjectCard";

interface Props {
  projects: Project[];
  enabled: boolean;
  resetKey: string;
  onOpen: (project: Project) => void;
  /** The current (enlarged) project: hovered card, otherwise the centred one. */
  onActiveChange: (project: Project | null) => void;
}

export function ProjectGallery({ projects, enabled, resetKey, onOpen, onActiveChange }: Props) {
  const n = projects.length;
  const g = useHorizontalGallery({ count: n, enabled, resetKey });

  const { consumeDragClick, step, hoverOn } = g;
  const active = n ? projects[g.activeIndex] : null;
  useEffect(() => onActiveChange(active), [active, onActiveChange]);

  const handleOpen = useCallback(
    (p: Project) => {
      if (consumeDragClick()) return;
      onOpen(p);
    },
    [consumeDragClick, onOpen],
  );

  // keyboard: ← → to browse, Enter to open the active project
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
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [enabled, step]);

  const style = {
    "--lw": `${g.dims.lw}px`,
    "--lh": `${g.dims.lh}px`,
  } as CSSProperties;

  return (
    <section
      className={`gallery ${g.isDragging ? "is-dragging" : ""}`}
      ref={g.stageRef}
      style={style}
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
              active={i === g.current}
              onOpen={handleOpen}
              onHover={hoverOn}
            />
          ))}
        </div>
      )}
      <p className="sr-only" aria-live="polite">
        {active ? `${active.title}, ${active.category}` : ""}
      </p>
    </section>
  );
}
