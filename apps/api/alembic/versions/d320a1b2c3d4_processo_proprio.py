"""processo próprio (D-320)

Um processo passa a poder ter dono e a dizer de qual foi copiado. Aditiva: as duas
colunas aceitam NULL, e toda linha existente continua sendo do catálogo comum.

Revision ID: d320a1b2c3d4
Revises: d304c5d6e7f8
Create Date: 2026-12-28 12:00:00
"""
from __future__ import annotations

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "d320a1b2c3d4"
down_revision: Union[str, None] = "d304c5d6e7f8"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    with op.batch_alter_table("process") as batch:
        batch.add_column(sa.Column("owner_id", sa.Integer(), nullable=True))
        batch.add_column(sa.Column("copied_from_id", sa.Integer(), nullable=True))
        batch.create_foreign_key(
            "fk_process_owner_id", "user", ["owner_id"], ["id"], ondelete="CASCADE"
        )
        batch.create_foreign_key(
            "fk_process_copied_from_id", "process", ["copied_from_id"], ["id"], ondelete="SET NULL"
        )
        batch.create_index("ix_process_owner_id", ["owner_id"], unique=False)
        batch.create_index("ix_process_copied_from_id", ["copied_from_id"], unique=False)


def downgrade() -> None:
    # Without the owner column a person's process would read as everybody's: they go
    # first, with what hangs from them.
    own = "(SELECT id FROM process WHERE owner_id IS NOT NULL)"
    for table in ("favorite", "recent_record", "tray_item", "material_process", "process_attribute_value"):
        op.execute(f"DELETE FROM {table} WHERE process_id IN {own}")
    op.execute("UPDATE process SET copied_from_id = NULL")
    op.execute("DELETE FROM process WHERE owner_id IS NOT NULL")
    with op.batch_alter_table("process") as batch:
        batch.drop_index("ix_process_copied_from_id")
        batch.drop_index("ix_process_owner_id")
        batch.drop_constraint("fk_process_copied_from_id", type_="foreignkey")
        batch.drop_constraint("fk_process_owner_id", type_="foreignkey")
        batch.drop_column("copied_from_id")
        batch.drop_column("owner_id")
