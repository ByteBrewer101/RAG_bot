"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Copy, Cpu, KeyRound, Pause, Play, RefreshCw, Save, Trash2 } from "lucide-react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getApiErrorMessage } from "@/lib/api/client";
import { llmApi } from "@/lib/api/llm";
import { projectsApi } from "@/lib/api/projects";
import { removeProjectFromRegistry, upsertProjectInRegistry } from "@/lib/projects/registry";
import { useAuth } from "@/components/providers/auth-provider";
import type { LLMProviderOption } from "@/types/llm";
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
  const router = useRouter();
  const [copied, setCopied] = React.useState(false);
  const [isRegenerating, setIsRegenerating] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [modelError, setModelError] = React.useState<string | null>(null);
  const [modelSaved, setModelSaved] = React.useState(false);
  const [isTogglingActive, setIsTogglingActive] = React.useState(false);
  const [isDeleting, setIsDeleting] = React.useState(false);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = React.useState(false);

  const [llmProviders, setLlmProviders] = React.useState<LLMProviderOption[]>([]);
  const [optionsLoading, setOptionsLoading] = React.useState(false);
  const [optionsError, setOptionsError] = React.useState<string | null>(null);
  const [optionsLoaded, setOptionsLoaded] = React.useState(false);

  const [llmProvider, setLlmProvider] = React.useState(project.llm_provider);
  const [llmModel, setLlmModel] = React.useState(project.llm_model);
  const [embeddingModel, setEmbeddingModel] = React.useState(project.embedding_model);

  React.useEffect(() => {
    setLlmProvider(project.llm_provider);
    setLlmModel(project.llm_model);
    setEmbeddingModel(project.embedding_model);
  }, [project.llm_provider, project.llm_model, project.embedding_model]);

  async function ensureLlmOptionsLoaded() {
    if (optionsLoaded || optionsLoading) return;
    setOptionsLoading(true);
    setOptionsError(null);
    try {
      const res = await llmApi.getOptionsCached();
      setLlmProviders(res.providers ?? []);
      setOptionsLoaded(true);
    } catch (err) {
      setOptionsError(getApiErrorMessage(err, "Failed to load LLM provider options."));
    } finally {
      setOptionsLoading(false);
    }
  }

  const selectedProvider = llmProviders.find((p) => p.id === llmProvider);
  const modelOptions = selectedProvider?.models ?? [];

  function handleProviderChange(providerId: string) {
    setLlmProvider(providerId);
    const provider = llmProviders.find((p) => p.id === providerId);
    if (!provider) return;
    // Keep current model when switching back to the project's provider and it's valid; otherwise use default.
    if (providerId === project.llm_provider && provider.models.some((m) => m.id === project.llm_model)) {
      setLlmModel(project.llm_model);
      return;
    }
    setLlmModel(provider.default_model || provider.models[0]?.id || "");
  }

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
    setIsRegenerating(true);
    setError(null);
    try {
      const updated = await projectsApi.rotatePublishableKey(project.id);
      if (session?.tenant.id) upsertProjectInRegistry(session.tenant.id, updated);
      onProjectUpdated?.(updated);
      setCopied(false);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to regenerate publishable key."));
    } finally {
      setIsRegenerating(false);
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

  async function handleToggleActive() {
    setIsTogglingActive(true);
    setActionError(null);
    try {
      const updated = await projectsApi.update(project.id, { is_active: !project.is_active });
      if (session?.tenant.id) upsertProjectInRegistry(session.tenant.id, updated);
      onProjectUpdated?.(updated);
    } catch (err) {
      setActionError(getApiErrorMessage(err, "Failed to update project status."));
    } finally {
      setIsTogglingActive(false);
    }
  }

  async function handleDeleteProject() {
    setIsDeleting(true);
    setActionError(null);
    try {
      await projectsApi.delete(project.id);
      if (session?.tenant.id) removeProjectFromRegistry(session.tenant.id, project.id);
      setConfirmDeleteOpen(false);
      router.push("/projects");
      router.refresh();
    } catch (err) {
      setActionError(getApiErrorMessage(err, "Failed to delete project."));
      setIsDeleting(false);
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
            Configure the chat provider and model for this project. The embedding model is fixed after project creation.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="mb-2 block text-sm font-medium text-foreground">Chat provider</span>
              <Select
                value={llmProvider}
                onValueChange={handleProviderChange}
                onOpenChange={(open) => { if (open) void ensureLlmOptionsLoaded(); }}
              >
                <SelectTrigger className="bg-background/50">
                  <SelectValue placeholder={optionsLoading ? "Loading providers..." : "Select a provider"} />
                </SelectTrigger>
                <SelectContent>
                  {llmProviders.map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.label}</SelectItem>
                  ))}
                  {llmProvider && !llmProviders.some((p) => p.id === llmProvider) ? (
                    <SelectItem value={llmProvider}>{llmProvider} (current)</SelectItem>
                  ) : null}
                </SelectContent>
              </Select>
            </label>
            <label className="block space-y-1.5">
              <span className="mb-2 block text-sm font-medium text-foreground">Chat model</span>
              <Select
                value={llmModel}
                onValueChange={setLlmModel}
                onOpenChange={(open) => { if (open) void ensureLlmOptionsLoaded(); }}
              >
                <SelectTrigger className="bg-background/50">
                  <SelectValue placeholder={optionsLoading ? "Loading models..." : "Select a model"} />
                </SelectTrigger>
                <SelectContent>
                  {modelOptions.map((m) => (
                    <SelectItem key={m.id} value={m.id}>{m.label}</SelectItem>
                  ))}
                  {llmModel && !modelOptions.some((m) => m.id === llmModel) ? (
                    <SelectItem value={llmModel}>{llmModel} (current)</SelectItem>
                  ) : null}
                </SelectContent>
              </Select>
            </label>
          </div>

          {optionsError ? (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {optionsError}
            </div>
          ) : null}

          <label className="block space-y-1.5">
            <span className="mb-2 block text-sm font-medium text-foreground">Embedding model</span>
            <Select value={embeddingModel} onValueChange={setEmbeddingModel} disabled>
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
            <span className="block text-xs text-muted-foreground">Embedding model cannot be changed after project creation.</span>
          </label>
          {modelError ? (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">{modelError}</div>
          ) : null}
          <div className="flex justify-end">
            <Button type="button" onClick={handleSaveModelConfig} disabled={isSaving || !llmProvider.trim() || !llmModel.trim() || !embeddingModel.trim()} className="gap-2 rounded-xl">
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
            Use this key for SDK or client-side project identification. Regenerate it if the key may be exposed. Regenerating invalidates the current key.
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
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={handleCopy}
                className="border-border/70 bg-background/40"
                title={copied ? "Copied" : "Copy"}
                aria-label={copied ? "Copied" : "Copy publishable key"}
              >
                <Copy className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={handleRegenerateKey}
                className="border-border/70 bg-background/40"
                disabled={isRegenerating}
                title="Rotate key"
                aria-label="Rotate key"
              >
                <RefreshCw className={`h-4 w-4 ${isRegenerating ? "animate-spin" : ""}`} />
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

      <Card className="border-destructive/20 bg-card/45 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="text-lg">Project actions</CardTitle>
          <CardDescription>
            Pause a project to make it inactive, or delete it permanently.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              onClick={handleToggleActive}
              disabled={isTogglingActive || isDeleting}
              className="gap-2 border-border/70 bg-background/40"
            >
              {project.is_active ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {isTogglingActive ? "Saving..." : project.is_active ? "Pause project" : "Resume project"}
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => setConfirmDeleteOpen(true)}
              disabled={isTogglingActive || isDeleting}
              className="gap-2"
            >
              <Trash2 className="h-4 w-4" />
              {isDeleting ? "Deleting..." : "Delete project"}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            {project.is_active
              ? "Pausing makes the project inactive without deleting its data."
              : "This project is currently inactive. You can resume it or delete it permanently."}
          </p>
          {actionError ? (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {actionError}
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Dialog open={confirmDeleteOpen} onOpenChange={(open) => { if (!isDeleting) setConfirmDeleteOpen(open); }}>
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
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleDeleteProject}
              disabled={isDeleting}
            >
              {isDeleting ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
