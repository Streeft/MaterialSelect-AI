"""Delete every fictional/demo catalogue record in one action.

⚠️  Irreversível. Roda contra o banco que `DATABASE_URL` apontar.

A regra de corte é a própria coluna `is_demo`: material, processo, modal de
transporte, química de bateria, índice de desempenho, fonte, designação e linha de
composição (D-105), grupo de equivalência (D-115), curva (D-106, com séries e pontos) e release do catálogo
(D-108, com suas referências externas e execuções de importação) fictícios são removidos
independentemente do módulo que os criou. Taxonomias e definições de
propriedades/atributos permanecem porque são metadados reutilizáveis pelo
catálogo oficial.

A cascata é explícita em Python. Produção usa PostgreSQL com FKs, mas a suíte
também roda em SQLite sem depender de `PRAGMA foreign_keys=ON`; por isso este
módulo remove filhos na ordem correta em vez de confiar somente em `ON DELETE`.

Registros reais nunca são apagados por este comando. O hard delete continua
sendo uma exceção estreita para linhas que já se declaram fictícias. Uma fonte
demo só é removida quando não restar nenhuma linha real apontando para ela; se
restar, a limpeza falha fechada em vez de destruir proveniência.

Run with::

    python -m app.db.clear_demo

Ver `docs/15-dados-demonstrativos.md` para o procedimento operacional.
"""

from __future__ import annotations

from sqlalchemy import delete, func, select, update
from sqlalchemy.orm import Session

from app.db.base import SessionLocal
from app.models.battery_chemistry import BatteryChemistry
from app.models.catalog import (
    CatalogDataset,
    CatalogDatasetValue,
    CatalogImportRun,
    CatalogRecordRef,
    CatalogReleaseCount,
    CatalogSupplementalValue,
)
from app.models.equivalence import EquivalenceGroup, EquivalenceMember
from app.models.material import Material
from app.models.material_composition import MaterialCompositionEntry
from app.models.material_curve import MaterialCurve, MaterialCurvePoint, MaterialCurveSeries
from app.models.material_designation import MaterialDesignation
from app.models.material_keyword import MaterialKeyword
from app.models.material_property_value import MaterialPropertyValue
from app.models.material_synthesis import MaterialSynthesis
from app.models.my_records import Favorite, RecentRecord
from app.models.ordinal_property import (
    MaterialOrdinalValue,
    OrdinalPropertyDefinition,
    OrdinalScaleLevel,
)
from app.models.performance_index import PerformanceIndex
from app.models.process import MaterialProcess, Process
from app.models.process_attribute import ProcessAttributeValue
from app.models.source import Source
from app.models.transport_mode import TransportMode
from app.repositories.process_visibility import every_process_owner


def clear_demo_equivalences(db: Session) -> int:
    """Delete fictitious equivalence groups (D-115) with their members.

    Run before the designations they point to. A group is fictitious when it
    declares ``is_demo`` itself. A **real** group that still has a fictitious
    designation as a member fails closed, like a real row citing a demo source:
    the service never writes one (demo and real do not mix), so finding one means
    deleting the designation would silently rewrite a real statement.
    """
    demo_materials = select(Material.id).where(Material.is_demo.is_(True))
    demo_designations = select(MaterialDesignation.id).where(
        MaterialDesignation.is_demo.is_(True) | MaterialDesignation.material_id.in_(demo_materials)
    )
    real_with_demo_member = (
        db.scalar(
            select(func.count(func.distinct(EquivalenceMember.group_id)))
            .join(EquivalenceGroup, EquivalenceGroup.id == EquivalenceMember.group_id)
            .where(EquivalenceGroup.is_demo.is_(False))
            .where(EquivalenceMember.designation_id.in_(demo_designations))
        )
        or 0
    )
    if real_with_demo_member:
        raise RuntimeError(
            "Grupo de equivalência real ainda liga designação demo; limpeza recusada "
            f"para preservar a declaração: {{'equivalence_groups': {real_with_demo_member}}}"
        )
    group_ids = list(
        db.execute(select(EquivalenceGroup.id).where(EquivalenceGroup.is_demo.is_(True))).scalars()
    )
    if not group_ids:
        return 0
    db.execute(delete(EquivalenceMember).where(EquivalenceMember.group_id.in_(group_ids)))
    db.execute(delete(EquivalenceGroup).where(EquivalenceGroup.id.in_(group_ids)))
    return len(group_ids)


