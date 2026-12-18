"use client";

import * as React from "react";
import { ArrowUpRight, FolderKanban, Pause, Play, Trash2 } from "lucide-react";
import { Link } from "@/components/ui/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { ProjectRegistryEntry } from "@/lib/projects/registry";

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown date";
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

type ProjectCardProps = {
  project: ProjectRegistryEntry;
  onToggleActive?: (project: ProjectRegistryEntry) => Promise<void> | void;
  onDelete?: (project: ProjectRegistryEntry) => Promise<void> | void;
};

export function ProjectCard({ project, onToggleActive, onDelete }: ProjectCardProps) {
  const [busyAction, setBusyAction] = React.useState<"toggle" | "delete" | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = React.useState(false);
  const isInactive = !project.is_active;

  async function handleToggle() {
    if (!onToggleActive || busyAction) return;
    setBusyAction("toggle");
    try {
      await onToggleActive(project);
    } finally {
      setBusyAction(null);
    }
  }

  async function handleDelete() {
    if (!onDelete || busyAction) return;
    setBusyAction("delete");
    try {
      await onDelete(project);
      setConfirmDeleteOpen(false);
    } finally {
      setBusyAction(null);
    }
  }

  const isBusy = busyAction !== null;

  return (
    <>
      <Card
        className={cn(
          "group h-full border-border/60 bg-card/45 backdrop-blur-sm transition-colors hover:border-[#d0d38f]/30 hover:bg-card/65",
          isInactive && "border-border/40 bg-muted/20 text-muted-foreground",
        )}
      >
        <CardHeader className="space-y-3 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div
              className={cn(
                "flex h-10 w-10 items-center justify-center rounded-xl border border-border/60 bg-background/50 text-[#f6ca83] light:text-[#8a6524]",
                isInactive && "border-border/40 bg-muted/30 text-muted-foreground/70",
              )}
            >
              <FolderKanban className="h-4 w-4" />
            </div>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={handleToggle}
                disabled={isBusy || !onToggleActive}
                className="h-8 w-8 rounded-md text-muted-foreground hover:text-foreground"
                aria-label={project.is_active ? `Pause ${project.name}` : `Resume ${project.name}`}
                title={project.is_active ? "Pause project" : "Resume project"}
              >
                {project.is_active ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setConfirmDeleteOpen(true)}
                disabled={isBusy || !onDelete}
                className="h-8 w-8 rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                aria-label={`Delete ${project.name}`}
                title="Delete project"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <div>
            <CardTitle className={cn("text-lg leading-snug", isInactive && "text-muted-foreground")}>
              {project.name}
            </CardTitle>
            <p className={cn("mt-2 line-clamp-2 text-sm text-muted-foreground", isInactive && "text-muted-foreground/70")}>
              {project.description?.trim() || "No description provided."}
            </p>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 pt-0">
          <p className="text-xs text-muted-foreground">Created {formatDate(project.created_at)}</p>
          <div className="flex items-center justify-between gap-3 border-t border-border/60 pt-4 text-sm">
            <div className="text-muted-foreground">
              Updated <span className={cn("font-medium text-foreground", isInactive && "text-muted-foreground")}>{formatDate(project.updated_at)}</span>
            </div>
            <Link
              href={`/projects/${project.id}`}
              className={cn(
                "inline-flex items-center gap-1 text-[#d0d38f] hover:text-[#f6ca83] light:text-[#6f7a3e] light:hover:text-[#8a6524]",
                isInactive && "text-muted-foreground hover:text-foreground",
              )}
            >
              Open <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </CardContent>
      </Card>

      <Dialog open={confirmDeleteOpen} onOpenChange={(open) => { if (!isBusy) setConfirmDeleteOpen(open); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete project</DialogTitle>
            <DialogDescription>
              Delete <span className="font-medium text-foreground">{project.name}</span>? This permanently removes the project and its data.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmDeleteOpen(false)}
              disabled={isBusy}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleDelete}
              disabled={isBusy}
            >
              {busyAction === "delete" ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
