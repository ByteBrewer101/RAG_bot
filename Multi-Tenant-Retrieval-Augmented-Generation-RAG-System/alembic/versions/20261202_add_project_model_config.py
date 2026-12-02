"""Add project-level model configuration

Revision ID: 20261202_add_project_model_config
Revises: 20261121_add_publishable_key
Create Date: 2026-12-02
"""

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = "20261202_add_project_model_config"
down_revision = "20261121_add_publishable_key"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "projects",
        sa.Column("llm_provider", sa.String(length=50), nullable=True),
    )
    op.add_column(
        "projects",
        sa.Column("llm_model", sa.String(length=100), nullable=True),
    )
    op.add_column(
        "projects",
        sa.Column("embedding_model", sa.String(length=100), nullable=True),
    )

    bind = op.get_bind()
    # Backfill from tenant config when available; fall back to defaults.
    bind.execute(
        sa.text(
            """
            UPDATE projects
            SET
                llm_provider = COALESCE(projects.llm_provider, tenants.llm_provider, 'openai'),
                llm_model = COALESCE(projects.llm_model, tenants.llm_model, 'gpt-3.5-turbo'),
                embedding_model = COALESCE(projects.embedding_model, tenants.embedding_model, 'sentence-transformers/all-MiniLM-L6-v2')
            FROM tenants
            WHERE projects.tenant_id = tenants.id
            """
        )
    )
    bind.execute(
        sa.text(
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

    op.alter_column("projects", "llm_provider", nullable=False)
    op.alter_column("projects", "llm_model", nullable=False)
    op.alter_column("projects", "embedding_model", nullable=False)


def downgrade() -> None:
    op.drop_column("projects", "embedding_model")
    op.drop_column("projects", "llm_model")
    op.drop_column("projects", "llm_provider")