def clear_demo_identity(db: Session) -> dict[str, int]:
    """Delete demo designations and composition rows (D-105).

    Two ways a row is fictitious, and both go: it declares ``is_demo`` itself
    (a demo row attached to a real material), or it belongs to a demo material.
    Run before the materials so the counts say what was removed here; the
    material pass repeats the cascade defensively.
    """
    demo_materials = select(Material.id).where(Material.is_demo.is_(True))
    removed = {}
    for key, model in (
        ("designations", MaterialDesignation),
        ("composition_entries", MaterialCompositionEntry),
    ):
        condition = model.is_demo.is_(True) | model.material_id.in_(demo_materials)
        removed[key] = db.scalar(select(func.count(model.id)).where(condition)) or 0
        db.execute(delete(model).where(condition))
    return removed


def clear_demo_ordinals(db: Session) -> dict[str, int]:
    """Delete fictitious ordinal levels and definitions (D-126).

    A level is fictitious when it says so itself, belongs to a demo material or
    sits under a demo definition — a fictitious scale cannot hold a real level.
    Definitions go after their values; their scale levels go with them.
    """
    demo_materials = select(Material.id).where(Material.is_demo.is_(True))
    demo_definitions = select(OrdinalPropertyDefinition.id).where(
        OrdinalPropertyDefinition.is_demo.is_(True)
    )
    condition = (
        MaterialOrdinalValue.is_demo.is_(True)
        | MaterialOrdinalValue.material_id.in_(demo_materials)
        | MaterialOrdinalValue.definition_id.in_(demo_definitions)
    )
    values = db.scalar(select(func.count(MaterialOrdinalValue.id)).where(condition)) or 0
    db.execute(delete(MaterialOrdinalValue).where(condition))
    definition_ids = list(db.execute(demo_definitions).scalars())
    if definition_ids:
        db.execute(
            delete(OrdinalScaleLevel).where(OrdinalScaleLevel.definition_id.in_(definition_ids))
        )
        db.execute(
            delete(OrdinalPropertyDefinition).where(
                OrdinalPropertyDefinition.id.in_(definition_ids)
            )
        )
    return {"ordinal_values": values, "ordinal_definitions": len(definition_ids)}


def clear_demo_curves(db: Session) -> int:
    """Delete demo curves with their series and points (D-106).

    Fictitious either way the identity rows are: the curve declares ``is_demo``
    itself, or it belongs to a demo material. Points first, then series, then
    the curve — the cascade written out, because the test database does not
    apply ``ON DELETE`` (see the module docstring).
    """
    demo_materials = select(Material.id).where(Material.is_demo.is_(True))
    curve_ids = list(
        db.execute(
            select(MaterialCurve.id).where(
                MaterialCurve.is_demo.is_(True) | MaterialCurve.material_id.in_(demo_materials)
            )
        ).scalars()
    )
    if not curve_ids:
        return 0
    _delete_curves(db, curve_ids)
    return len(curve_ids)


def _delete_curves(db: Session, curve_ids: list[int]) -> None:
    series_ids = select(MaterialCurveSeries.id).where(MaterialCurveSeries.curve_id.in_(curve_ids))
    db.execute(delete(MaterialCurvePoint).where(MaterialCurvePoint.series_id.in_(series_ids)))
    db.execute(delete(MaterialCurveSeries).where(MaterialCurveSeries.curve_id.in_(curve_ids)))
    db.execute(delete(MaterialCurve).where(MaterialCurve.id.in_(curve_ids)))


def clear_demo_catalog_releases(db: Session) -> int:
    """Delete fictitious catalogue releases (D-108) with everything they own.

    A demo release owns its identity rows (``CatalogRecordRef``), its import
    runs and its supplemental/dataset values — all fictitious by construction,
    so they go with it, in Python (the test database does not apply
    ``ON DELETE``). The materials those refs point to are *not* deleted here:
    a demo material leaves through ``clear_demo_materials`` by its own marker,
    and a real material is never deleted by this command.

    One case fails closed, like a demo source cited by a real row: a **real**
    curve whose official identity points at a demo release. Deleting the
    release would orphan (or, in PostgreSQL, cascade-delete) a real record.
    """
    demo_ids = list(
        db.execute(select(CatalogDataset.id).where(CatalogDataset.is_demo.is_(True))).scalars()
    )
    if not demo_ids:
        return 0
    real_curves = (
        db.scalar(
            select(func.count(MaterialCurve.id)).where(
                MaterialCurve.dataset_id.in_(demo_ids), MaterialCurve.is_demo.is_(False)
            )
        )
        or 0
    )
    if real_curves:
        raise RuntimeError(
            "Versão demo ainda é citada por curva real; limpeza recusada para "
            f"preservar proveniência: {{'material_curves': {real_curves}}}"
        )
    demo_curves = list(
        db.execute(select(MaterialCurve.id).where(MaterialCurve.dataset_id.in_(demo_ids))).scalars()
    )
    if demo_curves:
        _delete_curves(db, demo_curves)
    for model in (
        CatalogRecordRef,
        CatalogSupplementalValue,
        CatalogDatasetValue,
        CatalogImportRun,
        CatalogReleaseCount,  # D-250: the counts of a fictitious release
    ):
        db.execute(delete(model).where(model.dataset_id.in_(demo_ids)))
    db.execute(delete(CatalogDataset).where(CatalogDataset.id.in_(demo_ids)))
    return len(demo_ids)


