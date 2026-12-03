export type DocumentStatus = "uploaded" | "processing" | "processed" | "failed";

export interface Document {
  id: string;
  tenant_id: string;
  project_id: string;
  filename: string;
  original_filename: string;
  content_type: string;
  file_size: number;
  status: DocumentStatus | string;
  total_chunks: number;
  processed_chunks: number;
  title: string | null;
  summary: string | null;
  language: string;
  word_count: number;
  collection_name: string | null;
  embedding_model: string | null;
  doc_metadata: Record<string, unknown>;
  tags: string[];
  uploaded_at: string;
  processed_at: string | null;
  created_at: string;
}

export interface DocumentListResponse {
  documents: Document[];
  total: number;
  page: number;
  size: number;
  pages: number;
}

export interface UploadDocumentInput {
  projectId: string;
  file: File;
  metadata?: Record<string, unknown>;
}
