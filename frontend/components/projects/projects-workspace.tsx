"use client";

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
        <div className="flex justify-end">
          <CreateProjectDialog onCreated={() => void refresh()} />
        </div>
      </BlurFadeSection>

      <BlurFadeSection index={1}>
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
              onProjectCreated={() => void refresh()}
              className="md:grid-cols-2 xl:grid-cols-2"
            />
          </div>

          <aside className="min-w-0 space-y-4">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-foreground">Overview</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                A summary of projects available in this workspace.
              </p>
            </div>
            <ProjectStatsCharts projects={projects} />
          </aside>
        </div>
      </BlurFadeSection>
    </div>
  );
}
