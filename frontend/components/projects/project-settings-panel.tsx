"use client";

import * as React from "react";
import { Copy, Cpu, KeyRound, RefreshCw, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getApiErrorMessage } from "@/lib/api/client";
import { projectsApi } from "@/lib/api/projects";
import { upsertProjectInRegistry } from "@/lib/projects/registry";
import { useAuth } from "@/components/providers/auth-provider";
import type { Project } from "@/types/project";

const EMBEDDING_MODELS = [
  { value: "sentence-transformers/all-MiniLM-L6-v2", label: "all-MiniLM-L6-v2 (384d, fast)" },
  { value: "sentence-transformers/all-mpnet-base-v2", label: "all-mpnet-base-v2 (768d, quality)" },
  { value: "sentence-transformers/multi-qa-MiniLM-L6-cos-v1", label: "multi-qa-MiniLM-L6-cos-v1 (384d, QA)" },
];

type ProjectSettingsPanelProps = {
  project: Project;
  onProjectUpdated?: (project: Project) => void;
};

export function ProjectSettingsPanel({ project, onProjectUpdated }: ProjectSettingsPanelProps) {
  const { session } = useAuth();
  const [copied, setCopied] = React.useState(false);
  const [isRotating, setIsRotating] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [modelError, setModelError] = React.useState<string | null>(null);
  const [modelSaved, setModelSaved] = React.useState(false);

  const [llmProvider, setLlmProvider] = React.useState(project.llm_provider);
  const [llmModel, setLlmModel] = React.useState(project.llm_model);
  const [embeddingModel, setEmbeddingModel] = React.useState(project.embedding_model);

  React.useEffect(() => {
    setLlmProvider(project.llm_provider);
    setLlmModel(project.llm_model);
    setEmbeddingModel(project.embedding_model);
  }, [project.llm_provider, project.llm_model, project.embedding_model]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(project.publishable_key);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      setCopied(false);
    }
  }

  async function handleRegenerateKey() {
    setIsRotating(true);
    setError(null);
    try {
      const updated = await projectsApi.rotatePublishableKey(project.id);
      if (session?.tenant.id) upsertProjectInRegistry(session.tenant.id, updated);
      onProjectUpdated?.(updated);
      setCopied(false);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to rotate publishable key."));
    } finally {
      setIsRotating(false);
    }
  }

  async function handleSaveModelConfig() {
    setIsSaving(true);
    setModelError(null);
    setModelSaved(false);
    try {
      const updated = await projectsApi.update(project.id, {
        llm_provider: llmProvider.trim(),
        llm_model: llmModel.trim(),
        embedding_model: embeddingModel.trim(),
      });
      if (session?.tenant.id) upsertProjectInRegistry(session.tenant.id, updated);
      onProjectUpdated?.(updated);
      setModelSaved(true);
      setTimeout(() => setModelSaved(false), 1500);
    } catch (err) {
      setModelError(getApiErrorMessage(err, "Failed to update project model configuration."));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card className="border-border/60 bg-card/45 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Cpu className="h-4 w-4 text-[#f6ca83] light:text-[#8a6524]" />
            Model configuration
          </CardTitle>
          <CardDescription>
            Configure chat and embedding models for this project. Embedding model changes are blocked when the project has processed documents; reindex or create a new project in that case.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-foreground">Chat provider</span>
              <Input value={llmProvider} onChange={(e) => setLlmProvider(e.target.value)} className="bg-background/50" placeholder="openai" />
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-foreground">Chat model</span>
              <Input value={llmModel} onChange={(e) => setLlmModel(e.target.value)} className="bg-background/50" placeholder="gpt-4o-mini" />
            </label>
          </div>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-foreground">Embedding model</span>
            <Select value={embeddingModel} onValueChange={setEmbeddingModel}>
              <SelectTrigger className="bg-background/50">
                <SelectValue placeholder="Select an embedding model" />
              </SelectTrigger>
              <SelectContent>
                {EMBEDDING_MODELS.map((m) => (
                  <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                ))}
                {!EMBEDDING_MODELS.some((m) => m.value === embeddingModel) && embeddingModel ? (
                  <SelectItem value={embeddingModel}>{embeddingModel} (current)</SelectItem>
                ) : null}
              </SelectContent>
            </Select>
          </label>
          {modelError ? (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">{modelError}</div>
          ) : null}
          <div className="flex justify-end">
            <Button type="button" onClick={handleSaveModelConfig} disabled={isSaving} className="gap-2 rounded-xl bg-[image:var(--gradient-primary)] text-[color:var(--primary-foreground)] hover:bg-[image:var(--gradient-primary-hover)]">
              <Save className="h-4 w-4" />
              {isSaving ? "Saving..." : modelSaved ? "Saved" : "Save model config"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/60 bg-card/45 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <KeyRound className="h-4 w-4 text-[#f6ca83] light:text-[#8a6524]" />
            Publishable key
          </CardTitle>
          <CardDescription>
            Use this key for SDK or client-side project identification. Rotate it if the key may be exposed. Rotating invalidates the current key.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              readOnly
              value={project.publishable_key}
              className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 font-mono text-xs text-foreground sm:text-sm"
            />
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={handleCopy} className="gap-2 border-border/70 bg-background/40">
                <Copy className="h-4 w-4" />
                {copied ? "Copied" : "Copy"}
              </Button>
              <Button type="button" variant="outline" onClick={handleRegenerateKey} className="gap-2 border-border/70 bg-background/40" disabled={isRotating}>
                <RefreshCw className="h-4 w-4" />
                {isRotating ? "Rotating..." : "Rotate key"}
              </Button>
            </div>
          </div>
          {error ? (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card className="border-border/60 bg-card/45 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="text-lg">Project details</CardTitle>
          <CardDescription>Project identity, model configuration, and status.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="flex justify-between gap-4 border-b border-border/60 py-2">
            <span className="text-muted-foreground">Project ID</span>
            <span className="max-w-[60%] truncate font-mono text-xs text-foreground">{project.id}</span>
          </div>
          <div className="flex justify-between gap-4 border-b border-border/60 py-2">
            <span className="text-muted-foreground">Chat model</span>
            <span className="max-w-[60%] truncate text-foreground">{project.llm_provider} / {project.llm_model}</span>
          </div>
          <div className="flex justify-between gap-4 border-b border-border/60 py-2">
            <span className="text-muted-foreground">Embedding model</span>
            <span className="max-w-[60%] truncate font-mono text-xs text-foreground">{project.embedding_model}</span>
          </div>
          <div className="flex justify-between gap-4 py-2">
            <span className="text-muted-foreground">Status</span>
            <span className="font-medium text-foreground">{project.is_active ? "Active" : "Inactive"}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
