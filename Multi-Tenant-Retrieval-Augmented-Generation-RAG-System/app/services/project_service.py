"""
Project service for tenant-scoped project management
"""
import logging
import secrets
from typing import Optional

from fastapi import HTTPException, status
from sqlalchemy import and_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.project import Project


logger = logging.getLogger(__name__)


class ProjectService:
    """
    Service for managing project operations within a tenant
    """

    PUBLISHABLE_KEY_PREFIX = "pk_live_"

    def __init__(self):
        pass

    @staticmethod
    def generate_publishable_key() -> str:
        """Generate a public project key for SDK/client identification."""
        return f"{ProjectService.PUBLISHABLE_KEY_PREFIX}{secrets.token_urlsafe(32)}"

    @staticmethod
    def create_project(
        db: Session,
        tenant_id: str,
        owner_id: str,
        name: str,
        description: Optional[str] = None,
        llm_provider: str = "openai",
        llm_model: str = "gpt-3.5-turbo",
        embedding_model: str = "sentence-transformers/all-MiniLM-L6-v2",
    ) -> Project:
        """
        Create a new project for the given tenant
        """
        existing = db.query(Project).filter(
            and_(
                Project.tenant_id == tenant_id,
                Project.name == name,
            )
        ).first()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Project with name '{name}' already exists in this tenant",
            )

        for _ in range(3):
            project = Project(
                tenant_id=tenant_id,
                owner_id=owner_id,
                name=name,
                description=description,
                llm_provider=llm_provider,
                llm_model=llm_model,
                embedding_model=embedding_model,
                publishable_key=ProjectService.generate_publishable_key(),
                is_active=True,
            )
            db.add(project)
            try:
                db.commit()
                db.refresh(project)
                logger.info(
                    "Project created: %s for tenant %s by owner %s",
                    project.id,
                    tenant_id,
                    owner_id,
                )
                return project
            except IntegrityError:
                db.rollback()
                conflict = db.query(Project).filter(
                    and_(
                        Project.tenant_id == tenant_id,
                        Project.name == name,
                    )
                ).first()
                if conflict:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail=f"Project with name '{name}' already exists in this tenant",
                    )

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to generate a unique publishable key",
        )

    def get_project(
        self,
        db: Session,
        project_id: str,
        tenant_id: str
    ) -> Optional[Project]:
        """
        Get a project by ID scoped to a tenant (tenant isolation)
        Returns None if not found or not accessible by this tenant.
        """
        return db.query(Project).filter(
            and_(
                Project.id == project_id,
                Project.tenant_id == tenant_id
            )
        ).first()

    def get_project_or_404(
        self,
        db: Session,
        project_id: str,
        tenant_id: str
    ) -> Project:
        """
        Get a project by ID scoped to a tenant, raising 404 if not found.
        """
        project = self.get_project(db, project_id, tenant_id)
        if not project:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Project not found"
            )
        return project

    def list_projects(
        self,
        db: Session,
        tenant_id: str,
        skip: int = 0,
        limit: int = 50,
        active_only: bool = False,
    ) -> list[Project]:
        query = db.query(Project).filter(Project.tenant_id == tenant_id)
        if active_only:
            query = query.filter(Project.is_active == True)
        return query.order_by(Project.created_at.desc()).offset(skip).limit(limit).all()

    def count_projects(self, db: Session, tenant_id: str, active_only: bool = False) -> int:
        query = db.query(Project).filter(Project.tenant_id == tenant_id)
        if active_only:
            query = query.filter(Project.is_active == True)
        return query.count()

    def update_project(
        self,
        db: Session,
        project_id: str,
        tenant_id: str,
        updates: dict,
    ) -> Project:
        project = self.get_project_or_404(db, project_id, tenant_id)

        if "name" in updates and updates["name"] != project.name:
            existing = db.query(Project).filter(
                and_(
                    Project.tenant_id == tenant_id,
                    Project.name == updates["name"],
                    Project.id != project.id,
                )
            ).first()
            if existing:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Project with name '{updates['name']}' already exists in this tenant",
                )

        # Guard embedding model changes if project has processed content.
        if "embedding_model" in updates and updates["embedding_model"] != project.embedding_model:
            from app.models.document import Document
            has_docs = db.query(Document).filter(
                Document.project_id == project.id,
                Document.status.in_(["processed", "processing"]),
            ).first()
            if has_docs:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail=(
                        "Cannot change embedding model while project has processed/processing documents. "
                        "Reindex/delete documents first (or create a new project)."
                    ),
                )

        for key, value in updates.items():
            if value is not None or key == "description" or key == "is_active":
                # Allow explicit null description/is_active not passed here; handled by caller
                setattr(project, key, value)

        db.commit()
        db.refresh(project)
        return project

    def delete_project(
        self,
        db: Session,
        project_id: str,
        tenant_id: str,
    ) -> None:
        """
        Delete a project and ORM-cascaded related records (documents/chunks).
        """
        project = self.get_project_or_404(db, project_id, tenant_id)
        db.delete(project)
        db.commit()
        logger.info("Project deleted: %s for tenant %s", project_id, tenant_id)

    def get_project_by_publishable_key(
        self,
        db: Session,
        publishable_key: str,
    ) -> Optional[Project]:
        """
        Get a project by its publishable key.
        """
        return db.query(Project).filter(Project.publishable_key == publishable_key).first()

    def rotate_publishable_key(
        self,
        db: Session,
        project_id: str,
        tenant_id: str,
    ) -> Project:
        """
        Invalidate the current publishable key and generate a new one.
        """
        project = self.get_project_or_404(db, project_id, tenant_id)

        for _ in range(3):
            project.publishable_key = self.generate_publishable_key()
            try:
                db.commit()
                db.refresh(project)
                logger.info(
                    "Publishable key rotated for project %s in tenant %s",
                    project.id,
                    tenant_id,
                )
                return project
            except IntegrityError:
                db.rollback()
                project = self.get_project_or_404(db, project_id, tenant_id)

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to generate a unique publishable key",
        )
