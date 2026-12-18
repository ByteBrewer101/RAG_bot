import type { Project } from "@/types/project";

const STORAGE_PREFIX = "convox.project-registry";

function isBrowser() {
  return typeof window !== "undefined";
}

function storageKey(tenantId: string) {
  return `${STORAGE_PREFIX}:${tenantId}`;
}

export type ProjectRegistryEntry = {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

function toEntry(project: Project): ProjectRegistryEntry {
  return {
    id: project.id,
    name: project.name,
    description: project.description,
    is_active: project.is_active,
    created_at: project.created_at,
    updated_at: project.updated_at,
  };
}

export function sortProjects(entries: ProjectRegistryEntry[]): ProjectRegistryEntry[] {
  return [...entries].sort((a, b) => {
    if (a.is_active !== b.is_active) return a.is_active ? -1 : 1;
    return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
  });
}

export function getProjectRegistry(tenantId: string): ProjectRegistryEntry[] {
  if (!isBrowser() || !tenantId) return [];
  try {
    const raw = window.localStorage.getItem(storageKey(tenantId));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const entries = parsed.filter(
      (item): item is ProjectRegistryEntry =>
        !!item &&
        typeof item === "object" &&
        typeof (item as ProjectRegistryEntry).id === "string" &&
        typeof (item as ProjectRegistryEntry).name === "string",
    );
    return sortProjects(entries);
  } catch {
    return [];
  }
}

export function setProjectRegistry(tenantId: string, entries: ProjectRegistryEntry[]): void {
  if (!isBrowser() || !tenantId) return;
  window.localStorage.setItem(storageKey(tenantId), JSON.stringify(entries));
}

export function upsertProjectInRegistry(tenantId: string, project: Project): ProjectRegistryEntry[] {
  const entries = getProjectRegistry(tenantId);
  const nextEntry = toEntry(project);
  const idx = entries.findIndex((entry) => entry.id === project.id);
  const next = idx >= 0 ? entries.map((entry) => (entry.id === project.id ? nextEntry : entry)) : [nextEntry, ...entries];
  const sorted = sortProjects(next);
  setProjectRegistry(tenantId, sorted);
  return sorted;
}

export function removeProjectFromRegistry(tenantId: string, projectId: string): ProjectRegistryEntry[] {
  const next = getProjectRegistry(tenantId).filter((entry) => entry.id !== projectId);
  setProjectRegistry(tenantId, next);
  return next;
}
