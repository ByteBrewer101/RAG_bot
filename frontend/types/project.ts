export interface Project {
  id: string;
  name: string;
  description: string | null;
  tenant_id: string;
  owner_id: string | null;
  publishable_key: string;
  is_active: boolean;
  llm_provider: string;
  llm_model: string;
  embedding_model: string;
  created_at: string;
  updated_at: string;
}

export interface CreateProjectRequest {
  name: string;
  description?: string | null;
  llm_provider: string;
  llm_model: string;
  embedding_model: string;
}

export interface UpdateProjectRequest {
  name?: string;
  description?: string | null;
  is_active?: boolean;
  llm_provider?: string;
  llm_model?: string;
  embedding_model?: string;
}

export interface ProjectListResponse {
  projects: Project[];
  total: number;
  page: number;
  size: number;
  pages: number;
}

export interface ProjectUsagePoint {
  bucket_start: string | null;
  count: number;
}

export interface ProjectUsageStats {
  project_id: string;
  limit: number;
  used: number;
  remaining: number;
  is_unlimited: boolean;
  enforced: boolean;
  bucket: "hour" | "day";
  points: ProjectUsagePoint[];
}
