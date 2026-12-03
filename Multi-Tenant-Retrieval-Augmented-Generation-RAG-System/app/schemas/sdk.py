"""
Schemas for public SDK chat endpoints (publishable-key authenticated).
"""
from typing import Optional

from pydantic import BaseModel, Field


class SDKChatRequest(BaseModel):
    """
    Public SDK chat request. Project/tenant are inferred from X-Publishable-Key.
    """

    query: str = Field(..., min_length=1, max_length=1000, description="User query")

    # Retrieval configuration
    max_chunks: int = Field(default=5, ge=1, le=20, description="Maximum chunks to retrieve")
    score_threshold: float = Field(default=0.7, ge=0.0, le=1.0, description="Similarity threshold")

    # Generation configuration (project defaults are used unless explicitly safe to expose)
    temperature: float = Field(default=0.7, ge=0.0, le=2.0, description="LLM temperature")
    max_tokens: int = Field(default=1000, ge=100, le=4000, description="Maximum response tokens")
    system_prompt: Optional[str] = Field(default=None, description="Optional system prompt override")

    # Session/context
    session_id: Optional[str] = Field(default=None, description="Session ID for conversation tracking")
    conversation_turn: int = Field(default=1, ge=1, description="Turn number in conversation")

    # Response options
    include_sources: bool = Field(default=True, description="Include source attribution")
