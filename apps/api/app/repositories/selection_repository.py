"""Data access for the selection pipeline: materials snapshot, indices, studies."""

from __future__ import annotations

from dataclasses import dataclass, field

from sqlalchemy import func, select
from sqlalchemy.orm import Session, aliased, joinedload, selectinload

from app.domain.composition import EntryFacts
from app.models.material import Material
from app.models.material_class import MaterialClass
from app.models.material_composition import MaterialCompositionEntry
from app.models.material_property_value import MaterialPropertyValue
from app.models.performance_index import PerformanceIndex
from app.models.process import MaterialProcess, Process, ProcessClass
from app.models.process_attribute import (
    ProcessAttributeDefinition,
    ProcessAttributeValue,
)
from app.models.property_definition import PropertyDefinition
from app.models.selection import SelectionRun, SelectionStudy
from app.repositories.visibility import computed_crystals, visible_materials


@dataclass(slots=True)
class MaterialRow:
    """What the selection snapshot reads from one material (D-231)."""

    id: int
    name: str
    keywords: list[str]
    class_name: str
    class_slug: str
    values: dict[str, float] = field(default_factory=dict)


class SelectionRepository:
    """Queries backing filtering, indices, ranking and saved studies.

    ``viewer_id`` decides which materials reach the snapshot (P1-4). A person's
    own records take part in their selections, charts and reports exactly as
    catalogue rows do — that is the whole point of having them — and nobody
    else's ever appear. It defaults to ``None``, the shared catalogue alone.
    """

    def __init__(self, db: Session, viewer_id: int | None = None) -> None:
        self.db = db
        self.viewer_id = viewer_id

    # --- snapshot / lookups ----------------------------------------------

    def active_material_rows(self) -> list[MaterialRow]:
        """Every active, visible material as the selection snapshot needs it (D-231).

        Two plain queries — the materials with their class, then the present
        canonical values — instead of an ORM object per stored value: with the
        full demo catalogue that is 32 thousand ``MaterialPropertyValue``
        instances, which made each funnel or run hold well over 100 MB while it
        ran. The snapshot never read anything else from them: a value counts
        when it is not a declared absence and has a canonical number (D-24),
        exactly the ``WHERE`` below.
        """
        stmt = (
            select(
                Material.id,
                Material.name,
                Material.keywords,
                MaterialClass.name,
                MaterialClass.slug,
            )
            .join(MaterialClass, Material.class_id == MaterialClass.id)
            .where(Material.is_active.is_(True))
            .where(visible_materials(self.viewer_id))
            # ``id`` breaks ties: the demo catalogue repeats names (the releases
            # of D-108), and two queries must list them in the same order.
            .order_by(Material.name, Material.id)
        )
        rows = [
            MaterialRow(
                id=mid,
                name=name,
                keywords=list(keywords or []),
                class_name=class_name,
                class_slug=class_slug,
                values={},
            )
            for mid, name, keywords, class_name, class_slug in self.db.execute(stmt).all()
        ]
        by_id = {row.id: row for row in rows}
        values = (
            select(
                MaterialPropertyValue.material_id,
                PropertyDefinition.slug,
                MaterialPropertyValue.normalized_value,
            )
            .join(PropertyDefinition, PropertyDefinition.id == MaterialPropertyValue.property_id)
            .join(Material, Material.id == MaterialPropertyValue.material_id)
            .where(Material.is_active.is_(True))
            .where(visible_materials(self.viewer_id))
            .where(MaterialPropertyValue.is_missing.is_(False))
            .where(MaterialPropertyValue.normalized_value.is_not(None))
        )
        for material_id, slug, value in self.db.execute(values):
            row = by_id.get(material_id)
            if row is not None:
                row.values[slug] = value
        return rows

    def computed_crystal_ids(self) -> set[int]:
        """Active crystals a study leaves out unless it names them (D-309)."""
        stmt = select(Material.id).where(Material.is_active.is_(True), computed_crystals())
        return set(self.db.execute(stmt).scalars())

    def composition_facts_by_material(
        self,
    ) -> dict[int, dict[str | None, dict[str, EntryFacts]]]:
        """Declared composition of every **visible**, active material (TM2-b).

        Per condition (TM2-c, ``None`` = no condition stated), then per element.
        Canonical numbers only, as ``app.domain.composition.evaluate_material``
        reads them. A material with no row is simply absent from the result — the
        caller reads that as "no composition registered", never as zero. Rows of
        materials the viewer cannot see are never selected (D-62).
        """
        visible = (
            select(Material.id)
            .where(Material.is_active.is_(True))
            .where(visible_materials(self.viewer_id))
        )
        rows = self.db.execute(
            select(
                MaterialCompositionEntry.material_id,
                MaterialCompositionEntry.condition_label,
                MaterialCompositionEntry.element,
                MaterialCompositionEntry.is_balance,
                MaterialCompositionEntry.is_missing,
                MaterialCompositionEntry.normalized_min,
                MaterialCompositionEntry.normalized_max,
                MaterialCompositionEntry.normalized_nominal,
            ).where(MaterialCompositionEntry.material_id.in_(visible))
        ).all()
        facts: dict[int, dict[str | None, dict[str, EntryFacts]]] = {}
        for material_id, label, element, is_balance, is_missing, low, high, nominal in rows:
            facts.setdefault(material_id, {}).setdefault(label, {})[element] = EntryFacts(
                is_balance=is_balance,
                is_missing=is_missing,
                normalized_min=low,
                normalized_max=high,
                normalized_nominal=nominal,
            )
        return facts

    def list_properties(self) -> list[PropertyDefinition]:
        stmt = select(PropertyDefinition).order_by(PropertyDefinition.slug)
        return list(self.db.execute(stmt).scalars().all())

    def class_parents(self) -> dict[str, str | None]:
        """Every class slug mapped to its parent's slug (``None`` at a root).

        Two columns of the whole taxonomy — dozens of rows, not a join per
        material — which is what lets ``app.domain.taxonomy.lineages`` give a
        Tree stage the ancestry a snapshot needs.
        """
        parent = aliased(MaterialClass)
        stmt = select(MaterialClass.slug, parent.slug).join(
            parent, MaterialClass.parent_id == parent.id, isouter=True
        )
        return {row[0]: row[1] for row in self.db.execute(stmt).all()}

    def class_names(self) -> dict[str, str]:
        """Every class slug mapped to its display name — for a document that
        should say "Metais", not "metais"."""
        stmt = select(MaterialClass.slug, MaterialClass.name)
        return {row[0]: row[1] for row in self.db.execute(stmt).all()}

    # --- process universe (P0-2) ------------------------------------------

    def process_class_parents(self) -> dict[str, str | None]:
        """Every process-class slug mapped to its parent's slug (``None`` at a root).

        The process-side twin of ``class_parents``, and read the same way: two
        columns of the whole taxonomy, fed to ``app.domain.taxonomy.lineages`` so
        a process stage can pick a folder and mean everything under it.
        """
        parent = aliased(ProcessClass)
        stmt = select(ProcessClass.slug, parent.slug).join(
            parent, ProcessClass.parent_id == parent.id, isouter=True
        )
        return {row[0]: row[1] for row in self.db.execute(stmt).all()}

    def process_reach_by_material(self) -> dict[int, list[tuple[str, str]]]:
        """Every material↔process link as ``{material_id: [(process, class)]}``.

        One statement for the whole join, not one per material: this feeds the
        snapshot, and the snapshot is built for the entire active catalogue on
        every selection run.

        Inactive processes are left out, matching what
        ``active_material_rows`` does on the other side — a process
        withdrawn from the catalogue must not keep admitting materials.
        """
        stmt = (
            select(MaterialProcess.material_id, Process.slug, ProcessClass.slug)
            .join(Process, Process.id == MaterialProcess.process_id)
            .join(ProcessClass, ProcessClass.id == Process.class_id)
            .where(Process.is_active.is_(True))
            .order_by(MaterialProcess.material_id, Process.slug)
        )
        reach: dict[int, list[tuple[str, str]]] = {}
        for material_id, process_slug, class_slug in self.db.execute(stmt).all():
            reach.setdefault(material_id, []).append((process_slug, class_slug))
        return reach

    def list_active_processes_with_class(self) -> list[Process]:
        """Active processes with their class and attribute values eager-loaded —
        the process universe's answer to ``active_material_rows``.

        The values arrived with P0-4; until then a process had no attribute at
        all, and a limit stage in a process study silently admitted nobody
        because it resolved its slugs against the *material* catalogue against a
        snapshot whose ``values`` was empty by construction.

        ``selectinload`` for the values rather than a join, so a process with a
        dozen attributes does not multiply its own row a dozen times the way the
        class join would.
        """
        stmt = (
            select(Process)
            .options(
                joinedload(Process.process_class),
                selectinload(Process.attribute_values).joinedload(ProcessAttributeValue.attribute),
            )
            .where(Process.is_active.is_(True))
            .order_by(Process.name)
        )
        return list(self.db.execute(stmt).scalars().unique().all())

    def processes_with_attributes(self, process_ids: list[int]) -> list[Process]:
        """The named processes with their attribute values, definitions and sources
        loaded — the export's provenance query for a process study (P0-4).

        By id and not the whole catalogue, mirroring
        ``ChartRepository.list_materials(material_ids=...)`` on the other side: the
        provenance sheet traces the candidates, and loading every process to print
        a handful would grow with the catalogue for no reader's benefit.
        """
        if not process_ids:
            return []
        stmt = (
            select(Process)
            .options(
                joinedload(Process.process_class),
                selectinload(Process.attribute_values).joinedload(ProcessAttributeValue.attribute),
                selectinload(Process.attribute_values).joinedload(ProcessAttributeValue.source),
            )
            .where(Process.id.in_(process_ids))
            .order_by(Process.name)
        )
        return list(self.db.execute(stmt).scalars().unique().all())

    def list_process_attributes(self) -> list[ProcessAttributeDefinition]:
        """The process attribute catalogue (P0-4).

        The process universe's counterpart to ``list_properties``, and a
        separate call for the reason the tables are separate: a material
        property picker that could reach "faixa de massa" would be offering a
        process capability as a material property.
        """
        stmt = select(ProcessAttributeDefinition).order_by(ProcessAttributeDefinition.name)
        return list(self.db.execute(stmt).scalars().all())

    def material_reach_by_process(self) -> dict[int, list[str]]:
        """Every link as ``{process_id: [material class slug]}`` (P0-3).

        The mirror of ``process_reach_by_material``, and read the same way: one
        statement for the whole join, because the snapshot is built for the
        entire active catalogue on every run. Inactive **materials** are left
        out — a material withdrawn from the catalogue must not keep a process
        admissible on its account.
        """
        stmt = (
            select(MaterialProcess.process_id, MaterialClass.slug)
            .join(Material, Material.id == MaterialProcess.material_id)
            .join(MaterialClass, MaterialClass.id == Material.class_id)
            .where(Material.is_active.is_(True))
            .where(visible_materials(self.viewer_id))
            .order_by(MaterialProcess.process_id)
        )
        reach: dict[int, list[str]] = {}
        for process_id, class_slug in self.db.execute(stmt).all():
            reach.setdefault(process_id, []).append(class_slug)
        return reach

    def existing_process_slugs(self, slugs: list[str]) -> set[str]:
        if not slugs:
            return set()
        stmt = select(Process.slug).where(Process.slug.in_(slugs))
        return {row[0] for row in self.db.execute(stmt).all()}

    def existing_process_class_slugs(self, slugs: list[str]) -> set[str]:
        if not slugs:
            return set()
        stmt = select(ProcessClass.slug).where(ProcessClass.slug.in_(slugs))
        return {row[0] for row in self.db.execute(stmt).all()}

    def process_names(self) -> dict[str, str]:
        """Process slug → display name, so a document says "Solda MIG"."""
        stmt = select(Process.slug, Process.name)
        return {row[0]: row[1] for row in self.db.execute(stmt).all()}

    def process_class_names(self) -> dict[str, str]:
        """Process-class slug → display name."""
        stmt = select(ProcessClass.slug, ProcessClass.name)
        return {row[0]: row[1] for row in self.db.execute(stmt).all()}

    # --- material lists (D-232) -------------------------------------------

    def existing_material_ids(self, ids: list[int]) -> set[int]:
        """Which of ``ids`` name an active material this viewer can see.

        Scoped the way the snapshot is, so a list stage cannot be used to probe
        for a record the catalogue would never have shown: an id that is hidden
        from this viewer is, to them, an id that names nothing.
        """
        if not ids:
            return set()
        stmt = (
            select(Material.id)
            .where(Material.id.in_(ids))
            .where(Material.is_active.is_(True))
            .where(visible_materials(self.viewer_id))
        )
        return {row[0] for row in self.db.execute(stmt).all()}

    def material_names_by_id(self, ids: list[int]) -> dict[int, str]:
        """Material id → name for the ones the viewer can see, so a document says
        "Aço Demo B" and not "material 7"."""
        if not ids:
            return {}
        stmt = (
            select(Material.id, Material.name)
            .where(Material.id.in_(ids))
            .where(visible_materials(self.viewer_id))
        )
        return {row[0]: row[1] for row in self.db.execute(stmt).all()}

    # --- material taxonomy -------------------------------------------------

    def existing_class_slugs(self, slugs: list[str]) -> set[str]:
        if not slugs:
            return set()
        stmt = select(MaterialClass.slug).where(MaterialClass.slug.in_(slugs))
        return {row[0] for row in self.db.execute(stmt).all()}

    # --- performance indices ---------------------------------------------

    def list_indices(self) -> list[PerformanceIndex]:
        stmt = select(PerformanceIndex).order_by(PerformanceIndex.name)
        return list(self.db.execute(stmt).scalars().all())

    def index_slug_exists(self, slug: str) -> bool:
        stmt = select(PerformanceIndex.id).where(PerformanceIndex.slug == slug)
        return self.db.execute(stmt).first() is not None

    # --- saved studies ----------------------------------------------------

    def list_studies(self, project_id: int) -> list[SelectionStudy]:
        stmt = (
            select(SelectionStudy)
            .options(
                joinedload(SelectionStudy.constraints),
                joinedload(SelectionStudy.criteria),
                # P0-1: the summary reports how many stages a study has, and
                # reading it lazily would be one query per study in the list.
                joinedload(SelectionStudy.stages),
            )
            .where(SelectionStudy.project_id == project_id)
            .order_by(SelectionStudy.created_at.desc(), SelectionStudy.id.desc())
        )
        return list(self.db.execute(stmt).scalars().unique().all())

    def get_study(self, study_id: int, project_id: int) -> SelectionStudy | None:
        stmt = (
            select(SelectionStudy)
            .options(
                joinedload(SelectionStudy.constraints),
                joinedload(SelectionStudy.criteria),
                # P0-1: reading a study returns its whole pipeline, groups
                # included — both are walked on every read.
                joinedload(SelectionStudy.stages),
                joinedload(SelectionStudy.constraint_groups),
            )
            .where(SelectionStudy.id == study_id, SelectionStudy.project_id == project_id)
        )
        return self.db.execute(stmt).scalars().unique().one_or_none()

    def study_name_exists(self, name: str, project_id: int, exclude_id: int | None = None) -> bool:
        stmt = select(SelectionStudy.id).where(
            func.lower(SelectionStudy.name) == name.strip().lower(),
            SelectionStudy.project_id == project_id,
        )
        if exclude_id is not None:
            stmt = stmt.where(SelectionStudy.id != exclude_id)
        return self.db.execute(stmt).first() is not None

    # --- run history (D-245) ------------------------------------------------

    def list_runs(self, study_id: int) -> list[SelectionRun]:
        stmt = (
            select(SelectionRun)
            .where(SelectionRun.study_id == study_id)
            .order_by(SelectionRun.id.desc())
        )
        return list(self.db.execute(stmt).scalars().all())

    def get_run(self, study_id: int, run_id: int) -> SelectionRun | None:
        stmt = select(SelectionRun).where(
            SelectionRun.id == run_id, SelectionRun.study_id == study_id
        )
        return self.db.execute(stmt).scalars().one_or_none()

    def latest_run(self, project_id: int, universe: str) -> SelectionRun | None:
        """The most recently kept run of any study of the project (D-250)."""
        stmt = (
            select(SelectionRun)
            .join(SelectionStudy, SelectionRun.study_id == SelectionStudy.id)
            .where(SelectionStudy.project_id == project_id, SelectionRun.universe == universe)
            .order_by(SelectionRun.created_at.desc(), SelectionRun.id.desc())
            .limit(1)
        )
        return self.db.execute(stmt).scalars().first()

    def present_material_ids(self, ids: set[int]) -> set[int]:
        """Which of ``ids`` are active materials this reader may still see."""
        if not ids:
            return set()
        stmt = select(Material.id).where(
            Material.id.in_(ids),
            Material.is_active.is_(True),
            visible_materials(self.viewer_id),
        )
        return {int(i) for i in self.db.execute(stmt).scalars()}

    def count_runs(self, study_id: int) -> int:
        stmt = select(func.count(SelectionRun.id)).where(SelectionRun.study_id == study_id)
        return int(self.db.execute(stmt).scalar_one())

    def add(self, obj: object) -> None:
        self.db.add(obj)

    def delete(self, obj: object) -> None:
        self.db.delete(obj)

    def flush(self) -> None:
        self.db.flush()

    def commit(self) -> None:
        self.db.commit()
