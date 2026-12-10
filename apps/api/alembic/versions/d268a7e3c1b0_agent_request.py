"""agent_request d 268

Revision ID: d268a7e3c1b0
Revises: ba2af8a23955
Create Date: 2026-12-10 12:00:00.000000
"""

from __future__ import annotations

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = "d268a7e3c1b0"
down_revision: Union[str, None] = "ba2af8a23955"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "agent_request",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("tool", sa.String(length=32), nullable=True),
        sa.Column("route", sa.String(length=16), nullable=False),
        sa.Column("text", sa.Text(), nullable=False),
        sa.Column("answered_by", sa.String(length=8), nullable=False),
        sa.Column("outcome", sa.String(length=32), nullable=False),
        sa.Column("plan_snapshot", sa.JSON(), nullable=True),
        sa.PrimaryKeyConstraint("id"),
    )
    with op.batch_alter_table("agent_request", schema=None) as batch_op:
        batch_op.create_index(
            batch_op.f("ix_agent_request_created_at"), ["created_at"], unique=False
        )
        batch_op.create_index(batch_op.f("ix_agent_request_outcome"), ["outcome"], unique=False)


def downgrade() -> None:
    with op.batch_alter_table("agent_request", schema=None) as batch_op:
        batch_op.drop_index(batch_op.f("ix_agent_request_outcome"))
        batch_op.drop_index(batch_op.f("ix_agent_request_created_at"))
    op.drop_table("agent_request")
