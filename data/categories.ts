import type { Project } from "@/types/project";
import { projects as localProjects } from "@/data/projects";

/**
 * ─────────────────────────────────────────────────────────────────────────
 *  THE CATEGORIES SHOWN IN HOME'S "GO STRAIGHT TO A ROOM" INDEX.
 *
 *  Every project in `data/projects.ts` names one of these ids in its
 *  `categoryId`. The index lists only categories that have work, in the
 *  order below, and links to /photography#<id> or /videos#<id>.
 * ─────────────────────────────────────────────────────────────────────────
 */
export type Category = { id: string; label: string; type: 'photography' | 'video' };

export const categories: Category[] = [
  // Photography (stills), in this order
  { id: 'pre-wedding',   label: 'Pre-wedding',    type: 'photography' },
  { id: 'wildlife',      label: 'Wildlife',       type: 'photography' },
  { id: 'portraits',     label: 'Portraits',      type: 'photography' },
  { id: 'travel',        label: 'Travel',         type: 'photography' },
  { id: 'fashion',       label: 'Fashion',        type: 'photography' },
  { id: 'street',        label: 'Street',         type: 'photography' },
  { id: 'landscape',     label: 'Landscape',      type: 'photography' },
  { id: 'architecture',  label: 'Architecture',   type: 'photography' },
  { id: 'motorsport',    label: 'Motorsport',     type: 'photography' },
  { id: 'product',       label: 'Product',        type: 'photography' },
  { id: 'event-stills',  label: 'Events',         type: 'photography' },
  // Videos (films), in this order
  { id: 'wedding-film',  label: 'Wedding Films',  type: 'video' },
  { id: 'cinematography',label: 'Cinematography', type: 'video' },
  { id: 'documentary',   label: 'Documentary',    type: 'video' },
  { id: 'event-films',   label: 'Event Films',    type: 'video' },
  { id: 'commercial',    label: 'Commercial',     type: 'video' },
];

/**
 * The categories of `type` that have at least one visible project, in the
 * order above. Pass the projects the page already has (from projectService);
 * without them it reads the local data file.
 */
export function categoriesWithWork(
  type: Category["type"],
  projects: Project[] = localProjects.filter((p) => !p.hidden),
): Category[] {
  const used = new Set(projects.filter((p) => p.type === type).map((p) => p.categoryId));
  return categories.filter((c) => c.type === type && used.has(c.id));
}

/** The category with this id and type, if there is one. */
export function findCategory(id: string, type: Category["type"]): Category | undefined {
  return categories.find((c) => c.id === id && c.type === type);
}
