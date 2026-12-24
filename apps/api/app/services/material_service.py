"""Business logic for the material catalogue.

Transforms ORM entities into API schemas, grouping property values by category
and preserving the missing-data and unit-provenance information end to end.
"""

from __future__ import annotations

from collections.abc import Mapping

from sqlalchemy import inspect as sa_inspect
from sqlalchemy.orm import Session

from app.calculations.atomic_percent import DERIVED_LABEL, derive_atomic_percent
from app.calculations.units import UnitError
from app.domain.catalog_listing import (
    Direction,
    ListingFilters,
    ListingRow,
    Quality,
    apply_filters,
    facet_counts,
    order_by_value,
    order_rows,
    page,
)
from app.domain.citation import SourceParts, abnt_reference
from app.domain.composition import (
    RULE_TEXT,
    CompositionError,
    EntryFacts,
    NormalizedComposition,
    UndeterminedReason,
    build_composition_entry,
    condition_key,
    condition_order,
    validate_composition,
)
from app.domain.data_quality import (
    build_interval_value,
    build_scalar_value,
    missing_value,
)
from app.domain.demo_flag import includes_demo
from app.domain.designation import DesignationError, designation_key, system_label
from app.domain.display_units import Reading, reading_for
from app.domain.elements import element_for
from app.domain.errors import (
    CatalogReadOnlyError,
    ConflictError,
    NotFoundError,
    ValidationError,
)
from app.domain.search_query import SearchQueryError
from app.models.enums import AuditAction, AuditEntityType, DataQuality, PropertyCategory
from app.models.material import Material
from app.models.material_composition import MaterialCompositionEntry
from app.models.material_designation import MaterialDesignation
from app.models.material_property_value import MaterialPropertyValue
from app.models.property_definition import PropertyDefinition
from app.models.source import Source
from app.models.user import User
from app.repositories.audit_repository import AuditRepository
from app.repositories.material_repository import MaterialRepository, SearchFacts, ValueFacts
from app.repositories.visibility import count_computed_crystals, is_computed_crystal
from app.schemas.material import (
    AtomicCompositionOut,
    AtomicEntryOut,
    CatalogFacetsOut,
    ChartData,
    ChartPoint,
    CompositionConditionOut,
    CompositionEntryIn,
    CompositionEntryOut,
    CompositionReplaceIn,
    CompositionSearchOut,
    CopiedFromOut,
    DataQualitySummary,
    DesignationBrief,
    DesignationIn,
    DesignationOut,
    DesignationsReplaceIn,
    KeyValue,
    MaterialCreate,
    MaterialDetail,
    MaterialListItem,
    MaterialSearchOut,
    MaterialUpdate,
    PropertyValueIn,
    SortValue,
    UndeterminedBreakdown,
)
from app.schemas.property import PropertyGroup, PropertyValueOut
from app.schemas.sources import SourceReferenceOut
from app.services.audit_service import diff_fields, record_change
from app.services.cited_source import cited_source
from app.services.process_service import ProcessService
from app.services.record_permissions import ensure_identity_writable

# Order in which categories are presented on the sheet.
_CATEGORY_ORDER = [
    PropertyCategory.FISICA,
    PropertyCategory.MECANICA,
    PropertyCategory.TERMICA,
    PropertyCategory.ELETRICA,
    PropertyCategory.AMBIENTAL,
    PropertyCategory.ECONOMICA,
]


def _summarise_quality(material: Material) -> DataQualitySummary:
    """Count a material's values by provenance, keeping absence separate.

    A value flagged missing carries a ``data_quality`` like any other row, but
    counting it under that quality would state that something was measured or
    imported when nothing was. Absence is counted on its own.
    """
    summary = DataQualitySummary()
    for value in material.property_values:
        if value.is_missing:
            summary.missing += 1
        elif value.data_quality is DataQuality.MEDIDO:
            summary.medido += 1
        elif value.data_quality is DataQuality.IMPORTADO:
            summary.importado += 1
        elif value.data_quality is DataQuality.CALCULADO:
            summary.calculado += 1
        else:
            summary.estimado += 1
    return summary


def _demo_source_flags(material: Material) -> list[bool]:
    """D-265: ``is_demo`` of the sources the material's present values cite."""
    return [
        v.source.is_demo
        for v in material.property_values
        if v.source is not None and not v.is_missing
    ]


def _reference_count(material: Material) -> int:
    """TM6: values that are present and cite a source."""
    return sum(1 for v in material.property_values if v.source_id is not None and not v.is_missing)


def _quality_from_facts(facts: ValueFacts) -> DataQualitySummary:
    """``_summarise_quality`` from counts the database already made (D-231)."""
    return DataQualitySummary(
        medido=facts.medido,
        importado=facts.importado,
        calculado=facts.calculado,
        estimado=facts.estimado,
        missing=facts.missing,
    )


#: What an envelope of the workshop shows (D-298): the two axes of the first map
#: every reader opens and the limit most parts are sized by.
KEY_PROPERTIES = ("densidade", "modulo_young", "limite_escoamento")


def _sortable(stored: tuple[bool, float | None] | None) -> float | None:
    """The canonical value for ordering, or ``None`` when absent (never 0)."""
    if stored is None:
        return None
    is_missing, normalized = stored
    return None if is_missing else normalized


def _subtree(slug: str, ancestors: Mapping[str, list[str]]) -> frozenset[str]:
    """A class and every class under it. An unknown slug filters to itself (no rows)."""
    return frozenset({slug} | {child for child, chain in ancestors.items() if slug in chain})


#: Columns a row copy never carries over: the identity, and the creation stamp
#: (the copy is created now, not when the original was).
_COPY_SKIP = frozenset({"id", "created_at"})


def _copy_row(row, **overrides):
    """A new, unsaved row of the same class with every data column copied verbatim.

    Copying by column and not by field name is the point (D-122): a value row
    carries original value + unit, normalised value + canonical unit, the
    conversion method, quality and source, and a hand-written field list would
    lose whichever column the next migration adds. Nothing is recomputed — the
    copy states exactly what the original stated.
    """
    mapper = sa_inspect(type(row))
    data = {attr.key: getattr(row, attr.key) for attr in mapper.column_attrs}
    for key in _COPY_SKIP:
        data.pop(key, None)
    data.update(overrides)
    return type(row)(**data)


def _designation_out(designation: MaterialDesignation) -> DesignationOut:
    return DesignationOut(
        id=designation.id,
        system=designation.system,
        system_label=system_label(designation.system),
        code=designation.code,
        region=designation.region,
        source_id=designation.source_id,
        source_label=designation.source.label,
        citation=designation.citation,
        # A demo source makes the row fictitious too (the D-104 rule): a real
        # material with a designation from a demo source still carries an
        # invented claim.
        is_demo=designation.is_demo or designation.source.is_demo,
    )


#: The columns a per-row edit (TM2-g) rewrites; identity, material and the
#: creation stamp stay.
_COMPOSITION_COLUMNS = (
    "element",
    "condition_label",
    "is_balance",
    "is_missing",
    "value_min",
    "value_max",
    "value_nominal",
    "original_unit",
    "normalized_min",
    "normalized_max",
    "normalized_nominal",
    "canonical_unit",
    "conversion_method",
    "notes",
    "citation",
    "data_quality",
)


def _composition_key(label: str | None, element: str) -> tuple[str | None, str]:
    """A row's place in the composition: its condition (as compared) and element."""
    return condition_key(label), element


