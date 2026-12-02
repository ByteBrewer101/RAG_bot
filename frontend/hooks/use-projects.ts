"use client";

import * as React from "react";
import { ApiError, getApiErrorMessage } from "@/lib/api/client";
import { projectsApi } from "@/lib/api/projects";
import {
  getProjectRegistry,
  removeProjectFromRegistry,
  setProjectRegistry,
  upsertProjectInRegistry,
  type ProjectRegistryEntry,
} from "@/lib/projects/registry";
import { useAuth } from "@/components/providers/auth-provider";
import type { CreateProjectRequest, Project } from "@/types/project";

export function useProjectsRegistry() {
  const { session } = useAuth();
  const tenantId = session?.tenant.id ?? "";
  const [projects, setProjects] = React.useState<ProjectRegistryEntry[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const refresh = React.useCallback(async () => {
    await Promise.resolve();
    if (!tenantId) {
      setProjects([]);
      setIsLoading(false);
      setError(null);
      return;
    }

    const entries = getProjectRegistry(tenantId);
    setProjects(entries);
    setIsLoading(false);
    setError(null);

    if (entries.length === 0) {
      return;
    }

    const results = await Promise.allSettled(entries.map((entry) => projectsApi.getById(entry.id)));
    const nextEntries: ProjectRegistryEntry[] = [];
    let hadUnexpectedError = false;

    results.forEach((result, index) => {
      const entry = entries[index];
      if (result.status === "fulfilled") {
        nextEntries.push({
          id: result.value.id,
          name: result.value.name,
          description: result.value.description,
          is_active: result.value.is_active,
          created_at: result.value.created_at,
          updated_at: result.value.updated_at,
        });
        return;
      }

      if (result.reason instanceof ApiError && result.reason.status === 404) {
        removeProjectFromRegistry(tenantId, entry.id);
        return;
      }

      hadUnexpectedError = true;
      nextEntries.push(entry);
    });

    const deduped = Array.from(new Map(nextEntries.map((entry) => [entry.id, entry])).values()).sort(
      (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime(),
    );
    setProjectRegistry(tenantId, deduped);
    setProjects(deduped);
    if (hadUnexpectedError) {
      setError("Some projects could not be refreshed. Showing the latest available data.");
    }
  }, [tenantId]);

  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- refresh is async; initial load triggers async state updates
    void refresh();
  }, [refresh]);

  const createProject = React.useCallback(
    async (payload: CreateProjectRequest) => {
      if (!tenantId) throw new Error("No active tenant session.");
      const project = await projectsApi.create(payload);
      const next = upsertProjectInRegistry(tenantId, project);
      setProjects(next);
      return project;
    },
    [tenantId],
  );

  return { projects, isLoading, error, refresh, createProject, tenantId };
}

export function useProject(projectId: string) {
  const { session } = useAuth();
  const tenantId = session?.tenant.id ?? "";
  const [project, setProject] = React.useState<Project | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const refresh = React.useCallback(async () => {
    await Promise.resolve();
    if (!projectId) {
      setProject(null);
      setIsLoading(false);
      setError("Project ID is missing.");
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const data = await projectsApi.getById(projectId);
      setProject(data);
      if (tenantId) upsertProjectInRegistry(tenantId, data);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404 && tenantId) {
        removeProjectFromRegistry(tenantId, projectId);
      }
      setProject(null);
      setError(getApiErrorMessage(err, "Failed to load project."));
    } finally {
      setIsLoading(false);
    }
  }, [projectId, tenantId]);

  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- refresh is async; initial load triggers async state updates
    void refresh();
  }, [refresh]);

  return { project, isLoading, error, refresh, setProject };
}
