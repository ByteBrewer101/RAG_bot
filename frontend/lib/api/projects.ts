import { apiRequest } from "@/lib/api/client";
import type {
  CreateProjectRequest,
  Project,
  ProjectListResponse,
  ProjectUsageStats,
  UpdateProjectRequest,
} from "@/types/project";

export const projectsApi = {
  list(params?: { skip?: number; limit?: number; active_only?: boolean }) {
    const search = new URLSearchParams();
    if (params?.skip !== undefined) search.set("skip", String(params.skip));
    if (params?.limit !== undefined) search.set("limit", String(params.limit));
    if (params?.active_only !== undefined) search.set("active_only", String(params.active_only));
    const qs = search.toString();
    return apiRequest<ProjectListResponse>(`/api/v1/projects/${qs ? `?${qs}` : ""}`, {
      method: "GET",
      auth: true,
    });
  },

  create(payload: CreateProjectRequest) {
    return apiRequest<Project>("/api/v1/projects/", {
      method: "POST",
      body: payload,
      auth: true,
    });
  },

  getById(projectId: string) {
    return apiRequest<Project>(`/api/v1/projects/${encodeURIComponent(projectId)}`, {
      method: "GET",
      auth: true,
    });
  },

  update(projectId: string, payload: UpdateProjectRequest) {
    return apiRequest<Project>(`/api/v1/projects/${encodeURIComponent(projectId)}`, {
      method: "PATCH",
      body: payload,
      auth: true,
    });
  },

  rotatePublishableKey(projectId: string) {
    return apiRequest<Project>(`/api/v1/projects/${encodeURIComponent(projectId)}/rotate-key`, {
      method: "PATCH",
      auth: true,
    });
  },

  delete(projectId: string) {
    return apiRequest<{ message: string }>(`/api/v1/projects/${encodeURIComponent(projectId)}`, {
      method: "DELETE",
      auth: true,
    });
  },

  getUsage(projectId: string, params?: { bucket?: "hour" | "day"; days?: number }) {
    const search = new URLSearchParams();
    if (params?.bucket) search.set("bucket", params.bucket);
    if (params?.days !== undefined) search.set("days", String(params.days));
    const qs = search.toString();
    return apiRequest<ProjectUsageStats>(
      `/api/v1/projects/${encodeURIComponent(projectId)}/usage${qs ? `?${qs}` : ""}`,
      {
        method: "GET",
        auth: true,
      },
    );
  },
};
