/**
 * The single shape every part of the site uses for a project.
 *
 * Today these come from `data/projects.ts`. Later they can come from a
 * database (e.g. a Supabase `projects` table) — keep column names matching
 * these fields and no component needs to change.
 */
export type ProjectType = "video" | "photography";

/** A photograph with optional details. A plain path string works too. */
export interface ProjectImage {
  src: string;
  /** A Cloudinary public id (photography rooms): used instead of `src`. */
  id?: string;
  /** Shown on the exhibition label (otherwise "Project Title, 02"). */
  title?: string;
  /** A short line under the title. */
  caption?: string;
  /** Camera settings, e.g. "35mm · f/2 · 1/250s · ISO 400". */
  exposure?: string;
}

export interface Project {
  /** Unique, URL-safe id. Also the name of the project's media folder. */
  id: string;
  title: string;
  /** Shown in small caps, e.g. "WEDDING FILM". */
  category: string;
  /** One of the ids in `data/categories.ts`, e.g. "portraits". Home's category index links to it. */
  categoryId: string;
  type: ProjectType;

  /** Lightweight preview image used in the gallery (WebP / JPG / PNG). */
  thumbnail: string;

  /** Video projects: the full MP4, loaded only when PLAY is pressed. */
  video?: string;
  /** Video projects: a short, silent loop played on hover on the home Salon Wall. */
  preview?: string;
  /** Photography projects: the photographs, in order — paths or ProjectImage objects. */
  images?: (string | ProjectImage)[];

  client?: string;
  director?: string;
  year?: string;
  /** Place, shown on exhibition labels and room walls. */
  location?: string;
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

/** Page-level settings for the Videos and Photography exhibitions. */
export interface ExhibitionSettings {
  /**
   * Full-bleed photo behind the entrance wall (a path in `public/` or a URL).
   * Leave it out to use the exhibition's first photograph.
   */
  entranceImage?: string;
}
