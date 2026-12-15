"""Add project_id to queries for project usage tracking

Revision ID: 20261214_add_query_project_id
Revises: 20261202_add_project_model_config
Create Date: 2026-12-14
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


# revision identifiers, used by Alembic.
revision = "20261214_add_query_project_id"
down_revision = "20261202_add_project_model_config"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "queries",
        sa.Column("project_id", postgresql.UUID(as_uuid=True), nullable=True),
    )
    op.create_index("ix_queries_project_id", "queries", ["project_id"], unique=False)
    op.create_foreign_key(
        "fk_queries_project_id_projects",
        "queries",
        "projects",
        ["project_id"],
        ["id"],
        ondelete="SET NULL",
    )

    bind = op.get_bind()
    bind.execute(
        sa.text(
            """
            UPDATE queries
            SET project_id = (query_metadata->>'project_id')::uuid
            WHERE project_id IS NULL
              AND query_metadata IS NOT NULL
              AND query_metadata->>'project_id' ~* '^[0-9a-f-]{36}$'
            """
        )
    )


def downgrade() -> None:
    op.drop_constraint("fk_queries_project_id_projects", "queries", type_="foreignkey")
    op.drop_index("ix_queries_project_id", table_name="queries")
    op.drop_column("queries", "project_id")
