"""Transactional importer for a verified canonical official catalogue bundle."""

from __future__ import annotations

import re
from datetime import UTC, date, datetime
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.catalog.bundle import VerifiedBundle, verify_bundle
from app.catalog.open_packages import is_open_package
from app.catalog.promotion import (
    CURVE_TABLE,
    IncomingIdentities,
    ReleasePromotionError,
    check_promotable,
    plan,
    promote,
)
from app.catalog.release_counts import record_release_counts
from app.domain.composition import (
    CompositionError,
    NormalizedComposition,
    build_composition_entry,
    validate_composition,
)
from app.domain.curves import CurveError, NormalizedCurve, PointInput, SeriesInput, build_curve
from app.domain.data_quality import build_interval_value, build_scalar_value, missing_value
from app.domain.designation import DesignationError, designation_key
from app.domain.ordinal import OrdinalScaleError, validate_scale
from app.models.battery_chemistry import BatteryChemistry
from app.models.catalog import (
    CatalogDataset,
    CatalogDatasetValue,
    CatalogImportRun,
    CatalogRecordRef,
    CatalogSupplementalValue,
)
from app.models.enums import (
    BetterDirection,
    CurveKind,
    DataQuality,
    DesignationSystem,
    ProcessAttributeKind,
    PropertyCategory,
)
from app.models.material import Material
from app.models.material_class import MaterialClass
from app.models.material_composition import MaterialCompositionEntry
from app.models.material_curve import MaterialCurve
from app.models.material_designation import MaterialDesignation
from app.models.material_property_value import MaterialPropertyValue
from app.models.ordinal_property import (
    MaterialOrdinalValue,
    OrdinalPropertyDefinition,
    OrdinalScaleLevel,
)
from app.models.performance_index import PerformanceIndex
from app.models.process import MaterialProcess, Process, ProcessClass
from app.models.process_attribute import ProcessAttributeDefinition, ProcessAttributeValue
from app.models.property_definition import PropertyDefinition
from app.models.source import Source
from app.models.transport_mode import TransportMode
from app.models.user import User
from app.repositories.curve_repository import curve_rows
from app.repositories.material_repository import MaterialRepository
from app.repositories.process_visibility import every_process_owner
from app.services.catalog_release_service import CatalogReleaseService

KNOWN_FILES = {
    "material_classes.ndjson",
    "property_definitions.ndjson",
    "materials.ndjson",
    "material_values.ndjson",
    "process_classes.ndjson",
    "process_attribute_definitions.ndjson",
    "processes.ndjson",
    "process_attribute_values.ndjson",
    "material_process_links.ndjson",
    "transport_modes.ndjson",
    "supplemental_values.ndjson",
    "dataset_values.ndjson",
    # D-105 (TM2): designations and chemical composition of materials.
    "material_designations.ndjson",
    "material_compositions.ndjson",
    # D-106 (TM4): material curves (stress–strain, temperature, rate, fatigue, creep).
    "material_curves.ndjson",
    # D-126: ordinal material properties (a scale of levels) and their levels.
    "ordinal_property_definitions.ndjson",
    "material_ordinal_values.ndjson",
}


def _bibliography(meta: dict) -> dict[str, object]:
    """The optional bibliographic keys of a manifest, for the source's ABNT text (D-233).

    Only what the manifest wrote, only when it has the right shape: an absent key
    stays absent (the citation leaves the part out), and a malformed ``year`` or
    ``accessed_on`` is dropped rather than coerced into a date nobody stated.
    """
    out: dict[str, object] = {}
    for key, limit in (("authors", 500), ("title", 300), ("publisher", 200), ("url", 500)):
        value = meta.get(key)
        if isinstance(value, str) and value.strip():
            out[key] = value.strip()[:limit]
    year = meta.get("year")
    if isinstance(year, int) and not isinstance(year, bool) and 1000 <= year <= 2999:
        out["year"] = year
    accessed = meta.get("accessed_on")
    if isinstance(accessed, str):
        try:
            out["accessed_on"] = date.fromisoformat(accessed)
        except ValueError:
            pass
    return out


class OfficialCatalogImportError(ValueError):
    """The bundle is valid bytes but not valid for the MaterialSelect model."""


def _need(record: dict, *fields: str) -> None:
    missing = [field for field in fields if record.get(field) in (None, "")]
    if missing:
        raise OfficialCatalogImportError(f"Campos obrigatórios ausentes: {missing}")


def _external_key(record: dict, default_table: str) -> tuple[str, str]:
    _need(record, "external_id")
    return str(record.get("external_table") or default_table), str(record["external_id"])


def _raw_hash(record: dict) -> str:
    value = record.get("raw_sha256")
    if not isinstance(value, str) or re.fullmatch(r"[0-9a-f]{64}", value) is None:
        raise OfficialCatalogImportError(
            "raw_sha256 obrigatório e deve ser SHA-256 hexadecimal minúsculo."
        )
    return value


def _composition_from_record(record: dict) -> NormalizedComposition:
    """One ``material_compositions.ndjson`` row through the domain builder (D-105).

    ``state`` is ``range`` (any of ``min``/``max``/``nominal`` plus ``unit``),
    ``balance`` or ``missing``. The same builder the seed uses, so the bundle
    cannot write a balance with a number or an absent content as 0.
    """
    _need(record, "material_external_id", "element", "state")
    state = record["state"]
    if state not in {"range", "balance", "missing"}:
        raise OfficialCatalogImportError(f"state de composição inválido: {state!r}")
    try:
        return build_composition_entry(
            str(record["element"]),
            value_min=_optional_float(record.get("min")),
            value_max=_optional_float(record.get("max")),
            value_nominal=_optional_float(record.get("nominal")),
            unit=record.get("unit"),
            is_balance=state == "balance",
            is_missing=state == "missing",
        )
    except CompositionError as exc:
        raise OfficialCatalogImportError(
            f"Composição de {record['material_external_id']}: {exc}"
        ) from exc


def _curve_point(raw: object, where: str) -> PointInput:
    """``[x, y]``, ``[x, y, y_min, y_max]`` or ``{"x", "y", "y_min"?, "y_max"?}``.

    The numbers are passed through as written; the domain builder refuses what
    is not finite, so the bundle and the seed share one rule.
    """
    if isinstance(raw, dict):
        return PointInput(raw.get("x"), raw.get("y"), raw.get("y_min"), raw.get("y_max"))  # type: ignore[arg-type]
    if isinstance(raw, list) and len(raw) in (2, 4):
        return PointInput(*raw)
    raise OfficialCatalogImportError(
        f"{where}: ponto deve ser [x, y], [x, y, y_min, y_max] ou objeto com x e y."
    )


def _curve_from_record(record: dict) -> NormalizedCurve:
    """One ``material_curves.ndjson`` row through the domain builder (D-106).

    Never reduced to a scalar and never resampled: the builder keeps every point
    as written, refuses a non-finite number, an unknown or incompatible unit, a
    series whose x does not increase, and a band that does not contain its line.
    """
    _need(record, "external_id", "material_external_id", "kind", "title", "x", "y", "series")
    _raw_hash(record)
    where = f"Curva {record['external_id']}"
    try:
        kind = CurveKind(str(record["kind"]))
    except ValueError as exc:
        raise OfficialCatalogImportError(f"{where}: tipo de curva inválido.") from exc
    axes = {}
    for axis in ("x", "y"):
        spec = record[axis]
        if not isinstance(spec, dict) or not spec.get("quantity") or not spec.get("unit"):
            raise OfficialCatalogImportError(f"{where}: eixo {axis} exige quantity e unit.")
        axes[axis] = spec
    parameter = record.get("parameter")
    if parameter is not None and (not isinstance(parameter, dict) or not parameter.get("quantity")):
        raise OfficialCatalogImportError(f"{where}: parameter exige quantity.")
    series_raw = record["series"]
    if not isinstance(series_raw, list):
        raise OfficialCatalogImportError(f"{where}: series deve ser uma lista.")
    series: list[SeriesInput] = []
    for index, item in enumerate(series_raw):
        if not isinstance(item, dict) or not isinstance(item.get("points"), list):
            raise OfficialCatalogImportError(f"{where}, série {index + 1}: sem lista de pontos.")
        series.append(
            SeriesInput(
                points=[
                    _curve_point(point, f"{where}, série {index + 1}") for point in item["points"]
                ],
                label=item.get("label"),
                conditions=item.get("conditions"),
                parameter=item.get("parameter"),
                parameter_unit=item.get("parameter_unit")
                or (parameter.get("unit") if parameter else None),
            )
        )
    try:
        return build_curve(
            kind,
            x_quantity=str(axes["x"]["quantity"]),
            x_unit=str(axes["x"]["unit"]),
            y_quantity=str(axes["y"]["quantity"]),
            y_unit=str(axes["y"]["unit"]),
            parameter_quantity=str(parameter["quantity"]) if parameter else None,
            series=series,
            # D-119: optional, declared by the bundle; absent stays "not declared".
            strain_measure=_optional_text(record.get("strain_measure")),
            modulus_kind=_optional_text(record.get("modulus_kind")),
            # D-118: a bundle declares a trajectory; absent is the monotonic function.
            path_kind=_optional_text(record.get("path_kind")) or "function",
        )
    except CurveError as exc:
        raise OfficialCatalogImportError(f"{where}: {exc}") from exc


