"""A person's own processes: create, duplicate, edit and withdraw (D-320).

The shared process catalogue stays read-only: every write here is about a record
whose ``owner_id`` is the caller. Another person's process is never found — the
visibility filter hides it (``app.repositories.process_visibility``) — so it
answers the same 404 as one that does not exist (D-62).

Numbers follow the catalogue's rules: the original value and unit are kept, the
canonical ones come from ``units.py``, and absence is a state, never a zero.
"""

from __future__ import annotations

import secrets
from typing import Any

from sqlalchemy import inspect, select
from sqlalchemy.orm import Session, selectinload

from app.calculations.units import UnitError
from app.domain.data_quality import build_interval_value, build_scalar_value, missing_value
from app.domain.errors import ConflictError, NotFoundError, ValidationError
from app.domain.slug import slugify
from app.models.enums import AuditAction, AuditEntityType, ProcessAttributeKind
from app.models.material import Material
from app.models.process import Process, ProcessClass
from app.models.process_attribute import ProcessAttributeDefinition, ProcessAttributeValue
from app.models.user import User
from app.repositories.audit_repository import AuditRepository
from app.repositories.material_repository import MaterialRepository
from app.repositories.visibility import visible_materials
from app.schemas.process import ProcessAttributeValueIn, ProcessDetailOut, ProcessIn
from app.services.audit_service import diff_fields, record_change
from app.services.process_service import ProcessService

NOT_FOUND = "Processo não encontrado. Ele pode ter sido apagado."
READ_ONLY = "Um processo do catálogo não é editado. Duplique e edite a sua cópia."


def _new_slug(name: str) -> str:
    """The address of an own process. The random tail keeps it from ever taking a
    slug the shared catalogue may bring later, and from being guessed."""
    return f"{slugify(name)[:140].strip('-') or 'processo'}-p{secrets.token_hex(4)}"


