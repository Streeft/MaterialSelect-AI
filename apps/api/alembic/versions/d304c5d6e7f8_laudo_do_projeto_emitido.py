"""laudo do projeto emitido (D-304)

O laudo emitido passa a poder ser de um projeto com peças, além de um estudo.
Aditiva: ``assembly_id`` aceita NULL e ``subject_kind`` nasce "estudo", que é o
que toda linha existente é. Nenhum documento emitido muda.

Revision ID: d304c5d6e7f8
Revises: d298a1b2c3d4
Create Date: 2026-12-23 14:00:00
"""
from __future__ import annotations

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "d304c5d6e7f8"
down_revision: Union[str, None] = "d298a1b2c3d4"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    with op.batch_alter_table("issued_report") as batch:
        batch.add_column(sa.Column("assembly_id", sa.Integer(), nullable=True))
        batch.add_column(
            sa.Column(
                "subject_kind", sa.String(length=16), nullable=False, server_default="estudo"
            )
        )
        batch.create_foreign_key(
            "fk_issued_report_assembly_id", "assembly", ["assembly_id"], ["id"], ondelete="SET NULL"
        )
        batch.create_index("ix_issued_report_assembly_id", ["assembly_id"], unique=False)
        batch.create_unique_constraint(
            "uq_issued_report_assembly_version", ["project_id", "assembly_id", "version"]
        )


def downgrade() -> None:
    # Without the columns a project's laudo would read as a study's: they go with them.
    op.execute("DELETE FROM issued_report WHERE subject_kind = 'projeto'")
    with op.batch_alter_table("issued_report") as batch:
        batch.drop_constraint("uq_issued_report_assembly_version", type_="unique")
        batch.drop_index("ix_issued_report_assembly_id")
        batch.drop_constraint("fk_issued_report_assembly_id", type_="foreignkey")
        batch.drop_column("subject_kind")
        batch.drop_column("assembly_id")