def _optional_text(value: object) -> str | None:
    return None if value is None else str(value)


def _optional_float(value: object) -> float | None:
    if value is None:
        return None
    if isinstance(value, bool) or not isinstance(value, int | float):
        raise OfficialCatalogImportError(f"Teor de composição não numérico: {value!r}")
    return float(value)


def _designation_from_record(record: dict) -> tuple[DesignationSystem, str]:
    _need(record, "material_external_id", "system", "code")
    try:
        system = DesignationSystem(str(record["system"]))
    except ValueError as exc:
        raise OfficialCatalogImportError(
            f"Sistema de designação inválido: {record['system']!r}"
        ) from exc
    try:
        return system, designation_key(str(record["code"]))
    except DesignationError as exc:
        raise OfficialCatalogImportError(str(exc)) from exc


def _collect_ids(bundle: VerifiedBundle, file_name: str) -> set[str]:
    result: set[str] = set()
    for record in bundle.iter_records(file_name):
        _need(record, "external_id")
        value = str(record["external_id"])
        if value in result:
            raise OfficialCatalogImportError(f"external_id duplicado em {file_name}: {value}")
        result.add(value)
    return result


def validate_semantics(bundle: VerifiedBundle) -> dict[str, int]:
    """Validate references between bundle files without writing to the database."""
    unknown = set(bundle.files) - KNOWN_FILES
    if unknown:
        raise OfficialCatalogImportError(
            "Arquivos canônicos desconhecidos: " + ", ".join(sorted(unknown))
        )

    class_ids = _collect_ids(bundle, "material_classes.ndjson")
    material_ids = _collect_ids(bundle, "materials.ndjson")
    process_class_ids = _collect_ids(bundle, "process_classes.ndjson")
    process_ids = _collect_ids(bundle, "processes.ndjson")
    transport_ids = _collect_ids(bundle, "transport_modes.ndjson")

    property_slugs: set[str] = set()
    for record in bundle.iter_records("property_definitions.ndjson"):
        _need(
            record,
            "slug",
            "name",
            "category",
            "canonical_unit",
        )
        # Empty is an answer: the catalogue writes a dimensionless property (Poisson's
        # ratio, hardness) with "". Only a dimension nobody declared is refused (D-305).
        if record.get("physical_dimension") is None:
            raise OfficialCatalogImportError("Campos obrigatórios ausentes: ['physical_dimension']")
        slug = str(record["slug"])
        if slug in property_slugs:
            raise OfficialCatalogImportError(f"slug de propriedade duplicado: {slug}")
        PropertyCategory(str(record["category"]))
        BetterDirection(str(record.get("better_direction", "NEUTRAL")))
        property_slugs.add(slug)

    process_attr_slugs: set[str] = set()
    for record in bundle.iter_records("process_attribute_definitions.ndjson"):
        _need(record, "slug", "name", "kind", "physical_dimension")
        slug = str(record["slug"])
        if slug in process_attr_slugs:
            raise OfficialCatalogImportError(f"slug de atributo de processo duplicado: {slug}")
        ProcessAttributeKind(str(record["kind"]))
        BetterDirection(str(record.get("better_direction", "NEUTRAL")))
        process_attr_slugs.add(slug)

    for record in bundle.iter_records("material_classes.ndjson"):
        parent = record.get("parent_external_id")
        if parent is not None and str(parent) not in class_ids:
            raise OfficialCatalogImportError(
                f"Classe {record.get('external_id')} referencia pai inexistente: {parent}"
            )

    for record in bundle.iter_records("materials.ndjson"):
        _need(record, "name", "class_external_id")
        _raw_hash(record)
        if str(record["class_external_id"]) not in class_ids:
            raise OfficialCatalogImportError(
                f"Material {record.get('external_id')} referencia classe inexistente."
            )

    for record in bundle.iter_records("material_values.ndjson"):
        _need(record, "material_external_id", "property_slug", "value_kind")
        if str(record["material_external_id"]) not in material_ids:
            raise OfficialCatalogImportError("Valor referencia material inexistente.")
        if str(record["property_slug"]) not in property_slugs:
            raise OfficialCatalogImportError("Valor referencia propriedade inexistente.")
        if record["value_kind"] not in {"missing", "scalar", "interval"}:
            raise OfficialCatalogImportError(
                f"value_kind de material inválido: {record['value_kind']!r}"
            )

    # D-126: an ordinal property is a scale of levels, worst first. Only the
    # structure is checked here; the bundle is the only place a level comes from.
    ordinal_scales: dict[str, tuple[str, ...]] = {}
    for record in bundle.iter_records("ordinal_property_definitions.ndjson"):
        _need(record, "slug", "name", "levels")
        slug = str(record["slug"])
        if slug in ordinal_scales or slug in property_slugs:
            raise OfficialCatalogImportError(f"slug de propriedade ordinal duplicado: {slug}")
        if not isinstance(record["levels"], list):
            raise OfficialCatalogImportError(f"levels de {slug} deve ser uma lista, pior primeiro.")
        try:
            ordinal_scales[slug] = validate_scale(record["levels"])
        except OrdinalScaleError as exc:
            raise OfficialCatalogImportError(f"Escala de {slug}: {exc}") from exc

    ordinal_pairs: set[tuple[str, str]] = set()
    for record in bundle.iter_records("material_ordinal_values.ndjson"):
        _need(record, "material_external_id", "property_slug", "state")
        material_id = str(record["material_external_id"])
        slug = str(record["property_slug"])
        if material_id not in material_ids:
            raise OfficialCatalogImportError("Nível ordinal referencia material inexistente.")
        if slug not in ordinal_scales:
            raise OfficialCatalogImportError(
                "Nível ordinal referencia propriedade ordinal inexistente."
            )
        if (material_id, slug) in ordinal_pairs:
            raise OfficialCatalogImportError(f"Nível ordinal duplicado: {material_id} {slug}")
        ordinal_pairs.add((material_id, slug))
        state = record["state"]
        if state == "level":
            if record.get("level") not in ordinal_scales[slug]:
                raise OfficialCatalogImportError(
                    f"Nível {record.get('level')!r} fora da escala de {slug}."
                )
        elif state == "missing":
            if record.get("level") not in (None, ""):
                raise OfficialCatalogImportError("Nível ausente não leva rótulo de nível.")
        else:
            raise OfficialCatalogImportError(f"state de nível ordinal inválido: {state!r}")

    designation_keys: set[tuple[str, DesignationSystem, str]] = set()
    for record in bundle.iter_records("material_designations.ndjson"):
        system, key = _designation_from_record(record)
        material_id = str(record["material_external_id"])
        if material_id not in material_ids:
            raise OfficialCatalogImportError("Designação referencia material inexistente.")
        if (material_id, system, key) in designation_keys:
            raise OfficialCatalogImportError(
                f"Designação duplicada para {material_id}: {system.value} {record['code']}"
            )
        designation_keys.add((material_id, system, key))

    compositions: dict[str, list[NormalizedComposition]] = {}
    for record in bundle.iter_records("material_compositions.ndjson"):
        entry = _composition_from_record(record)
        material_id = str(record["material_external_id"])
        if material_id not in material_ids:
            raise OfficialCatalogImportError("Composição referencia material inexistente.")
        compositions.setdefault(material_id, []).append(entry)
    for material_id, entries in compositions.items():
        try:
            validate_composition(entries)
        except CompositionError as exc:
            raise OfficialCatalogImportError(f"Composição de {material_id}: {exc}") from exc

    curve_ids: set[str] = set()
    for record in bundle.iter_records("material_curves.ndjson"):
        _curve_from_record(record)
        if str(record["material_external_id"]) not in material_ids:
            raise OfficialCatalogImportError("Curva referencia material inexistente.")
        curve_id = str(record["external_id"])
        if curve_id in curve_ids:
            raise OfficialCatalogImportError(f"external_id de curva duplicado: {curve_id}")
        curve_ids.add(curve_id)

    for record in bundle.iter_records("process_classes.ndjson"):
        parent = record.get("parent_external_id")
        if parent is not None and str(parent) not in process_class_ids:
            raise OfficialCatalogImportError(
                f"Classe de processo referencia pai inexistente: {parent}"
            )

    for record in bundle.iter_records("processes.ndjson"):
        _need(record, "name", "slug", "class_external_id")
        _raw_hash(record)
        if str(record["class_external_id"]) not in process_class_ids:
            raise OfficialCatalogImportError("Processo referencia classe inexistente.")

    for record in bundle.iter_records("process_attribute_values.ndjson"):
        _need(record, "process_external_id", "attribute_slug", "value_kind")
        if str(record["process_external_id"]) not in process_ids:
            raise OfficialCatalogImportError("Atributo referencia processo inexistente.")
        if str(record["attribute_slug"]) not in process_attr_slugs:
            raise OfficialCatalogImportError("Valor referencia atributo de processo inexistente.")
        if record["value_kind"] not in {"missing", "scalar", "envelope", "discrete"}:
            raise OfficialCatalogImportError(
                f"value_kind de processo inválido: {record['value_kind']!r}"
            )

    for record in bundle.iter_records("material_process_links.ndjson"):
        _need(record, "material_external_id", "process_external_id")
        if str(record["material_external_id"]) not in material_ids:
            raise OfficialCatalogImportError("Link referencia material inexistente.")
        if str(record["process_external_id"]) not in process_ids:
            raise OfficialCatalogImportError("Link referencia processo inexistente.")

    for record in bundle.iter_records("transport_modes.ndjson"):
        _need(record, "slug", "name")
        _raw_hash(record)

    for record in bundle.iter_records("dataset_values.ndjson"):
        _need(record, "namespace", "key", "value_kind", "raw_sha256")
        _raw_hash(record)

    for record in bundle.iter_records("supplemental_values.ndjson"):
        _need(
            record,
            "target_type",
            "target_external_id",
            "external_attribute_id",
            "attribute_name",
            "value_kind",
            "raw_sha256",
        )
        target_id = str(record["target_external_id"])
        if record["target_type"] == "material" and target_id not in material_ids:
            raise OfficialCatalogImportError("Suplemento referencia material inexistente.")
        if record["target_type"] == "process" and target_id not in process_ids:
            raise OfficialCatalogImportError("Suplemento referencia processo inexistente.")
        if record["target_type"] == "transport" and target_id not in transport_ids:
            raise OfficialCatalogImportError("Suplemento referencia modal inexistente.")
        if record["target_type"] not in {"material", "process", "transport"}:
            raise OfficialCatalogImportError("target_type suplementar inválido.")
        _raw_hash(record)

    return {name: spec.count for name, spec in bundle.files.items()}