def _condition_suffix(label: str | None) -> str:
    return f" (condição: {label})" if label else ""


def _normalized_of(entry: MaterialCompositionEntry) -> NormalizedComposition:
    """A stored row in the shape ``validate_composition`` reads."""
    return NormalizedComposition(
        element=entry.element,
        is_balance=entry.is_balance,
        is_missing=entry.is_missing,
        condition_label=entry.condition_label,
        value_min=entry.value_min,
        value_max=entry.value_max,
        value_nominal=entry.value_nominal,
        original_unit=entry.original_unit,
        normalized_min=entry.normalized_min,
        normalized_max=entry.normalized_max,
        normalized_nominal=entry.normalized_nominal,
        canonical_unit=entry.canonical_unit,
        conversion_method=entry.conversion_method,
    )


def _composition_entry_out(entry: MaterialCompositionEntry) -> CompositionEntryOut:
    element = element_for(entry.element)
    assert element is not None  # guaranteed by the model validator and the CHECK
    if entry.is_balance:
        state = "resto"
    elif entry.is_missing:
        state = "ausente"
    else:
        state = "faixa"
    return CompositionEntryOut(
        id=entry.id,
        element=element.symbol,
        element_name=element.name,
        atomic_number=element.number,
        state=state,
        condition_label=entry.condition_label,
        value_min=entry.value_min,
        value_max=entry.value_max,
        value_nominal=entry.value_nominal,
        original_unit=entry.original_unit,
        normalized_min=entry.normalized_min,
        normalized_max=entry.normalized_max,
        normalized_nominal=entry.normalized_nominal,
        canonical_unit=entry.canonical_unit,
        conversion_method=entry.conversion_method,
        notes=entry.notes,
        data_quality=entry.data_quality,
        source_id=entry.source_id,
        source_label=entry.source.label,
        citation=entry.citation,
        is_demo=entry.is_demo or entry.source.is_demo,
    )


def _atomic_composition(
    rows: list[MaterialCompositionEntry],
) -> list[AtomicCompositionOut]:
    """The derived atomic percent of each condition's composition (TM2-c, D-117).

    Computed here, on every read, from the stored mass percent and the IUPAC
    table — never stored: it is a calculation, and a stored copy could drift
    from the composition it came from. An absent answer carries its reason.
    """
    blocks: list[AtomicCompositionOut] = []
    for label in condition_order(r.condition_label for r in rows):
        entries = [
            (
                r.element,
                EntryFacts(
                    is_balance=r.is_balance,
                    is_missing=r.is_missing,
                    normalized_min=r.normalized_min,
                    normalized_max=r.normalized_max,
                    normalized_nominal=r.normalized_nominal,
                ),
            )
            for r in rows
            if r.condition_label == label
        ]
        derived = derive_atomic_percent(entries)
        blocks.append(
            AtomicCompositionOut(
                condition_label=label,
                label=DERIVED_LABEL,
                basis=derived.basis,
                entries=[
                    AtomicEntryOut(
                        element=row.element, atomic_min=row.atomic_min, atomic_max=row.atomic_max
                    )
                    for row in derived.rows
                ],
                reason=derived.reason.value if derived.reason else None,
                message=derived.message,
            )
        )
    return blocks


def _composition_report(facts: SearchFacts) -> CompositionSearchOut | None:
    """The composition half of a search answer, or None when it asked nothing of it."""
    if not facts.tallies:
        return None
    conditions = []
    for tally in facts.tallies:
        element = element_for(tally.condition.element)
        assert element is not None
        conditions.append(
            CompositionConditionOut(
                label=tally.condition.label(),
                element=element.symbol,
                element_name=element.name,
                satisfied=len(tally.satisfied),
                not_satisfied=len(tally.not_satisfied),
                undetermined=sum(tally.undetermined.values()),
                undetermined_by_reason=UndeterminedBreakdown(
                    **{reason.value: tally.undetermined[reason] for reason in UndeterminedReason}
                ),
            )
        )
    return CompositionSearchOut(
        rule=RULE_TEXT,
        conditions=conditions,
        undetermined=facts.undetermined,
        without_composition=facts.without_composition,
    )


