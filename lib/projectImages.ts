import type { Project, ProjectImage } from "@/types/project";

/**
 * A project's photographs as objects, whatever form they were written in.
 * Falls back to the thumbnail when a project has no images.
 */
export function projectImages(project: Project): ProjectImage[] {
  const list = (project.images ?? [])
    .map((img) => (typeof img === "string" ? { src: img } : img))
    .filter((img) => !!img.src || !!img.id);
  return list.length ? list : [{ src: project.thumbnail }];
}
