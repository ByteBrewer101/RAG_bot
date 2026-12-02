"use client";

import { useParams } from "next/navigation";
import { ProjectPreviewChat } from "@/components/projects/project-preview-chat";
import { Skeleton } from "@/components/ui/skeleton";
import { useProject } from "@/hooks/use-projects";

export default function ProjectPreviewPage() {
  const params = useParams<{ projectId: string }>();
  const projectId = typeof params?.projectId === "string" ? params.projectId : "";
  const { project, isLoading, error } = useProject(projectId);

  if (isLoading) {
    return <Skeleton className="h-[calc(100dvh-10rem)] min-h-[560px] w-full rounded-xl lg:h-[calc(100dvh-8rem)]" />;
  }

  if (error || !project) {
    return (
      <div className="flex h-[calc(100dvh-10rem)] min-h-[320px] items-center rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive lg:h-[calc(100dvh-8rem)]">
        {error || "Project not found."}
      </div>
    );
  }

  return <ProjectPreviewChat projectName={project.name} />;
}
