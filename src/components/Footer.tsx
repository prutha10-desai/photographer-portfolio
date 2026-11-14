import type { Project } from "../types/project";

/** Bottom-centre caption: title + category of the active (or hovered) project. */
export function Footer({ project }: { project: Project | null }) {
  return (
    <footer className="caption" aria-hidden={!project}>
      {project ? (
        <div className="caption__inner" key={project.id}>
          <p className="caption__title">{project.title}</p>
          <p className="caption__category">{project.category}</p>
        </div>
      ) : (
        <div className="caption__inner">
          <p className="caption__title">Selected Works</p>
        </div>
      )}
    </footer>
  );
}