def clear_demo_materials(db: Session) -> int:
    """Delete every `Material` with `is_demo=True`; return the count removed."""
    demo_ids = list(db.execute(select(Material.id).where(Material.is_demo.is_(True))).scalars())
    if not demo_ids:
        return 0

    # D-108: an identity row of any release pointing at a demo material is as
    # fictitious as the material (the FK would cascade in PostgreSQL; the test
    # database needs it written out).
    db.execute(delete(CatalogRecordRef).where(CatalogRecordRef.material_id.in_(demo_ids)))
    db.execute(
        delete(CatalogSupplementalValue).where(CatalogSupplementalValue.material_id.in_(demo_ids))
    )

    # A real synthesized record may have used a demo material as a parent.
    # Preserve the real record and mirror the schema's SET NULL semantics.
    db.execute(
        update(MaterialSynthesis)
        .where(MaterialSynthesis.parent_a_id.in_(demo_ids))
        .values(parent_a_id=None)
    )
    db.execute(
        update(MaterialSynthesis)
        .where(MaterialSynthesis.parent_b_id.in_(demo_ids))
        .values(parent_b_id=None)
    )

    db.execute(delete(MaterialSynthesis).where(MaterialSynthesis.material_id.in_(demo_ids)))
    db.execute(delete(Favorite).where(Favorite.material_id.in_(demo_ids)))
    db.execute(delete(RecentRecord).where(RecentRecord.material_id.in_(demo_ids)))
    db.execute(delete(MaterialProcess).where(MaterialProcess.material_id.in_(demo_ids)))
    db.execute(delete(MaterialPropertyValue).where(MaterialPropertyValue.material_id.in_(demo_ids)))
    db.execute(delete(MaterialKeyword).where(MaterialKeyword.material_id.in_(demo_ids)))
    db.execute(delete(MaterialDesignation).where(MaterialDesignation.material_id.in_(demo_ids)))
    db.execute(
        delete(MaterialCompositionEntry).where(MaterialCompositionEntry.material_id.in_(demo_ids))
    )
    leftover_curves = list(
        db.execute(
            select(MaterialCurve.id).where(MaterialCurve.material_id.in_(demo_ids))
        ).scalars()
    )
    if leftover_curves:
        _delete_curves(db, leftover_curves)
    db.execute(delete(Material).where(Material.id.in_(demo_ids)))
    return len(demo_ids)


def clear_demo_processes(db: Session) -> int:
    """Delete every demo process and children without touching real processes."""
    # D-320: a person's copy of a demo process is demo data too, whoever owns it.
    with every_process_owner(db):
        demo_ids = list(db.execute(select(Process.id).where(Process.is_demo.is_(True))).scalars())
    if not demo_ids:
        return 0

    db.execute(delete(Favorite).where(Favorite.process_id.in_(demo_ids)))
    db.execute(delete(RecentRecord).where(RecentRecord.process_id.in_(demo_ids)))
    db.execute(delete(MaterialProcess).where(MaterialProcess.process_id.in_(demo_ids)))
    db.execute(delete(ProcessAttributeValue).where(ProcessAttributeValue.process_id.in_(demo_ids)))
    db.execute(delete(Process).where(Process.id.in_(demo_ids)))
    return len(demo_ids)


def clear_demo_transport_modes(db: Session) -> int:
    """Delete seeded fictitious transport modes; preserve every real mode."""
    demo_ids = list(
        db.execute(select(TransportMode.id).where(TransportMode.is_demo.is_(True))).scalars()
    )
    if not demo_ids:
        return 0
    db.execute(delete(TransportMode).where(TransportMode.id.in_(demo_ids)))
    return len(demo_ids)


def clear_demo_battery_chemistries(db: Session) -> int:
    """Delete only battery chemistry rows explicitly marked as demo."""
    demo_ids = list(
        db.execute(select(BatteryChemistry.id).where(BatteryChemistry.is_demo.is_(True))).scalars()
    )
    if not demo_ids:
        return 0
    db.execute(delete(BatteryChemistry).where(BatteryChemistry.id.in_(demo_ids)))
    return len(demo_ids)


