import { useEffect, useState } from "react";
import type { Project } from "../types/project";
import { projectService } from "../services/projectService";

/** Loads every visible project through the project service. */
export function useProjects() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let alive = true;
    projectService
      .getAllProjects()
      .then((list) => alive && setProjects(list))
      .catch((e: unknown) => alive && setError(e instanceof Error ? e : new Error(String(e))))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  return { projects, loading, error };
}