class MaterialService:
    """Coordinates catalogue reads and shapes them into API responses."""

    def __init__(
        self,
        db: Session,
        user: User | None = None,
        unit_choices: Mapping[str, str] | None = None,
        can_edit_shared: bool = True,
    ) -> None:
        self.viewer_id = user.id if user is not None else None
        # D-83: False only for a user admitted by open access mode without a
        # subscription. True is the default because every caller outside the
        # materials router (importer, seed, tests) acts as a curator already.
        self.can_edit_shared = can_edit_shared
        # D-70: em que unidade este leitor pediu para ler cada propriedade.
        # Argumento de construtor pela mesma razão que `viewer_id` é: a escolha
        # vale para a requisição inteira, e um parâmetro por método deixaria
        # alguma superfície de fora — que é exatamente como a figura passaria a
        # discordar da tabela ao lado.
        self.unit_choices: Mapping[str, str] = unit_choices or {}
        self.repo = MaterialRepository(db, self.viewer_id)
        self.audit_repo = AuditRepository(db)
        # P0-2: read through the process service rather than reimplementing the
        # join here — the compatible-processes list on the sheet and the process
        # catalogue must not be able to disagree.
        self.processes = ProcessService(db)
        self.user = user

    def list_materials(
        self,
        search: str | None = None,
        com_referencia: bool = False,
        *,
        offset: int = 0,
        limit: int | None = None,
        include_computed: bool = False,
    ) -> MaterialSearchOut:
        """``GET /materials``: the search's rows, a page of them when asked (D-217)."""
        return self.search(
            search,
            com_referencia=com_referencia,
            offset=offset,
            limit=limit,
            include_computed=include_computed,
        )

    def search(
        self,
        query: str | None = None,
        com_referencia: bool = False,
        *,
        class_slug: str | None = None,
        subclass: str | None = None,
        quality: Quality | None = None,
        demo: bool | None = None,
        order: str = "relevancia",
        direction: Direction = "asc",
        offset: int = 0,
        limit: int | None = None,
        with_facets: bool = False,
        with_key_values: bool = False,
        include_computed: bool = False,
    ) -> MaterialSearchOut:
        """The catalogue search (D-55), with the composition report when asked (D-105).

        D-217: the chips (class with its subtree, subclass, quality, demo), the
        order (relevance, name, class or a property's value) and the page
        (``offset``/``limit``) are applied here, over the rows the repository
        matched, by the pure rules in ``app.domain.catalog_listing``. ``total``
        is every row that passed; without a ``limit`` every row comes back,
        which is what the screens that predate pagination still read.

        A query the reader mistyped is their problem to fix, not a server
        fault: `SearchQueryError` already carries a message in Portuguese
        saying which bracket, quote, element or system is wrong, so it becomes a
        400 with that text rather than the 500 an unhandled ValueError would
        give.
        """
        # D-309: the computed crystals stay out of a reading of the whole
        # catalogue. Choosing a class is naming what to read, so it decides alone.
        include_computed = include_computed or bool(class_slug)
        try:
            materials, facts = self.repo.search_materials(
                query,
                com_referencia=com_referencia,
                with_values=False,
                include_computed=include_computed,
                load_computed=with_facets,
            )
        except SearchQueryError as exc:
            raise ValidationError(str(exc)) from exc

        # D-231: the counts each row shows come aggregated from the database,
        # not from an ORM object per stored value (~50 MB per listing with the
        # full demo catalogue). ``property_values`` is not loaded here.
        material_ids = [m.id for m in materials]
        value_facts = self.repo.value_facts(material_ids)
        rows = [self._listing_row(m, value_facts.get(m.id, ValueFacts())) for m in materials]
        # A class count says what choosing that class opens, crystals included, so it
        # is taken before they are set aside. Every other number is of the list.
        every_row = rows
        if not include_computed:
            rows = [row for row in rows if not is_computed_crystal(row.ref)]
        ancestors = self._class_ancestors() if (class_slug or with_facets) else {}
        filters = ListingFilters(
            class_slugs=_subtree(class_slug, ancestors) if class_slug else None,
            subclass=subclass or None,
            quality=quality,
            demo=demo,
        )
        passed = apply_filters(rows, filters)

        sort_definition: PropertyDefinition | None = None
        sort_values: dict[int, tuple[bool, float | None]] = {}
        if order in ("relevancia", "nome", "classe"):
            by = {"relevancia": "relevance", "nome": "name", "classe": "class"}[order]
            ordered = order_rows(passed, by, direction)  # type: ignore[arg-type]
        else:
            sort_definition = self.repo.get_property_by_slug(order)
            if sort_definition is None:
                raise ValidationError(f"Não há propriedade '{order}' para ordenar o catálogo.")
            sort_values = self.repo.sort_values(material_ids, sort_definition.slug)
            ordered = order_by_value(
                passed, lambda row: _sortable(sort_values.get(row.ref.id)), direction
            )

        try:
            sliced = page(ordered, offset, limit)
        except ValueError as exc:
            raise ValidationError(str(exc)) from exc

        items = []
        for row in sliced:
            item = self.list_item(row.ref, value_facts.get(row.ref.id, ValueFacts()))
            if sort_definition is not None:
                item.sort_value = self._sort_value(sort_values.get(row.ref.id), sort_definition)
            items.append(item)
        if with_key_values:
            self._fill_key_values(items)

        facets = None
        if with_facets:
            counts = facet_counts(rows, filters, ancestors)
            facets = CatalogFacetsOut(
                classe=facet_counts(every_row, filters, ancestors).classe,
                subclasse=counts.subclasse,
                qualidade=counts.qualidade,
                demo=counts.demo,
            )
        return MaterialSearchOut(
            items=items,
            total=len(passed),
            offset=offset,
            limit=limit,
            facets=facets,
            composition=_composition_report(facts),
            computed_left_out=0 if include_computed else count_computed_crystals(self.repo.db),
        )

    @staticmethod
    def _listing_row(material: Material, facts: ValueFacts) -> ListingRow[Material]:
        quality = _quality_from_facts(facts)
        return ListingRow(
            name=material.name,
            class_slug=material.material_class.slug,
            subclass=material.subclass,
            is_demo=material.is_demo,
            measured=quality.medido,
            imported=quality.importado,
            calculated=quality.calculado,
            estimated=quality.estimado,
            missing=quality.missing,
            reference_count=facts.references,
            ref=material,
        )

    def _class_ancestors(self) -> dict[str, list[str]]:
        """Each class slug → the slugs above it, nearest first."""
        parent_of = dict(self.repo.class_links())
        out: dict[str, list[str]] = {}
        for slug in parent_of:
            chain: list[str] = []
            current = parent_of.get(slug)
            while current is not None and current not in chain and current != slug:
                chain.append(current)
                current = parent_of.get(current)
            out[slug] = chain
        return out

    def _sort_value(
        self, stored: tuple[bool, float | None] | None, definition: PropertyDefinition
    ) -> SortValue:
        """The ordering value in this reader's unit (D-70); absence stays absence.

        ``stored`` is ``(is_missing, normalized_value)`` of the material's row
        for the property, ``None`` when it has no row at all (D-231).
        """
        reading = self.reading_for_definition(definition)
        if stored is None:
            return SortValue(property_slug=definition.slug, unit=reading.label)
        is_missing, normalized = stored
        if is_missing or normalized is None:
            return SortValue(property_slug=definition.slug, unit=reading.label, is_missing=True)
        return SortValue(
            property_slug=definition.slug,
            value=reading.value(normalized),
            unit=reading.label,
        )

    def _fill_key_values(self, items: list[MaterialListItem]) -> None:
        """The key properties of a page's rows (D-298). A property the catalogue
        does not define is left out of every row; one a material lacks is said."""
        definitions = [
            d for d in map(self.repo.get_property_by_slug, KEY_PROPERTIES) if d is not None
        ]
        stored = self.repo.key_values([i.id for i in items], KEY_PROPERTIES)
        for item in items:
            for definition in definitions:
                row = stored.get((item.id, definition.slug))
                shown = self._sort_value(row[:2] if row else None, definition)
                item.key_values.append(
                    KeyValue(
                        **shown.model_dump(),
                        property_name=definition.name,
                        quality=row[2] if row and shown.value is not None else None,
                    )
                )

    @staticmethod
    def list_item(material: Material, facts: ValueFacts | None = None) -> MaterialListItem:
        """One catalogue row's compact shape.

        Public and shared rather than inlined in the listing, because the user's
        own space (P1-4) renders starred materials as the same card — and two
        builders would let the catalogue and the favourites list disagree about
        what a material looks like.
        """
        # ``facts`` comes aggregated from the database on the catalogue listing
        # (D-231); a caller holding the material with its values loaded (the
        # favourites) lets them be counted here, by the same rules.
        if facts is None:
            quality = _summarise_quality(material)
            reference_count = _reference_count(material)
            demo_sources = _demo_source_flags(material)
        else:
            quality = _quality_from_facts(facts)
            reference_count = facts.references
            demo_sources = [facts.demo_sources > 0]
        return MaterialListItem(
            id=material.id,
            name=material.name,
            class_name=material.material_class.name,
            class_slug=material.material_class.slug,
            subclass=material.subclass,
            is_demo=material.is_demo,
            includes_demo=includes_demo([material.is_demo], demo_sources),
            is_own_record=material.owner_id is not None,
            keywords=list(material.keywords or []),
            quality=quality,
            designations=[
                DesignationBrief(system=d.system, system_label=system_label(d.system), code=d.code)
                for d in material.designations
            ],
            reference_count=reference_count,
        )

    def get_material_detail(self, material_id: int) -> MaterialDetail:
        material = self.repo.get_material(material_id)
        if material is None:
            raise NotFoundError("Material não encontrado. Ele pode ter sido apagado.")
        return MaterialDetail(
            id=material.id,
            name=material.name,
            class_id=material.class_id,
            class_name=material.material_class.name,
            class_slug=material.material_class.slug,
            subclass=material.subclass,
            description=material.description,
            is_demo=material.is_demo,
            includes_demo=includes_demo([material.is_demo], _demo_source_flags(material)),
            is_active=material.is_active,
            is_own_record=material.owner_id is not None,
            is_official=self.repo.is_official(material.id),
            keywords=list(material.keywords or []),
            property_groups=self._group_properties(material),
            processes=self.processes.processes_for_material(material.id),
            designations=[_designation_out(d) for d in material.designations],
            composition=[_composition_entry_out(e) for e in material.composition],
            atomic_composition=_atomic_composition(list(material.composition)),
            copied_from=self._copied_from(material),
            sources=self._cited_sources(material),
        )

    def _cited_sources(self, material: Material) -> list[SourceReferenceOut]:
        """Every source the sheet cites, once each, with its ABNT text (D-233).

        The values, the composition and the designations are read off rows the
        sheet already loaded; the curves and the declared equivalences have their
        own endpoints and are not loaded with it, so their sources come from one
        extra read (D-236). Ordered by label so the list does not shuffle between
        two reads of the same sheet.
        """
        found: dict[int, Source] = {}
        for value in material.property_values:
            if value.source is not None:
                found[value.source.id] = value.source
        for entry in (*material.composition, *material.designations):
            found[entry.source.id] = entry.source
        for source in self.repo.curve_and_equivalence_sources(material.id):
            found[source.id] = source
        return [
            SourceReferenceOut(
                id=source.id,
                label=source.label,
                reference=source.reference,
                authors=source.authors,
                title=source.title,
                publisher=source.publisher,
                year=source.year,
                url=source.url,
                accessed_on=source.accessed_on,
                abnt=abnt_reference(SourceParts.from_source(source)),
            )
            for source in sorted(found.values(), key=lambda s: (s.label.casefold(), s.id))
        ]

    def _copied_from(self, material: Material) -> CopiedFromOut | None:
        """Where a copy came from, when the original is still readable by this reader.

        Read through the visibility filter on purpose: a copy belongs to its
        owner and so does the original, but the rule is stated once and used
        here too, so a pointer can never name a record the reader may not see.
        """
        if material.copied_from_id is None:
            return None
        origin = self.repo.get_material(material.copied_from_id)
        if origin is None:
            return None
        return CopiedFromOut(id=origin.id, name=origin.name)

    # --- write operations -------------------------------------------------

    def duplicate_material(self, material_id: int) -> MaterialDetail:
        """Duplicate one of the reader's own records as an editable copy (D-122).

        Only an own record can be duplicated: the shared catalogue's records are
        not the reader's to fork (and the official catalogue is licensed), and a
        synthesised record's recipe is not copyable — it is re-run in the
        Synthesizer. The copy is always the reader's own, is marked with where it
        came from, and carries every property value, designation, composition
        entry, curve and keyword **as stored**: original value and unit,
        normalised value and canonical unit, conversion method, quality, source —
        and absence stays absence, never a zero.
        """
        original = self.repo.get_material(material_id)
        if original is None or not original.is_active:
            raise NotFoundError("Material não encontrado. Ele pode ter sido apagado.")
        if original.owner_id is None or original.owner_id != self.viewer_id:
            raise ValidationError(
                "Só é possível duplicar um registro próprio. Para ajustar um material do "
                "catálogo, cadastre um registro próprio."
            )
        if original.is_synthesized or original.synthesis is not None:
            raise ValidationError(
                "Um registro sintetizado não é duplicado. Refaça a síntese no Sintetizador."
            )

        copy = Material(
            name=self._free_copy_name(original.name),
            class_id=original.class_id,
            subclass=original.subclass,
            description=original.description,
            keywords=list(original.keywords or []),
            is_demo=original.is_demo,
            is_active=True,
            owner_id=self.viewer_id,
            copied_from_id=original.id,
        )
        self.repo.add(copy)
        self.repo.flush()
        for value in original.property_values:
            self.repo.add(_copy_row(value, material_id=copy.id))
        for designation in original.designations:
            self.repo.add(_copy_row(designation, material_id=copy.id))
        for entry in original.composition:
            self.repo.add(_copy_row(entry, material_id=copy.id))
        # Three flushes for any number of curves (was one per curve and per series,
        # D-247): the curves first, so the series can name them, then the series,
        # so the points can; the points need no id back.
        new_curves = [
            (
                curve,
                _copy_row(
                    curve, material_id=copy.id, dataset_id=None, external_id=None, raw_sha256=None
                ),
            )
            for curve in original.curves
        ]
        self.repo.add_all(new for _, new in new_curves)
        self.repo.flush()
        new_series = [
            (series, _copy_row(series, curve_id=new_curve.id))
            for curve, new_curve in new_curves
            for series in curve.series
        ]
        self.repo.add_all(new for _, new in new_series)
        self.repo.flush()
        self.repo.add_all(
            _copy_row(point, series_id=new_s.id)
            for series, new_s in new_series
            for point in series.points
        )
        copy.processes = list(original.processes)
        self.repo.sync_keywords(copy.id, list(original.keywords or []))
        record_change(
            self.audit_repo,
            self.user,
            entity_type=AuditEntityType.MATERIAL,
            entity_id=copy.id,
            entity_label=copy.name,
            action=AuditAction.CRIADO,
        )
        self.repo.commit()
        return self.get_material_detail(copy.id)

    def _free_copy_name(self, name: str) -> str:
        """``name (cópia)``, then ``(cópia 2)``…, the first one not already taken."""
        for attempt in range(1, 100):
            suffix = " (cópia)" if attempt == 1 else f" (cópia {attempt})"
            candidate = f"{name[: 200 - len(suffix)]}{suffix}"
            if not self.repo.name_exists(candidate):
                return candidate
        raise ConflictError(
            f"Já existem muitas cópias de “{name}”. Apague alguma antes de duplicar de novo."
        )

    def create_material(self, payload: MaterialCreate) -> MaterialDetail:
        """Create a material and its property values.

        Validates the referenced class and every property/unit; the whole
        operation is atomic (a single invalid value aborts the creation).
        """
        if payload.is_own_record and self.viewer_id is None:
            # Not reachable through the API, where every route resolves a user
            # first — but an own record with no owner would be a row nobody
            # could ever read back, so it is refused where it is representable
            # rather than written and lost.
            raise ValidationError(
                "Um registro próprio precisa de um usuário. Entre na sua conta e tente de novo."
            )
        if not payload.is_own_record and not self.can_edit_shared:
            raise CatalogReadOnlyError()
        if self.repo.get_class(payload.class_id) is None:
            raise NotFoundError("Classe não encontrada. Escolha outra.")
        if self.repo.name_exists(payload.name):
            raise ConflictError(
                f"Já existe um material chamado “{payload.name}”. Escolha outro nome."
            )
        self._ensure_unique_slugs(payload.values)

        material = Material(
            name=payload.name.strip(),
            class_id=payload.class_id,
            subclass=payload.subclass,
            description=payload.description,
            keywords=payload.keywords,
            is_demo=payload.is_demo,
            is_active=True,
            # NULL keeps it in the shared catalogue, which is what every caller
            # before P1-4 meant and still means.
            owner_id=self.viewer_id if payload.is_own_record else None,
        )
        self.repo.add(material)
        self.repo.flush()

        for row in self._build_values(payload.values, is_demo=payload.is_demo):
            row.material_id = material.id
            self.repo.add(row)

        self.repo.sync_keywords(material.id, payload.keywords or [])

        record_change(
            self.audit_repo,
            self.user,
            entity_type=AuditEntityType.MATERIAL,
            entity_id=material.id,
            entity_label=material.name,
            action=AuditAction.CRIADO,
        )
        self.repo.commit()
        return self.get_material_detail(material.id)

    def update_material(self, material_id: int, payload: MaterialUpdate) -> MaterialDetail:
        """Apply a partial update to a material's identity fields."""
        material = self.repo.get_material(material_id)
        if material is None:
            raise NotFoundError("Material não encontrado. Ele pode ter sido apagado.")
        self._ensure_writable(material)
        before = self._identity_snapshot(material)

        data = payload.model_dump(exclude_unset=True)
        if "name" in data and data["name"] is not None:
            new_name = data["name"].strip()
            if self.repo.name_exists(new_name, exclude_id=material_id):
                raise ConflictError(
                    f"Já existe um material chamado “{new_name}”. Escolha outro nome."
                )
            material.name = new_name
        if "class_id" in data and data["class_id"] is not None:
            if self.repo.get_class(data["class_id"]) is None:
                raise NotFoundError("Classe não encontrada. Escolha outra.")
            material.class_id = data["class_id"]
        if "subclass" in data:
            material.subclass = data["subclass"]
        if "description" in data:
            material.description = data["description"]
        if "keywords" in data and data["keywords"] is not None:
            material.keywords = data["keywords"]
            self.repo.sync_keywords(material_id, data["keywords"])
        if "is_active" in data and data["is_active"] is not None:
            material.is_active = data["is_active"]

        changes = diff_fields(before, self._identity_snapshot(material))
        if changes:
            record_change(
                self.audit_repo,
                self.user,
                entity_type=AuditEntityType.MATERIAL,
                entity_id=material.id,
                entity_label=material.name,
                action=AuditAction.ATUALIZADO,
                changes=changes,
            )
        self.repo.commit()
        return self.get_material_detail(material_id)

    def deactivate_material(self, material_id: int) -> None:
        """Soft-delete a material by setting ``is_active`` to False."""
        material = self.repo.get_material(material_id)
        if material is None:
            raise NotFoundError("Material não encontrado. Ele pode ter sido apagado.")
        self._ensure_writable(material)
        was_active = material.is_active
        material.is_active = False
        if was_active:
            record_change(
                self.audit_repo,
                self.user,
                entity_type=AuditEntityType.MATERIAL,
                entity_id=material.id,
                entity_label=material.name,
                action=AuditAction.EXCLUIDO,
            )
        self.repo.commit()

    def delete_own_batch(self, ids: list[int]) -> list[int]:
        """Withdraw several of the viewer's **own** records in one go, all or none (D-233).

        Own records only: a shared-catalogue record is refused here even for a viewer
        who may edit it elsewhere, because this is the "Meus registros" screen. Every
        id is checked before anything is written, so one refusal leaves the rest
        untouched. A stranger's record, a missing one and one already withdrawn are all
        the same 404 (D-62). Each deletion is audited like the single one.
        """
        materials: list[Material] = []
        for material_id in ids:
            material = self.repo.get_material(material_id)
            if material is None or not material.is_active:
                raise NotFoundError("Material não encontrado. Ele pode ter sido apagado.")
            if material.owner_id is None or material.owner_id != self.viewer_id:
                raise ValidationError(
                    "Só é possível excluir registros próprios por aqui. Um material do "
                    "catálogo não é excluído em lote."
                )
            materials.append(material)
        for material in materials:
            material.is_active = False
            record_change(
                self.audit_repo,
                self.user,
                entity_type=AuditEntityType.MATERIAL,
                entity_id=material.id,
                entity_label=material.name,
                action=AuditAction.EXCLUIDO,
            )
        self.repo.commit()
        return [material.id for material in materials]

    # --- composition and designations (TM2-a, D-105) -----------------------

    def replace_composition(
        self, material_id: int, payload: CompositionReplaceIn
    ) -> MaterialDetail:
        """Replace a material's whole composition, with audit.

        Every row is built by ``build_composition_entry`` — the same constructor
        the seed and the official importer use — so a hand-typed row obeys the
        rules the database ``CHECK``s pin: balance and absent rows carry no
        number, nothing is computed (no ``100 − Σ``), the unit goes through
        ``units.py``. The whole set is validated before anything is deleted, so a
        refusal leaves the stored composition untouched. An empty list is allowed
        and means "no composition registered" (never 0 %).

        TM2-f (D-255): a row that replaces a stored one of the same element and
        condition keeps that row's source and quality when it does not state
        them; a new row must state both.
        """
        material = self._writable_identity(material_id)
        before = self._composition_snapshot(material)
        stored = {_composition_key(r.condition_label, r.element): r for r in material.composition}

        built = [
            (entry_in, self._normalize_composition_in(entry_in)) for entry_in in payload.entries
        ]
        self._validate_composition_set(row for _, row in built)

        rows: list[MaterialCompositionEntry] = []
        for position, (entry_in, row) in enumerate(built):
            previous = stored.get(_composition_key(row.condition_label, row.element))
            rows.append(
                self._composition_row(material, entry_in, row, position=position, previous=previous)
            )
        self.repo.replace_composition(material, rows)

        changes = diff_fields(before, self._composition_snapshot_rows(rows))
        self._audit_update(material, changes)
        self.repo.commit()
        return self.get_material_detail(material_id)

    # --- TM2-g (D-255): one row at a time ----------------------------------

    def add_composition_entry(
        self, material_id: int, entry_in: CompositionEntryIn
    ) -> MaterialDetail:
        """Add one row; the material's whole composition is validated with it."""
        material = self._writable_identity(material_id)
        before = self._composition_snapshot(material)
        row = self._normalize_composition_in(entry_in)
        self._validate_composition_set([*(_normalized_of(r) for r in material.composition), row])
        position = max((r.position for r in material.composition), default=-1) + 1
        material.composition.append(
            self._composition_row(material, entry_in, row, position=position, previous=None)
        )
        self.repo.db.flush()
        self._audit_update(material, diff_fields(before, self._composition_snapshot(material)))
        self.repo.commit()
        return self.get_material_detail(material_id)

    def update_composition_entry(
        self, material_id: int, entry_id: int, entry_in: CompositionEntryIn
    ) -> MaterialDetail:
        """Rewrite one row in place; source and quality are kept when not restated."""
        material = self._writable_identity(material_id)
        target = self._composition_entry(material, entry_id)
        before = self._composition_snapshot(material)
        row = self._normalize_composition_in(entry_in)
        self._validate_composition_set(
            [*(_normalized_of(r) for r in material.composition if r.id != entry_id), row]
        )
        fresh = self._composition_row(
            material, entry_in, row, position=target.position, previous=target
        )
        for column in _COMPOSITION_COLUMNS:
            setattr(target, column, getattr(fresh, column))
        target.source = fresh.source
        self.repo.db.flush()
        self._audit_update(material, diff_fields(before, self._composition_snapshot(material)))
        self.repo.commit()
        return self.get_material_detail(material_id)

    def delete_composition_entry(self, material_id: int, entry_id: int) -> MaterialDetail:
        """Remove one row. The last one gone is "no composition registered", never 0 %."""
        material = self._writable_identity(material_id)
        target = self._composition_entry(material, entry_id)
        before = self._composition_snapshot(material)
        material.composition.remove(target)
        self.repo.db.flush()
        self._audit_update(material, diff_fields(before, self._composition_snapshot(material)))
        self.repo.commit()
        return self.get_material_detail(material_id)

    @staticmethod
    def _composition_entry(material: Material, entry_id: int) -> MaterialCompositionEntry:
        for row in material.composition:
            if row.id == entry_id:
                return row
        raise NotFoundError("Linha de composição não encontrada. Ela pode ter sido apagada.")

    @staticmethod
    def _normalize_composition_in(entry_in: CompositionEntryIn) -> NormalizedComposition:
        try:
            return build_composition_entry(
                entry_in.element,
                value_min=entry_in.value_min,
                value_max=entry_in.value_max,
                value_nominal=entry_in.value_nominal,
                unit=entry_in.unit,
                is_balance=entry_in.state == "resto",
                is_missing=entry_in.state == "ausente",
                condition_label=entry_in.condition_label,
            )
        except CompositionError as exc:
            raise ValidationError(str(exc)) from exc

    @staticmethod
    def _validate_composition_set(rows) -> None:
        try:
            validate_composition(rows)
        except CompositionError as exc:
            raise ValidationError(str(exc)) from exc

    def _composition_source(
        self,
        material: Material,
        entry_in: CompositionEntryIn,
        row: NormalizedComposition,
        previous: MaterialCompositionEntry | None,
    ) -> Source:
        """The source a row cites (TM2-f): a registered one, a label, or the stored row's."""
        source = cited_source(
            self.repo,
            source_id=entry_in.source_id,
            source_label=entry_in.source_label,
            is_demo=material.is_demo,
        )
        if source is not None:
            return source
        if previous is not None:
            return previous.source
        raise ValidationError(
            f"Informe a fonte de {row.element}{_condition_suffix(row.condition_label)}: "
            "escolha uma fonte cadastrada ou escreva o rótulo de uma nova."
        )

    def _composition_row(
        self,
        material: Material,
        entry_in: CompositionEntryIn,
        row: NormalizedComposition,
        *,
        position: int,
        previous: MaterialCompositionEntry | None,
    ) -> MaterialCompositionEntry:
        source = self._composition_source(material, entry_in, row, previous)
        quality = entry_in.data_quality or (previous.data_quality if previous else None)
        if quality is None:
            raise ValidationError(
                f"Informe a qualidade do dado de {row.element}"
                f"{_condition_suffix(row.condition_label)}: medido, importado, calculado ou estimado."
            )
        return MaterialCompositionEntry(
            material_id=material.id,
            element=row.element,
            position=position,
            condition_label=row.condition_label,
            is_balance=row.is_balance,
            is_missing=row.is_missing,
            value_min=row.value_min,
            value_max=row.value_max,
            value_nominal=row.value_nominal,
            original_unit=row.original_unit,
            normalized_min=row.normalized_min,
            normalized_max=row.normalized_max,
            normalized_nominal=row.normalized_nominal,
            canonical_unit=row.canonical_unit,
            conversion_method=row.conversion_method,
            notes=entry_in.notes,
            source_id=source.id,
            source=source,
            citation=entry_in.citation,
            data_quality=quality,
            is_demo=material.is_demo,
        )

    def replace_designations(
        self, material_id: int, payload: DesignationsReplaceIn
    ) -> MaterialDetail:
        """Write a material's whole list of designations, with audit.

        The system is the closed vocabulary (the schema's enum); the code is kept
        as written. Two rows with the same system and code (compared by
        ``designation_key``) are one fact written twice and are refused. No
        equivalence is ever inferred between materials (D-105).

        D-299: a designation already stored is rewritten **in place**. The
        declared equivalences (D-115) point at its row, so deleting it to write
        the same code again would take them along without a word.
        """
        material = self._writable_identity(material_id)
        before = self._designation_snapshot(material)
        keys = [self._designation_key(item) for item in payload.designations]
        self._refuse_repeated(payload.designations, keys)

        stored = {(r.system.value, r.code_key): r for r in material.designations}
        rows = [
            self._designation_row(material, item, stored.get(key))
            for item, key in zip(payload.designations, keys, strict=True)
        ]
        self.repo.replace_designations(material, rows)
        self._audit_update(material, diff_fields(before, self._designation_snapshot(material)))
        self.repo.commit()
        return self.get_material_detail(material_id)

    def add_designation(self, material_id: int, item: DesignationIn) -> MaterialDetail:
        """Add one designation; the ones stored are left as they are (D-299)."""
        material = self._writable_identity(material_id)
        before = self._designation_snapshot(material)
        self._refuse_taken(material, item, None)
        material.designations.append(self._designation_row(material, item, None))
        self.repo.db.flush()
        self._audit_update(material, diff_fields(before, self._designation_snapshot(material)))
        self.repo.commit()
        return self.get_material_detail(material_id)

    def update_designation(
        self, material_id: int, designation_id: int, item: DesignationIn
    ) -> MaterialDetail:
        """Rewrite one designation in place; its equivalences keep pointing at it (D-299)."""
        material = self._writable_identity(material_id)
        target = self._designation(material, designation_id)
        before = self._designation_snapshot(material)
        self._refuse_taken(material, item, target)
        self._designation_row(material, item, target)
        self.repo.db.flush()
        self._audit_update(material, diff_fields(before, self._designation_snapshot(material)))
        self.repo.commit()
        return self.get_material_detail(material_id)

    def delete_designation(self, material_id: int, designation_id: int) -> MaterialDetail:
        """Remove one designation, and with it the equivalences declared on it."""
        material = self._writable_identity(material_id)
        target = self._designation(material, designation_id)
        before = self._designation_snapshot(material)
        material.designations.remove(target)
        self.repo.db.flush()
        self._audit_update(material, diff_fields(before, self._designation_snapshot(material)))
        self.repo.commit()
        return self.get_material_detail(material_id)

    @staticmethod
    def _designation(material: Material, designation_id: int) -> MaterialDesignation:
        for row in material.designations:
            if row.id == designation_id:
                return row
        raise NotFoundError("Designação não encontrada. Ela pode ter sido apagada.")

    @staticmethod
    def _designation_key(item: DesignationIn) -> tuple[str, str]:
        try:
            return item.system.value, designation_key(item.code)
        except DesignationError as exc:
            raise ValidationError(str(exc)) from exc

    @staticmethod
    def _refuse_repeated(items: list[DesignationIn], keys: list[tuple[str, str]]) -> None:
        seen: set[tuple[str, str]] = set()
        for item, key in zip(items, keys, strict=True):
            if key in seen:
                raise ValidationError(
                    f"Designação repetida: {system_label(item.system)} {item.code.strip()}."
                )
            seen.add(key)

    def _refuse_taken(
        self, material: Material, item: DesignationIn, target: MaterialDesignation | None
    ) -> None:
        key = self._designation_key(item)
        if any(
            r is not target and (r.system.value, r.code_key) == key for r in material.designations
        ):
            raise ValidationError(
                f"Designação repetida: {system_label(item.system)} {item.code.strip()}."
            )

    def _designation_row(
        self, material: Material, item: DesignationIn, previous: MaterialDesignation | None
    ) -> MaterialDesignation:
        """The row for ``item``: the stored one rewritten, or a new one."""
        source = cited_source(
            self.repo,
            source_id=item.source_id,
            source_label=item.source_label,
            is_demo=material.is_demo,
        ) or (previous.source if previous else None)
        if source is None:
            raise ValidationError(
                f"Informe a fonte de {system_label(item.system)} {item.code.strip()}: "
                "escolha uma fonte cadastrada ou escreva o rótulo de uma nova."
            )
        row = previous or MaterialDesignation(material_id=material.id, is_demo=material.is_demo)
        row.system = item.system
        row.code = item.code
        row.region = item.region
        row.source_id = source.id
        row.source = source
        row.citation = item.citation
        return row

    def _writable_identity(self, material_id: int) -> Material:
        """The material, if this viewer may write its composition/designations.

        A record another user owns is a 404 (visibility). The shared catalogue
        needs the curator rule (D-83) — an own record only its owner. A record
        that came from the licensed official catalogue (D-102) is not edited by
        hand: its values are the dataset's, and a manual edit would put a claim
        next to them that the dataset never made.
        """
        material = self.repo.get_material(material_id)
        if material is None:
            raise NotFoundError("Material não encontrado. Ele pode ter sido apagado.")
        self._ensure_writable(material)
        return material

    def _audit_update(self, material: Material, changes: dict) -> None:
        if changes:
            record_change(
                self.audit_repo,
                self.user,
                entity_type=AuditEntityType.MATERIAL,
                entity_id=material.id,
                entity_label=material.name,
                action=AuditAction.ATUALIZADO,
                changes=changes,
            )

    @staticmethod
    def _composition_repr(row: MaterialCompositionEntry) -> str:
        """The row as the audit shows it — content, quality and source (TM2-f)."""
        if row.is_balance:
            content = "resto"
        elif row.is_missing:
            content = "ausente"
        elif row.value_min is not None and row.value_max is not None:
            content = f"{row.value_min:g}–{row.value_max:g} {row.original_unit}"
        elif row.value_max is not None:
            content = f"≤ {row.value_max:g} {row.original_unit}"
        elif row.value_min is not None:
            content = f"≥ {row.value_min:g} {row.original_unit}"
        else:
            content = f"{row.value_nominal:g} {row.original_unit}"
        quality = getattr(row.data_quality, "value", row.data_quality)
        source = row.source.label if row.source is not None else "—"
        return f"{content}; {quality}; fonte {source}"

    @classmethod
    def _composition_snapshot_rows(cls, rows) -> dict[str, str]:
        return {
            f"composição {r.element}"
            + (f" ({r.condition_label})" if r.condition_label else ""): cls._composition_repr(r)
            for r in rows
        }

    @classmethod
    def _composition_snapshot(cls, material: Material) -> dict[str, str]:
        return cls._composition_snapshot_rows(material.composition)

    @staticmethod
    def _designation_repr(row: MaterialDesignation) -> str:
        return f"{row.region or '—'}; fonte {row.source.label if row.source else '—'}"

    @classmethod
    def _designation_snapshot(cls, material: Material) -> dict[str, str]:
        return {
            f"designação {system_label(r.system)} {r.code}": cls._designation_repr(r)
            for r in material.designations
        }

    def _ensure_writable(self, material: Material) -> None:
        # A row another user owns never reaches here: the visibility filter
        # already answered 404. What is left to decide is the shared catalogue
        # and the official one (D-116) — both in ``record_permissions``.
        ensure_identity_writable(
            material,
            can_edit_shared=self.can_edit_shared,
            is_official=self.repo.is_official(material.id),
        )

    @staticmethod
    def _identity_snapshot(material: Material) -> dict:
        """The mutable identity fields ``update_material`` can touch, for diffing."""
        return {
            "name": material.name,
            "class_id": material.class_id,
            "subclass": material.subclass,
            "description": material.description,
            "keywords": list(material.keywords or []),
            "is_active": material.is_active,
        }

    def replace_property_values(
        self, material_id: int, values: list[PropertyValueIn]
    ) -> MaterialDetail:
        """Replace all property values of a material with the provided set."""
        material = self.repo.get_material(material_id)
        if material is None:
            raise NotFoundError("Material não encontrado. Ele pode ter sido apagado.")
        self._ensure_writable(material)
        self._ensure_unique_slugs(values)
        before = self._values_snapshot(material)

        # Build (and validate) the new rows before deleting the old ones, so a
        # validation error leaves the existing data untouched.
        new_rows = self._build_values(values, is_demo=material.is_demo)
        self.repo.delete_values_for_material(material_id)
        for row in new_rows:
            row.material_id = material_id
            self.repo.add(row)

        # zip with the input payload, not `row.property_definition` — the new
        # rows are transient (not yet flushed), so that relationship would
        # trigger a lazy load on an object with no identity yet.
        after = {
            v.property_slug: self._value_repr(row) for v, row in zip(values, new_rows, strict=True)
        }
        changes = diff_fields(before, after)
        if changes:
            record_change(
                self.audit_repo,
                self.user,
                entity_type=AuditEntityType.MATERIAL,
                entity_id=material.id,
                entity_label=material.name,
                action=AuditAction.ATUALIZADO,
                changes=changes,
            )
        self.repo.commit()
        return self.get_material_detail(material_id)

    @staticmethod
    def _values_snapshot(material: Material) -> dict[str, str]:
        return {
            v.property_definition.slug: MaterialService._value_repr(v)
            for v in material.property_values
        }

    @staticmethod
    def _value_repr(value: MaterialPropertyValue) -> str:
        """A compact, human-readable summary of a value for the audit diff.

        Not meant to be parsed back — just legible in a changelog: unit-aware,
        and explicit about absence rather than printing a blank or a zero.
        """
        if value.is_missing:
            return "ausente"
        if value.value_min is not None and value.value_max is not None:
            return f"{value.value_min:g}–{value.value_max:g} {value.original_unit}"
        if value.value_scalar is not None:
            return f"{value.value_scalar:g} {value.original_unit}"
        return "ausente"

    @staticmethod
    def _ensure_unique_slugs(values: list[PropertyValueIn]) -> None:
        """Reject payloads with the same property listed more than once.

        Duplicate rows for one (material, property) pair would make chart points
        depend on arbitrary SELECT ordering — a determinism violation.
        """
        slugs = [v.property_slug for v in values]
        duplicates = sorted({s for s in slugs if slugs.count(s) > 1})
        if duplicates:
            raise ValidationError(f"Propriedades repetidas no payload: {', '.join(duplicates)}")

    def _build_values(
        self, values: list[PropertyValueIn], *, is_demo: bool
    ) -> list[MaterialPropertyValue]:
        """Build every row of one write with one read of definitions and sources (D-223).

        Looking each slug and each source label up inside the loop cost two
        queries per value (N+1). The definitions and the existing sources are
        read once here; a label seen for the first time is created once and
        shared by the values that cite it.
        """
        properties = self.repo.get_properties_by_slugs(v.property_slug for v in values)
        sources = self.repo.get_sources_by_labels(v.source_label for v in values if v.source_label)
        return [
            self._build_value_from_input(v, is_demo, properties=properties, sources=sources)
            for v in values
        ]

    def _build_value_from_input(
        self,
        payload: PropertyValueIn,
        is_demo: bool,
        *,
        source_license_label: str | None = None,
        source_license_url: str | None = None,
        source_contains_third_party_data: bool = False,
        source_reviewed_by_user_id: int | None = None,
        properties: Mapping[str, PropertyDefinition] | None = None,
        sources: dict[str, Source] | None = None,
    ) -> MaterialPropertyValue:
        """Convert a PropertyValueIn into a validated MaterialPropertyValue.

        Unit conversion and dimensional/interval validation happen here; any
        failure is surfaced as a ``ValidationError`` (HTTP 400). The
        ``source_*`` kwargs are licensing metadata (M1) for a brand-new
        ``Source`` — manual entry through the API never sets them (there is
        no licensing gate on that path yet, see docs/DECISIONS.md D-44);
        ``ImportService`` is the only caller that passes them, after its own
        gate has already required them for an unregistered source.
        """
        # ``properties``/``sources``: prefetched by ``_build_values`` for a whole
        # write; a single value (the importer's path) still looks up its own.
        if properties is not None:
            prop = properties.get(payload.property_slug)
        else:
            prop = self.repo.get_property_by_slug(payload.property_slug)
        if prop is None:
            raise NotFoundError(f"Propriedade não encontrada: {payload.property_slug}")

        try:
            if payload.kind == "missing":
                nv = missing_value()
            elif payload.kind == "scalar":
                if payload.value is None or not payload.unit:
                    raise ValidationError(
                        f"Valor escalar requer 'value' e 'unit' ({payload.property_slug})."
                    )
                nv = build_scalar_value(payload.value, payload.unit, prop.canonical_unit)
            elif payload.kind == "interval":
                if payload.value_min is None or payload.value_max is None or not payload.unit:
                    raise ValidationError(
                        f"Intervalo requer 'value_min', 'value_max' e 'unit' ({payload.property_slug})."
                    )
                nv = build_interval_value(
                    payload.value_min,
                    payload.value_max,
                    payload.unit,
                    prop.canonical_unit,
                    value_typical=payload.value_typical,
                )
            else:  # pragma: no cover - guarded by the schema's Literal
                raise ValidationError(f"Tipo de valor inválido: {payload.kind}")
        except UnitError as exc:
            raise ValidationError(str(exc)) from exc
        except ValueError as exc:
            # Raised by build_interval_value on an inverted interval.
            raise ValidationError(str(exc)) from exc

        source_id = None
        if payload.source_label:
            license_kwargs = {
                "is_demo": is_demo,
                "license_label": source_license_label,
                "license_url": source_license_url,
                "contains_third_party_data": source_contains_third_party_data,
                "reviewed_by_user_id": source_reviewed_by_user_id,
            }
            if sources is None:
                source = self.repo.get_or_create_source(payload.source_label, **license_kwargs)
            elif payload.source_label in sources:
                source = sources[payload.source_label]
            else:
                # Prefetched and not found: it does not exist, insert without asking again.
                source = self.repo.create_source(payload.source_label, **license_kwargs)
                sources[payload.source_label] = source
            source_id = source.id

        return MaterialPropertyValue(
            property_id=prop.id,
            value_scalar=nv.value_scalar,
            value_min=nv.value_min,
            value_max=nv.value_max,
            value_typical=nv.value_typical,
            original_unit=nv.original_unit,
            normalized_value=nv.normalized_value,
            canonical_unit=nv.canonical_unit,
            conversion_method=nv.conversion_method,
            uncertainty=payload.uncertainty,
            measurement_condition=payload.measurement_condition,
            notes=payload.notes,
            source_id=source_id,
            data_quality=payload.data_quality,
            is_missing=nv.is_missing,
        )

    def _group_properties(self, material: Material) -> list[PropertyGroup]:
        """Group a material's property values by category, preserving order."""
        buckets: dict[PropertyCategory, list[PropertyValueOut]] = {
            cat: [] for cat in _CATEGORY_ORDER
        }
        for value in material.property_values:
            out = self._to_property_out(value)
            buckets[out.category].append(out)

        groups: list[PropertyGroup] = []
        for category in _CATEGORY_ORDER:
            props = buckets[category]
            if props:
                props.sort(key=lambda p: p.property_name)
                groups.append(PropertyGroup(category=category, properties=props))
        return groups

    def reading_for_definition(self, definition: PropertyDefinition) -> Reading:
        """Em que unidade esta propriedade sai nesta requisição (D-70).

        Não custa consulta nenhuma: a definição já veio carregada com o valor.
        """
        return reading_for(
            canonical_unit=definition.canonical_unit,
            display_unit=definition.display_unit,
            accepted_units=definition.accepted_units or [],
            requested=self.unit_choices.get(definition.slug),
        )

    def _to_property_out(self, value: MaterialPropertyValue) -> PropertyValueOut:
        """Uma linha da ficha, com a leitura ao lado do registro (D-70).

        **A leitura é acrescentada, nunca substitui.** `value_scalar`, a faixa,
        o típico e `original_unit` guardam *o que a fonte disse*, e é essa a
        única coisa que eles servem para dizer: reescrevê-los noutra unidade
        apagaria o registro. `normalized_value` e `conversion_method` são o
        trilho que explica como aquilo virou canônico, e também não se mexem.

        Os campos `display_*` são a mesma medida lida noutra unidade, e saem
        **ao lado**. Quem imprime escolhe qual mostrar; quem audita continua
        vendo os dois.
        """
        definition = value.property_definition
        reading = self.reading_for_definition(definition)
        return PropertyValueOut(
            property_slug=definition.slug,
            property_name=definition.name,
            symbol=definition.symbol,
            category=definition.category,
            is_missing=value.is_missing,
            is_interval=definition.is_interval,
            value_scalar=value.value_scalar,
            value_min=value.value_min,
            value_max=value.value_max,
            value_typical=value.value_typical,
            original_unit=value.original_unit,
            normalized_value=value.normalized_value,
            canonical_unit=value.canonical_unit,
            conversion_method=value.conversion_method,
            uncertainty=value.uncertainty,
            **reading.read(value),
            measurement_condition=value.measurement_condition,
            notes=value.notes,
            data_quality=value.data_quality,
            source_label=value.source.label if value.source else None,
        )

    def build_chart(self, x_slug: str, y_slug: str) -> ChartData:
        """Build scatter data for two properties using normalised values.

        A material is plotted only if it has a non-missing normalised value for
        *both* axes. Materials missing either axis are reported in
        ``excluded_material_ids`` so the UI can disclose incomplete coverage.
        """
        x_def = self.repo.get_property_by_slug(x_slug)
        y_def = self.repo.get_property_by_slug(y_slug)
        if x_def is None or y_def is None:
            missing = x_slug if x_def is None else y_slug
            raise NotFoundError(f"Propriedade não encontrada: {missing}")

        x_values = {
            v.material_id: v
            for v in self.repo.values_for_property(x_slug)
            if v.normalized_value is not None
        }
        y_values = {
            v.material_id: v
            for v in self.repo.values_for_property(y_slug)
            if v.normalized_value is not None
        }

        points: list[ChartPoint] = []
        both_ids = x_values.keys() & y_values.keys()
        for material_id in both_ids:
            xv = x_values[material_id]
            points.append(
                ChartPoint(
                    material_id=material_id,
                    material_name=xv.material.name,
                    class_name=xv.material.material_class.name,
                    x=x_values[material_id].normalized_value,  # type: ignore[arg-type]
                    y=y_values[material_id].normalized_value,  # type: ignore[arg-type]
                )
            )
        points.sort(key=lambda p: p.material_name)

        excluded = sorted((x_values.keys() | y_values.keys()) - both_ids)

        return ChartData(
            x_property_slug=x_def.slug,
            x_property_name=x_def.name,
            x_unit=x_def.canonical_unit,
            y_property_slug=y_def.slug,
            y_property_name=y_def.name,
            y_unit=y_def.canonical_unit,
            points=points,
            excluded_material_ids=excluded,
        )
