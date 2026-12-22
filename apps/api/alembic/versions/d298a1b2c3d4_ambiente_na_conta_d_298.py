"""ambiente na conta (D-298)

O ambiente (Engenharia ou Oficina) passa a acompanhar a conta, como a cor e o
contraste (D-249). Aditiva: uma coluna que aceita NULL, que significa "a conta
nunca disse"; nenhuma linha existente muda.

Revision ID: d298a1b2c3d4
Revises: d279b4c2e8a1
Create Date: 2026-12-22 12:00:00
"""
from __future__ import annotations

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "d298a1b2c3d4"
down_revision: Union[str, None] = "d279b4c2e8a1"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("user_appearance", sa.Column("ambience", sa.String(length=16), nullable=True))


def downgrade() -> None:
    with op.batch_alter_table("user_appearance") as batch:
        batch.drop_column("ambience")
