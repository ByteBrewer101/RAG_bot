"use client";

import { useParams } from "next/navigation";
import { ProjectSettingsPanel } from "@/components/projects/project-settings-panel";
import { BlurFadeSection } from "@/components/motion/blur-fade-section";
import { Skeleton } from "@/components/ui/skeleton";
import { useProject } from "@/hooks/use-projects";

export default function ProjectSettingsPage() {
  const params = useParams<{ projectId: string }>();
  const projectId = typeof params?.projectId === "string" ? params.projectId : "";
  const { project, isLoading, error, setProject } = useProject(projectId);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="space-y-3">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <Skeleton className="h-48 rounded-xl" />
        <Skeleton className="h-40 rounded-xl" />
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
        {error || "Project not found."}
      </div>
    );
  }

  return (
    <BlurFadeSection index={0}>
      <ProjectSettingsPanel project={project} onProjectUpdated={setProject} />
    </BlurFadeSection>
  );
}
