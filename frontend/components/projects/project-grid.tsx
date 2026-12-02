import { FolderKanban } from "lucide-react";
import { ProjectCard } from "@/components/projects/project-card";
import { CreateProjectDialog } from "@/components/projects/project-form-demo";
import { EmptyState } from "@/components/dashboard/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { ProjectRegistryEntry } from "@/lib/projects/registry";
import type { Project } from "@/types/project";

type ProjectGridProps = {
  projects: ProjectRegistryEntry[];
  className?: string;
  isLoading?: boolean;
  onProjectCreated?: (project: Project) => void;
};

export function ProjectGrid({ projects, className, isLoading, onProjectCreated }: ProjectGridProps) {
  if (isLoading) {
    return (
      <section className={cn("grid gap-4 md:grid-cols-2 xl:grid-cols-3", className)}>
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-xl border border-border/60 bg-card/45 p-5">
            <div className="flex items-start justify-between gap-3">
              <Skeleton className="h-10 w-10 rounded-xl" />
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
            <Skeleton className="mt-4 h-5 w-2/3" />
            <Skeleton className="mt-2 h-4 w-full" />
            <Skeleton className="mt-1 h-4 w-4/5" />
            <div className="mt-4 border-t border-border/60 pt-4">
              <Skeleton className="h-4 w-1/2" />
            </div>
          </div>
        ))}
      </section>
    );
  }

  if (projects.length === 0) {
    return (
      <EmptyState
        icon={FolderKanban}
        title="No projects yet"
        description="Create your first project to get a publishable key and start organizing your RAG workspace."
        action={<CreateProjectDialog onCreated={onProjectCreated} />}
      />
    );
  }

  return (
    <section className={cn("grid gap-4 md:grid-cols-2 xl:grid-cols-3", className)}>
      {projects.map((project) => (
        <ProjectCard key={project.id} project={project} />
      ))}
    </section>
  );
}
