/**
 * The single shape every part of the site uses for a project.
 *
 * Today these come from `src/data/projects.ts`. Later they can come from a
 * database (e.g. a Supabase `projects` table) — keep column names matching
 * these fields and no component needs to change.
 */
export type ProjectType = "video" | "photography";

export interface Project {
  /** Unique, URL-safe id. Also the name of the project's media folder. */
  id: string;
  title: string;
  /** Shown in small caps, e.g. "WEDDING FILM". */
  category: string;
  type: ProjectType;

  /** Lightweight preview image used in the gallery (WebP / JPG / PNG). */
  thumbnail: string;

  /** Video projects: the full MP4, loaded only when PLAY is pressed. */
  video?: string;
  /** Photography projects: the photographs shown in the viewer, in order. */
  images?: string[];

  client?: string;
  director?: string;
  year?: string;
  description?: string;

  /** Lower numbers appear first. */
  order: number;
  /** Featured projects are returned by `getFeaturedProjects()`. */
  featured?: boolean;
  /** Hidden projects are never shown on the site. */
  hidden?: boolean;

  /** Optional placeholder colour used while media is missing, e.g. "#6F8A5F". */
  placeholderColor?: string;
}
