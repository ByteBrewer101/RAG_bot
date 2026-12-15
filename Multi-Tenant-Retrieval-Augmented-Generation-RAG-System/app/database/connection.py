"""
Database connection utilities and initialization
"""
import logging
from sqlalchemy import text
from app.database.base import Base
from app.database.session import engine

logger = logging.getLogger(__name__)


async def init_db():
    """
    Initialize database connection and create tables
    """
    try:
        # Test database connection
        with engine.connect() as conn:
            result = conn.execute(text("SELECT 1"))
            logger.info("Database connection successful")
        
        # Create all tables
        create_tables()
        logger.info("Database initialization completed")
        
    except Exception as e:
        logger.error(f"Database initialization failed: {e}")
        raise


def create_tables():
    """
    Create all database tables
    """
    try:
        # Import all models to ensure they're registered with SQLAlchemy
        from app.models import tenant, document, project, query

        # Create all tables (idempotent: only creates missing tables)
        Base.metadata.create_all(bind=engine)
        logger.info("All database tables created successfully")

        # Ensure projects table has required columns (schema drift fix for
        # databases created before the Project model was added).
        _ensure_projects_table_columns()
        _ensure_project_publishable_keys()
        _ensure_project_model_config()
        _ensure_query_project_id()

    except Exception as e:
        logger.error(f"Table creation failed: {e}")
        raise


def _ensure_projects_table_columns():
    """
    Add missing columns to project-related tables if the existing tables were
    created before the Project model defined them. No-op when columns exist.
    Handles: projects, documents, document_chunks.
    Also drops legacy columns that conflict with the current model.
    """
    from sqlalchemy import text

    required_columns = {
        "projects": {
            "tenant_id": "UUID",
            "owner_id": "UUID",
            "is_active": "BOOLEAN DEFAULT TRUE",
        },
        "documents": {
            "project_id": "UUID",
        },
        "document_chunks": {
            "project_id": "UUID",
        },
        "queries": {
            "project_id": "UUID",
        },
    }

    # Legacy columns present in old DB schema but not in the current model.
    # Dropped because they have NOT NULL constraints that conflict with model
    # inserts (e.g. projects.user_id replaced by projects.owner_id).
    legacy_columns_to_drop = {
        "projects": ["user_id"],
    }

    with engine.connect() as conn:
        dialect = conn.dialect.name

        # Drop legacy columns first
        for table_name, columns in legacy_columns_to_drop.items():
            for column_name in columns:
                check_sql = text(
                    "SELECT 1 FROM information_schema.columns "
                    "WHERE table_name = :tbl AND column_name = :col"
                )
                exists = conn.execute(
                    check_sql, {"tbl": table_name, "col": column_name}
                ).scalar()
                if not exists:
                    continue
                drop_sql = text(
                    f"ALTER TABLE {table_name} DROP COLUMN {column_name}"
                )
                conn.execute(drop_sql)
                conn.commit()
                logger.info(
                    f"Dropped legacy column '{column_name}' from {table_name} table"
                )

        # Add missing columns
        for table_name, columns in required_columns.items():
            for column_name, column_type in columns.items():
                # Check whether the column already exists
                check_sql = text(
                    "SELECT 1 FROM information_schema.columns "
                    "WHERE table_name = :tbl AND column_name = :col"
                )
                exists = conn.execute(
                    check_sql, {"tbl": table_name, "col": column_name}
                ).scalar()
                if exists:
                    continue

                # Column missing: add it
                alter_sql = text(
                    f"ALTER TABLE {table_name} ADD COLUMN {column_name} {column_type}"
                )

                conn.execute(alter_sql)
                conn.commit()
                logger.info(
                    f"Added missing column '{column_name}' to {table_name} table"
                )


