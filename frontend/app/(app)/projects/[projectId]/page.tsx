"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { Copy, Cpu, KeyRound } from "lucide-react";
import { BlurFadeSection } from "@/components/motion/blur-fade-section";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useProject } from "@/hooks/use-projects";
import { ProjectUsageCard } from "@/components/projects/project-usage-card";

function ProjectDetailSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-8 w-72" />
        <Skeleton className="h-4 w-full max-w-2xl" />
      </div>
      <Skeleton className="h-52 rounded-xl" />
    </div>
  );
}

export default function ProjectDetailPage() {
  const params = useParams<{ projectId: string }>();
  const projectId = typeof params?.projectId === "string" ? params.projectId : "";
  const { project, isLoading, error } = useProject(projectId);
  const [copied, setCopied] = React.useState(false);

  async function handleCopyKey() {
    if (!project?.publishable_key) return;
    try {
      await navigator.clipboard.writeText(project.publishable_key);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      setCopied(false);
    }
  }

  if (isLoading) {
    return <ProjectDetailSkeleton />;
  }

  if (error || !project) {
    return (
      <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
        {error || "Project not found."}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <BlurFadeSection index={0}>
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="border-border/60 bg-card/45 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <KeyRound className="h-4 w-4 text-[#f6ca83] light:text-[#8a6524]" />
                Publishable key
              </CardTitle>
              <CardDescription>
                Use this key for SDK or client-side project identification. Rotate it from Project settings if it is exposed.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="flex min-w-0 flex-1 items-center rounded-md border border-input bg-background/50 px-3 py-2 font-mono text-xs text-foreground sm:text-sm">
                  <span className="truncate">{project.publishable_key}</span>
                </div>
                <Button type="button" variant="outline" onClick={handleCopyKey} className="gap-2 border-border/70 bg-background/40">
                  <Copy className="h-4 w-4" />
                  {copied ? "Copied" : "Copy key"}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/60 bg-card/45 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Cpu className="h-4 w-4 text-[#f6ca83] light:text-[#8a6524]" />
                Model configuration
              </CardTitle>
              <CardDescription>Models configured for this project.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex justify-between gap-4 border-b border-border/60 py-2">
                <span className="text-muted-foreground">Chat provider</span>
                <span className="font-medium text-foreground">{project.llm_provider}</span>
              </div>
              <div className="flex justify-between gap-4 border-b border-border/60 py-2">
                <span className="text-muted-foreground">Chat model</span>
                <span className="font-medium text-foreground">{project.llm_model}</span>
              </div>
              <div className="flex justify-between gap-4 py-2">
                <span className="text-muted-foreground">Embedding model</span>
                <span className="max-w-[60%] truncate font-mono text-xs text-foreground">{project.embedding_model}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </BlurFadeSection>

      <BlurFadeSection index={1}>
        <ProjectUsageCard projectId={project.id} />
      </BlurFadeSection>
    </div>
  );
}
