import type { Project, ProjectType } from "@/types/project";
import { projects as localProjects } from "@/data/projects";
import { withAvailableMedia } from "./availableMedia";

/**
 * The only way UI code gets project data.
 *
 * Components depend on this interface, never on `data/projects.ts` directly.
 * To move to a database-backed admin dashboard later, write another object
 * that implements `ProjectService` (e.g. `supabaseProjectService`) and change
 * the single `projectService` export at the bottom of this file.
 */
export interface ProjectService {
  getAllProjects(): Promise<Project[]>;
  getProjectById(id: string): Promise<Project | undefined>;
  getFeaturedProjects(): Promise<Project[]>;
  getProjectsByType(type: ProjectType): Promise<Project[]>;
}

/**
 * Visible projects, ordered by `order` (ties keep their file order), with
 * media that isn't uploaded yet left out so placeholders show instead.
 */
function visibleSorted(list: Project[]): Project[] {
  return list
    .filter((p) => !p.hidden)
    .map((p, i) => ({ p, i }))
    .sort((a, b) => a.p.order - b.p.order || a.i - b.i)
    .map(({ p }) => withAvailableMedia(p));
}

/** Current implementation: reads the local `projects.ts` file. */
export const localProjectService: ProjectService = {
  async getAllProjects() {
    return visibleSorted(localProjects);
  },
  async getProjectById(id) {
    return visibleSorted(localProjects).find((p) => p.id === id);
  },
  async getFeaturedProjects() {
    return visibleSorted(localProjects).filter((p) => p.featured);
  },
  async getProjectsByType(type) {
    return visibleSorted(localProjects).filter((p) => p.type === type);
  },
};

/**
 * FUTURE: swap this for a remote implementation, for example
 *
 *   export const projectService: ProjectService = supabaseProjectService;
 *
 * where `supabaseProjectService.getAllProjects()` runs
 *   supabase.from("projects").select("*").eq("hidden", false).order("order")
 * and media URLs point at Supabase Storage or Cloudinary.
 */
export const projectService: ProjectService = localProjectService;