class ProcessRecordService:
    """Writes to the caller's own processes."""

    def __init__(self, db: Session, user: User) -> None:
        self.db = db
        self.user = user
        self.sources = MaterialRepository(db, user.id)

    # --- operations -------------------------------------------------------

    def create(self, payload: ProcessIn) -> ProcessDetailOut:
        name = payload.name.strip()
        self._check_identity(name, payload.class_id)
        process = Process(
            name=name,
            slug=_new_slug(name),
            class_id=payload.class_id,
            description=payload.description,
            is_demo=False,
            owner_id=self.user.id,
        )
        process.attribute_values = self._values(payload.values, is_demo=False)
        process.materials = self._materials(payload.material_ids or [])
        self.db.add(process)
        self.db.flush()
        return self._saved(process, AuditAction.CRIADO)

    def duplicate(self, slug: str) -> ProcessDetailOut:
        """An editable copy of any process the caller can read.

        The catalogue's own are allowed, unlike a material (D-122): nobody has a
        process of their own to start from otherwise. Every value is copied as
        stored, with its source and quality, and the copy stays marked as
        demonstration data when the original is.
        """
        original = self._find(slug)
        name = self._copy_name(original.name)
        copy = Process(
            name=name,
            slug=_new_slug(name),
            class_id=original.class_id,
            description=original.description,
            is_demo=original.is_demo,
            owner_id=self.user.id,
            copied_from_id=original.id,
        )
        copy.attribute_values = [_copy_value(v) for v in original.attribute_values]
        copy.materials = self._materials([m.id for m in original.materials], strict=False)
        self.db.add(copy)
        self.db.flush()
        return self._saved(copy, AuditAction.CRIADO)

    def update(self, slug: str, payload: ProcessIn) -> ProcessDetailOut:
        """Replace the record. ``material_ids`` left out keeps the links as they are."""
        process = self._own(slug)
        name = payload.name.strip()
        self._check_identity(name, payload.class_id, exclude_id=process.id)
        before = self._snapshot(process)

        process.name = name
        process.class_id = payload.class_id
        process.description = payload.description
        new_values = self._values(payload.values, is_demo=process.is_demo)
        # Deleted before the new ones go in: one value per attribute is a constraint
        # of the table, and a single flush would insert first.
        process.attribute_values.clear()
        self.db.flush()
        process.attribute_values = new_values
        if payload.material_ids is not None:
            process.materials = self._materials(payload.material_ids)
        self.db.flush()
        self.db.expire(process)
        return self._saved(process, AuditAction.ATUALIZADO, before)

    def withdraw(self, slug: str) -> None:
        """Take the record out of every screen; a saved study keeps its history."""
        process = self._own(slug)
        process.is_active = False
        self._audit(process, AuditAction.EXCLUIDO)
        self.db.commit()

    # --- reading ----------------------------------------------------------

    def _find(self, slug: str) -> Process:
        process = (
            self.db.execute(
                select(Process)
                .options(
                    selectinload(Process.attribute_values).joinedload(
                        ProcessAttributeValue.attribute
                    ),
                    selectinload(Process.materials),
                )
                .where(Process.slug == slug, Process.is_active.is_(True))
            )
            .scalars()
            .one_or_none()
        )
        if process is None:
            raise NotFoundError(NOT_FOUND)
        return process

    def _own(self, slug: str) -> Process:
        process = self._find(slug)
        if process.owner_id != self.user.id:
            raise ValidationError(READ_ONLY)
        return process

    def _name_taken(self, name: str, exclude_id: int | None = None) -> bool:
        stmt = select(Process.id).where(Process.name == name, Process.is_active.is_(True))
        if exclude_id is not None:
            stmt = stmt.where(Process.id != exclude_id)
        return self.db.execute(stmt).first() is not None

    def _copy_name(self, name: str) -> str:
        for attempt in range(1, 100):
            suffix = " (cópia)" if attempt == 1 else f" (cópia {attempt})"
            candidate = f"{name[: 200 - len(suffix)]}{suffix}"
            if not self._name_taken(candidate):
                return candidate
        raise ConflictError(
            f"Já existem muitas cópias de “{name}”. Apague alguma antes de duplicar de novo."
        )

    # --- building ---------------------------------------------------------

    def _check_identity(self, name: str, class_id: int, exclude_id: int | None = None) -> None:
        if not name:
            raise ValidationError("Dê um nome ao processo.")
        if self.db.get(ProcessClass, class_id) is None:
            raise NotFoundError("Família não encontrada. Escolha outra.")
        if self._name_taken(name, exclude_id):
            raise ConflictError(f"Já existe um processo chamado “{name}”. Escolha outro nome.")

    def _materials(self, ids: list[int], *, strict: bool = True) -> list[Material]:
        """The materials these ids name, among those the caller may read."""
        wanted = set(ids)
        if not wanted:
            return []
        rows = list(
            self.db.execute(
                select(Material)
                .where(Material.is_active.is_(True), visible_materials(self.user.id))
                .where(Material.id.in_(wanted))
            ).scalars()
        )
        if strict and len(rows) != len(wanted):
            raise NotFoundError("Um dos materiais não foi encontrado. Atualize a página.")
        return rows

    def _values(
        self, items: list[ProcessAttributeValueIn], *, is_demo: bool
    ) -> list[ProcessAttributeValue]:
        slugs = [item.attribute_slug for item in items]
        if len(set(slugs)) != len(slugs):
            raise ValidationError("O mesmo atributo aparece duas vezes. Deixe um só.")
        definitions = {
            a.slug: a
            for a in self.db.execute(
                select(ProcessAttributeDefinition).where(ProcessAttributeDefinition.slug.in_(slugs))
            ).scalars()
        }
        sources = self.sources.get_sources_by_labels(
            i.source_label for i in items if i.source_label
        )
        rows = []
        for item in items:
            attribute = definitions.get(item.attribute_slug)
            if attribute is None:
                raise NotFoundError(f"Atributo não encontrado: {item.attribute_slug}")
            row = self._value(item, attribute)
            label = (item.source_label or "").strip()
            if label:
                if label not in sources:
                    sources[label] = self.sources.get_or_create_source(label, is_demo=is_demo)
                row.source_id = sources[label].id
            rows.append(row)
        return rows

    @staticmethod
    def _value(
        item: ProcessAttributeValueIn, attribute: ProcessAttributeDefinition
    ) -> ProcessAttributeValue:
        """One stored value: the shape is the attribute's, never the client's."""
        labels: list[str] = []
        try:
            if item.is_missing:
                nv = missing_value()
            elif attribute.kind is ProcessAttributeKind.DISCRETO:
                labels = [label for label in attribute.allowed_labels if label in item.labels]
                if not labels or len(labels) != len(set(item.labels)):
                    raise ValidationError(f"Escolha opções da lista em “{attribute.name}”.")
                nv = missing_value()
            elif attribute.kind is ProcessAttributeKind.ENVELOPE:
                if item.value_min is None or item.value_max is None or not item.unit:
                    raise ValidationError(
                        f"Preencha mínimo, máximo e unidade em “{attribute.name}”."
                    )
                nv = build_interval_value(
                    item.value_min,
                    item.value_max,
                    item.unit,
                    attribute.canonical_unit,
                    value_typical=item.value_typical,
                )
            else:
                if item.value is None or not item.unit:
                    raise ValidationError(f"Preencha valor e unidade em “{attribute.name}”.")
                nv = build_scalar_value(item.value, item.unit, attribute.canonical_unit)
        except (UnitError, ValueError) as exc:
            raise ValidationError(f"{attribute.name}: {exc}") from exc
        return ProcessAttributeValue(
            attribute_id=attribute.id,
            value_scalar=nv.value_scalar,
            value_min=nv.value_min,
            value_max=nv.value_max,
            value_typical=nv.value_typical,
            labels=labels,
            original_unit=nv.original_unit,
            normalized_value=nv.normalized_value,
            normalized_min=nv.normalized_min,
            normalized_max=nv.normalized_max,
            canonical_unit=nv.canonical_unit,
            conversion_method=nv.conversion_method,
            uncertainty=item.uncertainty,
            measurement_condition=item.measurement_condition,
            notes=item.notes,
            data_quality=item.data_quality,
            is_missing=item.is_missing,
        )

    # --- saving -----------------------------------------------------------

    @staticmethod
    def _snapshot(process: Process) -> dict[str, Any]:
        return {
            "name": process.name,
            "class_id": process.class_id,
            "description": process.description,
            "materials": sorted(m.id for m in process.materials),
            **{
                v.attribute.slug: (
                    "ausente"
                    if v.is_missing
                    else ", ".join(v.labels)
                    or f"{v.value_scalar if v.value_scalar is not None else f'{v.value_min}–{v.value_max}'} "
                    f"{v.original_unit}"
                )
                for v in process.attribute_values
            },
        }

    def _audit(self, process: Process, action: AuditAction, changes: dict | None = None) -> None:
        record_change(
            AuditRepository(self.db),
            self.user,
            entity_type=AuditEntityType.PROCESS,
            entity_id=process.id,
            entity_label=process.name,
            action=action,
            changes=changes,
        )

    def _saved(
        self, process: Process, action: AuditAction, before: dict[str, Any] | None = None
    ) -> ProcessDetailOut:
        changes = diff_fields(before, self._snapshot(process)) if before is not None else None
        if before is None or changes:
            self._audit(process, action, changes)
        slug = process.slug
        self.db.commit()
        self.db.expire_all()
        return ProcessService(self.db).get_process(slug)


def _copy_value(value: ProcessAttributeValue) -> ProcessAttributeValue:
    """Every stored column, untouched: the trail is copied, not rebuilt."""
    skip = {"id", "process_id", "created_at"}
    columns = inspect(ProcessAttributeValue).column_attrs
    return ProcessAttributeValue(
        **{c.key: getattr(value, c.key) for c in columns if c.key not in skip}
    )