def _ensure_project_model_config():
    """
    Ensure project-level model configuration columns exist and are backfilled.
    """
    columns = {
        "llm_provider": "VARCHAR(50)",
        "llm_model": "VARCHAR(100)",
        "embedding_model": "VARCHAR(100)",
    }
    with engine.connect() as conn:
        for column_name, column_type in columns.items():
            exists = conn.execute(
                text(
                    "SELECT 1 FROM information_schema.columns "
                    "WHERE table_name = :tbl AND column_name = :col"
                ),
                {"tbl": "projects", "col": column_name},
            ).scalar()
            if not exists:
                conn.execute(text(f"ALTER TABLE projects ADD COLUMN {column_name} {column_type}"))
                conn.commit()
                logger.info(f"Added missing column '{column_name}' to projects table")

        # Backfill from tenant config where possible.
        conn.execute(
            text(
                """
                UPDATE projects
                SET
                    llm_provider = COALESCE(projects.llm_provider, tenants.llm_provider, 'openai'),
                    llm_model = COALESCE(projects.llm_model, tenants.llm_model, 'gpt-3.5-turbo'),
                    embedding_model = COALESCE(projects.embedding_model, tenants.embedding_model, 'sentence-transformers/all-MiniLM-L6-v2')
                FROM tenants
                WHERE projects.tenant_id = tenants.id
                  AND (projects.llm_provider IS NULL OR projects.llm_model IS NULL OR projects.embedding_model IS NULL)
                """
            )
        )
        conn.execute(
            text(
                """
                UPDATE projects
                SET
                    llm_provider = COALESCE(llm_provider, 'openai'),
                    llm_model = COALESCE(llm_model, 'gpt-3.5-turbo'),
                    embedding_model = COALESCE(embedding_model, 'sentence-transformers/all-MiniLM-L6-v2')
                WHERE llm_provider IS NULL OR llm_model IS NULL OR embedding_model IS NULL
                """
            )
        )
        conn.commit()

        for column_name in columns:
            try:
                conn.execute(text(f"ALTER TABLE projects ALTER COLUMN {column_name} SET NOT NULL"))
                conn.commit()
            except Exception:
                conn.rollback()
                logger.debug(f"Could not set NOT NULL on projects.{column_name}", exc_info=True)


def _ensure_query_project_id():
    """
    Ensure queries.project_id exists, is indexed, and backfilled from query_metadata when possible.
    """
    with engine.connect() as conn:
        column_exists = conn.execute(
            text(
                "SELECT 1 FROM information_schema.columns "
                "WHERE table_name = :tbl AND column_name = :col"
            ),
            {"tbl": "queries", "col": "project_id"},
        ).scalar()

        if not column_exists:
            conn.execute(text("ALTER TABLE queries ADD COLUMN project_id UUID"))
            conn.commit()
            logger.info("Added missing column 'project_id' to queries table")

        # Backfill from metadata JSON: {"project_id": "..."}
        try:
            conn.execute(
                text(
                    """
                    UPDATE queries
                    SET project_id = (query_metadata->>'project_id')::uuid
                    WHERE project_id IS NULL
                      AND query_metadata IS NOT NULL
                      AND query_metadata->>'project_id' ~* '^[0-9a-f-]{36}$'
                    """
                )
            )
            conn.commit()
        except Exception:
            conn.rollback()
            logger.debug("Could not backfill queries.project_id from metadata", exc_info=True)

        try:
            conn.execute(
                text(
                    "CREATE INDEX IF NOT EXISTS ix_queries_project_id ON queries (project_id)"
                )
            )
            conn.commit()
        except Exception:
            conn.rollback()
            logger.debug("Could not create ix_queries_project_id index", exc_info=True)


def _ensure_project_publishable_keys():
    """
    Ensure projects.publishable_key exists, is backfilled, unique, and non-null.
    """
    import secrets

    with engine.connect() as conn:
        column_exists = conn.execute(
            text(
                "SELECT 1 FROM information_schema.columns "
                "WHERE table_name = :tbl AND column_name = :col"
            ),
            {"tbl": "projects", "col": "publishable_key"},
        ).scalar()

        if not column_exists:
            conn.execute(text("ALTER TABLE projects ADD COLUMN publishable_key VARCHAR(128)"))
            conn.commit()
            logger.info("Added missing column 'publishable_key' to projects table")

        rows = conn.execute(
            text("SELECT id FROM projects WHERE publishable_key IS NULL OR publishable_key = ''")
        ).fetchall()
        for row in rows:
            for _ in range(5):
                key = f"pk_live_{secrets.token_urlsafe(32)}"
                exists = conn.execute(
                    text("SELECT 1 FROM projects WHERE publishable_key = :key"),
                    {"key": key},
                ).scalar()
                if exists:
                    continue
                conn.execute(
                    text("UPDATE projects SET publishable_key = :key WHERE id = :id"),
                    {"key": key, "id": row[0]},
                )
                conn.commit()
                break
            else:
                raise RuntimeError("Failed to backfill a unique publishable key for project")

        conn.execute(
            text(
                "CREATE UNIQUE INDEX IF NOT EXISTS ix_projects_publishable_key "
                "ON projects (publishable_key)"
            )
        )
        conn.commit()

        conn.execute(
            text("ALTER TABLE projects ALTER COLUMN publishable_key SET NOT NULL")
        )
        conn.commit()


def drop_tables():
    """
    Drop all database tables (use with caution!)
    """
    try:
        Base.metadata.drop_all(bind=engine)
        logger.warning("All database tables dropped")
        
    except Exception as e:
        logger.error(f"Table dropping failed: {e}")
        raise