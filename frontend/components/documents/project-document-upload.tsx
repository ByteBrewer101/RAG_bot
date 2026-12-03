"use client";

import * as React from "react";
import { AlertCircle, CheckCircle2, FileUp, Loader2, UploadCloud, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getApiErrorMessage } from "@/lib/api/client";
import { documentsApi } from "@/lib/api/documents";
import type { Document } from "@/types/document";

type UploadItemStatus = "queued" | "uploading" | "success" | "error";

type UploadItem = {
  id: string;
  file: File;
  status: UploadItemStatus;
  error?: string;
  document?: Document;
};

type ProjectDocumentUploadProps = {
  projectId: string;
  disabled?: boolean;
  onDocumentUploaded?: (document: Document) => void;
  onUploadBatchSettled?: () => void;
};

const CONCURRENCY_LIMIT = 2;

function createUploadId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ProjectDocumentUpload({
  projectId,
  disabled = false,
  onDocumentUploaded,
  onUploadBatchSettled,
}: ProjectDocumentUploadProps) {
  const [items, setItems] = React.useState<UploadItem[]>([]);
  const [isDragging, setIsDragging] = React.useState(false);
  const [isUploading, setIsUploading] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement | null>(null);

  const hasQueued = items.some((item) => item.status === "queued");

  function addFiles(files: FileList | File[]) {
    const nextFiles = Array.from(files);
    if (nextFiles.length === 0) return;
    setItems((prev) => [
      ...prev,
      ...nextFiles.map((file) => ({
        id: createUploadId(),
        file,
        status: "queued" as const,
      })),
    ]);
  }

  function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files) addFiles(e.target.files);
    e.target.value = "";
  }

  function onDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    if (disabled || isUploading) return;
    if (e.dataTransfer.files?.length) addFiles(e.dataTransfer.files);
  }

  function removeItem(id: string) {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }

  async function uploadQueue() {
    if (isUploading || disabled) return;
    const queuedItems = itemsRef.current.filter((item) => item.status === "queued");
    if (queuedItems.length === 0) return;

    setIsUploading(true);
    let cursor = 0;

    const worker = async () => {
      while (cursor < queuedItems.length) {
        const index = cursor;
        cursor += 1;
        const queued = queuedItems[index];

        setItems((prev) =>
          prev.map((item) => (item.id === queued.id ? { ...item, status: "uploading", error: undefined } : item)),
        );
        try {
          const document = await documentsApi.upload({ projectId, file: queued.file });
          setItems((prev) =>
            prev.map((item) => (item.id === queued.id ? { ...item, status: "success", document, error: undefined } : item)),
          );
          onDocumentUploaded?.(document);
        } catch (error) {
          setItems((prev) =>
            prev.map((item) =>
              item.id === queued.id
                ? { ...item, status: "error", error: getApiErrorMessage(error, "Upload failed.") }
                : item,
            ),
          );
        }
      }
    };

    try {
      const workers = Array.from({ length: Math.min(CONCURRENCY_LIMIT, queuedItems.length) }, () => worker());
      await Promise.all(workers);
    } finally {
      setIsUploading(false);
      onUploadBatchSettled?.();
    }
  }

  const itemsRef = React.useRef(items);
  itemsRef.current = items;

  const queuedCount = items.filter((item) => item.status === "queued").length;
  const uploadingCount = items.filter((item) => item.status === "uploading").length;
  const successCount = items.filter((item) => item.status === "success").length;
  const errorCount = items.filter((item) => item.status === "error").length;

  return (
    <div
      className={cn(
        "rounded-xl border border-dashed border-border/70 bg-card/30 p-5 backdrop-blur-sm sm:p-6",
        isDragging && "border-[#949d6a]/60 bg-[#949d6a]/5",
      )}
      onDragEnter={(e) => {
        e.preventDefault();
        if (!disabled && !isUploading) setIsDragging(true);
      }}
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled && !isUploading) setIsDragging(true);
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
        setIsDragging(false);
      }}
      onDrop={onDrop}
    >
      <div className="flex flex-col items-center text-center">
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-border/60 bg-background/50 text-[#f6ca83] light:text-[#8a6524]">
          {isUploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <UploadCloud className="h-5 w-5" />}
        </div>
        <p className="text-sm font-medium text-foreground">Drop files here or browse</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Upload PDF, DOCX, or TXT files. Chunking and embedding start automatically after upload.
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <input
            ref={inputRef}
            type="file"
            multiple
            className="sr-only"
            onChange={onPick}
            disabled={disabled || isUploading}
            accept=".pdf,.docx,.txt,application/pdf,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => inputRef.current?.click()}
            disabled={disabled || isUploading}
            className="gap-2 border-border/70 bg-background/40"
          >
            <FileUp className="h-4 w-4" /> Choose files
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => void uploadQueue()}
            disabled={disabled || isUploading || !hasQueued}
            className="rounded-md disabled:opacity-50"
          >
            {isUploading ? "Uploading..." : `Upload ${queuedCount > 0 ? `(${queuedCount})` : ""}`}
          </Button>
        </div>
      </div>

      {items.length > 0 ? (
        <div className="mt-5 space-y-2">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span>{items.length} file(s)</span>
            {uploadingCount > 0 ? <span>Uploading: {uploadingCount}</span> : null}
            {successCount > 0 ? <span className="text-[#d0d38f]">Uploaded: {successCount}</span> : null}
            {errorCount > 0 ? <span className="text-destructive">Failed: {errorCount}</span> : null}
          </div>

          {items.map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-3 rounded-lg border border-border/60 bg-background/35 px-3 py-2"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm text-foreground">{item.file.name}</p>
                <p className="text-xs text-muted-foreground">
                  {formatFileSize(item.file.size)}
                  {item.status === "error" && item.error ? ` · ${item.error}` : ""}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {item.status === "queued" ? <span className="text-xs text-muted-foreground">Queued</span> : null}
                {item.status === "uploading" ? <Loader2 className="h-4 w-4 animate-spin text-[#9cafb7]" /> : null}
                {item.status === "success" ? <CheckCircle2 className="h-4 w-4 text-[#949d6a]" /> : null}
                {item.status === "error" ? <AlertCircle className="h-4 w-4 text-destructive" /> : null}
                {item.status !== "uploading" ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeItem(item.id)}
                    className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
                    aria-label={`Remove ${item.file.name}`}
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
