"""Add publishable_key to projects

Revision ID: 20261121_add_publishable_key
Revises:
Create Date: 2026-11-21
"""

from alembic import op
import sqlalchemy as sa
import secrets


# revision identifiers, used by Alembic.
revision = "20261121_add_publishable_key"
down_revision = None
branch_labels = None
depends_on = None


PUBLISHABLE_KEY_PREFIX = "pk_live_"


def _generate_publishable_key() -> str:
    return f"{PUBLISHABLE_KEY_PREFIX}{secrets.token_urlsafe(32)}"


def upgrade() -> None:
    op.add_column("projects", sa.Column("publishable_key", sa.String(length=128), nullable=True))

    bind = op.get_bind()
    projects = bind.execute(sa.text("SELECT id FROM projects WHERE publishable_key IS NULL")).fetchall()
    for row in projects:
        bind.execute(
            sa.text("UPDATE projects SET publishable_key = :key WHERE id = :id"),
            {"key": _generate_publishable_key(), "id": row[0]},
        )

    op.alter_column("projects", "publishable_key", nullable=False)
    op.create_index("ix_projects_publishable_key", "projects", ["publishable_key"], unique=True)


def downgrade() -> None:
    op.drop_index("ix_projects_publishable_key", table_name="projects")
    op.drop_column("projects", "publishable_key")
