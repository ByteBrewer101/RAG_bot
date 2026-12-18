"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { CreateProjectDialog } from "@/components/projects/project-form-demo";
import { ProjectGrid } from "@/components/projects/project-grid";
import { ProjectStatsCharts } from "@/components/projects/project-stats-charts";
import { BlurFadeSection } from "@/components/motion/blur-fade-section";
import { useProjectsRegistry } from "@/hooks/use-projects";
import { projectsApi } from "@/lib/api/projects";
import { getApiErrorMessage } from "@/lib/api/client";
import { removeProjectFromRegistry, upsertProjectInRegistry } from "@/lib/projects/registry";

export function ProjectsWorkspace() {
  const { projects, isLoading, error, refresh, tenantId } = useProjectsRegistry();
  const [actionError, setActionError] = React.useState<string | null>(null);

  const handleToggleActive = React.useCallback(
    async (project: { id: string; is_active: boolean }) => {
      setActionError(null);
      try {
        const updated = await projectsApi.update(project.id, { is_active: !project.is_active });
        if (tenantId) upsertProjectInRegistry(tenantId, updated);
        await refresh();
      } catch (err) {
        setActionError(getApiErrorMessage(err, "Failed to update project status."));
      }
    },
    [refresh, tenantId],
  );

  const handleDelete = React.useCallback(
    async (project: { id: string }) => {
      setActionError(null);
      try {
        await projectsApi.delete(project.id);
        if (tenantId) removeProjectFromRegistry(tenantId, project.id);
        await refresh();
      } catch (err) {
        setActionError(getApiErrorMessage(err, "Failed to delete project."));
      }
    },
    [refresh, tenantId],
  );

  return (
    <div className="space-y-6">
      <BlurFadeSection index={0}>
        {error ? (
          <div className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        ) : null}
        {actionError ? (
          <div className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {actionError}
          </div>
        ) : null}
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="min-w-0 space-y-4">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-foreground">All projects</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Projects created in this workspace. Project data is loaded from the API.
              </p>
            </div>
            <ProjectGrid
              projects={projects}
              isLoading={isLoading}
              className="md:grid-cols-2 xl:grid-cols-2"
              onToggleActive={handleToggleActive}
              onDelete={handleDelete}
            />
          </div>

          <aside className="min-w-0 space-y-4 xl:sticky xl:top-0 xl:self-start">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-foreground">Overview</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                A summary of projects available in this workspace.
              </p>
            </div>
            <ProjectStatsCharts projects={projects} />
            <CreateProjectDialog
              onCreated={() => void refresh()}
              trigger={
                <button
                  type="button"
                  className="group flex w-full items-center gap-3 rounded-xl border border-[#d0d38f]/45 bg-[#d0d38f]/[0.10] px-4 py-3.5 text-left shadow-[0_0_0_1px_rgba(208,211,143,0.10),0_10px_28px_rgba(0,0,0,0.18)] backdrop-blur-sm transition-all hover:border-[#d0d38f]/70 hover:bg-[#d0d38f]/[0.16] hover:shadow-[0_0_0_1px_rgba(208,211,143,0.18),0_14px_34px_rgba(0,0,0,0.22)] light:border-[#949d6a]/35 light:bg-[#949d6a]/[0.10] light:shadow-[0_0_0_1px_rgba(148,157,106,0.10),0_8px_20px_rgba(36,48,41,0.08)] light:hover:border-[#949d6a]/55 light:hover:bg-[#949d6a]/[0.16]"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#d0d38f]/40 bg-[#d0d38f]/20 text-[#d0d38f] transition-colors group-hover:bg-[#d0d38f]/25 light:border-[#949d6a]/35 light:bg-[#949d6a]/15 light:text-[#6f7a3e]">
                    <Plus className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground">New project</p>
                    <p className="text-xs text-muted-foreground">Create a project in this workspace</p>
                  </div>
                </button>
              }
            />
          </aside>
        </div>
      </BlurFadeSection>
    </div>
  );
}
