export interface LLMModelOption {
  id: string;
  label: string;
}

export interface LLMProviderOption {
  id: string;
  label: string;
  available: boolean;
  default_model: string;
  models: LLMModelOption[];
}

export interface LLMOptionsResponse {
  providers: LLMProviderOption[];
}
