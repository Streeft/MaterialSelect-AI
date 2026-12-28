"""Schemas for the process universe (P0-2) and its attributes (P0-4)."""

from __future__ import annotations

from pydantic import BaseModel, Field

from app.models.enums import BetterDirection, DataQuality, ProcessAttributeKind


class ProcessClassOut(BaseModel):
    """A process folder as returned by the API.

    ``process_count`` counts what is filed *directly* here, so an empty branch
    reads as empty instead of borrowing its children's contents.
    """

    id: int
    name: str
    slug: str
    parent_id: int | None = None
    description: str | None = None
    process_count: int = 0


class ProcessOut(BaseModel):
    """A process as returned by the API.

    ``material_count`` is the join's own number: how many catalogued materials
    this process applies to. It is what tells a reader whether ticking this
    process in a selection stage can admit anything at all.
    """

    id: int
    name: str
    slug: str
    class_id: int
    class_name: str
    class_slug: str
    description: str | None = None
    is_demo: bool = True
    #: D-320: the reader's own record — the only kind the app edits.
    is_own_record: bool = False
    material_count: int = 0


class ProcessClassRefOut(BaseModel):
    """A process folder named just enough to link to it — one breadcrumb step."""

    id: int
    name: str
    slug: str


class ProcessClassDetailOut(ProcessClassOut):
    """One process family as a **record** rather than a label (P1-4).

    The mirror of ``MaterialClassDetailOut``, field for field, for the reason
    D-57 gives: the two universes answer the same questions, and a process family
    that could not be browsed while a material class could would be exactly the
    asymmetry that decision was made to avoid.

    ``ancestors`` excludes the folder itself — the page the reader is on is not a
    link back to itself — and ``descendant_process_count`` is what tells a pure
    branch (``process_count`` 0 by design) apart from an empty one.
    """

    applications: str | None = None
    characteristics: str | None = None
    ancestors: list[ProcessClassRefOut] = []
    children: list[ProcessClassOut] = []
    descendant_process_count: int = 0
    #: The processes filed **directly** in this folder, named so the page can
    #: link to each datasheet. Unlike the material side — where the catalogue
    #: already lists materials through its own endpoint — nothing else lists the
    #: processes of one folder, so carrying them here saves the page a second
    #: call it would otherwise have to filter client-side.
    processes: list[ProcessOut] = []


class ProcessAttributeOut(BaseModel):
    """One process attribute *definition* (P0-4) — what the editor needs before
    any value exists.

    ``kind`` is what decides which editor to draw and which operators apply, so
    it is the field a client must read first: a discrete attribute takes a label
    picker and set-membership operators, an envelope and a scalar take a number
    and the comparison operators.
    """

    id: int
    name: str
    slug: str
    symbol: str | None = None
    description: str | None = None
    kind: ProcessAttributeKind
    #: The name this attribute takes inside an index expression (D-84). Slugs
    #: carry hyphens (``faixa-massa``) and an expression needs an identifier;
    #: the mapping is ``safe_variable``'s, sent from here so the screen never
    #: re-derives it and cannot disagree with the evaluator.
    variable: str
    physical_dimension: str = ""
    #: NULL exactly when ``kind`` is discrete — a label has no unit.
    canonical_unit: str | None = None
    accepted_units: list[str] = []
    #: A unidade em que este atributo se lê (D-70). NULL num discreto, que não
    #: tem unidade nenhuma, e NULL também quando a canônica já é a convenção.
    display_unit: str | None = None
    #: The closed vocabulary, for a discrete attribute; empty otherwise.
    allowed_labels: list[str] = []
    better_direction: BetterDirection = BetterDirection.NEUTRAL


class ProcessAttributeValueOut(BaseModel):
    """One attribute value of one process, with its provenance (P0-4).

    Structured rather than pre-rendered, exactly like a material property value:
    the interface owns how absence looks, and it must look like the fourth state
    of data quality — a written label, never ``0``, ``—`` or an empty cell (D-24).
    That is why ``is_missing`` travels next to fields that are all NULL when it is
    true, instead of a zero standing in for the answer.
    """

    attribute_id: int
    attribute_name: str
    attribute_slug: str
    kind: ProcessAttributeKind

    value_scalar: float | None = None
    value_min: float | None = None
    value_max: float | None = None
    value_typical: float | None = None
    labels: list[str] = []

    original_unit: str | None = None
    normalized_value: float | None = None
    normalized_min: float | None = None
    normalized_max: float | None = None
    canonical_unit: str | None = None
    conversion_method: str | None = None

    # --- a mesma medida, lida noutra unidade (D-70) ------------------------
    #: Acrescentados, nunca substitutos — mesma regra da ficha do material. Os
    #: campos acima dizem o que a fonte disse e como aquilo virou canônico;
    #: estes dizem como o leitor pediu para ler.
    display_unit: str | None = None
    display_value: float | None = None
    display_min: float | None = None
    display_max: float | None = None
    display_typical: float | None = None
    display_uncertainty: float | None = None

    uncertainty: float | None = None
    measurement_condition: str | None = None
    notes: str | None = None
    source_label: str | None = None
    data_quality: DataQuality
    is_missing: bool = False


