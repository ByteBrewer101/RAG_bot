"""Project query usage/quota helpers."""

from __future__ import annotations

from datetime import datetime, timedelta
from typing import Any, Dict, List

from fastapi import HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.config import settings
from app.models.query import Query


def get_project_query_limit() -> int:
    return int(settings.project_query_limit)


def is_unlimited_mode() -> bool:
    return bool(settings.unlimited)


def count_project_completed_queries(db: Session, project_id) -> int:
    """Count successfully answered (completed) queries for a project."""
    return (
        db.query(func.count(Query.id))
        .filter(
            Query.project_id == project_id,
            Query.status == "completed",
        )
        .scalar()
        or 0
    )


def get_project_usage(db: Session, project_id) -> Dict[str, Any]:
    limit = get_project_query_limit()
    used = count_project_completed_queries(db, project_id)
    remaining = max(limit - used, 0)
    unlimited = is_unlimited_mode()
    return {
        "project_id": str(project_id),
        "limit": limit,
        "used": used,
        "remaining": remaining,
        "is_unlimited": unlimited,
        # When unlimited mode is enabled, requests are not blocked even if remaining is 0.
        "enforced": not unlimited,
    }


def enforce_project_quota(db: Session, project_id) -> Dict[str, Any]:
    """
    Enforce hard project quota unless UNLIMITED mode is enabled.
    Returns usage stats when allowed.
    """
    usage = get_project_usage(db, project_id)
    if usage["is_unlimited"]:
        return usage
    if usage["used"] >= usage["limit"]:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail={
                "message": "Project query quota exceeded.",
                "code": "PROJECT_QUERY_QUOTA_EXCEEDED",
                "limit": usage["limit"],
                "used": usage["used"],
                "remaining": 0,
            },
        )
    return usage


def get_project_usage_timeseries(
    db: Session,
    project_id,
    *,
    bucket: str = "day",
    days: int = 30,
) -> List[Dict[str, Any]]:
    """
    Return time-bucketed counts of completed queries for charting.
    bucket: 'hour' or 'day'
    """
    now = datetime.utcnow()
    if bucket not in {"hour", "day"}:
        bucket = "day"
    if bucket == "hour":
        # last 24h by default
        start = now - timedelta(hours=24)
        # Postgres date_trunc
        bucket_expr = func.date_trunc("hour", Query.created_at)
    else:
        start = now - timedelta(days=max(days, 1) - 1)
        start = start.replace(hour=0, minute=0, second=0, microsecond=0)
        bucket_expr = func.date_trunc("day", Query.created_at)

    rows = (
        db.query(bucket_expr.label("bucket"), func.count(Query.id).label("count"))
        .filter(
            Query.project_id == project_id,
            Query.status == "completed",
            Query.created_at >= start,
        )
        .group_by(bucket_expr)
        .order_by(bucket_expr.asc())
        .all()
    )

    return [
        {
            "bucket_start": row.bucket.isoformat() if row.bucket else None,
            "count": int(row.count or 0),
        }
        for row in rows
    ]


def get_project_recent_query_times(db: Session, project_id, limit: int = 100) -> List[str]:
    rows = (
        db.query(Query.created_at)
        .filter(Query.project_id == project_id, Query.status == "completed")
        .order_by(Query.created_at.desc())
        .limit(limit)
        .all()
    )
    # return chronological for charting convenience
    return [row[0].isoformat() for row in reversed(rows) if row[0] is not None]
