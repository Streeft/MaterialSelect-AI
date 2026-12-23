"""The material card every CAE renderer reads: values already in the chosen system.

A renderer never converts and never decides what is missing. This module does
both, once, so five formats cannot disagree about the number they print or the
reason a field is absent.

The rules it holds:

* **The source is the canonical value.** ``normalized_value`` (the catalogue's
  representative point) in the canonical unit, converted by
  ``app.calculations.units.from_canonical`` into the chosen system — never a
  literal factor (principle 4).
* **Absence never becomes zero** (principle 3, D-24). A quantity the material
  has no row for is "não cadastrado"; a row declared missing says so; a value
  whose canonical unit cannot reach the target unit is reported, not guessed.
  In every case ``value`` is ``None`` and the renderer omits the field with
  the reason written as a comment.
* **A range is exported at its representative point**, and the card says so,
  with the bounds converted alongside.
"""

from __future__ import annotations

from collections.abc import Mapping
from dataclasses import dataclass, field, replace

from app.calculations.elastic_constants import (
    BULK_FORMULA,
    SHEAR_FORMULA,
    bulk_modulus,
    shear_modulus,
)
from app.calculations.units import UnitError, from_canonical, to_canonical
from app.domain.plasticity import PlasticTable
from app.exporters.cae.quantities import (
    BULK,
    MELTING,
    POISSON,
    QUANTITIES,
    SHEAR,
    YOUNG,
    CaeQuantity,
    UnitSystem,
)
from app.exporters.cae.text import real
from app.exporters.identity import CompositionLine, DesignationLine
from app.exporters.report import OWN_RECORD_NOTICE

#: The one phrase for a quantity the catalogue has no value for.
NOT_REGISTERED = "não cadastrado"

#: Specific to a CAE card.
CAE_NOTICE = (
    "Cartão de material para pré-processamento CAE. Os valores são pontos "
    "representativos de catálogo, independentes de temperatura, sem curvas de "
    "plasticidade, fadiga ou fluência. Propriedade não cadastrada foi omitida, "
    "nunca preenchida com zero nem com valor padrão. Confira cada valor e o "
    "sistema de unidades antes de usar o cartão num modelo."
)


#: Replaces ``CAE_NOTICE`` on an elastoplastic card (D-119, TM5-b).
CAE_PLASTIC_NOTICE = (
    "Cartão elastoplástico de uma temperatura para pré-processamento CAE. O módulo "
    "de Young e a curva plástica valem na temperatura da série exportada e saem da "
    "curva tensão-deformação cadastrada, convertida por regra declarada no próprio "
    "arquivo; as demais propriedades são pontos representativos de catálogo, "
    "independentes de temperatura. Nada foi interpolado nem extrapolado, e "
    "propriedade não cadastrada foi omitida, nunca preenchida com zero nem com "
    "valor padrão. Confira cada valor e o sistema de unidades antes de usar o "
    "cartão num modelo."
)


@dataclass(frozen=True)
class CatalogueValue:
    """One stored property value, as the service read it from the database."""

    slug: str
    is_missing: bool
    normalized_value: float | None
    canonical_unit: str | None
    value_min: float | None = None
    value_max: float | None = None
    original_unit: str | None = None
    data_quality: str | None = None
    source_label: str | None = None
    source_is_demo: bool = False
    license_label: str | None = None


@dataclass(frozen=True)
class MaterialInput:
    """The record being exported, already filtered by visibility (D-62)."""

    id: int
    name: str
    class_name: str
    is_demo: bool
    is_own_record: bool
    is_active: bool
    values: Mapping[str, CatalogueValue]
    #: D-105 (TM2-d). Empty means "not registered" and is written as such.
    composition: tuple[CompositionLine, ...] = ()
    designations: tuple[DesignationLine, ...] = ()


@dataclass(frozen=True)
class CardValue:
    """One quantity on the card: a number in the chosen system, or a reason."""

    quantity: CaeQuantity
    unit: str
    value: float | None = None
    #: Why ``value`` is None. Always set when it is.
    omitted_reason: str | None = None
    #: The range's bounds in the chosen system, when the catalogue holds one.
    range_low: float | None = None
    range_high: float | None = None
    data_quality: str | None = None
    source_label: str | None = None
    source_is_demo: bool = False
    license_label: str | None = None
    #: D-255: set when the value was computed, not catalogued — the formula and
    #: what it read. ``source_label`` is then ``None``: no source stated it.
    derivation: str | None = None

    @property
    def present(self) -> bool:
        return self.value is not None

    @property
    def is_range(self) -> bool:
        return self.range_low is not None and self.range_high is not None


