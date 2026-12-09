"""The ``is_demo`` flags behind an answer, read in two small queries (D-265).

The selection and the maps hold snapshots, not ORM rows with their values and
sources loaded, so the flags come from the database: the distinct ``is_demo`` of
the records used and of the sources their present values cite. ``DISTINCT``
keeps each answer to at most two booleans, whatever the size of the catalogue.
The ids always come from an answer already filtered by visibility, so this
repository does not filter again.
"""

from __future__ import annotations

from collections.abc import Collection

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.material import Material
from app.models.material_property_value import MaterialPropertyValue
from app.models.process import Process
from app.models.source import Source


class DemoFlagRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def material_flags(self, material_ids: Collection[int]) -> list[bool]:
        if not material_ids:
            return []
        stmt = select(Material.is_demo).where(Material.id.in_(material_ids)).distinct()
        return [bool(v) for v in self.db.scalars(stmt).all()]

    def source_flags(self, material_ids: Collection[int]) -> list[bool]:
        """``is_demo`` of the sources cited by the present values of these materials."""
        if not material_ids:
            return []
        stmt = (
            select(Source.is_demo)
            .join(MaterialPropertyValue, MaterialPropertyValue.source_id == Source.id)
            .where(
                MaterialPropertyValue.material_id.in_(material_ids),
                MaterialPropertyValue.is_missing.is_(False),
            )
            .distinct()
        )
        return [bool(v) for v in self.db.scalars(stmt).all()]

    def process_flags(self, process_ids: Collection[int]) -> list[bool]:
        if not process_ids:
            return []
        stmt = select(Process.is_demo).where(Process.id.in_(process_ids)).distinct()
        return [bool(v) for v in self.db.scalars(stmt).all()]