def clear_demo_performance_indices(db: Session) -> int:
    """Delete demo merit indices; reference indices are re-seeded as real data."""
    demo_ids = list(
        db.execute(select(PerformanceIndex.id).where(PerformanceIndex.is_demo.is_(True))).scalars()
    )
    if not demo_ids:
        return 0
    db.execute(delete(PerformanceIndex).where(PerformanceIndex.id.in_(demo_ids)))
    return len(demo_ids)


def clear_demo_sources(db: Session) -> int:
    """Delete demo sources only after proving no real record still cites them."""
    demo_ids = list(db.execute(select(Source.id).where(Source.is_demo.is_(True))).scalars())
    if not demo_ids:
        return 0

    remaining_refs = {
        "material_property_values": db.scalar(
            select(func.count(MaterialPropertyValue.id)).where(
                MaterialPropertyValue.source_id.in_(demo_ids)
            )
        )
        or 0,
        "process_attribute_values": db.scalar(
            select(func.count(ProcessAttributeValue.id)).where(
                ProcessAttributeValue.source_id.in_(demo_ids)
            )
        )
        or 0,
        "transport_modes": db.scalar(
            select(func.count(TransportMode.id)).where(TransportMode.source_id.in_(demo_ids))
        )
        or 0,
        "battery_chemistries": db.scalar(
            select(func.count(BatteryChemistry.id)).where(BatteryChemistry.source_id.in_(demo_ids))
        )
        or 0,
        # D-105: a real designation or composition row citing a demo source.
        "material_designations": db.scalar(
            select(func.count(MaterialDesignation.id)).where(
                MaterialDesignation.source_id.in_(demo_ids)
            )
        )
        or 0,
        "material_composition": db.scalar(
            select(func.count(MaterialCompositionEntry.id)).where(
                MaterialCompositionEntry.source_id.in_(demo_ids)
            )
        )
        or 0,
        # D-115: a real equivalence group citing a demo source.
        "equivalence_groups": db.scalar(
            select(func.count(EquivalenceGroup.id)).where(EquivalenceGroup.source_id.in_(demo_ids))
        )
        or 0,
        # D-126: a real ordinal level citing a demo source.
        "material_ordinal_values": db.scalar(
            select(func.count(MaterialOrdinalValue.id)).where(
                MaterialOrdinalValue.source_id.in_(demo_ids)
            )
        )
        or 0,
        # D-106: a real curve citing a demo source.
        "material_curves": db.scalar(
            select(func.count(MaterialCurve.id)).where(MaterialCurve.source_id.in_(demo_ids))
        )
        or 0,
    }
    if any(remaining_refs.values()):
        raise RuntimeError(
            "Fonte demo ainda é citada por registro remanescente; "
            f"limpeza recusada para preservar proveniência: {remaining_refs}"
        )

    db.execute(delete(Source).where(Source.id.in_(demo_ids)))
    return len(demo_ids)


def clear_demo_data(db: Session) -> dict[str, int]:
    """Remove all demo catalogue records and return per-universe counts.

    Order matters: material↔process links are removed from either side before
    processes disappear. Running the function again is idempotent.
    """
    equivalences = clear_demo_equivalences(db)  # before the designations it links
    identity = clear_demo_identity(db)
    ordinals = clear_demo_ordinals(db)  # D-126, before the materials they belong to
    curves = clear_demo_curves(db)
    catalog_releases = clear_demo_catalog_releases(db)
    materials = clear_demo_materials(db)
    processes = clear_demo_processes(db)
    transport_modes = clear_demo_transport_modes(db)
    battery_chemistries = clear_demo_battery_chemistries(db)
    performance_indices = clear_demo_performance_indices(db)
    sources = clear_demo_sources(db)
    return {
        "materials": materials,
        "processes": processes,
        "transport_modes": transport_modes,
        "battery_chemistries": battery_chemistries,
        "performance_indices": performance_indices,
        "sources": sources,
        **identity,
        **ordinals,
        "equivalence_groups": equivalences,
        "curves": curves,
        "catalog_releases": catalog_releases,
    }


def main() -> None:
    """CLI entry point used by the Administração do banco workflow."""
    with SessionLocal() as db:
        removed = clear_demo_data(db)
        db.commit()

    print(f"[clear_demo] removidos: {removed}")
    if not any(removed.values()):
        print("[clear_demo] Nada a fazer — nenhum registro com is_demo=True.")


if __name__ == "__main__":
    main()