def lineage_target(
    db: Session,
    *,
    dataset_id: int | None,
    lineage: str | None,
    external_table: str,
    external_id: str,
    column: Any,
) -> int | None:
    """The row another release of the same lineage gave this external identity (D-114).

    Newest release first. A process or a transport mode is one row across
    releases — matched here by identity, never by name — so a new release
    reuses it instead of colliding with its slug. ``None`` without a lineage:
    a release that declares none is related to no other (D-108).
    """
    if lineage is None:
        return None
    stmt = (
        select(column)
        .join(CatalogDataset, CatalogDataset.id == CatalogRecordRef.dataset_id)
        .where(
            CatalogDataset.lineage == lineage,
            CatalogRecordRef.external_table == external_table,
            CatalogRecordRef.external_record_id == external_id,
            column.is_not(None),
        )
        .order_by(CatalogDataset.id.desc())
        .limit(1)
    )
    if dataset_id is not None:
        stmt = stmt.where(CatalogDataset.id != dataset_id)
    return db.execute(stmt).scalar_one_or_none()


def bundle_identities(bundle: VerifiedBundle) -> IncomingIdentities:
    """The external identities a bundle carries, with the importer's default tables."""
    return IncomingIdentities(
        materials=frozenset(
            _external_key(row, "MaterialUniverse")
            for row in bundle.iter_records("materials.ndjson")
        ),
        processes=frozenset(
            _external_key(row, "ProcessUniverse") for row in bundle.iter_records("processes.ndjson")
        ),
        transports=frozenset(
            _external_key(row, "ProductConfig/Transportation")
            for row in bundle.iter_records("transport_modes.ndjson")
        ),
        curves=frozenset(
            (CURVE_TABLE, str(row["external_id"]))
            for row in bundle.iter_records("material_curves.ndjson")
        ),
    )


def plan_promotion(db: Session, bundle: VerifiedBundle) -> dict[str, Any]:
    """Dry-run of D-114: what importing this bundle would retire. Reads only.

    The same planner the commit runs after writing, fed with the bundle's
    identities instead of the stored ones. A refusal the commit would raise
    (older release, retired release, another lineage) comes back as
    ``refused``; slug conflicts the commit would refuse come back listed.
    """
    meta = bundle.manifest["dataset"]
    lineage = meta.get("lineage")
    dataset = (
        db.execute(select(CatalogDataset).where(CatalogDataset.slug == meta["slug"]))
        .scalars()
        .one_or_none()
    )
    base: dict[str, Any] = {"release": meta["slug"], "lineage": lineage}
    if dataset is not None:
        if dataset.lineage != lineage:
            return {**base, "refused": "A linha (lineage) declarada diverge da registrada."}
        try:
            check_promotable(db, dataset)
        except ReleasePromotionError as exc:
            return {**base, "refused": str(exc)}
    dataset_id = dataset.id if dataset is not None else None
    report = plan(
        db, dataset_id=dataset_id, lineage=lineage, incoming=bundle_identities(bundle)
    ).report()

    conflicts = []
    for row in bundle.iter_records("processes.ndjson"):
        table, external_id = _external_key(row, "ProcessUniverse")
        if dataset_id is not None and _ref_exists(db, dataset_id, table, external_id):
            continue
        owner = db.execute(
            select(Process.id).where(Process.slug == row["slug"])
        ).scalar_one_or_none()
        reused = lineage_target(
            db,
            dataset_id=dataset_id,
            lineage=lineage,
            external_table=table,
            external_id=external_id,
            column=CatalogRecordRef.process_id,
        )
        if owner is not None and owner != reused:
            conflicts.append({"external_record_id": external_id, "slug": row["slug"]})
    return {**base, **report, "process_slug_conflicts": conflicts}


def _ref_exists(db: Session, dataset_id: int, table: str, external_id: str) -> bool:
    return (
        db.execute(
            select(CatalogRecordRef.id).where(
                CatalogRecordRef.dataset_id == dataset_id,
                CatalogRecordRef.external_table == table,
                CatalogRecordRef.external_record_id == external_id,
            )
        ).scalar_one_or_none()
        is not None
    )


