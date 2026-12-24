"""Material request/response schemas."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field, field_validator, model_validator

from app.domain.text_input import strip_controls
from app.models.enums import DataQuality, DesignationSystem
from app.schemas.process import ProcessOut
from app.schemas.property import PropertyGroup
from app.schemas.sources import SourceReferenceOut

# The three ways a property value can be provided on input.
ValueKind = Literal["scalar", "interval", "missing"]


class PropertyValueIn(BaseModel):
    """Payload for one property value attached to a material.

    ``kind`` selects the representation:
      * ``scalar``   -> ``value`` + ``unit`` required;
      * ``interval`` -> ``value_min``/``value_max`` + ``unit`` required
        (``value_typical`` optional, defaults to the mid-point);
      * ``missing``  -> no numeric fields; recorded as explicitly absent.

    The service performs unit conversion and dimensional validation; a missing
    value is never coerced to zero.
    """

    property_slug: str
    kind: ValueKind
    # allow_inf_nan=False: non-finite numbers (inf/NaN) must be rejected at the
    # boundary — they would corrupt normalized values and chart scaling.
    value: float | None = Field(default=None, allow_inf_nan=False)
    value_min: float | None = Field(default=None, allow_inf_nan=False)
    value_max: float | None = Field(default=None, allow_inf_nan=False)
    value_typical: float | None = Field(default=None, allow_inf_nan=False)
    unit: str | None = None
    uncertainty: float | None = Field(default=None, ge=0, allow_inf_nan=False)
    measurement_condition: str | None = Field(default=None, max_length=200)
    notes: str | None = Field(default=None, max_length=500)
    source_label: str | None = Field(default=None, max_length=160)
    data_quality: DataQuality = DataQuality.ESTIMADO


class MaterialCreate(BaseModel):
    """Payload to create a material together with its property values."""

    name: str = Field(min_length=1, max_length=200)
    class_id: int
    subclass: str | None = Field(default=None, max_length=200)
    description: str | None = Field(default=None, max_length=1000)
    keywords: list[str] = Field(default_factory=list)
    # User-created data is not demonstration data by default.
    is_demo: bool = False
    # P1-4. Ownership is **declared, never inferred from who typed**. The same
    # person adds to the shared catalogue (D-42) and keeps records of their own,
    # and only they know which one a given form was. Defaulting to False also
    # keeps every client written before My Records doing exactly what it did.
    is_own_record: bool = False
    values: list[PropertyValueIn] = Field(default_factory=list)

    @field_validator("name", "description", mode="before")
    @classmethod
    def _no_control_characters(cls, value: object) -> object:
        return strip_controls(value)


class MaterialUpdate(BaseModel):
    """Partial update of a material's identity fields.

    All fields optional; only those provided are changed. Property values are
    replaced through a dedicated endpoint, not here.
    """

    name: str | None = Field(default=None, min_length=1, max_length=200)
    class_id: int | None = None
    subclass: str | None = Field(default=None, max_length=200)
    description: str | None = Field(default=None, max_length=1000)
    keywords: list[str] | None = None
    is_active: bool | None = None

    @field_validator("name", "description", mode="before")
    @classmethod
    def _no_control_characters(cls, value: object) -> object:
        return strip_controls(value)


class DataQualitySummary(BaseModel):
    """How a material's recorded values break down by provenance.

    Counted here rather than in the interface because it is an aggregation over
    rows the catalogue list does not send, and because a count derived in the
    browser would be a second, divergent answer to a question the database
    already answers. ``missing`` is not a quality: it is the number of
    properties explicitly recorded as having no value.
    """

    medido: int = 0
    importado: int = 0
    calculado: int = 0
    estimado: int = 0
    missing: int = 0


class DesignationBrief(BaseModel):
    """A designation as the catalogue list shows it: system and code (D-105)."""

    system: DesignationSystem
    #: How the system is written ("AISI/SAE", "Nome comercial").
    system_label: str
    #: As the source wrote it.
    code: str


class DesignationOut(DesignationBrief):
    """A designation on the sheet, with the source that states it (D-105).

    No ``equivalent_to``: a designation belongs to one record, and two records
    sharing a code are not thereby declared the same material (TM1).
    """

    #: The stored row (D-299): what the per-row edit and removal address.
    id: int | None = None
    region: str | None = None
    source_id: int | None = None
    source_label: str
    citation: str | None = None
    is_demo: bool = False


#: What a composition row says: a number (range, bound or nominal), "the rest",
#: or "the source gave no value". The last two never carry a number.
CompositionState = Literal["faixa", "resto", "ausente"]


class CompositionEntryOut(BaseModel):
    """One element of the composition, with the whole trail (D-105).

    ``value_*`` are what the source wrote, in ``original_unit``; ``normalized_*``
    are mass percent (``canonical_unit`` = ``percent``). A bound the source did
    not state is ``None`` — "C ≤ 0,08" has no minimum, and it is not 0.
    """

    #: The stored row (TM2-g, D-255): what the per-row edit and removal address.
    id: int | None = None
    element: str
    element_name: str
    atomic_number: int
    state: CompositionState
    #: The condition the source states this composition for (TM2-c, D-117);
    #: ``None`` is "no condition stated". Rows sharing it form one composition.
    condition_label: str | None = None
    value_min: float | None = None
    value_max: float | None = None
    value_nominal: float | None = None
    original_unit: str | None = None
    normalized_min: float | None = None
    normalized_max: float | None = None
    normalized_nominal: float | None = None
    canonical_unit: str | None = None
    conversion_method: str | None = None
    notes: str | None = None
    data_quality: DataQuality
    #: The registered source (TM2-f, D-255), so a form can offer it again.
    source_id: int | None = None
    source_label: str
    citation: str | None = None
    is_demo: bool = False


class CitedSourceIn(BaseModel):
    """A source by its id or by a label, never both (TM2-f)."""

    source_id: int | None = Field(default=None, ge=1)
    source_label: str | None = Field(default=None, min_length=1, max_length=160)

    @model_validator(mode="after")
    def _one_source(self) -> CitedSourceIn:
        if self.source_id is not None and self.source_label is not None:
            raise ValueError("Informe a fonte cadastrada ou o rótulo de uma nova, não os dois.")
        return self


class CompositionEntryIn(CitedSourceIn):
    """One element of a composition being written (TM2-a, D-105).

    ``state`` picks the shape, exactly as on output: ``faixa`` takes at least one
    of ``value_min``/``value_max``/``value_nominal`` plus ``unit`` (mass basis);
    ``resto`` and ``ausente`` take **no number** — the balance is declared, never
    computed, and absence is never 0. The source is required: a content nobody
    stated is not data.

    TM2-f (D-255): the source is a registered one (``source_id``) or the label of
    a new or existing one (``source_label``), never both; the quality is said,
    never assumed. Either may be left out only when the row replaces a stored row
    of the same element and condition, whose source and quality are then kept —
    a re-save never turns an ``IMPORTADO`` row into an ``ESTIMADO`` one. A new
    row without them is refused (400) by the service.
    """

    element: str = Field(min_length=1, max_length=3)
    state: CompositionState = "faixa"
    #: TM2-c: blank or absent is "no condition stated" (D-117).
    condition_label: str | None = Field(default=None, max_length=120)
    value_min: float | None = Field(default=None, allow_inf_nan=False)
    value_max: float | None = Field(default=None, allow_inf_nan=False)
    value_nominal: float | None = Field(default=None, allow_inf_nan=False)
    unit: str | None = Field(default=None, max_length=40)
    citation: str | None = Field(default=None, max_length=500)
    notes: str | None = Field(default=None, max_length=500)
    data_quality: DataQuality | None = None


class CompositionReplaceIn(BaseModel):
    """The whole composition of a material, every condition; what is not listed is removed."""

    # 118 elements in up to four conditions; the per-condition rules are the
    # domain's (``validate_composition``).
    entries: list[CompositionEntryIn] = Field(default_factory=list, max_length=472)


class AtomicEntryOut(BaseModel):
    """One element's atomic percent, **derived** from the mass percent (D-117).

    The interval the declared mass range reaches; ``atomic_min == atomic_max``
    for a point. Never stored, never a property of the material.
    """

    element: str
    atomic_min: float
    atomic_max: float


AtomicAbsentReasonCode = Literal[
    "sem_composicao",
    "resto_declarado",
    "declarado_ausente",
    "sem_massa_atomica",
    "soma_incompleta",
    "soma_acima_de_100",
]


class AtomicCompositionOut(BaseModel):
    """The atomic percent of one composition (one condition), or why there is none.

    ``label`` is always ``derivada``: a calculation over the whole composition
    and the IUPAC standard atomic weights (``basis``), not data a source wrote.
    When ``reason`` is set, ``entries`` is empty and ``message`` says why in
    Portuguese — the atomic percent is then absent, never estimated nor
    renormalized.
    """

    condition_label: str | None = None
    label: str
    basis: str
    entries: list[AtomicEntryOut] = []
    reason: AtomicAbsentReasonCode | None = None
    message: str | None = None


class DesignationIn(CitedSourceIn):
    """One designation being written: a code in a closed vocabulary of systems.

    The source may be left out only when the row rewrites a stored one, whose
    source is then kept (D-299); a new designation without one is refused.
    """

    system: DesignationSystem
    code: str = Field(min_length=1, max_length=120)
    region: str | None = Field(default=None, max_length=80)
    citation: str | None = Field(default=None, max_length=500)


class DesignationsReplaceIn(BaseModel):
    """All designations of a material; what is not listed is removed."""

    designations: list[DesignationIn] = Field(default_factory=list, max_length=60)


class SortValue(BaseModel):
    """The value the catalogue was ordered by, as this reader reads it (D-217).

    ``value`` is ``None`` when the material has no value for the property —
    absent or never registered — and then ``is_missing`` says which. Never 0.
    """

    property_slug: str
    value: float | None = None
    #: The reading unit (D-70), already written for the screen.
    unit: str | None = None
    is_missing: bool = False


class KeyValue(SortValue):
    """One of the few properties an envelope shows (D-298), as this reader reads it.

    The same absence rule as :class:`SortValue`; ``quality`` is the stored
    value's own (MEDIDO, IMPORTADO, CALCULADO, ESTIMADO) and ``None`` when there is no value.
    """

    property_name: str
    quality: DataQuality | None = None


class MaterialListItem(BaseModel):
    """Compact material representation for the catalogue list."""

    id: int
    name: str
    class_name: str
    # The slug, not only the display name: the catalogue filters and the chart
    # palette key on it, and a class can be renamed without becoming another
    # class.
    class_slug: str
    subclass: str | None = None
    is_demo: bool
    # D-265: the record or a source its values cite is demonstration data; the
    # screen shows the "Dado de demonstração" badge from this, never from text.
    includes_demo: bool = False
    # P1-4: a boolean and not ``owner_id``, which would put another person's
    # user id on the wire for nothing. A reader only ever sees shared rows and
    # their own, so "has an owner" and "is mine" are the same fact here — and
    # the boolean is the one of the two that cannot identify anybody.
    is_own_record: bool = False
    keywords: list[str] = []
    quality: DataQualitySummary = Field(default_factory=DataQualitySummary)
    # D-105: the codes, so a card can show (and highlight) the one a reader
    # searched for. Empty means none registered, not "has no designation".
    designations: list[DesignationBrief] = []
    # TM6: contagem de propriedades com referência bibliográfica (source_id não nulo e não ausente)
    reference_count: int = 0
    #: D-217: only when the catalogue was ordered by a property.
    sort_value: SortValue | None = None
    #: D-298: only when the search was asked for them (``resumo``); empty otherwise.
    key_values: list[KeyValue] = []


class MaterialBatchDeleteIn(BaseModel):
    """The own records to withdraw together from "Meus registros" (D-233)."""

    ids: list[int] = Field(min_length=1, max_length=100)

    @field_validator("ids")
    @classmethod
    def _distinct(cls, ids: list[int]) -> list[int]:
        """Repeated ids count once, in the order given."""
        return list(dict.fromkeys(ids))


class MaterialBatchDeleteOut(BaseModel):
    deleted: list[int]


class CopiedFromOut(BaseModel):
    """The record a copy was duplicated from (D-122)."""

    id: int
    name: str


class MaterialDetail(BaseModel):
    """Full material sheet: identity plus properties grouped by category."""

    id: int
    name: str
    class_id: int
    class_name: str
    # Same reason as on the list item: the class's colour and marker are keyed
    # by slug, and a sheet that keyed them by id would paint the same class
    # differently from the catalogue and the map.
    class_slug: str
    subclass: str | None = None
    description: str | None = None
    is_demo: bool
    # D-265: same rule as on the list item, over the values this sheet shows.
    includes_demo: bool = False
    is_active: bool = True
    # Same boolean, same reason, as on the list item.
    is_own_record: bool = False
    # TM2-a: the record came from the licensed official catalogue (D-102) and its
    # composition and designations are not edited from the sheet.
    is_official: bool = False
    keywords: list[str] = []
    property_groups: list[PropertyGroup]
    # P0-2: the processes this material can be made with — the datasheet half of
    # the material↔process join. In the sheet's own payload and not behind a
    # second endpoint, because it is part of reading the sheet, not an optional
    # extra the interface has to remember to ask for.
    processes: list[ProcessOut] = []
    # D-105 (TM2). Both always present; an empty list is the state "none
    # registered", which the sheet writes out — never a 0 % composition.
    designations: list[DesignationOut] = []
    composition: list[CompositionEntryOut] = []
    # TM2-c (D-117): one block per condition present in ``composition``, in the
    # same order (no condition first) — the derived atomic percent or its absence.
    atomic_composition: list[AtomicCompositionOut] = []
    # D-122: set on a record made by "duplicate", and only while the original is
    # still readable by this reader. None for everything else.
    copied_from: CopiedFromOut | None = None
    # D-233: each source the sheet cites (values, composition, designations), once,
    # by label, with the recorded bibliographic fields and the ABNT text built from
    # them. ``source_label`` stays what every row names; this is the lookup behind
    # "Citar fonte (ABNT)".
    sources: list[SourceReferenceOut] = []


class UndeterminedBreakdown(BaseModel):
    """Why a composition condition could not be decided, material by material."""

    sem_composicao: int = 0
    sem_composicao_na_condicao: int = 0
    elemento_nao_declarado: int = 0
    declarado_ausente: int = 0
    resto_sem_numero: int = 0
    #: Asked in ``at%`` over a composition that does not close (D-305).
    atomico_nao_derivado: int = 0


class CompositionConditionOut(BaseModel):
    """How one ``comp:`` condition came out over the whole visible catalogue.

    Counted independently of the rest of the query, so the reader can see what
    each condition did on its own.
    """

    label: str
    element: str
    element_name: str
    satisfied: int
    not_satisfied: int
    undetermined: int
    undetermined_by_reason: UndeterminedBreakdown


class CompositionSearchOut(BaseModel):
    """What a search with ``comp:`` states besides its rows (D-105).

    ``rule`` says which rule ran (reach), in words — the D-59 obligation that a
    comparison rule reach the reader. ``undetermined`` is how many materials
    were left out because the answer depended on absent data: they did not
    fail the condition, the catalogue cannot say.
    """

    rule: str
    conditions: list[CompositionConditionOut]
    undetermined: int
    without_composition: int


class CatalogFacetsOut(BaseModel):
    """How many materials each chip value would leave, the other chips applied (D-217).

    ``classe`` counts a class and everything under it. A value no material has
    is left out instead of listed with zero.
    """

    classe: dict[str, int] = {}
    subclasse: dict[str, int] = {}
    qualidade: dict[str, int] = {}
    demo: dict[str, int] = {}


class MaterialSearchOut(BaseModel):
    """The catalogue search, with what it knows besides the rows (D-105, D-217).

    ``total`` counts every material that matched the query and the filters;
    ``items`` is the page from ``offset`` (all of them when ``limit`` is null).
    """

    items: list[MaterialListItem]
    total: int
    offset: int = 0
    limit: int | None = None
    facets: CatalogFacetsOut | None = None
    #: Present only when the query asked about composition.
    composition: CompositionSearchOut | None = None
    #: Computed crystals the default reading set aside (D-309).
    computed_left_out: int = 0


class ChartPoint(BaseModel):
    """One material's coordinates on the X-Y property map."""

    material_id: int
    material_name: str
    class_name: str
    x: float
    y: float


class ChartData(BaseModel):
    """Data for a two-property scatter map (canonical/normalised values).

    Only materials that have a non-missing normalised value for *both* axes are
    included; the excluded ones are reported so the UI can be honest about
    coverage.
    """

    x_property_slug: str
    x_property_name: str
    x_unit: str
    y_property_slug: str
    y_property_name: str
    y_unit: str
    points: list[ChartPoint]
    excluded_material_ids: list[int] = []
