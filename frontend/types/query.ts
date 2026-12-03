export interface RAGRequest {
  query: string;
  project_id: string;
  max_chunks?: number;
  score_threshold?: number;
  document_ids?: string[];
  tags?: string[];
  llm_provider?: string;
  llm_model?: string;
  temperature?: number;
  max_tokens?: number;
  system_prompt?: string;
  session_id?: string;
  conversation_turn?: number;
  stream?: boolean;
  include_sources?: boolean;
}

export interface RAGStreamHandlers {
  onToken: (delta: string) => void;
  onDone?: () => void;
  onError?: (message: string) => void;
}
