"""Data-access layer for the audit trail (M2)."""

from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.audit import AuditEvent
from app.models.enums import AuditEntityType
from app.models.material import Material
from app.models.process import Process

#: Entity types that belong to one project: their rows carry a ``project_id``
#: snapshot and are listed only to that project (the catalogue types are shared).
PROJECT_SCOPED_TYPES = (
    AuditEntityType.SELECTION_STUDY,
    AuditEntityType.REPORT_DELIVERY,
    AuditEntityType.ISSUED_REPORT,
)


class AuditRepository:
    """Writes and lists ``AuditEvent`` rows."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def add(self, event: AuditEvent) -> None:
        self.db.add(event)

    def list_events(
        self,
        *,
        entity_type: AuditEntityType | None = None,
        entity_id: int | None = None,
        project_id: int,
        viewer_id: int,
        limit: int = 50,
        offset: int = 0,
    ) -> list[AuditEvent]:
        """Most recent first; optionally narrowed to one entity type/id.

        ``project_id`` is mandatory and enforces the same privacy boundary as
        every other project-scoped query: a ``SELECTION_STUDY`` or ``REPORT_DELIVERY``
        row is visible only when its own ``project_id`` snapshot matches the
        caller's. Catalogue entity types (material, material_class,
        property_definition, performance_index) have no owner and stay
        visible to any logged-in user, same as the endpoints that read them —
        except a material that is someone else's own record (P1-4, D-62): its
        events would name the record and its owner's e-mail to a reader the
        material endpoints answer 404, and in open access mode (D-83) that
        reader is any classmate.
        """
        others_records = select(Material.id).where(
            Material.owner_id.is_not(None), Material.owner_id != viewer_id
        )
        # D-320: a process is told apart by what this reader *may* see, because the
        # visibility filter already hides a stranger's row from this very query.
        visible_processes = select(Process.id)
        stmt = select(AuditEvent).where(
            AuditEvent.entity_type.not_in(PROJECT_SCOPED_TYPES)
            | (AuditEvent.project_id == project_id),
            ~(
                (AuditEvent.entity_type == AuditEntityType.MATERIAL)
                & AuditEvent.entity_id.in_(others_records)
            ),
            (AuditEvent.entity_type != AuditEntityType.PROCESS)
            | AuditEvent.entity_id.in_(visible_processes),
        )
        if entity_type is not None:
            stmt = stmt.where(AuditEvent.entity_type == entity_type)
        if entity_id is not None:
            stmt = stmt.where(AuditEvent.entity_id == entity_id)
        stmt = stmt.order_by(AuditEvent.created_at.desc(), AuditEvent.id.desc())
        stmt = stmt.limit(limit).offset(offset)
        return list(self.db.execute(stmt).scalars().all())
