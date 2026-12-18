"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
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
import { upsertProjectInRegistry } from "@/lib/projects/registry";
import { useAuth } from "@/components/providers/auth-provider";
import type { LLMProviderOption } from "@/types/llm";
import type { Project } from "@/types/project";

const EMBEDDING_MODELS = [
  { value: "sentence-transformers/all-MiniLM-L6-v2", label: "all-MiniLM-L6-v2 (384d, fast)" },
  { value: "sentence-transformers/all-mpnet-base-v2", label: "all-mpnet-base-v2 (768d, quality)" },
  { value: "sentence-transformers/multi-qa-MiniLM-L6-cos-v1", label: "multi-qa-MiniLM-L6-cos-v1 (384d, QA)" },
];

const FALLBACK_PROVIDERS: LLMProviderOption[] = [
  {
    id: "openai",
    label: "OpenAI",
    available: true,
    default_model: "gpt-3.5-turbo",
    models: [{ id: "gpt-3.5-turbo", label: "gpt-3.5-turbo" }],
  },
];

type CreateProjectDialogProps = {
  onCreated?: (project: Project) => void;
  triggerClassName?: string;
  trigger?: React.ReactNode;
};

export function CreateProjectDialog({ onCreated, triggerClassName, trigger }: CreateProjectDialogProps) {
  const { session } = useAuth();
  const [open, setOpen] = React.useState(false);
  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [llmProviders, setLlmProviders] = React.useState<LLMProviderOption[]>([]);
  const [optionsLoading, setOptionsLoading] = React.useState(false);
  const [optionsError, setOptionsError] = React.useState<string | null>(null);
  const [llmProvider, setLlmProvider] = React.useState("openai");
  const [llmModel, setLlmModel] = React.useState("gpt-3.5-turbo");
  const [embeddingModel, setEmbeddingModel] = React.useState("sentence-transformers/all-MiniLM-L6-v2");
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const reset = React.useCallback(() => {
    setName("");
    setDescription("");
    const providers = llmProviders.length > 0 ? llmProviders : FALLBACK_PROVIDERS;
    const defaultProvider = providers[0];
    setLlmProvider(defaultProvider?.id ?? "openai");
    setLlmModel(defaultProvider?.default_model ?? "gpt-3.5-turbo");
    setEmbeddingModel("sentence-transformers/all-MiniLM-L6-v2");
    setError(null);
    setIsSubmitting(false);
  }, [llmProviders]);

  React.useEffect(() => {
    if (!open) return;
    let cancelled = false;
    async function loadOptions() {
      setOptionsLoading(true);
      setOptionsError(null);
      try {
        const res = await llmApi.getOptionsCached();
        if (cancelled) return;
        const providers = res.providers ?? [];
        setLlmProviders(providers);
        if (providers.length > 0) {
          setLlmProvider((current) => {
            const selected = providers.find((p) => p.id === current) ?? providers[0];
            setLlmModel((currentModel) => {
              if (selected.models.some((m) => m.id === currentModel)) return currentModel;
              return selected.default_model || selected.models[0]?.id || "";
            });
            return selected.id;
          });
        } else {
          setOptionsError("No LLM providers are available. Configure a provider API key on the backend.");
        }
      } catch (err) {
        if (cancelled) return;
        setOptionsError(getApiErrorMessage(err, "Failed to load LLM provider options."));
        setLlmProviders([]);
      } finally {
        if (!cancelled) setOptionsLoading(false);
      }
    }
    void loadOptions();
    return () => {
      cancelled = true;
    };
  }, [open]);

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (!nextOpen) {
      setName("");
      setDescription("");
      setError(null);
      setIsSubmitting(false);
      // Keep loaded provider options; reset selections to defaults.
      const providers = llmProviders.length > 0 ? llmProviders : FALLBACK_PROVIDERS;
      const defaultProvider = providers[0];
      setLlmProvider(defaultProvider?.id ?? "openai");
      setLlmModel(defaultProvider?.default_model ?? "gpt-3.5-turbo");
      setEmbeddingModel("sentence-transformers/all-MiniLM-L6-v2");
    }
  }

  function handleProviderChange(providerId: string) {
    setLlmProvider(providerId);
    const provider = llmProviders.find((p) => p.id === providerId);
    if (provider) {
      setLlmModel(provider.default_model || provider.models[0]?.id || "");
    }
  }

  const selectedProvider = llmProviders.find((p) => p.id === llmProvider);
  const modelOptions = selectedProvider?.models ?? [];

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("Project name is required.");
      return;
    }
    if (!llmProvider.trim() || !llmModel.trim() || !embeddingModel.trim()) {
      setError("LLM provider, chat model, and embedding model are required.");
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      const project = await projectsApi.create({
        name: trimmedName,
        description: description.trim() || null,
        llm_provider: llmProvider.trim(),
        llm_model: llmModel.trim(),
        embedding_model: embeddingModel.trim(),
      });
      if (session?.tenant.id) {
        upsertProjectInRegistry(session.tenant.id, project);
      }
      onCreated?.(project);
      setOpen(false);
      reset();
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to create project."));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button className={triggerClassName ?? "gap-2 rounded-xl"}>
            <Plus className="h-4 w-4" /> New project
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="border-border/70 bg-card/95 backdrop-blur-xl">
        <DialogTitle>Create project</DialogTitle>
        <DialogDescription>
          Create a new project with its own chat and embedding model configuration.
        </DialogDescription>
        <form onSubmit={onSubmit} className="mt-2 space-y-4">
          <label className="block space-y-1.5">
            <span className="mb-2 block text-sm font-medium text-foreground">Project name</span>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Customer Support KB"
              maxLength={255}
              required
              className="bg-background/50"
              autoFocus
            />
          </label>
          <label className="block space-y-1.5">
            <span className="mb-2 block text-sm font-medium text-foreground">Description <span className="font-normal text-muted-foreground">(optional)</span></span>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What this project is used for"
              rows={3}
              className="flex w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="mb-2 block text-sm font-medium text-foreground">Chat provider</span>
              <Select value={llmProvider} onValueChange={handleProviderChange} disabled={optionsLoading || llmProviders.length === 0}>
                <SelectTrigger className="bg-background/50">
                  <SelectValue placeholder={optionsLoading ? "Loading providers..." : "Select a provider"} />
                </SelectTrigger>
                <SelectContent>
                  {llmProviders.map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
            <label className="block space-y-1.5">
              <span className="mb-2 block text-sm font-medium text-foreground">Chat model</span>
              <Select value={llmModel} onValueChange={setLlmModel} disabled={optionsLoading || modelOptions.length === 0}>
                <SelectTrigger className="bg-background/50">
                  <SelectValue placeholder={optionsLoading ? "Loading models..." : "Select a model"} />
                </SelectTrigger>
                <SelectContent>
                  {modelOptions.map((m) => (
                    <SelectItem key={m.id} value={m.id}>{m.label}</SelectItem>
                  ))}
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
            <Select value={embeddingModel} onValueChange={setEmbeddingModel}>
              <SelectTrigger className="bg-background/50">
                <SelectValue placeholder="Select an embedding model" />
              </SelectTrigger>
              <SelectContent>
                {EMBEDDING_MODELS.map((m) => (
                  <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <span className="block text-xs text-muted-foreground">Embedding model is used for document ingestion and retrieval. Changing it later requires reindexing processed documents.</span>
          </label>

          {error ? (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </div>
          ) : null}

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={() => handleOpenChange(false)} className="border-border/70 bg-background/40" disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting || optionsLoading || llmProviders.length === 0} className="rounded-xl">
              {isSubmitting ? "Creating..." : "Create project"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export const ProjectFormDemo = CreateProjectDialog;