@dataclass(frozen=True)
class CurveProvenance:
    """Where one curve came from, as the service read it (D-106)."""

    curve_id: int
    title: str
    source_label: str
    source_is_demo: bool
    license_label: str | None
    citation: str | None
    data_quality: str
    is_demo: bool


#: Replaces it on a card with one table per temperature (TM5-b1, D-299).
CAE_FAMILY_NOTICE = (
    "Cartão elastoplástico com uma tabela por temperatura para pré-processamento CAE. O "
    "módulo de Young e a curva plástica de cada temperatura saem das curvas cadastradas, "
    "convertidas por regra declarada no próprio arquivo. As demais propriedades são pontos "
    "representativos de catálogo, independentes de temperatura. O arquivo não interpola "
    "nem extrapola, e propriedade não cadastrada foi omitida, nunca preenchida com zero "
    "nem com valor padrão. Confira cada valor e o sistema de unidades antes de usar o "
    "cartão num modelo."
)


@dataclass(frozen=True)
class PlasticInput:
    """What the plastic card is built from, besides the table itself (D-119)."""

    curve: CurveProvenance
    series_position: int
    series_label: str | None
    conditions: str | None
    #: The series' temperature, canonical (K).
    temperature: float
    #: The curve E(T) was read from.
    modulus_curve: CurveProvenance


@dataclass(frozen=True)
class PlasticRow:
    """One row of the hardening table, in the chosen system."""

    plastic_strain: float
    stress: float
    #: ``plastic_strain + stress/E``: the true total strain, for the solvers that
    #: read the table on total strain (Nastran ``MATS1``/``TABLES1``).
    total_strain: float
    #: 0-based position of the point in the stored series.
    source_position: int


@dataclass(frozen=True)
class PlasticCard:
    """The plastic part of a card, already in the chosen system (D-119)."""

    source: PlasticInput
    strain_measure: str
    rows: tuple[PlasticRow, ...]
    stress_unit: str
    #: The series' temperature as written in a comment, in K, degC and degF.
    temperature_label: str
    discarded_elastic: int
    discarded_after_necking: int
    discarded_negative: int
    anchor_residual: float
    #: E at this temperature, in the system's stress unit.
    youngs_modulus: float
    #: The temperature as a card's temperature column takes it.
    temperature: float
    temperature_unit: str

    @property
    def yield_stress(self) -> float:
        return self.rows[0].stress

    @property
    def is_demo(self) -> bool:
        return any(
            c.is_demo or c.source_is_demo for c in (self.source.curve, self.source.modulus_curve)
        )


@dataclass(frozen=True)
class CaeCard:
    """Everything a renderer needs, in the order it is read."""

    material_id: int
    name: str
    class_name: str
    is_active: bool
    is_own_record: bool
    #: True when the material **or any source behind a value** is fictitious.
    is_demo: bool
    system: UnitSystem
    values: dict[str, CardValue]
    notices: list[str] = field(default_factory=list)
    composition: tuple[CompositionLine, ...] = ()
    designations: tuple[DesignationLine, ...] = ()
    #: D-119: present only on an elastoplastic card.
    plastic: PlasticCard | None = None
    #: The catalogue's representative E, kept to say it was **not** used when
    #: ``plastic`` replaced it with E at the series' temperature.
    catalogue_young: CardValue | None = None
    #: TM5-b1 (D-299): one table per temperature, coldest first; empty on a card
    #: of a single temperature.
    plastic_family: tuple[PlasticCard, ...] = ()

    def get(self, quantity: CaeQuantity) -> CardValue:
        return self.values[quantity.key]


