import { apiRequest } from "@/lib/api/client";
import type { LLMOptionsResponse } from "@/types/llm";

let llmOptionsCache: LLMOptionsResponse | null = null;
let llmOptionsInflight: Promise<LLMOptionsResponse> | null = null;

export const llmApi = {
  getOptions() {
    return apiRequest<LLMOptionsResponse>("/api/v1/llm/options", {
      method: "GET",
      auth: true,
    });
  },

  async getOptionsCached(): Promise<LLMOptionsResponse> {
    if (llmOptionsCache) return llmOptionsCache;
    if (!llmOptionsInflight) {
      llmOptionsInflight = this.getOptions()
        .then((res) => {
          llmOptionsCache = res;
          return res;
        })
        .finally(() => {
          llmOptionsInflight = null;
        });
    }
    return llmOptionsInflight;
  },

  clearOptionsCache() {
    llmOptionsCache = null;
    llmOptionsInflight = null;
  },
};
