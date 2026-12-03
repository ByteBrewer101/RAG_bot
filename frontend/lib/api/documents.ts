import { apiRequest } from "@/lib/api/client";
import type { Document, DocumentListResponse, UploadDocumentInput } from "@/types/document";

export const documentsApi = {
  list(params?: {
    projectId?: string;
    skip?: number;
    limit?: number;
    status_filter?: string;
  }) {
    const search = new URLSearchParams();
    if (params?.projectId) search.set("project_id", params.projectId);
    if (params?.skip !== undefined) search.set("skip", String(params.skip));
    if (params?.limit !== undefined) search.set("limit", String(params.limit));
    if (params?.status_filter) search.set("status_filter", params.status_filter);
    const qs = search.toString();
    return apiRequest<DocumentListResponse>(`/api/v1/documents/${qs ? `?${qs}` : ""}`, {
      method: "GET",
      auth: true,
    });
  },

  getById(documentId: string) {
    return apiRequest<Document>(`/api/v1/documents/${encodeURIComponent(documentId)}`, {
      method: "GET",
      auth: true,
    });
  },

  upload({ projectId, file, metadata }: UploadDocumentInput) {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("project_id", projectId);
    if (metadata && Object.keys(metadata).length > 0) {
      formData.append("metadata", JSON.stringify(metadata));
    }

    return apiRequest<Document>("/api/v1/documents/upload", {
      method: "POST",
      body: formData,
      auth: true,
    });
  },

  delete(documentId: string) {
    return apiRequest<{ message: string }>(`/api/v1/documents/${encodeURIComponent(documentId)}`, {
      method: "DELETE",
      auth: true,
    });
  },
};