class ProcessLinkOut(BaseModel):
    """A process named just enough to link to it."""

    name: str
    slug: str


class ProcessMaterialOut(BaseModel):
    """A material named just enough to link to it."""

    id: int
    name: str


class ProcessDetailOut(ProcessOut):
    """A process with its attributes — the process datasheet (P0-4).

    A separate response from ``ProcessOut`` and not extra fields on the list:
    the list is read to pick a process in a stage, and attaching every process's
    provenance to it would send the whole attribute table to draw a picker.
    """

    attributes: list[ProcessAttributeValueOut] = []
    #: The process this one was duplicated from, while the reader can still open it.
    copied_from: ProcessLinkOut | None = None
    #: The materials it applies to, by name. Only for an own record, which is the
    #: one whose links are edited; the shared catalogue sends the count.
    materials: list[ProcessMaterialOut] = []


class ProcessAttributeValueIn(BaseModel):
    """One value typed into the form of an own process (D-320).

    The shape read is the attribute's own ``kind``: ``value`` for a scalar,
    ``value_min``/``value_max`` for an envelope, ``labels`` for a discrete one.
    ``is_missing`` records a declared absence, never a zero.
    """

    attribute_slug: str
    is_missing: bool = False
    value: float | None = Field(default=None, allow_inf_nan=False)
    value_min: float | None = Field(default=None, allow_inf_nan=False)
    value_max: float | None = Field(default=None, allow_inf_nan=False)
    value_typical: float | None = Field(default=None, allow_inf_nan=False)
    unit: str | None = Field(default=None, max_length=60)
    labels: list[str] = []
    uncertainty: float | None = Field(default=None, ge=0, allow_inf_nan=False)
    measurement_condition: str | None = Field(default=None, max_length=200)
    notes: str | None = Field(default=None, max_length=500)
    source_label: str | None = Field(default=None, max_length=160)
    data_quality: DataQuality = DataQuality.ESTIMADO


class ProcessIn(BaseModel):
    """The whole form of an own process, for creating and for replacing."""

    name: str = Field(min_length=1, max_length=200)
    class_id: int
    description: str | None = Field(default=None, max_length=1000)
    values: list[ProcessAttributeValueIn] = Field(default=[], max_length=100)
    #: Left out on an edit, the links stay as they are.
    material_ids: list[int] | None = Field(default=None, max_length=5000)


class ProcessMatrixColumnOut(BaseModel):
    """One column of the material × process matrix: a root material class."""

    slug: str
    name: str
    #: Active materials of this class that have at least one process.
    material_count: int = 0


class ProcessCapabilityOut(BaseModel):
    """One numeric capability of a process, as the matrix prints it (D-219).

    Canonical units, with the unit alongside. ``None`` bounds mean the catalogue
    has no value for this process — shown as written absence, never as 0.
    """

    minimum: float | None = None
    maximum: float | None = None
    unit: str | None = None


class ProcessMatrixRowOut(BaseModel):
    process: ProcessOut
    #: Root material class slug → how many of its materials this process serves.
    #: A class absent from the map has none (the screen writes it out).
    counts: dict[str, int] = {}
    mass: ProcessCapabilityOut = ProcessCapabilityOut()
    thickness: ProcessCapabilityOut = ProcessCapabilityOut()
    #: Economic batch (a count): the smallest batch from which the process pays off.
    batch: float | None = None


class ProcessMatrixOut(BaseModel):
    """The material × process compatibility matrix, with attribute filters (D-219).

    Filtering is done here, not on the screen: whether an envelope *reaches* a
    threshold is a comparison, and comparisons live in the backend (ADR 0004).
    A process with no value for a filtered attribute is left out and counted in
    ``without_data`` — the screen says how many, because a silent omission would
    read as "cannot do it" when the truth is "nobody recorded it".
    """

    columns: list[ProcessMatrixColumnOut] = []
    rows: list[ProcessMatrixRowOut] = []
    #: Filter name (``massa``, ``espessura``, ``lote``) → processes dropped for lack of data.
    without_data: dict[str, int] = {}
