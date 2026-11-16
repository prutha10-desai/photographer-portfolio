import { useEffect, useState } from "react";
import type { Project, ProjectType } from "../types/project";
import { projectService } from "../services/projectService";

/** Loads visible projects through the project service — all of them, or one type. */
export function useProjects(type?: ProjectType) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let alive = true;
    const request = type ? projectService.getProjectsByType(type) : projectService.getAllProjects();
    request
      .then((list) => alive && setProjects(list))
      .catch((e: unknown) => alive && setError(e instanceof Error ? e : new Error(String(e))))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [type]);

  return { projects, loading, error };
}
