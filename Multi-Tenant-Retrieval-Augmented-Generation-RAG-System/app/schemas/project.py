"""
Project-related Pydantic schemas
"""
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field
from uuid import UUID


class ProjectBase(BaseModel):
    """Shared project fields"""
    name: str = Field(..., min_length=1, max_length=255, description="Project name")
    description: Optional[str] = Field(None, description="Project description")


class ProjectCreate(ProjectBase):
    """Schema for creating a new project"""
    llm_provider: str = Field(default="openai", min_length=1, max_length=50, description="LLM provider for chat/RAG")
    llm_model: str = Field(default="gpt-3.5-turbo", min_length=1, max_length=100, description="Chat model name")
    embedding_model: str = Field(
        default="sentence-transformers/all-MiniLM-L6-v2",
        min_length=1,
        max_length=100,
        description="Embedding model name used for document ingestion and retrieval",
    )


class ProjectUpdate(BaseModel):
    """Schema for updating a project"""
    name: Optional[str] = Field(None, min_length=1, max_length=255, description="Project name")
    description: Optional[str] = Field(None, description="Project description")
    is_active: Optional[bool] = Field(None, description="Whether the project is active")
    llm_provider: Optional[str] = Field(None, min_length=1, max_length=50, description="LLM provider for chat/RAG")
    llm_model: Optional[str] = Field(None, min_length=1, max_length=100, description="Chat model name")
    embedding_model: Optional[str] = Field(
        None,
        min_length=1,
        max_length=100,
        description="Embedding model name used for document ingestion and retrieval",
    )


class ProjectResponse(ProjectBase):
    """Schema for project info response"""
    id: UUID
    tenant_id: UUID
    owner_id: Optional[UUID] = None
    publishable_key: str = Field(..., description="Public project key for SDK/client identification")
    is_active: bool
    llm_provider: str = Field(..., description="LLM provider for chat/RAG")
    llm_model: str = Field(..., description="Chat model name")
    embedding_model: str = Field(..., description="Embedding model name used for document ingestion and retrieval")
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class ProjectList(BaseModel):
    """Schema for paginated project list"""
    projects: list[ProjectResponse]
    total: int
    page: int
    size: int
    pages: int


class ProjectUsagePoint(BaseModel):
    """A time bucket count for project query usage chart."""
    bucket_start: Optional[str] = None
    count: int


class ProjectUsageStats(BaseModel):
    """Project query quota/usage stats."""
    project_id: str
    limit: int
    used: int
    remaining: int
    is_unlimited: bool
    enforced: bool
    bucket: str = "day"
    points: list[ProjectUsagePoint] = Field(default_factory=list)
