"""
Project routes for tenant-scoped project management
"""
import logging
import uuid
from fastapi import APIRouter, HTTPException, Query, status

from app.schemas.project import (
    ProjectCreate,
    ProjectList,
    ProjectResponse,
    ProjectUpdate,
    ProjectUsageStats,
)
from app.dependencies import (
    DatabaseDep,
    CurrentTenantDep,
    TenantUserDep,
    ProjectServiceDep,
)
import app.services.usage_service as usage_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/projects", tags=["Project handler"])


def _validate_project_id(project_id: str) -> str:
    """Validate that project_id is a UUID, returning the string form."""
    try:
        uuid.UUID(project_id)
    except (ValueError, AttributeError):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid project ID format"
        )
    return project_id


@router.post(
    "/",
    response_model=ProjectResponse,
    status_code=status.HTTP_201_CREATED,
    tags=["Project handler"],
)
async def create_project(
    project_in: ProjectCreate,
    current_user: TenantUserDep,
    current_tenant: CurrentTenantDep,
    db: DatabaseDep,
    project_service: ProjectServiceDep,
) -> ProjectResponse:
    """
    Create a new project (tenant user only).

    The project is created within the authenticated user's tenant and owned by
    the current user. Model configuration is project-scoped.
    """
    try:
        project = project_service.create_project(
            db=db,
            tenant_id=str(current_tenant.id),
            owner_id=str(current_user.id),
            name=project_in.name,
            description=project_in.description,
            llm_provider=project_in.llm_provider,
            llm_model=project_in.llm_model,
            embedding_model=project_in.embedding_model,
        )
        return ProjectResponse.model_validate(project)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to create project: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to create project"
        )


@router.get(
    "/",
    response_model=ProjectList,
    tags=["Project handler"],
)
async def list_projects(
    current_user: TenantUserDep,
    current_tenant: CurrentTenantDep,
    db: DatabaseDep,
    project_service: ProjectServiceDep,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    active_only: bool = Query(False),
) -> ProjectList:
    """List projects in the current tenant."""
    try:
        projects = project_service.list_projects(
            db=db,
            tenant_id=str(current_tenant.id),
            skip=skip,
            limit=limit,
            active_only=active_only,
        )
        total = project_service.count_projects(db=db, tenant_id=str(current_tenant.id), active_only=active_only)
        pages = (total + limit - 1) // limit if limit else 0
        return ProjectList(
            projects=[ProjectResponse.model_validate(p) for p in projects],
            total=total,
            page=skip // limit + 1 if limit else 1,
            size=limit,
            pages=pages,
        )
    except Exception as e:
        logger.error(f"Failed to list projects: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to list projects"
        )


@router.get(
    "/{project_id}/usage",
    response_model=ProjectUsageStats,
    tags=["Project handler"],
)
async def get_project_usage(
    project_id: str,
    current_user: TenantUserDep,
    current_tenant: CurrentTenantDep,
    db: DatabaseDep,
    project_service: ProjectServiceDep,
    bucket: str = Query("day", pattern="^(hour|day)$"),
    days: int = Query(30, ge=1, le=365),
) -> ProjectUsageStats:
    """
    Get query usage/quota stats for a project.

    Returns used/remaining quota and a time-bucketed series for charting.
    When UNLIMITED mode is enabled, quota is not enforced but usage is still tracked.
    """
    project_id = _validate_project_id(project_id)
    try:
        project = project_service.get_project_or_404(
            db=db,
            project_id=project_id,
            tenant_id=str(current_tenant.id),
        )
        usage = usage_service.get_project_usage(db, project.id)
        points = usage_service.get_project_usage_timeseries(
            db,
            project.id,
            bucket=bucket,
            days=days if bucket == "day" else 30,
        )
        return ProjectUsageStats(
            **usage,
            bucket=bucket,
            points=points,
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to get project usage stats: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to get project usage stats",
        )


@router.get(
    "/{project_id}",
    response_model=ProjectResponse,
    tags=["Project handler"],
)
async def get_project_info(
    project_id: str,
    current_user: TenantUserDep,
    current_tenant: CurrentTenantDep,
    db: DatabaseDep,
    project_service: ProjectServiceDep,
) -> ProjectResponse:
    """
    Get project info by project ID (tenant user only).

    Returns 404 if the project does not exist or does not belong to the
    authenticated user's tenant (tenant isolation).
    """
    project_id = _validate_project_id(project_id)
    try:
        project = project_service.get_project_or_404(
            db=db,
            project_id=project_id,
            tenant_id=str(current_tenant.id),
        )
        return ProjectResponse.model_validate(project)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to get project info: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to get project info"
        )


@router.patch(
    "/{project_id}",
    response_model=ProjectResponse,
    tags=["Project handler"],
)
async def update_project(
    project_id: str,
    project_in: ProjectUpdate,
    current_user: TenantUserDep,
    current_tenant: CurrentTenantDep,
    db: DatabaseDep,
    project_service: ProjectServiceDep,
) -> ProjectResponse:
    """Update project configuration (tenant user only)."""
    project_id = _validate_project_id(project_id)
    try:
        updates = project_in.model_dump(exclude_unset=True)
        project = project_service.update_project(
            db=db,
            project_id=project_id,
            tenant_id=str(current_tenant.id),
            updates=updates,
        )
        return ProjectResponse.model_validate(project)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to update project: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to update project"
        )


@router.patch(
    "/{project_id}/rotate-key",
    response_model=ProjectResponse,
    tags=["Project handler"],
)
async def rotate_project_publishable_key(
    project_id: str,
    current_user: TenantUserDep,
    current_tenant: CurrentTenantDep,
    db: DatabaseDep,
    project_service: ProjectServiceDep,
) -> ProjectResponse:
    """
    Invalidate the current publishable key and generate a new one.
    """
    project_id = _validate_project_id(project_id)
    try:
        project = project_service.rotate_publishable_key(
            db=db,
            project_id=project_id,
            tenant_id=str(current_tenant.id),
        )
        return ProjectResponse.model_validate(project)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to rotate project publishable key: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to rotate project publishable key",
        )


@router.delete(
    "/{project_id}",
    status_code=status.HTTP_200_OK,
    tags=["Project handler"],
)
async def delete_project(
    project_id: str,
    current_user: TenantUserDep,
    current_tenant: CurrentTenantDep,
    db: DatabaseDep,
    project_service: ProjectServiceDep,
) -> dict[str, str]:
    """
    Delete a project (tenant user only).

    This permanently removes the project and its related records.
    """
    project_id = _validate_project_id(project_id)
    try:
        project_service.delete_project(
            db=db,
            project_id=project_id,
            tenant_id=str(current_tenant.id),
        )
        return {"message": "Project deleted successfully"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to delete project: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to delete project",
        )