def _card_value(quantity: CaeQuantity, system: UnitSystem, stored: CatalogueValue | None):
    unit = system.symbol(quantity.key)
    if stored is None:
        return CardValue(quantity=quantity, unit=unit, omitted_reason=NOT_REGISTERED)
    provenance = {
        "data_quality": stored.data_quality,
        "source_label": stored.source_label,
        "source_is_demo": stored.source_is_demo,
        "license_label": stored.license_label,
    }
    if stored.is_missing or stored.normalized_value is None or not stored.canonical_unit:
        return CardValue(
            quantity=quantity,
            unit=unit,
            omitted_reason=f"{NOT_REGISTERED} (declarado ausente no catálogo)",
            **provenance,
        )
    target = system.pint_unit(quantity.key)
    try:
        value = from_canonical(stored.normalized_value, stored.canonical_unit, target)
    except UnitError:
        return CardValue(
            quantity=quantity,
            unit=unit,
            omitted_reason=(
                f"não exportado: a unidade padrão '{stored.canonical_unit}' "
                f"não se converte em {unit}"
            ),
            **provenance,
        )
    low = high = None
    if (
        stored.value_min is not None
        and stored.value_max is not None
        and stored.original_unit
        and stored.value_min != stored.value_max
    ):
        # The bounds are stored in the *original* unit; bring them to the
        # canonical one first, so the trail is canonical -> chosen system like
        # the representative point itself.
        try:
            low = from_canonical(
                to_canonical(stored.value_min, stored.original_unit, stored.canonical_unit)[0],
                stored.canonical_unit,
                target,
            )
            high = from_canonical(
                to_canonical(stored.value_max, stored.original_unit, stored.canonical_unit)[0],
                stored.canonical_unit,
                target,
            )
        except UnitError:
            low = high = None
    return CardValue(
        quantity=quantity,
        unit=unit,
        value=value,
        range_low=low,
        range_high=high,
        **provenance,
    )


#: Worst first: a derived value is no more reliable than the least reliable input.
_QUALITY_RANK = {"ESTIMADO": 0, "CALCULADO": 1, "IMPORTADO": 2, "MEDIDO": 3}


def _canonical_number(stored: CatalogueValue | None, unit: str) -> float | None:
    """A catalogued value in ``unit``, or ``None`` when absent or unconvertible."""
    if stored is None or stored.is_missing or stored.normalized_value is None:
        return None
    if not stored.canonical_unit:
        return None
    try:
        return from_canonical(stored.normalized_value, stored.canonical_unit, unit)
    except UnitError:
        return None


def _derived_moduli(
    material: MaterialInput, system: UnitSystem, values: dict[str, CardValue]
) -> dict[str, CardValue]:
    """G and K from E and ν (D-255), only where the material has **no row** for them.

    A row declared missing ("não se aplica: material anisotrópico") stays as
    the catalogue wrote it: the isotropic relation would contradict it. Both
    inputs must be catalogued numbers; the result carries the worse of their
    qualities, no source of its own, and the formula in ``derivation``.
    """
    young_stored = material.values.get(YOUNG.slug)
    poisson_stored = material.values.get(POISSON.slug)
    young_pa = _canonical_number(young_stored, "Pa")
    poisson = _canonical_number(poisson_stored, "dimensionless")
    if young_pa is None or poisson is None:
        return {}
    assert young_stored is not None and poisson_stored is not None
    qualities = [q for q in (young_stored.data_quality, poisson_stored.data_quality) if q]
    quality = min(qualities, key=lambda q: _QUALITY_RANK.get(q, -1)) if qualities else None
    derived: dict[str, CardValue] = {}
    for quantity, formula, compute in (
        (SHEAR, SHEAR_FORMULA, shear_modulus),
        (BULK, BULK_FORMULA, bulk_modulus),
    ):
        if quantity.slug in material.values or values[quantity.key].present:
            continue
        canonical = compute(young_pa, poisson)
        if canonical is None:
            continue
        derived[quantity.key] = CardValue(
            quantity=quantity,
            unit=system.symbol(quantity.key),
            value=from_canonical(canonical, "Pa", system.pint_unit(quantity.key)),
            data_quality=quality,
            source_is_demo=young_stored.source_is_demo or poisson_stored.source_is_demo,
            derivation=(
                f"{formula}, sólido isotrópico, a partir do E e do nu representativos "
                "do catálogo"
            ),
        )
    return derived


