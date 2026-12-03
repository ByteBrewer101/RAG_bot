"use client";

import { Plus } from "lucide-react";
import { CreateProjectDialog } from "@/components/projects/project-form-demo";
import { ProjectGrid } from "@/components/projects/project-grid";
import { ProjectStatsCharts } from "@/components/projects/project-stats-charts";
import { BlurFadeSection } from "@/components/motion/blur-fade-section";
import { useProjectsRegistry } from "@/hooks/use-projects";

export function ProjectsWorkspace() {
  const { projects, isLoading, error, refresh } = useProjectsRegistry();

  return (
    <div className="space-y-6">
      <BlurFadeSection index={0}>
        {error ? (
          <div className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error}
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
                  className="group flex w-full items-center gap-3 rounded-xl border border-[#d0d38f]/20 bg-card/45 px-4 py-3.5 text-left backdrop-blur-sm transition-colors hover:border-[#d0d38f]/40 hover:bg-card/65"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#d0d38f]/25 bg-[#d0d38f]/10 text-[#d0d38f] transition-colors group-hover:bg-[#d0d38f]/15 light:text-[#6f7a3e]">
                    <Plus className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">New project</p>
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
