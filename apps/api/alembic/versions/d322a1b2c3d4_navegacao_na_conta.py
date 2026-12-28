"""fixados e recentes na conta (D-322)

Tabela nova, uma linha por pessoa. Nada do que existe muda.

Revision ID: d322a1b2c3d4
Revises: d320a1b2c3d4
Create Date: 2026-12-28 15:00:00
"""
from __future__ import annotations

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "d322a1b2c3d4"
down_revision: Union[str, None] = "d320a1b2c3d4"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "user_navigation",
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("pinned", sa.JSON(none_as_null=True), nullable=True),
        sa.Column("recents", sa.JSON(none_as_null=True), nullable=True),
        sa.Column("pinned_maps", sa.JSON(none_as_null=True), nullable=True),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["user.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("user_id"),
    )


def downgrade() -> None:
    op.drop_table("user_navigation")