def build_card(material: MaterialInput, system: UnitSystem) -> CaeCard:
    """Convert every quantity of ``material`` into ``system``, or say why not."""
    values = {q.key: _card_value(q, system, material.values.get(q.slug)) for q in QUANTITIES}
    values.update(_derived_moduli(material, system, values))
    is_demo = (
        material.is_demo
        or any(v.source_is_demo for v in values.values() if v.present)
        or any(c.is_demo for c in material.composition)
        or any(d.is_demo for d in material.designations)
    )
    # The report's notices, in the report's order, minus the reproducibility
    # one: it speaks of re-running a study, and a card re-runs nothing. No
    # demo-data or usage-limitation line (D-138); ``is_demo`` stays internal.
    notices = [CAE_NOTICE]
    if material.is_own_record:
        notices.insert(0, OWN_RECORD_NOTICE)
    return CaeCard(
        material_id=material.id,
        name=material.name,
        class_name=material.class_name,
        is_active=material.is_active,
        is_own_record=material.is_own_record,
        is_demo=is_demo,
        system=system,
        values=values,
        notices=notices,
        composition=material.composition,
        designations=material.designations,
    )


def _temperature_label(kelvin: float) -> str:
    celsius = from_canonical(kelvin, "K", "degC")
    fahrenheit = from_canonical(kelvin, "K", "degF")
    return f"{real(kelvin, 8)} K = {real(celsius, 8)} degC = {real(fahrenheit, 8)} degF"


def with_plastic(card: CaeCard, plastic: PlasticInput, table: PlasticTable) -> CaeCard:
    """``card`` made elastoplastic: E at the series' temperature, and the hardening table.

    The E that split elastic from plastic strain is the E written in the
    card's elastic field — one number, so the solver's elastic line and its
    plastic table cannot disagree. Every stress leaves the canonical Pa by
    ``units.from_canonical`` into the system's stress unit (principle 4).
    """
    system = card.system
    stress_target = system.pint_unit(YOUNG.key)

    def stress(value_pa: float) -> float:
        return from_canonical(value_pa, "Pa", stress_target)

    rows = tuple(
        PlasticRow(
            plastic_strain=p.plastic_strain,
            stress=stress(p.true_stress),
            total_strain=p.plastic_strain + p.true_stress / table.youngs_modulus,
            source_position=p.source_position,
        )
        for p in table.points
    )
    modulus = plastic.modulus_curve
    young = CardValue(
        quantity=YOUNG,
        unit=system.symbol(YOUNG.key),
        value=stress(table.youngs_modulus),
        data_quality=modulus.data_quality,
        source_label=modulus.source_label,
        source_is_demo=modulus.source_is_demo or modulus.is_demo,
        license_label=modulus.license_label,
    )
    plastic_card = PlasticCard(
        source=plastic,
        strain_measure=table.strain_measure,
        rows=rows,
        stress_unit=system.symbol(YOUNG.key),
        temperature_label=_temperature_label(plastic.temperature),
        discarded_elastic=table.discarded_elastic,
        discarded_after_necking=table.discarded_after_necking,
        discarded_negative=table.discarded_negative,
        anchor_residual=table.anchor_residual,
        youngs_modulus=stress(table.youngs_modulus),
        temperature=from_canonical(plastic.temperature, "K", system.pint_unit(MELTING.key)),
        temperature_unit=system.symbol(MELTING.key),
    )
    is_demo = card.is_demo or plastic_card.is_demo
    notices = [CAE_PLASTIC_NOTICE if n == CAE_NOTICE else n for n in card.notices]
    return replace(
        card,
        values={**card.values, YOUNG.key: young},
        notices=notices,
        is_demo=is_demo,
        plastic=plastic_card,
        catalogue_young=card.get(YOUNG),
    )


def with_plastic_family(card: CaeCard, members: list[tuple[PlasticInput, PlasticTable]]) -> CaeCard:
    """``card`` with one hardening table and one E per temperature, coldest first (D-299).

    Each member goes through :func:`with_plastic`, so a family is the same cards
    a person would export one by one, in one file.
    """
    cards = sorted(
        (with_plastic(card, plastic, table) for plastic, table in members),
        key=lambda c: c.plastic.source.temperature,  # type: ignore[union-attr]
    )
    first = cards[0]
    return replace(
        first,
        notices=[CAE_FAMILY_NOTICE if n == CAE_PLASTIC_NOTICE else n for n in first.notices],
        is_demo=any(c.is_demo for c in cards),
        plastic_family=tuple(c.plastic for c in cards if c.plastic is not None),
    )
