"""project related database models """
import uuid
from datetime import datetime
from typing import Optional
from sqlalchemy import Column, String, DateTime, Boolean, Text, ForeignKey, Integer
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.database.base import Base


class Project(Base):
    """
    Project model to group documents and RAG contexts within a tenant
    """
    __tablename__ = "projects"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    tenant_id = Column(UUID(as_uuid=True), ForeignKey("tenants.id", ondelete="CASCADE"), nullable=False, index=True)
    owner_id = Column(UUID(as_uuid=True), ForeignKey("tenant_users.id", ondelete="SET NULL"), nullable=True, index=True)

    # Project Info
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    publishable_key = Column(String(128), nullable=False, unique=True, index=True)
    is_active = Column(Boolean, default=True, index=True)

    # Model Configuration (project-level)
    llm_provider = Column(String(50), nullable=False, default="openai")
    llm_model = Column(String(100), nullable=False, default="gpt-3.5-turbo")
    embedding_model = Column(String(100), nullable=False, default="sentence-transformers/all-MiniLM-L6-v2")

    # Metadata
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    tenant = relationship("Tenant", back_populates="projects")
    owner = relationship("TenantUser", back_populates="projects")
    documents = relationship("Document", back_populates="project", cascade="all, delete-orphan")
    chunks = relationship("DocumentChunk", back_populates="project", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<Project(id={self.id}, name='{self.name}', tenant_id={self.tenant_id})>"