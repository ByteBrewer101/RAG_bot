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