class OfficialCatalogImporter:
    """Map a verified canonical bundle into the shared reference catalogue."""

    def __init__(
        self,
        db: Session,
        bundle: VerifiedBundle,
        reviewer_email: str,
        *,
        keep_demo: bool = False,
    ) -> None:
        slug = str(bundle.manifest["dataset"]["slug"])
        if keep_demo and not is_open_package(slug, bundle.manifest_sha256):
            raise OfficialCatalogImportError(
                f"O pacote {slug!r} não está na lista dos que convivem com o catálogo demo "
                "(D-308). Sem isso, o import pede excluir_demo antes."
            )
        self.keep_demo = keep_demo
        self.db = db
        self.bundle = bundle
        self.reviewer_email = reviewer_email
        self.dataset: CatalogDataset | None = None
        self.source: Source | None = None
        # D-302: the bundle was verified, so this is one of DECLARABLE_QUALITIES.
        self.quality = DataQuality(
            bundle.manifest["dataset"].get("data_quality") or DataQuality.IMPORTADO.value
        )
        self.material_classes: dict[str, MaterialClass] = {}
        self.properties: dict[str, PropertyDefinition] = {}
        self.materials: dict[str, Material] = {}
        self.process_classes: dict[str, ProcessClass] = {}
        self.process_attributes: dict[str, ProcessAttributeDefinition] = {}
        self.processes: dict[str, Process] = {}
        self.transports: dict[str, TransportMode] = {}
        self.counts: dict[str, int] = {}

    def _bump(self, key: str, amount: int = 1) -> None:
        self.counts[key] = self.counts.get(key, 0) + amount

    def _assert_demo_cleared(self) -> None:
        remaining = {
            "materials": self.db.scalar(
                select(func.count(Material.id)).where(Material.is_demo.is_(True))
            )
            or 0,
            "processes": self.db.scalar(
                select(func.count(Process.id)).where(Process.is_demo.is_(True))
            )
            or 0,
            "transport_modes": self.db.scalar(
                select(func.count(TransportMode.id)).where(TransportMode.is_demo.is_(True))
            )
            or 0,
            "battery_chemistries": self.db.scalar(
                select(func.count(BatteryChemistry.id)).where(BatteryChemistry.is_demo.is_(True))
            )
            or 0,
            "performance_indices": self.db.scalar(
                select(func.count(PerformanceIndex.id)).where(PerformanceIndex.is_demo.is_(True))
            )
            or 0,
            "sources": self.db.scalar(select(func.count(Source.id)).where(Source.is_demo.is_(True)))
            or 0,
            "material_designations": self.db.scalar(
                select(func.count(MaterialDesignation.id)).where(
                    MaterialDesignation.is_demo.is_(True)
                )
            )
            or 0,
            "material_composition": self.db.scalar(
                select(func.count(MaterialCompositionEntry.id)).where(
                    MaterialCompositionEntry.is_demo.is_(True)
                )
            )
            or 0,
            "material_curves": self.db.scalar(
                select(func.count(MaterialCurve.id)).where(MaterialCurve.is_demo.is_(True))
            )
            or 0,
            # D-126: a fictitious ordinal scale or level would sit beside the
            # official ones in the minimum-level picker.
            "ordinal_definitions": self.db.scalar(
                select(func.count(OrdinalPropertyDefinition.id)).where(
                    OrdinalPropertyDefinition.is_demo.is_(True)
                )
            )
            or 0,
            "material_ordinal_values": self.db.scalar(
                select(func.count(MaterialOrdinalValue.id)).where(
                    MaterialOrdinalValue.is_demo.is_(True)
                )
            )
            or 0,
            # D-108: a fictitious release would otherwise sit in the same
            # lineage listing as the official one.
            "catalog_datasets": self.db.scalar(
                select(func.count(CatalogDataset.id)).where(CatalogDataset.is_demo.is_(True))
            )
            or 0,
        }
        if any(remaining.values()):
            raise OfficialCatalogImportError(
                "Catálogo demo ainda existe. Execute excluir_demo antes do import oficial: "
                f"{remaining}"
            )

    def _reviewer(self) -> User:
        reviewer = (
            self.db.execute(select(User).where(User.email == self.reviewer_email))
            .scalars()
            .one_or_none()
        )
        if reviewer is None:
            raise OfficialCatalogImportError(
                f"Usuário revisor não encontrado: {self.reviewer_email}"
            )
        return reviewer

    def _ensure_dataset_and_source(self) -> None:
        meta = self.bundle.manifest["dataset"]
        reviewer = self._reviewer()
        dataset = (
            self.db.execute(select(CatalogDataset).where(CatalogDataset.slug == meta["slug"]))
            .scalars()
            .one_or_none()
        )
        if dataset is not None:
            if dataset.source_sha256 != meta["source_sha256"]:
                raise OfficialCatalogImportError(
                    "O slug do dataset já existe com outro source_sha256. "
                    "Use outro slug de versão."
                )
            if dataset.license_label != meta["license_label"]:
                raise OfficialCatalogImportError(
                    "A licença declarada diverge da registrada para este dataset."
                )
            if dataset.lineage != meta.get("lineage"):
                # D-108: the lineage decides what a release is compared with, so
                # it is part of the release's identity and never rewritten.
                raise OfficialCatalogImportError(
                    "A linha (lineage) declarada diverge da registrada para este dataset."
                )
            committed_manifests = set(
                self.db.execute(
                    select(CatalogImportRun.manifest_sha256).where(
                        CatalogImportRun.dataset_id == dataset.id,
                        CatalogImportRun.status == "COMMITTED",
                    )
                ).scalars()
            )
            if committed_manifests and committed_manifests != {self.bundle.manifest_sha256}:
                raise OfficialCatalogImportError(
                    "A versão já foi importada com outro manifest_sha256. "
                    "Um bundle diferente pede outro slug ou versão."
                )
        else:
            dataset = CatalogDataset(
                slug=meta["slug"],
                name=meta["name"],
                release=meta.get("release"),
                lineage=meta.get("lineage"),
                source_sha256=meta["source_sha256"],
                license_label=meta["license_label"],
                provenance=meta.get("provenance"),
                is_active=True,
                is_demo=False,
            )
            self.db.add(dataset)
            self.db.flush()
        self.dataset = dataset
        try:
            # D-114: before any record is written, so an older or retired
            # release fails closed.
            check_promotable(self.db, dataset)
        except ReleasePromotionError as exc:
            raise OfficialCatalogImportError(str(exc)) from exc

        source_label = meta.get("source_label") or (
            f"{meta['name']} — {meta.get('release')}" if meta.get("release") else meta["name"]
        )
        source = (
            self.db.execute(select(Source).where(Source.label == source_label))
            .scalars()
            .one_or_none()
        )
        if source is None:
            source = Source(
                label=source_label,
                reference=meta.get("provenance"),
                **_bibliography(meta),
                is_demo=False,
                license_label=meta["license_label"],
                license_url=meta.get("license_url"),
                contains_third_party_data=True,
                reviewed_by_user_id=reviewer.id,
                reviewed_at=datetime.now(UTC),
            )
            self.db.add(source)
            self.db.flush()
        elif source.license_label != meta["license_label"]:
            raise OfficialCatalogImportError(
                f"Source {source_label!r} já existe com licença diferente."
            )
        self.source = source

    def _lineage_target(self, external_table: str, external_id: str, column: Any) -> int | None:
        assert self.dataset is not None
        return lineage_target(
            self.db,
            dataset_id=self.dataset.id,
            lineage=self.dataset.lineage,
            external_table=external_table,
            external_id=external_id,
            column=column,
        )

    def _free_slug(self, model: Any, slug: str, owner_id: int) -> None:
        """A reused row may take a new slug only if no other row holds it."""
        holder = self.db.execute(select(model.id).where(model.slug == slug)).scalar_one_or_none()
        if holder is not None and holder != owner_id:
            raise OfficialCatalogImportError(
                f"Slug {slug!r} já pertence a outro registro. Revise o mapeamento antes do import."
            )

    def _existing_ref(self, external_table: str, external_id: str) -> CatalogRecordRef | None:
        assert self.dataset is not None
        return (
            self.db.execute(
                select(CatalogRecordRef).where(
                    CatalogRecordRef.dataset_id == self.dataset.id,
                    CatalogRecordRef.external_table == external_table,
                    CatalogRecordRef.external_record_id == external_id,
                )
            )
            .scalars()
            .one_or_none()
        )

    def _add_ref(
        self,
        record: dict,
        default_table: str,
        *,
        material_id: int | None = None,
        process_id: int | None = None,
        transport_mode_id: int | None = None,
    ) -> None:
        assert self.dataset is not None
        table, external_id = _external_key(record, default_table)
        self.db.add(
            CatalogRecordRef(
                dataset_id=self.dataset.id,
                external_table=table,
                external_record_id=external_id,
                external_gruid=record.get("gruid"),
                raw_record_sha256=_raw_hash(record),
                material_id=material_id,
                process_id=process_id,
                transport_mode_id=transport_mode_id,
            )
        )

    def _import_hierarchy(
        self,
        file_name: str,
        model: type[MaterialClass] | type[ProcessClass],
        destination: dict[str, MaterialClass] | dict[str, ProcessClass],
    ) -> None:
        records = list(self.bundle.iter_records(file_name))
        pending = {str(row["external_id"]): row for row in records}
        while pending:
            progressed = False
            for external_id, row in list(pending.items()):
                parent_external = row.get("parent_external_id")
                if parent_external is not None and str(parent_external) not in destination:
                    continue
                existing = (
                    self.db.execute(select(model).where(model.slug == row["slug"]))
                    .scalars()
                    .one_or_none()
                )
                parent = (
                    destination.get(str(parent_external)) if parent_external is not None else None
                )
                if existing is None:
                    existing = model(
                        name=row["name"],
                        slug=row["slug"],
                        description=row.get("description"),
                        applications=row.get("applications"),
                        characteristics=row.get("characteristics"),
                        parent_id=parent.id if parent else None,
                    )
                    self.db.add(existing)
                    self.db.flush()
                    self._bump(f"{file_name}:created")
                else:
                    if row.get("description") is not None:
                        existing.description = row["description"]
                    if row.get("applications") is not None:
                        existing.applications = row["applications"]
                    if row.get("characteristics") is not None:
                        existing.characteristics = row["characteristics"]
                destination[external_id] = existing
                del pending[external_id]
                progressed = True
            if not progressed:
                raise OfficialCatalogImportError(
                    f"Hierarquia cíclica ou pai ausente em {file_name}: {sorted(pending)}"
                )

    def _import_properties(self) -> None:
        for row in self.bundle.iter_records("property_definitions.ndjson"):
            slug = str(row["slug"])
            existing = (
                self.db.execute(select(PropertyDefinition).where(PropertyDefinition.slug == slug))
                .scalars()
                .one_or_none()
            )
            category = PropertyCategory(str(row["category"]))
            direction = BetterDirection(str(row.get("better_direction", "NEUTRAL")))
            if existing is None:
                existing = PropertyDefinition(
                    name=row["name"],
                    slug=slug,
                    symbol=row.get("symbol"),
                    description=row.get("description"),
                    category=category,
                    physical_dimension=row["physical_dimension"],
                    canonical_unit=row["canonical_unit"],
                    accepted_units=list(row.get("accepted_units", [row["canonical_unit"]])),
                    display_unit=row.get("display_unit"),
                    is_interval=bool(row.get("is_interval", False)),
                    better_direction=direction,
                    allows_log_scale=bool(row.get("allows_log_scale", True)),
                )
                self.db.add(existing)
                self.db.flush()
                self._bump("properties_created")
            else:
                if existing.canonical_unit != row["canonical_unit"]:
                    raise OfficialCatalogImportError(
                        f"Unidade canônica divergente para {slug}: "
                        f"{existing.canonical_unit!r} != {row['canonical_unit']!r}"
                    )
                if existing.physical_dimension != row["physical_dimension"]:
                    raise OfficialCatalogImportError(f"Dimensão física divergente para {slug}.")
                if existing.category != category:
                    raise OfficialCatalogImportError(f"Categoria divergente para {slug}.")
                if existing.is_interval != bool(row.get("is_interval", False)):
                    raise OfficialCatalogImportError(
                        f"Forma escalar/intervalar divergente para {slug}."
                    )
                official_units = list(row.get("accepted_units", [row["canonical_unit"]]))
                existing.accepted_units = list(
                    dict.fromkeys([*existing.accepted_units, *official_units])
                )
                if existing.symbol is None and row.get("symbol") is not None:
                    existing.symbol = row["symbol"]
                if existing.description is None and row.get("description") is not None:
                    existing.description = row["description"]
                if existing.display_unit is None and row.get("display_unit") is not None:
                    existing.display_unit = row["display_unit"]
            self.properties[slug] = existing

    def _import_materials(self) -> None:
        repo = MaterialRepository(self.db)
        for row in self.bundle.iter_records("materials.ndjson"):
            external_table, external_id = _external_key(row, "MaterialUniverse")
            existing_ref = self._existing_ref(external_table, external_id)
            if existing_ref is not None:
                if existing_ref.material_id is None:
                    raise OfficialCatalogImportError("Referência externa não aponta para material.")
                material = self.db.get(Material, existing_ref.material_id)
                if material is None:
                    raise OfficialCatalogImportError("Referência externa órfã de material.")
                if existing_ref.raw_record_sha256 != _raw_hash(row):
                    raise OfficialCatalogImportError(
                        f"Mesmo registro externo mudou bytes dentro do mesmo dataset: {external_id}"
                    )
                self.materials[external_id] = material
                self._bump("materials_unchanged")
                continue

            cls = self.material_classes[str(row["class_external_id"])]
            material = Material(
                name=row["name"],
                class_id=cls.id,
                subclass=row.get("subclass"),
                description=row.get("description"),
                keywords=list(row.get("keywords", [])),
                is_active=True,
                is_demo=False,
                owner_id=None,
            )
            self.db.add(material)
            self.db.flush()
            repo.sync_keywords(material.id, material.keywords)
            self._add_ref(row, "MaterialUniverse", material_id=material.id)
            self.materials[external_id] = material
            self._bump("materials_created")

    def _import_material_values(self) -> None:
        assert self.source is not None
        for row in self.bundle.iter_records("material_values.ndjson"):
            material = self.materials[str(row["material_external_id"])]
            prop = self.properties[str(row["property_slug"])]
            exists = self.db.execute(
                select(MaterialPropertyValue.id).where(
                    MaterialPropertyValue.material_id == material.id,
                    MaterialPropertyValue.property_id == prop.id,
                )
            ).scalar_one_or_none()
            if exists is not None:
                self._bump("material_values_unchanged")
                continue

            kind = row["value_kind"]
            if kind == "missing":
                value = missing_value()
            elif kind == "scalar":
                _need(row, "value", "original_unit")
                value = build_scalar_value(
                    float(row["value"]), str(row["original_unit"]), prop.canonical_unit
                )
            else:
                _need(row, "min", "max", "original_unit")
                typical = row.get("typical")
                value = build_interval_value(
                    float(row["min"]),
                    float(row["max"]),
                    str(row["original_unit"]),
                    prop.canonical_unit,
                    float(typical) if typical is not None else None,
                )

            self.db.add(
                MaterialPropertyValue(
                    material_id=material.id,
                    property_id=prop.id,
                    value_scalar=value.value_scalar,
                    value_min=value.value_min,
                    value_max=value.value_max,
                    value_typical=value.value_typical,
                    original_unit=value.original_unit,
                    normalized_value=value.normalized_value,
                    canonical_unit=value.canonical_unit,
                    conversion_method=value.conversion_method,
                    uncertainty=row.get("uncertainty"),
                    measurement_condition=row.get("measurement_condition"),
                    notes=row.get("notes"),
                    source_id=self.source.id,
                    data_quality=self.quality,
                    is_missing=value.is_missing,
                )
            )
            self._bump("material_values_created")

    def _import_ordinal_definitions(self) -> None:
        """D-126. A scale already in the database must match the bundle exactly.

        Renaming or reordering a level would silently move every stored level
        and every saved minimum, so a divergent scale fails the import.
        """
        self.ordinal_definitions: dict[str, OrdinalPropertyDefinition] = {}
        for row in self.bundle.iter_records("ordinal_property_definitions.ndjson"):
            slug = str(row["slug"])
            scale = validate_scale(row["levels"])
            existing = self.db.execute(
                select(OrdinalPropertyDefinition).where(OrdinalPropertyDefinition.slug == slug)
            ).scalar_one_or_none()
            if existing is None:
                existing = OrdinalPropertyDefinition(
                    slug=slug,
                    name=row["name"],
                    description=row.get("description"),
                    is_demo=False,
                )
                existing.levels = [
                    OrdinalScaleLevel(rank=rank, label=label) for rank, label in enumerate(scale)
                ]
                self.db.add(existing)
                self.db.flush()
                self._bump("ordinal_definitions_created")
            elif tuple(level.label for level in existing.levels) != scale:
                raise OfficialCatalogImportError(f"Escala ordinal divergente para {slug}.")
            self.ordinal_definitions[slug] = existing

    def _import_ordinal_values(self) -> None:
        """D-126. Idempotent by (material, property); the dataset's source."""
        assert self.source is not None
        for row in self.bundle.iter_records("material_ordinal_values.ndjson"):
            material = self.materials[str(row["material_external_id"])]
            definition = self.ordinal_definitions[str(row["property_slug"])]
            exists = self.db.execute(
                select(MaterialOrdinalValue.id).where(
                    MaterialOrdinalValue.material_id == material.id,
                    MaterialOrdinalValue.definition_id == definition.id,
                )
            ).scalar_one_or_none()
            if exists is not None:
                self._bump("ordinal_values_unchanged")
                continue
            level = None
            if row["state"] == "level":
                level = next(lv for lv in definition.levels if lv.label == row["level"])
            self.db.add(
                MaterialOrdinalValue(
                    material_id=material.id,
                    definition_id=definition.id,
                    level_id=level.id if level is not None else None,
                    is_missing=level is None,
                    measurement_condition=row.get("measurement_condition"),
                    notes=row.get("notes"),
                    source_id=self.source.id,
                    data_quality=self.quality,
                    is_demo=False,
                )
            )
            self._bump("ordinal_values_created")

    def _import_designations(self) -> None:
        """D-105. Idempotent by (material, system, code); the dataset's source."""
        assert self.source is not None
        for row in self.bundle.iter_records("material_designations.ndjson"):
            material = self.materials[str(row["material_external_id"])]
            system, key = _designation_from_record(row)
            exists = self.db.execute(
                select(MaterialDesignation.id).where(
                    MaterialDesignation.material_id == material.id,
                    MaterialDesignation.system == system,
                    MaterialDesignation.code_key == key,
                )
            ).scalar_one_or_none()
            if exists is not None:
                self._bump("designations_unchanged")
                continue
            self.db.add(
                MaterialDesignation(
                    material_id=material.id,
                    system=system,
                    code=str(row["code"]),
                    region=row.get("region"),
                    source_id=self.source.id,
                    citation=row.get("citation"),
                    is_demo=False,
                )
            )
            self._bump("designations_created")

    def _import_compositions(self) -> None:
        """D-105. One row per (material, element); a row already there is kept.

        The bundle contract has no condition (TM2-c): every official row is "no
        condition stated", so only those are compared.
        """
        assert self.source is not None
        for position, row in enumerate(self.bundle.iter_records("material_compositions.ndjson")):
            material = self.materials[str(row["material_external_id"])]
            entry = _composition_from_record(row)
            exists = self.db.execute(
                select(MaterialCompositionEntry.id).where(
                    MaterialCompositionEntry.material_id == material.id,
                    MaterialCompositionEntry.element == entry.element,
                    MaterialCompositionEntry.condition_label.is_(None),
                )
            ).scalar_one_or_none()
            if exists is not None:
                self._bump("composition_entries_unchanged")
                continue
            self.db.add(
                MaterialCompositionEntry(
                    material_id=material.id,
                    element=entry.element,
                    position=int(row.get("position", position)),
                    is_balance=entry.is_balance,
                    is_missing=entry.is_missing,
                    value_min=entry.value_min,
                    value_max=entry.value_max,
                    value_nominal=entry.value_nominal,
                    original_unit=entry.original_unit,
                    normalized_min=entry.normalized_min,
                    normalized_max=entry.normalized_max,
                    normalized_nominal=entry.normalized_nominal,
                    canonical_unit=entry.canonical_unit,
                    conversion_method=entry.conversion_method,
                    notes=row.get("notes"),
                    source_id=self.source.id,
                    citation=row.get("citation"),
                    data_quality=self.quality,
                    is_demo=False,
                )
            )
            self._bump("composition_entries_created")

    def _import_curves(self) -> None:
        """D-106. Identity is (dataset, external_id); the same id with other bytes is refused.

        A release is immutable (D-102): re-running the same bundle leaves every
        curve as it is, and a curve whose bytes changed under the same identity
        is a different release, not an update.
        """
        assert self.source is not None and self.dataset is not None
        for row in self.bundle.iter_records("material_curves.ndjson"):
            external_id = str(row["external_id"])
            existing = self.db.execute(
                select(MaterialCurve).where(
                    MaterialCurve.dataset_id == self.dataset.id,
                    MaterialCurve.external_id == external_id,
                )
            ).scalar_one_or_none()
            if existing is not None:
                if existing.raw_sha256 != _raw_hash(row):
                    raise OfficialCatalogImportError(
                        f"Curva mudou dentro do mesmo dataset: {external_id}"
                    )
                self._bump("curves_unchanged")
                continue
            material = self.materials[str(row["material_external_id"])]
            normalized = _curve_from_record(row)
            x_spec, y_spec = row["x"], row["y"]
            self.db.add(
                curve_rows(
                    normalized,
                    material_id=material.id,
                    title=str(row["title"]),
                    description=row.get("description"),
                    x_label=x_spec.get("label"),
                    y_label=y_spec.get("label"),
                    source_id=self.source.id,
                    citation=row.get("citation"),
                    data_quality=self.quality,
                    is_demo=False,
                    dataset_id=self.dataset.id,
                    external_id=external_id,
                    raw_sha256=_raw_hash(row),
                )
            )
            self._bump("curves_created")
            self._bump("curve_points_created", sum(len(s.points) for s in normalized.series))

    def _import_process_attributes(self) -> None:
        for row in self.bundle.iter_records("process_attribute_definitions.ndjson"):
            slug = str(row["slug"])
            existing = (
                self.db.execute(
                    select(ProcessAttributeDefinition).where(
                        ProcessAttributeDefinition.slug == slug
                    )
                )
                .scalars()
                .one_or_none()
            )
            kind = ProcessAttributeKind(str(row["kind"]))
            direction = BetterDirection(str(row.get("better_direction", "NEUTRAL")))
            if existing is None:
                existing = ProcessAttributeDefinition(
                    name=row["name"],
                    slug=slug,
                    symbol=row.get("symbol"),
                    description=row.get("description"),
                    kind=kind,
                    physical_dimension=row["physical_dimension"],
                    canonical_unit=row.get("canonical_unit"),
                    accepted_units=list(row.get("accepted_units", [])),
                    display_unit=row.get("display_unit"),
                    allowed_labels=list(row.get("allowed_labels", [])),
                    better_direction=direction,
                )
                self.db.add(existing)
                self.db.flush()
                self._bump("process_attributes_created")
            else:
                if existing.kind != kind:
                    raise OfficialCatalogImportError(
                        f"Tipo divergente para atributo de processo {slug}."
                    )
                if existing.physical_dimension != row["physical_dimension"]:
                    raise OfficialCatalogImportError(
                        f"Dimensão física divergente para atributo de processo {slug}."
                    )
                if existing.canonical_unit != row.get("canonical_unit"):
                    raise OfficialCatalogImportError(
                        f"Unidade canônica divergente para atributo de processo {slug}."
                    )
                existing.accepted_units = list(
                    dict.fromkeys([*existing.accepted_units, *list(row.get("accepted_units", []))])
                )
                existing.allowed_labels = list(
                    dict.fromkeys([*existing.allowed_labels, *list(row.get("allowed_labels", []))])
                )
                if existing.symbol is None and row.get("symbol") is not None:
                    existing.symbol = row["symbol"]
                if existing.description is None and row.get("description") is not None:
                    existing.description = row["description"]
                if existing.display_unit is None and row.get("display_unit") is not None:
                    existing.display_unit = row["display_unit"]
            self.process_attributes[slug] = existing

    def _import_processes(self) -> None:
        for row in self.bundle.iter_records("processes.ndjson"):
            external_table, external_id = _external_key(row, "ProcessUniverse")
            existing_ref = self._existing_ref(external_table, external_id)
            if existing_ref is not None:
                if existing_ref.process_id is None:
                    raise OfficialCatalogImportError("Referência externa não aponta para processo.")
                process = self.db.get(Process, existing_ref.process_id)
                if process is None:
                    raise OfficialCatalogImportError("Referência externa órfã de processo.")
                if existing_ref.raw_record_sha256 != _raw_hash(row):
                    raise OfficialCatalogImportError(
                        f"Registro de processo mudou no mesmo dataset: {external_id}"
                    )
                self.processes[external_id] = process
                self._bump("processes_unchanged")
                continue

            cls = self.process_classes[str(row["class_external_id"])]
            reused_id = self._lineage_target(
                external_table, external_id, CatalogRecordRef.process_id
            )
            if reused_id is not None:
                # D-114: the same process in a release of the same lineage. One
                # row across releases (its slug is unique), updated from the new
                # release and given this release's identity — never a duplicate.
                process = self.db.get(Process, reused_id)
                if process is None:
                    raise OfficialCatalogImportError("Referência externa órfã de processo.")
                self._free_slug(Process, str(row["slug"]), process.id)
                process.slug = str(row["slug"])
                process.name = row["name"]
                process.class_id = cls.id
                process.description = row.get("description")
                process.is_active = True
                self.db.flush()
                self._add_ref(row, "ProcessUniverse", process_id=process.id)
                self.processes[external_id] = process
                self._bump("processes_reused")
                continue

            slug_collision = (
                self.db.execute(select(Process).where(Process.slug == row["slug"]))
                .scalars()
                .one_or_none()
            )
            if slug_collision is not None:
                raise OfficialCatalogImportError(
                    f"Slug de processo {row['slug']!r} já existe sem identidade "
                    "externa deste dataset. Revise o mapeamento antes do import."
                )

            process = Process(
                name=row["name"],
                slug=row["slug"],
                class_id=cls.id,
                description=row.get("description"),
                is_active=True,
                is_demo=False,
            )
            self.db.add(process)
            self.db.flush()
            self._add_ref(row, "ProcessUniverse", process_id=process.id)
            self.processes[external_id] = process
            self._bump("processes_created")

    def _import_process_values(self) -> None:
        assert self.source is not None
        for row in self.bundle.iter_records("process_attribute_values.ndjson"):
            process = self.processes[str(row["process_external_id"])]
            attr = self.process_attributes[str(row["attribute_slug"])]
            existing = self.db.execute(
                select(ProcessAttributeValue).where(
                    ProcessAttributeValue.process_id == process.id,
                    ProcessAttributeValue.attribute_id == attr.id,
                )
            ).scalar_one_or_none()
            if existing is not None and existing.source_id == self.source.id:
                self._bump("process_values_unchanged")
                continue

            kind = row["value_kind"]
            labels: list[str] = []
            if kind == "missing":
                value = missing_value()
            elif kind == "discrete":
                value = missing_value()
                labels = list(row.get("labels", []))
                unknown = set(labels) - set(attr.allowed_labels)
                if unknown:
                    raise OfficialCatalogImportError(
                        f"Labels fora do vocabulário de {attr.slug}: {sorted(unknown)}"
                    )
            elif kind == "scalar":
                _need(row, "value", "original_unit")
                if attr.canonical_unit is None:
                    raise OfficialCatalogImportError(
                        f"Atributo numérico {attr.slug} sem unidade canônica."
                    )
                value = build_scalar_value(
                    float(row["value"]), str(row["original_unit"]), attr.canonical_unit
                )
            else:
                _need(row, "min", "max", "original_unit")
                if attr.canonical_unit is None:
                    raise OfficialCatalogImportError(
                        f"Atributo envelope {attr.slug} sem unidade canônica."
                    )
                typical = row.get("typical")
                value = build_interval_value(
                    float(row["min"]),
                    float(row["max"]),
                    str(row["original_unit"]),
                    attr.canonical_unit,
                    float(typical) if typical is not None else None,
                )

            fields = {
                "value_scalar": value.value_scalar,
                "value_min": value.value_min,
                "value_max": value.value_max,
                "value_typical": value.value_typical,
                "labels": labels,
                "original_unit": value.original_unit,
                "normalized_value": value.normalized_value,
                "normalized_min": value.normalized_min,
                "normalized_max": value.normalized_max,
                "canonical_unit": value.canonical_unit,
                "conversion_method": value.conversion_method,
                "uncertainty": row.get("uncertainty"),
                "measurement_condition": row.get("measurement_condition"),
                "notes": row.get("notes"),
                "source_id": self.source.id,
                "data_quality": self.quality,
                "is_missing": value.is_missing,
            }
            if existing is not None:
                # D-114: a process reused from the previous release of the
                # lineage takes the new release's value — every field, with the
                # new source, so no number is left under a citation it lacks.
                for name, field_value in fields.items():
                    setattr(existing, name, field_value)
                self._bump("process_values_updated")
                continue
            self.db.add(
                ProcessAttributeValue(process_id=process.id, attribute_id=attr.id, **fields)
            )
            self._bump("process_values_created")

    def _import_links(self) -> None:
        for row in self.bundle.iter_records("material_process_links.ndjson"):
            material = self.materials[str(row["material_external_id"])]
            process = self.processes[str(row["process_external_id"])]
            exists = self.db.execute(
                select(MaterialProcess).where(
                    MaterialProcess.material_id == material.id,
                    MaterialProcess.process_id == process.id,
                )
            ).scalar_one_or_none()
            if exists is None:
                self.db.add(MaterialProcess(material_id=material.id, process_id=process.id))
                self._bump("material_process_links_created")
            else:
                self._bump("material_process_links_unchanged")

    def _import_transports(self) -> None:
        assert self.source is not None
        for row in self.bundle.iter_records("transport_modes.ndjson"):
            external_table, external_id = _external_key(row, "ProductConfig/Transportation")
            existing_ref = self._existing_ref(external_table, external_id)
            if existing_ref is not None:
                if existing_ref.transport_mode_id is None:
                    raise OfficialCatalogImportError("Referência externa não aponta para modal.")
                mode = self.db.get(TransportMode, existing_ref.transport_mode_id)
                if mode is None:
                    raise OfficialCatalogImportError("Referência externa órfã de modal.")
                if existing_ref.raw_record_sha256 != _raw_hash(row):
                    raise OfficialCatalogImportError(f"Modal mudou no mesmo dataset: {external_id}")
                self.transports[external_id] = mode
                self._bump("transport_modes_unchanged")
                continue

            reused_id = self._lineage_target(
                external_table, external_id, CatalogRecordRef.transport_mode_id
            )
            if reused_id is not None:
                # D-114: the same modal in a release of the same lineage — the
                # row is reused and every value comes from the new release, with
                # its source (an absent value stays absent, never the old one).
                mode = self.db.get(TransportMode, reused_id)
                if mode is None:
                    raise OfficialCatalogImportError("Referência externa órfã de modal.")
                self._free_slug(TransportMode, str(row["slug"]), mode.id)
                mode.slug = str(row["slug"])
                mode.name = row["name"]
                mode.description = row.get("description")
                mode.energy_intensity = row.get("energy_intensity")
                mode.carbon_intensity = row.get("carbon_intensity")
                mode.display_order = int(row.get("display_order", mode.display_order))
                mode.source_id = self.source.id
                mode.is_active = True
                self.db.flush()
                self._add_ref(row, "ProductConfig/Transportation", transport_mode_id=mode.id)
                self.transports[external_id] = mode
                self._bump("transport_modes_reused")
                continue

            existing = (
                self.db.execute(select(TransportMode).where(TransportMode.slug == row["slug"]))
                .scalars()
                .one_or_none()
            )
            if existing is None:
                existing = TransportMode(
                    slug=row["slug"],
                    name=row["name"],
                    description=row.get("description"),
                    energy_intensity=row.get("energy_intensity"),
                    carbon_intensity=row.get("carbon_intensity"),
                    display_order=int(row.get("display_order", 0)),
                    is_active=True,
                    is_demo=False,
                    source_id=self.source.id,
                )
                self.db.add(existing)
                self.db.flush()
                self._bump("transport_modes_created")
            elif existing.is_demo:
                raise OfficialCatalogImportError(
                    f"Modal demo ainda existe para slug {row['slug']}; execute excluir_demo."
                )
            else:
                for field in ("energy_intensity", "carbon_intensity"):
                    official_value = row.get(field)
                    current_value = getattr(existing, field)
                    if (
                        official_value is not None
                        and current_value is not None
                        and float(current_value) != float(official_value)
                    ):
                        raise OfficialCatalogImportError(
                            f"Modal {row['slug']!r} já existe com {field} divergente. "
                            "Revise a identidade antes do import."
                        )
                    if current_value is None and official_value is not None:
                        setattr(existing, field, float(official_value))
                if existing.description is None and row.get("description") is not None:
                    existing.description = row["description"]
                if existing.source_id is None:
                    existing.source_id = self.source.id
            self._add_ref(
                row,
                "ProductConfig/Transportation",
                transport_mode_id=existing.id,
            )
            self.transports[external_id] = existing

    def _import_dataset_values(self) -> None:
        assert self.dataset is not None
        for row in self.bundle.iter_records("dataset_values.ndjson"):
            existing = self.db.execute(
                select(CatalogDatasetValue).where(
                    CatalogDatasetValue.dataset_id == self.dataset.id,
                    CatalogDatasetValue.namespace == row["namespace"],
                    CatalogDatasetValue.key == row["key"],
                )
            ).scalar_one_or_none()
            if existing is not None:
                if existing.raw_value_sha256 != row["raw_sha256"]:
                    raise OfficialCatalogImportError(
                        "Valor global mudou dentro do mesmo dataset: "
                        f"{row['namespace']}/{row['key']}"
                    )
                self._bump("dataset_values_unchanged")
                continue
            self.db.add(
                CatalogDatasetValue(
                    dataset_id=self.dataset.id,
                    namespace=row["namespace"],
                    key=row["key"],
                    value_kind=row["value_kind"],
                    original_unit=row.get("original_unit"),
                    payload=row.get("payload"),
                    raw_value_sha256=row["raw_sha256"],
                )
            )
            self._bump("dataset_values_created")

    def _import_supplemental(self) -> None:
        assert self.dataset is not None
        for row in self.bundle.iter_records("supplemental_values.ndjson"):
            target_type = row["target_type"]
            target_external = str(row["target_external_id"])
            material_id = process_id = transport_id = None
            if target_type == "material":
                material_id = self.materials[target_external].id
            elif target_type == "process":
                process_id = self.processes[target_external].id
            else:
                transport_id = self.transports[target_external].id

            table = str(row.get("external_table") or "Supplemental")
            record_id = str(row.get("external_record_id") or target_external)
            attr_id = str(row["external_attribute_id"])
            existing = self.db.execute(
                select(CatalogSupplementalValue.id).where(
                    CatalogSupplementalValue.dataset_id == self.dataset.id,
                    CatalogSupplementalValue.external_table == table,
                    CatalogSupplementalValue.external_record_id == record_id,
                    CatalogSupplementalValue.external_attribute_id == attr_id,
                )
            ).scalar_one_or_none()
            if existing is not None:
                self._bump("supplemental_values_unchanged")
                continue
            self.db.add(
                CatalogSupplementalValue(
                    dataset_id=self.dataset.id,
                    material_id=material_id,
                    process_id=process_id,
                    transport_mode_id=transport_id,
                    external_table=table,
                    external_record_id=record_id,
                    external_attribute_id=attr_id,
                    attribute_name=row["attribute_name"],
                    value_kind=row["value_kind"],
                    original_unit=row.get("original_unit"),
                    payload=row.get("payload"),
                    raw_value_sha256=row["raw_sha256"],
                )
            )
            self._bump("supplemental_values_created")

    def run(self) -> dict[str, Any]:
        """Commit all official records — and the promotion — in one transaction.

        Fail-closed (D-102, D-114): any exception rolls the whole session back,
        so neither half a release nor half a promotion is ever left behind, and
        the previous release of the lineage stays exactly as it was.
        """
        try:
            # D-320: a slug or a leftover demo row counts whoever owns it.
            with every_process_owner(self.db):
                return self._run()
        except BaseException:
            self.db.rollback()
            raise

    def _run(self) -> dict[str, Any]:
        if not self.keep_demo:
            self._assert_demo_cleared()
        self._ensure_dataset_and_source()
        assert self.dataset is not None

        run = CatalogImportRun(
            dataset_id=self.dataset.id,
            bundle_sha256=self.bundle.bundle_sha256,
            manifest_sha256=self.bundle.manifest_sha256,
            status="RUNNING",
            dry_run=False,
            counts={},
            report={},
        )
        self.db.add(run)
        self.db.flush()

        self._import_hierarchy("material_classes.ndjson", MaterialClass, self.material_classes)
        self._import_properties()
        self._import_materials()
        self._import_material_values()
        self._import_ordinal_definitions()
        self._import_ordinal_values()
        self._import_designations()
        self._import_compositions()
        self._import_curves()
        self._import_hierarchy("process_classes.ndjson", ProcessClass, self.process_classes)
        self._import_process_attributes()
        self._import_processes()
        self._import_process_values()
        self._import_links()
        self._import_transports()
        self._import_dataset_values()
        self._import_supplemental()
        # D-114: only now, with every row of the new release written, retire the
        # previous release of the lineage. Same transaction: if this fails, the
        # import fails with it.
        promotion = promote(self.db, self.dataset)
        # D-123: store the diff against the previous release of the lineage now,
        # in the same transaction, so the first request does not pay for it.
        # ``None`` (not comparable, not storable) leaves the API computing it.
        stored_diff = CatalogReleaseService(self.db).materialize_previous(self.dataset.slug)
        # D-250: keep what this release brought, for the panel's history. Same
        # transaction: a failed import leaves no count behind.
        record_release_counts(self.db, self.dataset)

        run.status = "COMMITTED"
        run.counts = dict(self.counts)
        run.report = {
            "bundle_files": {
                name: {"count": spec.count, "sha256": spec.sha256}
                for name, spec in self.bundle.files.items()
            },
            "promotion": promotion,
            "stored_diff_records": stored_diff,
        }
        run.completed_at = datetime.now(UTC)
        self.db.commit()
        return {
            "dataset_id": self.dataset.id,
            "import_run_id": run.id,
            "counts": self.counts,
            "promotion": promotion,
        }


def validate_bundle(path: str) -> dict[str, Any]:
    """Convenience entry point for CLI/tests: bytes + semantic dry-run."""
    bundle = verify_bundle(path)
    counts = validate_semantics(bundle)
    return {
        "bundle_sha256": bundle.bundle_sha256,
        "manifest_sha256": bundle.manifest_sha256,
        "dataset": bundle.manifest["dataset"],
        "counts": counts,
    }
