"""
LLM provider/model catalog API routes
"""
import logging
from typing import List

from fastapi import APIRouter

from app.dependencies import LLMServiceDep, TenantUserDep
from pydantic import BaseModel, Field

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/llm", tags=["LLM"])


class LLMModelOption(BaseModel):
    id: str = Field(..., description="Model identifier")
    label: str = Field(..., description="Display label")


class LLMProviderOption(BaseModel):
    id: str = Field(..., description="Provider identifier")
    label: str = Field(..., description="Display label")
    available: bool = Field(..., description="Whether the provider is configured/available")
    default_model: str = Field(..., description="Default model id for this provider")
    models: List[LLMModelOption] = Field(default_factory=list, description="Available models")


class LLMOptionsResponse(BaseModel):
    providers: List[LLMProviderOption] = Field(default_factory=list)


PROVIDER_LABELS = {
    "openai": "OpenAI",
    "anthropic": "Anthropic",
    "google": "Google",
    "local": "Local / Ollama",
}

PROVIDER_ORDER = ["openai", "anthropic", "google", "local"]


@router.get("/options", response_model=LLMOptionsResponse)
async def get_llm_options(
    current_user: TenantUserDep,
    llm_service: LLMServiceDep,
) -> LLMOptionsResponse:
    """Get available LLM providers and models for project configuration dropdowns."""
    providers: List[LLMProviderOption] = []
    available = llm_service.get_available_providers()

    # Return configured/available providers in a stable order.
    ordered = [p for p in PROVIDER_ORDER if p in available] + [
        p for p in available if p not in PROVIDER_ORDER
    ]

    for provider_id in ordered:
        models = llm_service.get_provider_models(provider_id)
        if not models:
            continue
        providers.append(
            LLMProviderOption(
                id=provider_id,
                label=PROVIDER_LABELS.get(provider_id, provider_id),
                available=True,
                default_model=models[0],
                models=[LLMModelOption(id=m, label=m) for m in models],
            )
        )

    return LLMOptionsResponse(providers=providers)
