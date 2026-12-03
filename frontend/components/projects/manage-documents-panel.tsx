"use client";

import * as React from "react";
import { FileText, Loader2, RefreshCw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ProjectDocumentUpload } from "@/components/documents/project-document-upload";
import { DocumentStatusBadge } from "@/components/documents/document-status";
import { documentsApi } from "@/lib/api/documents";
import { getApiErrorMessage } from "@/lib/api/client";
import type { Document } from "@/types/document";

type ManageDocumentsPanelProps = {
  project: { id: string; name: string };
};

const POLL_INTERVAL_MS = 3000;
const TERMINAL_STATUSES = new Set(["processed", "failed"]);

function formatBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes < 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString();
}

function getFileTypeLabel(doc: Document) {
  const name = doc.original_filename || doc.filename || "";
  const ext = name.includes(".") ? name.split(".").pop()?.toUpperCase() : "";
  return ext || doc.content_type || "File";
}

export function ManageDocumentsPanel({ project }: ManageDocumentsPanelProps) {
  const [documents, setDocuments] = React.useState<Document[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isRefreshing, setIsRefreshing] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = React.useState<Document | null>(null);
  const [isDeleting, setIsDeleting] = React.useState(false);

  const pollTimerRef = React.useRef<ReturnType<typeof setInterval> | null>(null);
  const inFlightRef = React.useRef(false);
  const mountedRef = React.useRef(true);

  const clearPoll = React.useCallback(() => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  const fetchDocuments = React.useCallback(
    async (mode: "initial" | "refresh" | "poll" = "refresh") => {
      if (inFlightRef.current) return;
      inFlightRef.current = true;
      if (mode === "initial") setIsLoading(true);
      if (mode === "refresh") setIsRefreshing(true);

      try {
        const response = await documentsApi.list({ projectId: project.id, limit: 100 });
        if (!mountedRef.current) return;
        setDocuments(response.documents);
        setError(null);

        const hasPending = response.documents.some((doc) => !TERMINAL_STATUSES.has(doc.status));
        if (hasPending) {
          if (!pollTimerRef.current) {
            pollTimerRef.current = setInterval(() => {
              void fetchDocuments("poll");
            }, POLL_INTERVAL_MS);
          }
        } else {
          clearPoll();
        }
      } catch (err) {
        if (!mountedRef.current) return;
        setError(getApiErrorMessage(err, "Failed to load documents."));
      } finally {
        inFlightRef.current = false;
        if (!mountedRef.current) return;
        if (mode === "initial") setIsLoading(false);
        if (mode === "refresh") setIsRefreshing(false);
      }
    },
    [clearPoll, project.id],
  );

  React.useEffect(() => {
    mountedRef.current = true;
    void fetchDocuments("initial");
    return () => {
      mountedRef.current = false;
      clearPoll();
    };
  }, [clearPoll, fetchDocuments]);

  async function handleConfirmDelete() {
    if (!pendingDelete) return;
    setIsDeleting(true);
    try {
      await documentsApi.delete(pendingDelete.id);
      if (!mountedRef.current) return;
      setDocuments((prev) => prev.filter((doc) => doc.id !== pendingDelete.id));
      setPendingDelete(null);
    } catch (err) {
      if (!mountedRef.current) return;
      setError(getApiErrorMessage(err, "Failed to delete document."));
    } finally {
      if (mountedRef.current) setIsDeleting(false);
    }
  }

  function handleDocumentUploaded(doc: Document) {
    setDocuments((prev) => {
      const without = prev.filter((item) => item.id !== doc.id);
      return [doc, ...without];
    });
    if (!TERMINAL_STATUSES.has(doc.status) && !pollTimerRef.current) {
      pollTimerRef.current = setInterval(() => {
        void fetchDocuments("poll");
      }, POLL_INTERVAL_MS);
    }
  }

  return (
    <div className="space-y-4">
      <ProjectDocumentUpload
        projectId={project.id}
        onDocumentUploaded={handleDocumentUploaded}
        onUploadBatchSettled={() => void fetchDocuments("refresh")}
      />

      <Card className="border-border/60 bg-card/45 backdrop-blur-sm">
        <CardHeader>
          <div className="flex items-center justify-between gap-3">
            <div>
              <CardTitle className="text-lg">Project documents</CardTitle>
              <CardDescription>Files uploaded to {project.name}</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">{documents.length} documents</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void fetchDocuments("refresh")}
                disabled={isLoading || isRefreshing}
                className="gap-1.5 border-border/70 bg-background/40"
              >
                <RefreshCw className={isRefreshing ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"} />
                Refresh
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {error ? (
            <div className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </div>
          ) : null}

          {isLoading ? (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-border/70 bg-background/30 px-4 py-8 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading documents...
            </div>
          ) : documents.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border/70 bg-background/30 px-4 py-8 text-center text-sm text-muted-foreground">
              No documents in this project yet.
            </div>
          ) : (
            <div className="space-y-2">
              {documents.map((doc) => (
                <div
                  key={doc.id}
                  className="flex flex-col gap-3 rounded-xl border border-border/60 bg-background/35 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-card/50 text-[#f6ca83] light:text-[#8a6524]">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">{doc.original_filename}</p>
                      <p className="text-xs text-muted-foreground">
                        {getFileTypeLabel(doc)} · {formatBytes(doc.file_size)} · {doc.total_chunks} chunks · Uploaded{" "}
                        {formatDate(doc.uploaded_at)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 sm:shrink-0">
                    <DocumentStatusBadge status={doc.status} />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setPendingDelete(doc)}
                      className="gap-1.5 border-destructive/30 bg-background/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={!!pendingDelete}
        onOpenChange={(open) => {
          if (!open && !isDeleting) setPendingDelete(null);
        }}
      >
        <DialogContent className="border-border/70 bg-card/95 backdrop-blur-xl">
          <DialogHeader>
            <DialogTitle>Delete document</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete{" "}
              <span className="font-medium text-foreground">{pendingDelete?.original_filename}</span>? This will remove it
              from <span className="font-medium text-foreground">{project.name}</span> and delete its indexed data.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setPendingDelete(null)}
              disabled={isDeleting}
              className="border-border/70 bg-background/40"
            >
              Cancel
            </Button>
            <Button type="button" variant="destructive" onClick={() => void handleConfirmDelete()} disabled={isDeleting}>
              {isDeleting ? "Deleting..." : "Delete document"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
