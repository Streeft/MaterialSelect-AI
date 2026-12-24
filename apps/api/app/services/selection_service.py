"""Deterministic selection pipeline: filter → performance index → ranking.

This service is the reproducible-without-AI core of the product. It builds
in-memory snapshots of active materials, converts constraint thresholds to
canonical units, evaluates constraints, computes safe index expressions, and
ranks candidates — delegating the arithmetic to the pure ``domain`` /
``calculations`` layers.
"""

from __future__ import annotations

from dataclasses import asdict

from app.calculations.expression_render import friendly_label
from app.calculations.expressions import (
    ExpressionError,
    result_dimension,
    safe_variable,
    validate_names,
)
from app.calculations.performance import evaluate_index
from app.calculations.units import UnitError, to_canonical
from app.domain.composition import CompositionError, parse_condition
from app.domain.demo_flag import includes_demo
from app.domain.errors import ConflictError, DomainError, NotFoundError, ValidationError
from app.domain.filters import (
    ChartAxis,
    ChartSelection,
    Constraint,
    ConstraintGroupNode,
    IdSelection,
    MaterialSnapshot,
    Operator,
    ProcessReach,
    ProcessSelection,
    ProcessSnapshot,
    RecordSnapshot,
    SelectionStageNode,
    TreeSelection,
    apply_constraint_tree,
    apply_stage,
    composition_verdict,
    lacks_datum,
    named_by,
)
from app.domain.ordinal import OrdinalScaleError, describe_scale, level_rank
from app.domain.ranking import (
    PROMETHEE_TOO_FEW_CANDIDATES,
    Criterion,
    Direction,
    Normalization,
    degrade_promethee_for_few_candidates,
    rank,
    rank_promethee,
    rank_topsis,
)
from app.domain.run_diff import RunEntry, diff_runs, ranked_first
from app.domain.slug import slugify
from app.domain.study_templates import INDEX_CRITERION_KEY, STUDY_TEMPLATES, StudyTemplate
from app.domain.taxonomy import lineages
from app.domain.weights import WeightEntry, weight_budget
from app.domain.winner import pick_winner

# The one number formatter in the codebase, and the same one the report and the
# laudo print with — `describe_pipeline` and the chart-stage sentence below feed
# those documents, so a second rounding rule here would make the prose and the
# table disagree about the same bound. `export_service` reaches for the same one.
from app.exporters.cells import format_number
from app.models.enums import (
    AuditAction,
    AuditEntityType,
    BetterDirection,
    ProcessAttributeKind,
)
from app.models.performance_index import PerformanceIndex
from app.models.selection import (
    ConstraintGroup,
    RankingCriterion,
    SelectionConstraint,
    SelectionRun,
    SelectionStage,
    SelectionStudy,
)
from app.models.user import User
from app.repositories.audit_repository import AuditRepository
from app.repositories.demo_flag_repository import DemoFlagRepository
from app.repositories.ordinal_repository import OrdinalRepository
from app.repositories.selection_repository import MaterialRow, SelectionRepository
from app.schemas.selection import (
    MAX_RUNS_PER_STUDY,
    CandidateOut,
    ChartAxisIn,
    ChartStageIn,
    ConstraintGroupIn,
    ConstraintIn,
    ContributionOut,
    CriterionIn,
    EliminatedOut,
    ExcludedMaterialOut,
    FilterRequest,
    FilterResultOut,
    FunnelPreviewOut,
    FunnelStepOut,
    IndexIn,
    IndexRequest,
    IndexResultOut,
    IndexValueOut,
    LatestRunOut,
    PerformanceIndexOut,
    PreviewCandidateOut,
    RankedMaterialOut,
    RankingIn,
    RankingResultOut,
    RunDiffOut,
    RunDiffRequest,
    RunDiffRowOut,
    RunRequest,
    RunResultOut,
    SavedRunCreatedOut,
    SavedRunDetailOut,
    SavedRunEntryOut,
    SavedRunIn,
    SavedRunOut,
    SensitivityScenarioOut,
    StageIn,
    StageOut,
    StageResultOut,
    StudyIn,
    StudyNotesPatch,
    StudyOut,
    StudySummaryOut,
    StudyTemplateOut,
    WeightBudgetOut,
    WeightsPreviewOut,
    WeightsPreviewRequest,
    WinnerOut,
)
from app.services.audit_service import record_change
from app.services.study_file import build_study_file, parse_study_file

INDEX_KEY = INDEX_CRITERION_KEY
_NUMERIC_OPS = {
    Operator.GT,
    Operator.GTE,
    Operator.LT,
    Operator.LTE,
    Operator.BETWEEN,
    Operator.OUTSIDE,
}

#: Set-membership operators over a discrete attribute's closed vocabulary (P0-4).
_LABEL_OPS = {Operator.HAS_ANY_LABEL, Operator.HAS_NO_LABEL}

#: Chemical-composition criteria (TM2-b): the true side and the guarantee side of
#: the same three-valued verdict.
_COMPOSITION_OPS = {Operator.COMPOSITION, Operator.NOT_COMPOSITION}


#: How an unnamed stage is described in the funnel and in the documents. A
#: table and not an if-chain so a fourth kind cannot be added to the engine and
#: forgotten here — it would read as its own raw slug, which is visible.
_STAGE_KIND_LABELS = {
    "limit": "limites",
    "tree": "classes",
    "process": "processos",
    "material": "materiais",
    "chart": "gráfico",
    "list": "lista",
}

#: The operator a single-question stage reports on its funnel line. `in_tree`
#: predates P0-2 and is kept verbatim so a pre-existing study's funnel reads
#: unchanged; `in_process` is the new one, and it exists because a funnel that
#: called both `in_tree` would say the selection filtered by material class when
#: it filtered by process.
_STAGE_FUNNEL_OPERATORS = {
    "tree": "in_tree",
    "process": "in_process",
    "material": "in_material",
    # P1-2, for the same reason `in_process` exists: a funnel line that said
    # `in_tree` for a chart stage would tell the reader the selection filtered by
    # class when it filtered by a region of a plane.
    "chart": "in_chart",
    # D-232: a list is neither a folder nor a process, and saying `in_tree` would
    # tell the reader of the funnel the selection went by class.
    "list": "in_list",
}


class SelectionService:
    """Orchestrates the deterministic selection endpoints.

    ``project_id`` scopes every saved-study method (list/get/create/delete/run
    by id) to one Project — the catalogue-only methods (filter, index, run,
    performance-index catalogue) ignore it, since the catalogue is shared
    across every logged-in user, not owned by a project.
    """

    def __init__(self, db, project_id: int, user: User | None) -> None:
        """``user`` has **no default**, and that is load-bearing (P1-4).

        It used to be optional because only the audit trail read it, so the
        call sites that never wrote left it out. Once the viewer also decides
        *which materials exist* for this run, that omission stopped being
        harmless: the safe-by-default `None` narrowed every read to the shared
        catalogue, and a person's own record vanished from their own study —
        silently, and looking exactly like data loss. A required argument turns
        that mistake from a wrong answer into a TypeError.

        ``None`` remains expressible, for a caller that genuinely has no
        viewer, but it now has to be written down.
        """
        self.viewer_id = user.id if user is not None else None
        self.repo = SelectionRepository(db, self.viewer_id)
        self.demo_flags = DemoFlagRepository(db)
        self.ordinal_repo = OrdinalRepository(db, self.viewer_id)
        #: Ordinal material properties (D-126), slug → definition with its
        #: scale. Read lazily: only a study that names one pays the query.
        self._ordinal_defs: dict | None = None
        self._ordinals_loaded = False
        self.audit_repo = AuditRepository(db)
        self.user = user
        self.project_id = project_id
        self._snapshots: list[MaterialSnapshot] | None = None
        self._process_snapshots: list[ProcessSnapshot] | None = None
        self._composition_loaded = False
        self._props: dict = {}
        #: Which catalogue ``_props`` currently holds — "material" or "process".
        #: Set by `_load` / `_load_catalogue`, read where a message has to name
        #: the right thing ("Atributo" vs "Propriedade") and where a discrete
        #: attribute has to be refused.
        self._universe: str = "material"
        #: Computed crystals the last `_records` set aside (D-309).
        self._computed_left_out = 0

    # --- snapshot ---------------------------------------------------------

    def _load(self) -> list[MaterialSnapshot]:
        # `_universe` is written wherever `_props` is, so the catalogue in force
        # and the noun used to talk about it can never disagree.
        self._universe = "material"
        if self._snapshots is None:
            self._props = {p.slug: p for p in self.repo.list_properties()}
            # Read once per load, not per material: a Tree stage asks about
            # ancestry, and the taxonomy is dozens of rows against hundreds of
            # materials.
            lineage_by_slug = lineages(self.repo.class_parents())
            reach_by_material = self._load_process_reach()
            self._snapshots = [
                self._to_snapshot(m, lineage_by_slug, reach_by_material)
                for m in self.repo.active_material_rows()
            ]
        return self._snapshots

    def _load_process_reach(self) -> dict[int, list[ProcessReach]]:
        """The process side of the join, ready for the snapshot (P0-2).

        Two statements for the whole catalogue — the links and the process
        taxonomy — and the folder lineage is resolved here, once per process
        class, so ``matches_processes`` stays a local question about a snapshot.
        """
        process_lineages = lineages(self.repo.process_class_parents())
        reach: dict[int, list[ProcessReach]] = {}
        for material_id, pairs in self.repo.process_reach_by_material().items():
            reach[material_id] = [
                ProcessReach(
                    process_slug=process_slug,
                    class_path=process_lineages.get(class_slug, (class_slug,)),
                )
                for process_slug, class_slug in pairs
            ]
        return reach

    def _load_processes(self) -> list[ProcessSnapshot]:
        """The process universe as selectable records (P0-3, attributes in P0-4).

        Until P0-4 every one of these had an empty ``values``, because a process
        had no attribute with provenance — and a snapshot that invented one would
        break principle 1 at the only place the whole tool is meant to be
        trustworthy. Now the attributes exist, so the three maps are populated
        from them by ``_attribute_maps``.
        """
        if self._process_snapshots is None:
            lineage_by_slug = lineages(self.repo.process_class_parents())
            material_lineages = lineages(self.repo.class_parents())
            reach = self.repo.material_reach_by_process()
            self._process_snapshots = []
            for process in self.repo.list_active_processes_with_class():
                values, envelopes, labels = self._attribute_maps(process)
                self._process_snapshots.append(
                    ProcessSnapshot(
                        id=process.id,
                        name=process.name,
                        class_name=process.process_class.name,
                        class_slug=process.process_class.slug,
                        class_path=list(lineage_by_slug.get(process.process_class.slug, ())),
                        values=values,
                        envelopes=envelopes,
                        labels=labels,
                        material_paths=[
                            material_lineages.get(class_slug, (class_slug,))
                            for class_slug in reach.get(process.id, ())
                        ],
                    )
                )
        return self._process_snapshots

    @staticmethod
    def _attribute_maps(
        process,
    ) -> tuple[dict[str, float], dict[str, tuple[float, float]], dict[str, tuple[str, ...]]]:
        """One process's attribute values, split by the shape the engine reads.

        A missing value contributes to none of the three maps — absence is
        absence here exactly as it is for a material property, and it is what
        makes a constraint over it not satisfied rather than satisfied by zero.

        An **envelope lands in two maps on purpose**: its bounds in
        ``envelopes``, which is what a threshold is compared against, and its
        stored representative point in ``values``, which is the number a ranking
        or an index expression reads. They are not two truths — the
        representative point is exactly what ``normalized_value`` has always
        meant — and the engine prefers the envelope for filtering, which
        ``evaluate_constraint`` does by checking ``envelopes`` first. Leaving the
        representative point out instead would make every attribute that has a
        range unrankable, which is not a property of the datum but of the map it
        happened to be filed in.
        """
        values: dict[str, float] = {}
        envelopes: dict[str, tuple[float, float]] = {}
        labels: dict[str, tuple[str, ...]] = {}
        for value in process.attribute_values:
            if value.is_missing:
                continue
            slug = value.attribute.slug
            if value.attribute.kind is ProcessAttributeKind.DISCRETO:
                if value.labels:
                    labels[slug] = tuple(value.labels)
                continue
            if value.attribute.kind is ProcessAttributeKind.ENVELOPE:
                if value.normalized_min is not None and value.normalized_max is not None:
                    envelopes[slug] = (value.normalized_min, value.normalized_max)
            if value.normalized_value is not None:
                values[slug] = value.normalized_value
        return values, envelopes, labels

    def _load_catalogue(self, universe: str) -> None:
        """Populate ``self._props`` with the attribute catalogue of ``universe``.

        The constraints of a limit stage name attributes by slug, and which table
        those slugs live in follows from the universe — the same rule P0-3
        established for ``class_slugs``. Reading the *material* catalogue in a
        process study was a real defect and not a theoretical one: the slugs
        resolved, the thresholds converted, and the stage then admitted nobody,
        because the snapshot it was compared against had no values at all.
        """
        if universe == "process":
            self._props = {a.slug: a for a in self.repo.list_process_attributes()}
            self._universe = "process"
            return
        self._load()

    def _records(self, universe: str, stages: list[SelectionStageNode]) -> list[RecordSnapshot]:
        """The catalogue the pipeline runs over, for the universe asked for.

        D-309: the computed crystals stay out unless a stage names them, by class
        or by id. The study therefore says what it read, and gives the same
        answer when it is run again. ``_computed_left_out`` keeps how many.
        """
        self._computed_left_out = 0
        if universe == "process":
            return list(self._load_processes())
        records = self._load()
        crystals = self.repo.computed_crystal_ids()
        if not crystals:
            return list(records)
        classes, ids = named_by(stages)
        kept: list[RecordSnapshot] = [
            record
            for record in records
            if record.id not in crystals
            or record.id in ids
            or not classes.isdisjoint(record.class_path)
        ]
        self._computed_left_out = len(records) - len(kept)
        return kept

    @staticmethod
    def _to_snapshot(
        material: MaterialRow,
        lineage_by_slug: dict[str, tuple[str, ...]],
        reach_by_material: dict[int, list[ProcessReach]] | None = None,
    ) -> MaterialSnapshot:
        # ``material.values`` already holds only present canonical values (D-24):
        # the repository leaves declared absences and missing numbers out.
        return MaterialSnapshot(
            id=material.id,
            name=material.name,
            class_name=material.class_name,
            class_slug=material.class_slug,
            keywords=material.keywords,
            values=material.values,
            class_path=list(lineage_by_slug.get(material.class_slug, ())),
            processes=list((reach_by_material or {}).get(material.id, ())),
        )

    # --- constraints ------------------------------------------------------

    def _convert_threshold(self, value: float, unit: str, canonical: str) -> float:
        try:
            converted, _ = to_canonical(value, unit, canonical)
        except UnitError as exc:
            raise ValidationError(str(exc)) from exc
        return converted

    def _build_constraint(self, payload: ConstraintIn, universe: str = "material") -> Constraint:
        op = Operator(payload.operator)
        label = payload.label or self._default_label(payload)

        if op is Operator.LEVEL_AT_LEAST:
            return self._build_level_constraint(payload, label, universe)

        if op in _LABEL_OPS:
            return self._build_label_constraint(payload, op, label)

        if op in _COMPOSITION_OPS:
            return self._build_composition_constraint(payload, op, label, universe)

        if op in _NUMERIC_OPS:
            prop = self._props.get(payload.property_slug)
            if prop is None:
                self._refuse_ordinal_magnitude(payload.property_slug, "não se compara por número")
                raise NotFoundError(self._not_found(payload.property_slug))
            if getattr(prop, "kind", None) is ProcessAttributeKind.DISCRETO:
                raise ValidationError(
                    f"'{prop.name}' é um atributo discreto e não se compara por número. "
                    "Use pertinência de rótulo."
                )
            unit = payload.unit or prop.canonical_unit
            value = (
                self._convert_threshold(payload.value, unit, prop.canonical_unit)
                if payload.value is not None
                else None
            )
            vmin = (
                self._convert_threshold(payload.value_min, unit, prop.canonical_unit)
                if payload.value_min is not None
                else None
            )
            vmax = (
                self._convert_threshold(payload.value_max, unit, prop.canonical_unit)
                if payload.value_max is not None
                else None
            )
            if op in (Operator.BETWEEN, Operator.OUTSIDE):
                if vmin is None or vmax is None:
                    raise ValidationError("A faixa precisa de mínimo e máximo.")
                if vmin > vmax:
                    raise ValidationError("O mínimo da faixa é maior que o máximo.")
            elif value is None:
                raise ValidationError(f"O operador '{op.value}' requer um valor.")
            return Constraint(
                operator=op,
                label=label,
                property_slug=payload.property_slug,
                value=value,
                value_min=vmin,
                value_max=vmax,
            )

        if op in (Operator.EXISTS, Operator.NOT_EXISTS):
            if payload.property_slug and payload.property_slug not in self._props:
                # Presence is a question every shape of datum answers, an
                # ordinal level included (D-126) — "has a durability level".
                if self._ordinal(payload.property_slug) is not None:
                    self._attach_ordinals()
                    return Constraint(operator=op, label=label, property_slug=payload.property_slug)
            if not payload.property_slug or payload.property_slug not in self._props:
                raise NotFoundError(self._not_found(payload.property_slug))
            return Constraint(operator=op, label=label, property_slug=payload.property_slug)

        if op in (Operator.IN_CLASS, Operator.NOT_IN_CLASS):
            if not payload.class_slugs:
                raise ValidationError("Selecione ao menos uma classe.")
            # Which taxonomy names these classes follows from the universe, for
            # the reason P0-3 gives about a tree stage: the engine compares the
            # record's own class slug, and in a process study that slug is a
            # process class. Validating against the material taxonomy here would
            # 404 a legitimate process family.
            if universe == "process":
                existing = self.repo.existing_process_class_slugs(payload.class_slugs)
            else:
                existing = self.repo.existing_class_slugs(payload.class_slugs)
            unknown = sorted(set(payload.class_slugs) - existing)
            if unknown:
                raise NotFoundError(f"Classes desconhecidas: {', '.join(unknown)}")
            return Constraint(operator=op, label=label, class_slugs=payload.class_slugs)

        # TEXT_CONTAINS
        if not payload.text or not payload.text.strip():
            raise ValidationError("Informe o texto a pesquisar.")
        return Constraint(operator=op, label=label, text=payload.text)

    def _build_composition_constraint(
        self, payload: ConstraintIn, op: Operator, label: str, universe: str
    ) -> Constraint:
        """A chemical-composition criterion (TM2-b, D-105).

        The condition travels as the same text the search accepts (``Cr>=12``,
        ``C<=0,08``, ``Ni:8-10``, ``Fe``) and is parsed by the one parser the
        search uses, so a study and a query cannot disagree about what a
        condition means. Percent is the only basis — mass percent, as stored.
        """
        if universe == "process":
            raise ValidationError("Composição química só vale num estudo de materiais.")
        try:
            condition = parse_condition(payload.text or "")
        except CompositionError as exc:
            raise ValidationError(str(exc)) from exc
        self._attach_composition()
        return Constraint(operator=op, label=label, text=payload.text, composition=condition)

    def _attach_composition(self) -> None:
        """Give every material snapshot its declared composition, once.

        Lazy on purpose: only a study with a composition criterion pays the
        extra read. ``None`` stays for a material with no row — "no composition
        registered" is not an empty composition and is not 0 % (D-24).
        """
        if self._composition_loaded:
            return
        facts = self.repo.composition_facts_by_material()
        for snapshot in self._load():
            snapshot.composition = facts.get(snapshot.id)
        self._composition_loaded = True

    # --- ordinal material properties (D-126) ----------------------------

    def _ordinal(self, slug: str | None):
        """The ordinal definition named ``slug``, in a material study; else None.

        Process attributes have no ordinal kind, so in a process study this is
        always None and a slug falls through to the ordinary 404.
        """
        if slug is None:
            return None
        return self._ordinal_catalogue().get(slug)

    def _ordinal_catalogue(self) -> dict:
        """slug → ordinal definition; empty outside the material universe."""
        if self._universe != "material":
            return {}
        if self._ordinal_defs is None:
            self._ordinal_defs = {d.slug: d for d in self.ordinal_repo.list_definitions()}
        return self._ordinal_defs

    def _attach_ordinals(self) -> None:
        """Give every material snapshot its ordinal ranks, once.

        A material with no level keeps an empty map for that slug — no rank,
        which the engine reads as "no comparison", never as the worst level.
        """
        if self._ordinals_loaded:
            return
        ranks = self.ordinal_repo.ranks_by_material()
        for snapshot in self._load():
            snapshot.ordinals = dict(ranks.get(snapshot.id, {}))
        self._ordinals_loaded = True

    def _refuse_ordinal_magnitude(self, slug: str | None, why: str) -> None:
        """Refuse an ordinal property where a magnitude is required, by name.

        A level has a position and no magnitude: "Bom" is not twice "Pobre".
        Named here, like the discrete refusal of D-84, rather than left to the
        404 an unknown slug would get — the property exists, it just cannot be
        asked that question.
        """
        definition = self._ordinal(slug)
        if definition is not None:
            raise ValidationError(
                f"'{definition.name}' é uma propriedade ordinal (escala de níveis, sem "
                f"magnitude) e {why}. Use o critério de nível mínimo aceito."
            )

    def _build_level_constraint(
        self, payload: ConstraintIn, label: str, universe: str
    ) -> Constraint:
        """ "At least this level" over an ordinal material property (D-126).

        The level travels as its label in ``labels`` (exactly one), resolved
        here against the property's own scale. A label off the scale is a 404
        naming it and the scale — matching nothing would look exactly like "no
        material is that durable", which is the wrong answer for a typo.
        """
        if universe == "process":
            raise ValidationError(
                "Nível mínimo aceito vale para propriedade ordinal de material. "
                "Atributo de processo não tem escala ordenada."
            )
        definition = self._ordinal(payload.property_slug)
        if definition is None:
            if payload.property_slug in self._props:
                raise ValidationError(
                    f"'{self._props[payload.property_slug].name}' não é uma propriedade "
                    "ordinal, então não tem níveis. Use um operador numérico."
                )
            raise NotFoundError(f"Propriedade ordinal não encontrada: {payload.property_slug}")
        if len(payload.labels) != 1:
            raise ValidationError("Escolha exatamente um nível mínimo aceito.")
        scale = [level.label for level in definition.levels]
        try:
            rank = level_rank(scale, payload.labels[0])
        except OrdinalScaleError as exc:
            raise NotFoundError(f"'{definition.name}': {exc}") from exc
        self._attach_ordinals()
        return Constraint(
            operator=Operator.LEVEL_AT_LEAST,
            label=label,
            property_slug=payload.property_slug,
            labels=[payload.labels[0]],
            min_rank=rank,
        )

    def _build_label_constraint(
        self, payload: ConstraintIn, op: Operator, label: str
    ) -> Constraint:
        """A discrete criterion: set membership over a closed vocabulary (P0-4).

        Two refusals rather than a quiet empty result. An attribute that is not
        discrete has no labels to be a member of, and a label outside the
        definition's vocabulary is a typo — matching nothing would look exactly
        like "no process has this capability", which is the wrong answer to show
        for a misspelling.
        """
        attribute = self._props.get(payload.property_slug)
        if attribute is None:
            raise NotFoundError(self._not_found(payload.property_slug))
        if getattr(attribute, "kind", None) is not ProcessAttributeKind.DISCRETO:
            raise ValidationError(
                f"'{attribute.name}' não é um atributo discreto, então não tem rótulos. "
                "Use um operador numérico."
            )
        if not payload.labels:
            raise ValidationError("Escolha ao menos um rótulo.")
        allowed = set(attribute.allowed_labels or ())
        unknown = sorted(set(payload.labels) - allowed)
        if unknown:
            raise NotFoundError(
                f"Rótulos desconhecidos em '{attribute.name}': {', '.join(unknown)}"
            )
        return Constraint(
            operator=op,
            label=label,
            property_slug=payload.property_slug,
            labels=list(payload.labels),
        )

    @staticmethod
    def _composition_label(payload: ConstraintIn, *, guarantee: bool) -> str:
        """The criterion in words, naming the rule so a guarantee never reads as
        a reach (the funnel, the report and the laudo all print this)."""
        if payload.operator not in ("composition", "not_composition"):
            return ""
        try:
            condition = parse_condition(payload.text or "")
        except CompositionError:
            return payload.text or ""
        if guarantee:
            return f"Composição: nenhuma corrida atende '{condition.label()}' (garantia)"
        return f"Composição: {condition.label()} (alcance da faixa)"

    def _default_label(self, payload: ConstraintIn) -> str:
        prop = self._props.get(payload.property_slug) if payload.property_slug else None
        ordinal = None if prop is not None else self._ordinal(payload.property_slug)
        prop_name = (
            prop.name if prop else (ordinal.name if ordinal else payload.property_slug or "")
        )
        if payload.operator == "level_at_least":
            # The rule reaches the reader with the scale it was compared on, and
            # with what happened to a material that has no level (D-126).
            level = payload.labels[0] if payload.labels else ""
            scale = (
                f"; escala {describe_scale([lv.label for lv in ordinal.levels])}" if ordinal else ""
            )
            return f"{prop_name} ≥ {level} (nível mínimo aceito{scale}; sem nível não passa)"
        symbols = {
            "gt": ">",
            "gte": "≥",
            "lt": "<",
            "lte": "≤",
            "between": "∈",
            "outside": "∉",
        }
        if payload.operator in symbols:
            # An envelope is compared by reach, not by its representative point,
            # and that difference has to be visible wherever the constraint is —
            # the funnel row, the report and the laudo all render this label. A
            # semantic difference the reader cannot see is the one thing this
            # engine is built not to produce.
            rule = (
                " (alcance do envelope)"
                if getattr(prop, "kind", None) is ProcessAttributeKind.ENVELOPE
                else ""
            )
            unit = payload.unit or (prop.canonical_unit if prop else "")
            if payload.operator in ("between", "outside"):
                return (
                    f"{prop_name} {symbols[payload.operator]} "
                    f"[{payload.value_min}, {payload.value_max}] {unit}{rule}"
                )
            return f"{prop_name} {symbols[payload.operator]} {payload.value} {unit}{rule}"
        labels = {
            "exists": f"{prop_name} definido",
            "not_exists": f"{prop_name} ausente",
            "in_class": f"Classe ∈ {', '.join(payload.class_slugs)}",
            "not_in_class": f"Classe ∉ {', '.join(payload.class_slugs)}",
            "text_contains": f"Texto contém '{payload.text}'",
            "has_any_label": f"{prop_name} ∈ {{{', '.join(payload.labels)}}}",
            "has_no_label": f"{prop_name} ∉ {{{', '.join(payload.labels)}}}",
            "composition": self._composition_label(payload, guarantee=False),
            "not_composition": self._composition_label(payload, guarantee=True),
        }
        return labels.get(payload.operator, payload.operator)

    # --- constraint groups (M6) --------------------------------------------
    #
    # A nested AND/OR tree generalizes the old flat constraints+combinator
    # pair. Every entry point below funnels through _apply_group, which walks
    # a ConstraintGroupNode (Task 7's domain dataclass) via apply_constraint_tree
    # instead of the old apply_constraints. _apply_group is written to be
    # byte-for-byte identical to the old apply_constraints funnel/candidate
    # output whenever the tree is flat (no child groups) — the shape every
    # pre-M6 study's migration backfill, and every study saved without
    # root_group, still has. See its docstring for the equivalence argument.

    def _check_root_group_conflict(
        self, constraints_in: list[ConstraintIn], root_group_in: ConstraintGroupIn | None
    ) -> None:
        if root_group_in is not None and constraints_in:
            raise ValidationError(
                "Envie os limites no formato plano (constraints/combinator) ou em "
                "root_group, não nos dois."
            )

    @staticmethod
    def _check_stage_conflict(
        constraints_in: list[ConstraintIn],
        root_group_in: ConstraintGroupIn | None,
        stages_in: list[StageIn] | None,
    ) -> None:
        """A payload describes the filter once. Two descriptions, one of them
        silently ignored, is how a user ends up staring at a selection that does
        not narrow."""
        if stages_in is None:
            return
        if constraints_in or root_group_in is not None:
            raise ValidationError(
                "Envie os estágios ou os limites no nível do estudo, não os dois."
            )
        if not stages_in:
            raise ValidationError("Informe ao menos um estágio.")

    #: Which stage kinds each universe accepts (P0-3). `tree` always means
    #: folders of the study's own universe; the cross stage is the one that
    #: names the other, and each universe has exactly one of them. `chart` is in
    #: both because a plane is a plane: a process has had magnitudes since P0-4,
    #: so a region of one is as selectable there as it is over materials.
    _KINDS_BY_UNIVERSE = {
        "material": {"limit", "tree", "process", "chart", "list"},
        "process": {"limit", "tree", "material", "chart"},
    }

    def _check_stage_universe(self, stage_in: StageIn, universe: str) -> None:
        """A stage that belongs to the other universe is refused, not ignored.

        The two wrong combinations are the ones a reader would most plausibly
        write: a process stage in a process study (they meant the *tree* stage),
        and a material stage in a material study (same). Saying so beats
        evaluating something they did not ask for."""
        allowed = self._KINDS_BY_UNIVERSE[universe]
        if stage_in.kind in allowed:
            return
        if universe == "process" and stage_in.kind == "process":
            raise ValidationError(
                "Num estudo de processos, use um estágio de árvore para escolher famílias "
                "de processo; o estágio de processos serve a um estudo de materiais."
            )
        if universe == "material" and stage_in.kind == "material":
            raise ValidationError(
                "Num estudo de materiais, use um estágio de classes para escolher classes "
                "de material; o estágio de materiais serve a um estudo de processos."
            )
        if universe == "process" and stage_in.kind == "list":
            raise ValidationError(
                "O estágio de lista restringe materiais; um estudo de processos escolhe "
                "famílias de processo num estágio de árvore."
            )
        raise ValidationError(f"Tipo de estágio desconhecido: {stage_in.kind}")

    def _check_ranking_inputs(self, universe: str, index, ranking) -> None:
        """Refuse, at save time, an index or a ranking the universe cannot compute.

        This is what remains of P0-3's blanket refusal ([D-58]): a process study
        used to be denied ranking and indices outright, because a process had no
        attribute and returning an empty ranking would have read as "no process
        scored well" rather than "this cannot be computed". P0-4 gave processes
        attributes, so the ban is gone and what is refused is narrower and
        truer: an attribute that does not exist, and a **discrete** one, which
        has labels instead of a magnitude and therefore no order to rank by.

        Scoped to the process universe on purpose. A material study has always
        stored its index raw and validated it at run time — so that a study whose
        property was later renamed still opens instead of becoming unreadable —
        and widening save-time validation to it is a separate decision, not a
        side effect of this one.
        """
        if universe != "process":
            return
        if index is None and ranking is None:
            return
        self._load_catalogue(universe)
        if index is not None:
            self._validate_expression(index.expression)
        if ranking is not None:
            self._build_criteria(ranking, index)

    def _check_stage_shape(self, stage_in: StageIn, universe: str = "material") -> None:
        """Reject a stage that mixes the two kinds, and an unknown class slug.

        Shape only — thresholds, units and property existence are *not* checked
        here. That is deliberate and matches what saving already did before
        P0-1: a constraint is stored raw and validated when the study runs (see
        `_persist_group_tree`), so a study whose property was later renamed
        still opens instead of becoming unreadable. What this does catch is a
        payload that could never work as written, whatever the catalogue holds.
        """
        has_constraints = bool(stage_in.constraints) or stage_in.root_group is not None
        has_processes = bool(stage_in.process_slugs) or bool(stage_in.process_class_slugs)
        if stage_in.kind != "material" and stage_in.material_class_slugs:
            raise ValidationError(
                "Só um estágio de materiais leva classes de material nesse campo."
            )
        if stage_in.kind != "chart" and stage_in.chart is not None:
            raise ValidationError("Só um estágio de gráfico leva um plano nesse campo.")
        if stage_in.kind != "list" and stage_in.material_ids:
            raise ValidationError("Só um estágio de lista leva materiais nesse campo.")

        if stage_in.kind == "list":
            if has_constraints:
                raise ValidationError(
                    "Um estágio de lista não leva restrições; use um estágio de limites."
                )
            if has_processes:
                raise ValidationError(
                    "Um estágio de lista não leva processos; use um estágio de processos."
                )
            if stage_in.class_slugs or stage_in.material_class_slugs:
                raise ValidationError(
                    "Um estágio de lista não leva classes; use um estágio de classes."
                )
            if stage_in.chart is not None:
                raise ValidationError("Um estágio de lista não leva um plano.")
            if not stage_in.material_ids:
                # An empty list that meant "everything" would be the opposite of
                # what the stage says; refusing it is the honest reading.
                raise ValidationError("Um estágio de lista precisa de ao menos um material.")
            self._check_material_ids(stage_in.material_ids)
            return

        if stage_in.kind == "chart":
            if has_constraints:
                raise ValidationError(
                    "Um estágio de gráfico não leva restrições; use um estágio de limites."
                )
            if has_processes:
                raise ValidationError(
                    "Um estágio de gráfico não leva processos; use um estágio de processos."
                )
            if stage_in.class_slugs:
                raise ValidationError(
                    "Um estágio de gráfico não leva classes; use um estágio de classes."
                )
            if stage_in.chart is None:
                raise ValidationError("Um estágio de gráfico precisa de um plano.")
            self._check_chart_shape(stage_in.chart)
            return

        if stage_in.kind == "tree":
            if has_constraints:
                raise ValidationError(
                    "Um estágio de classes não leva restrições; use um estágio de limites."
                )
            if has_processes:
                raise ValidationError(
                    "Um estágio de classes não leva processos; use um estágio de processos."
                )
            # A tree stage names folders of the study's **own** universe, so
            # which taxonomy validates them follows from the universe — not
            # from the field's name, which is the same in both.
            if universe == "process":
                self._check_process_selection([], stage_in.class_slugs)
            else:
                self._check_class_slugs(stage_in.class_slugs)
            return

        if stage_in.kind == "material":
            if has_constraints:
                raise ValidationError(
                    "Um estágio de materiais não leva restrições; use um estágio de limites."
                )
            if has_processes:
                raise ValidationError(
                    "Um estágio de materiais não leva processos; use um estágio de árvore."
                )
            self._check_class_slugs(stage_in.material_class_slugs)
            return

        if stage_in.kind == "process":
            if has_constraints:
                raise ValidationError(
                    "Um estágio de processos não leva restrições; use um estágio de limites."
                )
            if stage_in.class_slugs:
                raise ValidationError(
                    "Um estágio de processos não leva classes de material; "
                    "use um estágio de classes."
                )
            self._check_process_selection(stage_in.process_slugs, stage_in.process_class_slugs)
            return

        if stage_in.class_slugs:
            raise ValidationError(
                "Um estágio de limites não leva classes; use um estágio de classes."
            )
        if has_processes:
            raise ValidationError(
                "Um estágio de limites não leva processos; use um estágio de processos."
            )
        self._check_root_group_conflict(stage_in.constraints, stage_in.root_group)

    #: Which axis is which, for an error message that names the one at fault.
    _CHART_AXES = (("x", "X"), ("y", "Y"))

    def _check_chart_shape(self, chart: ChartStageIn) -> None:
        """Shape of the plane, checked at save time — the same posture as every
        other stage: what could never work as written, whatever the catalogue
        holds. Whether the slug exists and whether the expression evaluates is
        settled when the study runs (`_chart_axis`), so a study whose property
        was later renamed still opens instead of becoming unreadable.
        """
        for field, name in self._CHART_AXES:
            axis: ChartAxisIn = getattr(chart, field)
            named = (axis.property_slug is not None) + (axis.expression is not None)
            if named != 1:
                raise ValidationError(
                    f"Escolha para o eixo {name} uma propriedade ou uma expressão de "
                    "índice, só uma das duas."
                )
            if (
                axis.min_value is not None
                and axis.max_value is not None
                and axis.min_value > axis.max_value
            ):
                # An inverted box admits nobody, and does it silently — which is
                # exactly the "why does my selection return nothing" bug the
                # stage checks exist to prevent.
                raise ValidationError(f"O limite inferior do eixo {name} é maior que o superior.")

        # A level with no index has nothing to be a level of, and an index with
        # no level is a line with no position: the map would draw it and the
        # stage would select on nothing. Both are the reader having stopped
        # halfway, so both are refused instead of half-applied.
        if (chart.index_expression is None) != (chart.index_level is None):
            raise ValidationError("A linha de índice precisa da expressão e do nível.")

    def _stage_in_to_node(
        self, stage_in: StageIn, universe: str = "material"
    ) -> SelectionStageNode:
        """One stage payload as a domain node, ready to run.

        Builds the constraints, so it needs the catalogue loaded — this is the
        run path. Saving goes through `_check_stage_shape` instead.
        """
        self._check_stage_universe(stage_in, universe)
        self._check_stage_shape(stage_in, universe)
        if stage_in.kind == "tree":
            return SelectionStageNode(
                kind="tree",
                label=stage_in.label,
                enabled=stage_in.enabled,
                tree=TreeSelection(
                    class_slugs=list(stage_in.class_slugs),
                    include_descendants=stage_in.include_descendants,
                ),
            )

        if stage_in.kind == "material":
            return SelectionStageNode(
                kind="material",
                label=stage_in.label,
                enabled=stage_in.enabled,
                materials=TreeSelection(
                    class_slugs=list(stage_in.material_class_slugs),
                    include_descendants=stage_in.include_descendants,
                ),
            )

        if stage_in.kind == "list":
            return SelectionStageNode(
                kind="list",
                label=stage_in.label,
                enabled=stage_in.enabled,
                ids=IdSelection(record_ids=self._distinct_ids(stage_in.material_ids)),
            )

        if stage_in.kind == "process":
            return SelectionStageNode(
                kind="process",
                label=stage_in.label,
                enabled=stage_in.enabled,
                processes=ProcessSelection(
                    process_slugs=list(stage_in.process_slugs),
                    process_class_slugs=list(stage_in.process_class_slugs),
                    include_descendants=stage_in.include_descendants,
                ),
            )

        if stage_in.kind == "chart":
            return SelectionStageNode(
                kind="chart",
                label=stage_in.label,
                enabled=stage_in.enabled,
                # `_check_stage_shape` above has already refused a chart stage
                # with no plane, so this cannot be None here.
                chart=self._chart_selection(stage_in.chart),  # type: ignore[arg-type]
            )

        return SelectionStageNode(
            kind="limit",
            label=stage_in.label,
            enabled=stage_in.enabled,
            root=self._request_root_node(
                stage_in.combinator, stage_in.constraints, stage_in.root_group, universe
            ),
        )

    def _check_class_slugs(self, slugs: list[str]) -> None:
        """Same check `_build_constraint` makes for in_class: an unknown slug is
        a 404 naming it, never a stage that quietly admits nothing."""
        if not slugs:
            return
        unknown = sorted(set(slugs) - self.repo.existing_class_slugs(slugs))
        if unknown:
            raise NotFoundError(f"Classes desconhecidas: {', '.join(unknown)}")

    @staticmethod
    def _distinct_ids(ids: list[int]) -> list[int]:
        """The ids once each, in the order the reader gave them."""
        return list(dict.fromkeys(ids))

    def _check_material_ids(self, ids: list[int]) -> None:
        """An id that names no visible material is a 404 naming it, the same
        posture as an unknown class slug: a list that quietly admits fewer
        records than were asked for reads as "these did not pass", when the truth
        is "these were never there"."""
        unknown = sorted(set(ids) - self.repo.existing_material_ids(self._distinct_ids(ids)))
        if unknown:
            raise NotFoundError(f"Materiais desconhecidos: {', '.join(str(i) for i in unknown)}")

    @staticmethod
    def _stored_material_ids(stage: SelectionStage) -> list[int]:
        """The ids of a stored list stage, from its own column (D-233).

        Anything in the column that is not an integer is dropped rather than
        trusted: a stray string must not become a record id.
        """
        return [
            i for i in (stage.material_ids or []) if isinstance(i, int) and not isinstance(i, bool)
        ]

    def _check_process_selection(
        self, process_slugs: list[str], process_class_slugs: list[str]
    ) -> None:
        """Same posture as `_check_class_slugs`: an unknown slug is a 404 naming
        it, never a stage that quietly admits nothing (P0-2)."""
        if process_slugs:
            unknown = sorted(set(process_slugs) - self.repo.existing_process_slugs(process_slugs))
            if unknown:
                raise NotFoundError(f"Processos desconhecidos: {', '.join(unknown)}")
        if process_class_slugs:
            unknown = sorted(
                set(process_class_slugs)
                - self.repo.existing_process_class_slugs(process_class_slugs)
            )
            if unknown:
                raise NotFoundError(f"Classes de processo desconhecidas: {', '.join(unknown)}")

    # --- chart stage ------------------------------------------------------

    def _chart_selection(self, chart: ChartStageIn) -> ChartSelection:
        """One chart payload as a domain selection, with every key resolved.

        The run path, so unlike `_check_chart_shape` this one does touch the
        catalogue: a slug that names nothing is a 404 naming it, and an
        expression that does not evaluate is a 400 saying why — never a stage
        that quietly admits nobody because the coordinate it asked for is
        missing from every record.
        """
        index_key = None
        index_label = ""
        if chart.index_expression is not None:
            index_key, index_label = self._chart_quantity(None, chart.index_expression)
        return ChartSelection(
            x=self._chart_axis(chart.x),
            y=self._chart_axis(chart.y),
            index_key=index_key,
            index_level=chart.index_level,
            index_goal=chart.index_goal,
            index_label=index_label,
        )

    def _chart_axis(self, axis: ChartAxisIn) -> ChartAxis:
        key, label = self._chart_quantity(axis.property_slug, axis.expression)
        return ChartAxis(key=key, label=label, min_value=axis.min_value, max_value=axis.max_value)

    def _chart_quantity(self, slug: str | None, expression: str | None) -> tuple[str, str]:
        """Resolve one plotted quantity to (snapshot key, reader-facing label).

        An expression is filed under its own text; the reader sees its reading,
        "Módulo de Young / Densidade" (D-191) — there is no catalogued name to
        give it, because a chart stage names an expression and not an index
        (D-35 is about the *model* not choosing an expression; a reader typing
        one is not that).
        """
        if expression is not None:
            self._validate_expression(expression)
            return expression, friendly_label(expression, self._props.values())

        definition = self._props.get(slug or "")
        if definition is None:
            raise NotFoundError(self._not_found(slug))
        # A discrete attribute has labels and no magnitude, so it has no axis to
        # be plotted on. Refusing it by name beats the alternative: every record
        # would come back unplottable and the stage would read as "nothing is in
        # this region" rather than "this cannot be an axis".
        if getattr(definition, "kind", None) is ProcessAttributeKind.DISCRETO:
            raise ValidationError(
                f"Atributo discreto não pode ser eixo de um gráfico, porque não tem "
                f"magnitude: {definition.name}."
            )
        return definition.slug, definition.name

    def _fill_derived(
        self, records: list[MaterialSnapshot], stages: list[SelectionStageNode]
    ) -> None:
        """Compute every derived quantity the pipeline's chart stages name, once.

        Called from `_apply_stages`, which is the single door every run path goes
        through — putting it at each caller instead would make "forgot to fill
        `derived`" a silent wrong answer rather than an impossible one.

        **An expression that cannot be computed for a record leaves no key**, and
        never a zero: `matches_chart` then reads the record as unplottable, which
        is what it is. That is principle 3 again, one layer up — the reason
        `evaluate_index` returns a reason instead of a number.

        A key already in the catalogue is skipped: it is a property slug, its
        value is in `values`, and `quantity` prefers that one anyway.
        """
        keys: set[str] = set()
        for stage in stages:
            chart = stage.chart
            if chart is None:
                continue
            for key in (chart.x.key, chart.y.key, chart.index_key):
                if key is not None and key not in self._props:
                    keys.add(key)
        if not keys:
            return

        variables_by_id = {
            record.id: {safe_variable(slug): value for slug, value in record.values.items()}
            for record in records
        }
        for expression in sorted(keys):
            used, _, _ = self._validate_expression(expression)
            for record in records:
                evaluation = evaluate_index(expression, used, variables_by_id[record.id])
                if evaluation.value is not None:
                    record.derived[expression] = evaluation.value

    def _request_stages(
        self,
        combinator: str,
        constraints_in: list[ConstraintIn],
        root_group_in: ConstraintGroupIn | None,
        stages_in: list[StageIn] | None,
        universe: str = "material",
    ) -> list[SelectionStageNode]:
        """The pipeline a request describes — an explicit list of stages, or the
        single limit stage the flat/`root_group` payload has always meant."""
        if stages_in is not None:
            return [self._stage_in_to_node(s, universe) for s in stages_in]
        return [
            SelectionStageNode(
                kind="limit",
                label=None,
                enabled=True,
                root=self._request_root_node(combinator, constraints_in, root_group_in, universe),
            )
        ]

    def _group_in_to_node(
        self, group_in: ConstraintGroupIn, universe: str = "material"
    ) -> ConstraintGroupNode:
        return ConstraintGroupNode(
            operator=group_in.operator,
            constraints=[self._build_constraint(c, universe) for c in group_in.constraints],
            children=[self._group_in_to_node(g, universe) for g in group_in.groups],
        )

    def _persist_group_tree(
        self,
        study: SelectionStudy,
        group_in: ConstraintGroupIn,
        parent_group_id: int | None,
        position: int,
        stage_id: int,
    ) -> ConstraintGroup:
        """Recursively persist a ConstraintGroupIn tree as real ConstraintGroup
        rows (root first, then children depth-first), each SelectionConstraint
        pointing at its own owning group's id. Constraints are stored raw,
        exactly like the flat path below does — validation (unit conversion,
        property existence) happens at run time, not at save time.
        """
        group = ConstraintGroup(
            study_id=study.id,
            parent_group_id=parent_group_id,
            stage_id=stage_id,
            operator=group_in.operator,
            position=position,
        )
        self.repo.add(group)
        self.repo.flush()  # assigns group.id, needed by its own children/constraints

        for c_position, c in enumerate(group_in.constraints):
            study.constraints.append(
                SelectionConstraint(
                    group_id=group.id,
                    position=c_position,
                    operator=c.operator,
                    property_slug=c.property_slug,
                    value=c.value,
                    value_min=c.value_min,
                    value_max=c.value_max,
                    unit=c.unit,
                    class_slugs=c.class_slugs,
                    text=c.text,
                    label=c.label,
                    labels=c.labels,
                )
            )
        for g_position, child_in in enumerate(group_in.groups):
            self._persist_group_tree(study, child_in, group.id, g_position, stage_id)
        return group

    def _request_root_node(
        self,
        combinator: str,
        constraints_in: list[ConstraintIn],
        root_group_in: ConstraintGroupIn | None,
        universe: str = "material",
    ) -> ConstraintGroupNode:
        if root_group_in is not None:
            return self._group_in_to_node(root_group_in, universe)
        return ConstraintGroupNode(
            operator=combinator.upper(),
            constraints=[self._build_constraint(c, universe) for c in constraints_in],
            children=[],
        )

    @staticmethod
    def _item_node(item: Constraint | ConstraintGroupNode) -> ConstraintGroupNode:
        if isinstance(item, ConstraintGroupNode):
            return item
        return ConstraintGroupNode(operator="AND", constraints=[item], children=[])

    @staticmethod
    def _item_label(item: Constraint | ConstraintGroupNode) -> str:
        if isinstance(item, ConstraintGroupNode):
            connective = "E" if item.operator == "AND" else "OU"
            return f"Subgrupo ({connective})"
        return item.label

    @staticmethod
    def _undetermined(item: Constraint | ConstraintGroupNode, records: list) -> int | None:
        """For a composition criterion, how many of ``records`` it could not decide.

        ``None`` for everything else: the count is a statement about missing
        composition data and means nothing for another kind of criterion.
        """
        if isinstance(item, ConstraintGroupNode) or item.composition is None:
            return None
        return sum(1 for record in records if composition_verdict(item, record).value is None)

    @staticmethod
    def _without_level(item: Constraint | ConstraintGroupNode, records: list) -> int | None:
        """For a minimum-level criterion, how many of ``records`` hold no level.

        The written reason a material left the funnel there (D-126): not "too
        poor", but "no level recorded" — absent or recorded as missing. ``None``
        for every other kind of criterion.
        """
        if isinstance(item, ConstraintGroupNode) or item.operator is not Operator.LEVEL_AT_LEAST:
            return None
        slug = item.property_slug
        return sum(1 for record in records if slug not in record.ordinals)

    @staticmethod
    def _item_operator_code(item: Constraint | ConstraintGroupNode) -> str:
        if isinstance(item, ConstraintGroupNode):
            return item.operator
        return item.operator.value

    def _apply_group(
        self,
        materials: list[MaterialSnapshot],
        group: ConstraintGroupNode,
        dropped: dict[int, tuple[str, bool]] | None = None,
    ) -> tuple[list[FunnelStepOut], list[MaterialSnapshot]]:
        """Build the elimination funnel for one group's direct items — each
        item is either a constraint or a nested child group, combined by
        ``group.operator`` — and return the surviving materials.

        Each item's own pass/fail is delegated to ``apply_constraint_tree``
        (a single constraint is wrapped as a one-item AND group to reuse the
        same evaluator), so a child group's own nested structure is still
        fully honored even though the funnel reports it as one step.

        When ``group`` has no child groups this reduces to exactly the old
        ``apply_constraints`` algorithm: the AND branch narrows a running
        list preserving order, the OR branch unions into a dict and returns
        candidates sorted by id, and an item-less group returns every
        material with no funnel steps — all matching apply_constraints's
        behavior for a flat constraint list.

        ``dropped`` (D-240), when given, collects each removed record's id with
        the label of the step that removed it and whether it held no datum for
        that step: under AND, the first item it failed; under OR, the group as a
        whole, since it failed every alternative.
        """
        items: list[Constraint | ConstraintGroupNode] = [*group.constraints, *group.children]
        if not items:
            return [], list(materials)

        steps: list[FunnelStepOut] = []

        if group.operator == "OR":
            passing: dict[int, MaterialSnapshot] = {}
            for item in items:
                admitted = apply_constraint_tree(materials, self._item_node(item))
                for m in admitted:
                    passing[m.id] = m
                steps.append(
                    FunnelStepOut(
                        label=self._item_label(item),
                        operator=self._item_operator_code(item),
                        passed=len(admitted),
                        remaining=len(passing),
                        undetermined=self._undetermined(item, materials),
                        without_level=self._without_level(item, materials),
                    )
                )
            if dropped is not None:
                label = " ou ".join(self._item_label(item) for item in items)
                for m in materials:
                    if m.id not in passing:
                        dropped[m.id] = (label, all(self._item_lacks(item, m) for item in items))
            by_id = {m.id: m for m in materials}
            return steps, [by_id[i] for i in sorted(passing)]

        # AND
        remaining = list(materials)
        for item in items:
            node = self._item_node(item)
            standalone = len(apply_constraint_tree(materials, node))
            undetermined = self._undetermined(item, materials)
            before = remaining
            remaining = apply_constraint_tree(remaining, node)
            if dropped is not None:
                kept = {m.id for m in remaining}
                label = self._item_label(item)
                for m in before:
                    if m.id not in kept:
                        dropped[m.id] = (label, self._item_lacks(item, m))
            steps.append(
                FunnelStepOut(
                    label=self._item_label(item),
                    operator=self._item_operator_code(item),
                    passed=standalone,
                    remaining=len(remaining),
                    undetermined=undetermined,
                    without_level=self._without_level(item, materials),
                )
            )
        return steps, remaining

    @staticmethod
    def _item_lacks(item: Constraint | ConstraintGroupNode, record: RecordSnapshot) -> bool:
        """Whether a record failed ``item`` for want of a datum (D-240). A nested
        group mixes criteria, so it never claims to know."""
        return isinstance(item, Constraint) and lacks_datum(item, record)

    @staticmethod
    def _stage_display(stage: SelectionStageNode, position: int) -> str:
        """The stage's name in the funnel: the user's own label when they wrote
        one, otherwise what the stage is. Never a stored default — see the
        model's note on `label`."""
        if stage.label:
            return stage.label
        kind = _STAGE_KIND_LABELS.get(stage.kind, stage.kind)
        return f"Estágio {position + 1} ({kind})"

    def _apply_stages(
        self,
        materials: list[MaterialSnapshot],
        stages: list[SelectionStageNode],
        eliminated: list[EliminatedOut] | None = None,
    ) -> tuple[list[StageResultOut], list[FunnelStepOut], list[MaterialSnapshot]]:
        """Run the pipeline and build both reports: one entry per stage, and the
        flat funnel the interface and the exports already read.

        With exactly one stage the flat funnel is byte-identical to what
        `_apply_group` produced before P0-1 — no stage prefix, no extra line —
        which is what keeps every pre-P0-1 study, export and test reading the
        same. With more than one stage each line is prefixed by its stage, or a
        step from stage 1 and a step from stage 3 would be indistinguishable.

        ``eliminated`` (D-240), when given, receives one entry per record an
        enabled stage removed, labelled exactly as its funnel line.
        """
        # Before anything is compared: a chart stage's axes and line may be
        # expressions, and the domain compares numbers and never evaluates one.
        self._fill_derived(materials, stages)

        single = len(stages) == 1
        stage_outs: list[StageResultOut] = []
        flat: list[FunnelStepOut] = []
        remaining = list(materials)

        for position, stage in enumerate(stages):
            display = self._stage_display(stage, position)
            # Standalone over the whole catalogue, disabled stages included:
            # "what would this stage admit by itself" is the question that
            # switching it off asks. A tree stage with nothing ticked lands on
            # the whole catalogue here, which is what it admits.
            standalone = len(apply_stage(materials, stage))

            dropped: dict[int, tuple[str, bool]] = {}
            if stage.kind == "limit" and stage.root is not None:
                # A limit stage's inner funnel is one line per constraint or
                # nested sub-group — exactly `_apply_group`, unchanged.
                inner, narrowed = self._apply_group(remaining, stage.root, dropped)
            else:
                # A tree, process, material or chart stage is a single
                # question, so a single line. Nothing ticked narrows nothing, and
                # a line saying so is more honest than a silent absence. The
                # operator names *which* question: reporting `in_tree` for a
                # process stage would tell the reader of the funnel that the
                # selection filtered by material class when it filtered by
                # process.
                narrowed = apply_stage(remaining, stage)
                inner = [
                    FunnelStepOut(
                        label=display,
                        operator=_STAGE_FUNNEL_OPERATORS.get(stage.kind, stage.kind),
                        passed=standalone,
                        remaining=len(narrowed),
                    )
                ]

            if stage.enabled:
                if eliminated is not None:
                    kept = {m.id for m in narrowed}
                    for m in remaining:
                        if m.id in kept:
                            continue
                        label, missing = dropped.get(m.id, (display, False))
                        if not single and label != display:
                            label = f"{display} · {label}"
                        eliminated.append(
                            EliminatedOut(
                                record_id=m.id,
                                name=m.name,
                                class_name=m.class_name,
                                stage_position=position,
                                reason=label,
                                missing_data=missing,
                            )
                        )
                remaining = narrowed
                flat.extend(
                    inner
                    if single
                    else [
                        FunnelStepOut(
                            label=f"{display} · {step.label}" if step.label != display else display,
                            operator=step.operator,
                            passed=step.passed,
                            remaining=step.remaining,
                            undetermined=step.undetermined,
                            without_level=step.without_level,
                        )
                        for step in inner
                    ]
                )

            stage_outs.append(
                StageResultOut(
                    position=position,
                    kind=stage.kind,
                    label=stage.label,
                    enabled=stage.enabled,
                    passed=standalone,
                    remaining=len(remaining),
                    # A disabled stage still reports its inner steps: they
                    # describe what it *would* do, which is what the reader
                    # switched it off to find out. `enabled=False` above is
                    # what marks them hypothetical.
                    steps=inner if stage.kind == "limit" else [],
                )
            )

        return stage_outs, flat, remaining

    def trial_requirements(self, study_id: int, material_id: int) -> list[tuple[str, str]] | None:
        """How one material answers each requirement of a saved study (D-260).

        One entry per thing the study asks, in its order: ``(label, verdict)``
        with the verdict ``"passa"``, ``"falha"`` or ``"sem_dado"``. The
        judgement is the engine's own (``apply_stage`` / ``apply_constraint_tree``
        over this one record), so a trial cannot disagree with a run. Switched-off
        stages ask nothing. ``None`` when the study is not the reader's or the
        material is not one they can read.

        An AND of limits is one requirement per limit; an OR is a single
        requirement (any alternative satisfies it), and it is "sem dado" only when
        the record lacks a datum for every alternative — the D-240 rule.
        """
        study = self.repo.get_study(study_id, self.project_id)
        if study is None or study.universe != "material":
            return None
        self._load_catalogue("material")
        record = next((m for m in self._load() if m.id == material_id), None)
        if record is None:
            return None
        stages = [stage for stage in self._load_stages(study) if stage.enabled]
        self._fill_derived([record], stages)
        many = len(stages) > 1
        out: list[tuple[str, str]] = []

        def verdict(passes: bool, lacks: bool) -> str:
            return "passa" if passes else "sem_dado" if lacks else "falha"

        for position, stage in enumerate(stages):
            display = self._stage_display(stage, position)
            if stage.kind != "limit":
                if not self._stage_constrains(stage):
                    continue
                out.append((display, verdict(bool(apply_stage([record], stage)), False)))
                continue
            root = stage.root
            if root is None:
                continue
            items: list[Constraint | ConstraintGroupNode] = [*root.constraints, *root.children]
            if not items:
                continue
            prefix = f"{display} · " if many else ""
            if root.operator == "OR":
                label = " ou ".join(self._item_label(item) for item in items)
                passes = bool(apply_constraint_tree([record], root))
                lacks = all(self._item_lacks(item, record) for item in items)
                out.append((prefix + label, verdict(passes, lacks)))
                continue
            for item in items:
                passes = bool(apply_constraint_tree([record], self._item_node(item)))
                out.append(
                    (
                        prefix + self._item_label(item),
                        verdict(passes, self._item_lacks(item, record)),
                    )
                )
        return out

    def _load_stages(self, study: SelectionStudy) -> list[SelectionStageNode]:
        """Assemble the stage pipeline from a persisted study (P0-1).

        A pre-P0-1 study is exactly one enabled limit stage — the migration's
        backfill — so this returns a one-element list for it, and
        `_apply_stages` then reports the flat funnel unchanged.

        A study whose rows somehow describe no stage at all degrades to one
        limit stage over its whole constraint tree, rather than to an empty
        pipeline that would silently admit the entire catalogue.
        """
        stages = list(study.stages)
        if not stages:
            return [
                SelectionStageNode(
                    kind="limit", label=None, enabled=True, root=self._load_group_tree(study)
                )
            ]

        nodes: list[SelectionStageNode] = []
        for stage in stages:
            if stage.kind == "tree":
                nodes.append(
                    SelectionStageNode(
                        kind="tree",
                        label=stage.label,
                        enabled=stage.enabled,
                        tree=TreeSelection(
                            class_slugs=list(stage.class_slugs or []),
                            include_descendants=stage.include_descendants,
                        ),
                    )
                )
                continue
            if stage.kind == "list":
                nodes.append(
                    SelectionStageNode(
                        kind="list",
                        label=stage.label,
                        enabled=stage.enabled,
                        ids=IdSelection(record_ids=self._stored_material_ids(stage)),
                    )
                )
                continue
            if stage.kind == "material":
                nodes.append(
                    SelectionStageNode(
                        kind="material",
                        label=stage.label,
                        enabled=stage.enabled,
                        materials=TreeSelection(
                            class_slugs=list(stage.material_class_slugs or []),
                            include_descendants=stage.include_descendants,
                        ),
                    )
                )
                continue
            if stage.kind == "process":
                nodes.append(
                    SelectionStageNode(
                        kind="process",
                        label=stage.label,
                        enabled=stage.enabled,
                        processes=ProcessSelection(
                            process_slugs=list(stage.process_slugs or []),
                            process_class_slugs=list(stage.process_class_slugs or []),
                            include_descendants=stage.include_descendants,
                        ),
                    )
                )
                continue
            if stage.kind == "chart":
                nodes.append(
                    SelectionStageNode(
                        kind="chart",
                        label=stage.label,
                        enabled=stage.enabled,
                        chart=self._chart_selection(self._stage_row_to_chart_in(stage)),
                    )
                )
                continue
            nodes.append(
                SelectionStageNode(
                    kind="limit",
                    label=stage.label,
                    enabled=stage.enabled,
                    root=self._load_group_tree(study, stage_id=stage.id),
                )
            )
        return nodes

    def _load_group_tree(
        self, study: SelectionStudy, stage_id: int | None = None
    ) -> ConstraintGroupNode:
        """Assemble a ConstraintGroupNode tree from a persisted study's
        ConstraintGroup + SelectionConstraint rows (M6). Runs for every
        study, old and new: a pre-M6 study's migration backfill (and every
        study saved via the flat combinator/constraints path) is exactly one
        root group with no children, which _apply_group evaluates identically
        to the pre-M6 apply_constraints call.

        ``stage_id`` narrows to one limit stage's own tree (P0-1). Omitting it
        reads every group of the study, which is the whole tree only while the
        study has a single stage — every caller that predates P0-1 is in that
        case, and `_load_stages` passes the id for the rest.
        """
        groups: list[ConstraintGroup] = [
            g for g in study.constraint_groups if stage_id is None or g.stage_id == stage_id
        ]
        children_by_parent: dict[int | None, list[ConstraintGroup]] = {}
        for g in groups:
            children_by_parent.setdefault(g.parent_group_id, []).append(g)

        constraints_by_group: dict[int, list[SelectionConstraint]] = {}
        for c in study.constraints:
            constraints_by_group.setdefault(c.group_id, []).append(c)

        # Which catalogue these slugs name follows from the study's universe —
        # the study row carries it, so no caller has to pass it down.
        universe = study.universe

        def build(g: ConstraintGroup) -> ConstraintGroupNode:
            return ConstraintGroupNode(
                operator=g.operator,
                constraints=[
                    self._build_constraint(self._constraint_to_in(c), universe)
                    for c in constraints_by_group.get(g.id, [])
                ],
                children=[build(child) for child in children_by_parent.get(g.id, [])],
            )

        roots = children_by_parent.get(None, [])
        if not roots:
            if stage_id is not None:
                # A stage with no group of its own restricts nothing. Falling
                # back to the study's whole constraint list here — as the
                # study-wide branch below does — would pull in *other stages'*
                # constraints and silently narrow more than the stage says.
                return ConstraintGroupNode(operator="AND", constraints=[], children=[])
            # Should never happen — M6 guarantees exactly one root group per
            # study — but degrade to the flat legacy shape instead of crashing
            # on a study that somehow has none.
            return ConstraintGroupNode(
                operator=study.combinator,
                constraints=[
                    self._build_constraint(self._constraint_to_in(c), universe)
                    for c in study.constraints
                ],
                children=[],
            )
        return build(roots[0])

    def describe_pipeline(self, study: SelectionStudy) -> str:
        """Render a study's real selection logic as one compact, readable
        expression — for the export/laudo's "Problema" sheet (D-41).

        Two things it exists to avoid saying, both of which would be false:

        * ``study.combinator`` alone (the first root group's operator)
          misdescribes a nested study — e.g. ``E( restrição1, OU( restrição2,
          restrição3 ) )`` — and the funnel collapses a subgroup into one opaque
          "Subgrupo" row with nothing showing what is inside it. This is the one
          place in the document that spells the structure out.
        * With P0-1 a study can have several stages, and describing only the
          first one's tree would quietly drop the rest. A single-stage study —
          every study saved before P0-1 — still renders exactly as it did, with
          no stage wrapper at all.
        """
        # The catalogue the stage trees resolve their slugs against — the
        # study's own universe decides which one (P0-4).
        self._load_catalogue(study.universe)
        stages = self._load_stages(study)

        if len(stages) == 1 and stages[0].kind == "limit":
            return self._describe_limit(stages[0])

        return "; ".join(
            self._describe_stage(stage, position, study.universe)
            for position, stage in enumerate(stages)
        )

    def _describe_limit(self, stage: SelectionStageNode) -> str:
        root = stage.root
        if root is None or (not root.constraints and not root.children):
            return "Nenhum limite definido."
        return self._render_group_tree(root)

    def _describe_stage(
        self, stage: SelectionStageNode, position: int, universe: str = "material"
    ) -> str:
        name = self._stage_display(stage, position)
        state = "" if stage.enabled else " [desabilitado]"
        if stage.kind == "limit":
            return f"{name}{state}: {self._describe_limit(stage)}"

        if stage.kind == "process":
            return f"{name}{state}: {self._describe_processes(stage)}"

        if stage.kind == "chart":
            return f"{name}{state}: {self._describe_chart(stage)}"

        if stage.kind == "list":
            return f"{name}{state}: {self._describe_list(stage)}"

        if stage.kind == "material":
            selection = stage.materials or TreeSelection()
            if not selection.class_slugs:
                return f"{name}{state}: nenhuma classe de material selecionada"
            names = self.repo.class_names()
            picked = ", ".join(names.get(slug, slug) for slug in selection.class_slugs)
            scope = "com descendentes" if selection.include_descendants else "sem descendentes"
            return f"{name}{state}: serve algum material de {picked} ({scope})"

        selection = stage.tree or TreeSelection()
        if not selection.class_slugs:
            return f"{name}{state}: nenhuma classe selecionada"
        # Same reason as the validation above: a tree stage walks the study's own
        # universe, so a process study must be described with process folder
        # names — printing raw slugs there would be the visible symptom.
        names = (
            self.repo.process_class_names() if universe == "process" else self.repo.class_names()
        )
        picked = ", ".join(names.get(slug, slug) for slug in selection.class_slugs)
        scope = "com descendentes" if selection.include_descendants else "sem descendentes"
        label = "famílias de processo" if universe == "process" else "classes"
        return f"{name}{state}: {label} {picked} ({scope})"

    #: How many names a document lists before saying "e mais N" — a laudo with
    #: two hundred names in one sentence is not a sentence anyone reads.
    _LIST_NAMES_SHOWN = 12

    def _describe_list(self, stage: SelectionStageNode) -> str:
        """A list stage in words, for the report and the laudo (D-232).

        Names the materials, because a document that says "ids 3, 7" is
        unreadable to whoever was not in the session, and says how many the list
        holds so a name that no longer resolves is not a silent shrink.
        """
        record_ids = list((stage.ids or IdSelection()).record_ids)
        if not record_ids:
            return "nenhum material na lista"
        names = self.repo.material_names_by_id(record_ids)
        listed = [names[i] for i in record_ids if i in names]
        shown = ", ".join(listed[: self._LIST_NAMES_SHOWN])
        extra = len(listed) - self._LIST_NAMES_SHOWN
        if extra > 0:
            shown += f" e mais {extra}"
        noun = "material" if len(record_ids) == 1 else "materiais"
        return (
            f"lista de {len(record_ids)} {noun}: {shown}"
            if shown
            else (f"lista de {len(record_ids)} {noun}")
        )

    @classmethod
    def _describe_chart(cls, stage: SelectionStageNode) -> str:
        """A chart stage in words, for the report and the laudo (P1-2).

        Says the plane first and the bounds second, because the plane is what
        the other stage types have no equivalent of — and names the axes so that
        a reader who never sees the figure still knows what was compared.

        Bounds go out in data coordinates, the same numbers that were stored:
        rewriting them for display would put a second version of the box in the
        document, and the figure is drawn from the first one.
        """
        chart = stage.chart
        if chart is None:  # pragma: no cover - a chart stage always has a plane
            return "nenhum plano definido"
        parts = [f"no plano {chart.y.label or chart.y.key} × {chart.x.label or chart.x.key}"]
        for axis, name in ((chart.x, "X"), (chart.y, "Y")):
            bound = cls._describe_bounds(axis)
            if bound:
                parts.append(f"eixo {name} {bound}")
        if chart.index_key is not None and chart.index_level is not None:
            side = "≥" if chart.index_goal != "minimize" else "≤"
            parts.append(
                f"{chart.index_label or chart.index_key} {side} "
                f"{format_number(chart.index_level)}"
            )
        if len(parts) == 1:
            # No box and no line: the stage still selects, and saying so beats a
            # sentence that names a plane and then appears to ask for nothing.
            return f"{parts[0]} (apenas plotável)"
        return ", ".join(parts)

    @staticmethod
    def _describe_bounds(axis: ChartAxis) -> str:
        """One axis's half of the box, or "" when the reader bounded neither side."""
        low, high = axis.min_value, axis.max_value
        if low is not None and high is not None:
            return f"entre {format_number(low)} e {format_number(high)}"
        if low is not None:
            return f"≥ {format_number(low)}"
        if high is not None:
            return f"≤ {format_number(high)}"
        return ""

    def _describe_processes(self, stage: SelectionStageNode) -> str:
        """A process stage in words, for the report and the laudo (P0-2).

        Names the folders and the processes separately, because they are
        different namespaces, and says "algum" out loud: a reader who assumes
        every selected process must apply would misread the candidate list.
        """
        selection = stage.processes or ProcessSelection()
        parts: list[str] = []
        if selection.process_class_slugs:
            folder_names = self.repo.process_class_names()
            picked = ", ".join(
                folder_names.get(slug, slug) for slug in selection.process_class_slugs
            )
            scope = "com descendentes" if selection.include_descendants else "sem descendentes"
            parts.append(f"famílias de processo {picked} ({scope})")
        if selection.process_slugs:
            process_names = self.repo.process_names()
            picked = ", ".join(process_names.get(slug, slug) for slug in selection.process_slugs)
            parts.append(f"processos {picked}")
        if not parts:
            return "nenhum processo selecionado"
        return "algum de " + "; ".join(parts)

    @classmethod
    def _render_group_tree(cls, group: ConstraintGroupNode) -> str:
        connective = "E" if group.operator == "AND" else "OU"
        items = [c.label for c in group.constraints] + [
            cls._render_group_tree(child) for child in group.children
        ]
        return f"{connective}({', '.join(items)})"

    # --- filter -----------------------------------------------------------

    def _filter_pipeline(self, request: FilterRequest):
        """Run the constraints of ``request``; shared by ``filter`` and the funnel."""
        self._check_stage_conflict(request.constraints, request.root_group, request.stages)
        self._check_root_group_conflict(request.constraints, request.root_group)
        # A limit stage's constraints name attributes by slug, and which
        # catalogue holds them follows from the universe (P0-4).
        self._load_catalogue(request.universe)
        stages = self._request_stages(
            request.combinator,
            request.constraints,
            request.root_group,
            request.stages,
            request.universe,
        )
        snapshots = self._records(request.universe, stages)
        stage_outs, steps, candidate_snaps = self._apply_stages(snapshots, stages)
        return snapshots, stages, stage_outs, steps, candidate_snaps

    def funnel_preview(self, request: FilterRequest) -> FunnelPreviewOut:
        """The counts of the funnel, without the candidates (D-210).

        Same pipeline as ``filter`` — one source for "how many pass" — but the
        answer the live preview needs is a dozen integers, not every surviving
        record, so this one never builds the candidate list.
        """
        snapshots, stages, stage_outs, steps, candidate_snaps = self._filter_pipeline(request)
        return FunnelPreviewOut(
            universe=request.universe,
            initial_count=len(snapshots),
            combinator=self._pipeline_combinator(stages),
            final_count=len(candidate_snaps),
            funnel=steps,
            stages=stage_outs,
            computed_left_out=self._computed_left_out,
        )

    def filter(self, request: FilterRequest) -> FilterResultOut:
        snapshots, stages, stage_outs, steps, candidate_snaps = self._filter_pipeline(request)
        candidates = [
            CandidateOut(record_id=m.id, name=m.name, class_name=m.class_name)
            for m in candidate_snaps
        ]
        return FilterResultOut(
            universe=request.universe,
            initial_count=len(snapshots),
            combinator=self._pipeline_combinator(stages),
            final_count=len(candidate_snaps),
            steps=steps,
            candidates=candidates,
            stages=stage_outs,
            computed_left_out=self._computed_left_out,
        )

    # --- performance index ------------------------------------------------

    def _validate_expression(self, expression: str) -> tuple[set[str], dict[str, str], str]:
        """Return (used variable names, var->slug map, dimension); raise on error."""
        var_to_slug = {safe_variable(slug): slug for slug in self._props}
        # Ordinal properties are recognised only to be refused by name (D-126):
        # a level has no magnitude, so it cannot enter arithmetic.
        ordinal_vars = {
            safe_variable(slug): slug
            for slug in self._ordinal_catalogue()
            if slug not in self._props
        }
        try:
            used = validate_names(expression, set(var_to_slug) | set(ordinal_vars))
            ordinal_used = sorted(ordinal_vars[var] for var in used if var in ordinal_vars)
            if ordinal_used:
                raise ValidationError(
                    "Propriedade ordinal não entra em expressão de índice, porque um nível "
                    f"não tem magnitude: {', '.join(ordinal_used)}."
                )
            # A discrete attribute has no magnitude and no unit (its
            # `canonical_unit` is NULL by database constraint), so it cannot take
            # part in an expression at all — and refusing it here, by name, beats
            # the dimension error the NULL unit would produce two lines below.
            discrete = sorted(
                self._props[var_to_slug[var]].name
                for var in used
                if getattr(self._props[var_to_slug[var]], "kind", None)
                is ProcessAttributeKind.DISCRETO
            )
            if discrete:
                raise ValidationError(
                    "Atributo discreto não entra em expressão de índice, porque não tem "
                    f"magnitude: {', '.join(discrete)}."
                )
            canonical_units = {var: self._props[var_to_slug[var]].canonical_unit for var in used}
            dimension = result_dimension(expression, canonical_units)
        except ExpressionError as exc:
            raise ValidationError(str(exc)) from exc
        return used, var_to_slug, dimension

    def _index_result(
        self, expression: str, goal: str, name: str | None, snapshots: list[MaterialSnapshot]
    ) -> IndexResultOut:
        used, var_to_slug, dimension = self._validate_expression(expression)
        # The reason a reader sees names the property, not the grammar (D-191).
        names = {var: self._props[slug].name for var, slug in var_to_slug.items()}
        values: list[IndexValueOut] = []
        defined = 0
        for m in snapshots:
            variables = {safe_variable(slug): val for slug, val in m.values.items()}
            evaluation = evaluate_index(expression, used, variables, names)
            values.append(
                IndexValueOut(
                    record_id=m.id,
                    name=m.name,
                    class_name=m.class_name,
                    value=evaluation.value,
                    undefined_reason=evaluation.undefined_reason,
                )
            )
            if evaluation.is_defined:
                defined += 1
        # Sort: defined first, by goal; undefined last.
        reverse = goal == "maximize"
        values.sort(key=lambda v: (v.value is None, -(v.value or 0) if reverse else (v.value or 0)))
        return IndexResultOut(
            name=name,
            expression=expression,
            goal=goal,
            dimension=dimension,
            variables=sorted(used),
            property_slugs=sorted(var_to_slug[var] for var in used if var in var_to_slug),
            values=values,
            defined_count=defined,
            undefined_count=len(snapshots) - defined,
        )

    def evaluate_index(self, request: IndexRequest) -> IndexResultOut:
        self._load_catalogue("material")
        snapshots = self._records("material", [])
        return self._index_result(request.expression, request.goal, None, snapshots)

    # --- ranking ----------------------------------------------------------

    def _build_criteria(self, ranking: RankingIn, index: IndexIn | None) -> list[Criterion]:
        criteria: list[Criterion] = []
        for c in ranking.criteria:
            if c.key == INDEX_KEY:
                if index is None:
                    raise ValidationError("O critério de índice precisa de um índice. Escolha um.")
                direction = Direction.MAX if index.goal == "maximize" else Direction.MIN
                label = c.label or index.name or "Índice de desempenho"
            else:
                prop = self._props.get(c.key)
                if prop is None:
                    self._refuse_ordinal_magnitude(c.key, "não serve como critério de ranqueamento")
                    raise NotFoundError(self._not_found(c.key))
                if getattr(prop, "kind", None) is ProcessAttributeKind.DISCRETO:
                    raise ValidationError(
                        f"'{prop.name}' é um atributo discreto e não tem ordem. Um rótulo não "
                        "é melhor que outro, então ele não entra no ranking."
                    )
                direction = self._direction_for(c, prop.better_direction)
                label = c.label or prop.name
            criteria.append(Criterion(key=c.key, label=label, direction=direction, weight=c.weight))
        return criteria

    def _not_found(self, slug: str | None) -> str:
        """The 404 message for a slug the catalogue in force does not hold.

        \"Atributo não encontrado\" in a process study, \"Propriedade não
        encontrada\" in a material one: the noun has to name the thing the user
        was actually looking for, and Portuguese makes the participle agree with
        it — which is why this returns the whole phrase instead of just the noun.
        """
        if self._universe == "process":
            return f"Atributo não encontrado: {slug}"
        return f"Propriedade não encontrada: {slug}"

    @staticmethod
    def _direction_for(criterion: CriterionIn, better: BetterDirection) -> Direction:
        if criterion.direction:
            return Direction(criterion.direction)
        if better == BetterDirection.LOWER:
            return Direction.MIN
        return Direction.MAX  # HIGHER and NEUTRAL default to maximize

    def _rank(
        self, snapshots: list[MaterialSnapshot], ranking: RankingIn, index: IndexIn | None
    ) -> RankingResultOut:
        criteria = self._build_criteria(ranking, index)

        index_values: dict[int, float | None] = {}
        if any(c.key == INDEX_KEY for c in criteria) and index is not None:
            ires = self._index_result(index.expression, index.goal, index.name, snapshots)
            index_values = {v.record_id: v.value for v in ires.values}

        material_values = []
        for m in snapshots:
            vals: dict[str, float | None] = {}
            for c in criteria:
                vals[c.key] = index_values.get(m.id) if c.key == INDEX_KEY else m.values.get(c.key)
            material_values.append((m.id, m.name, vals))

        if ranking.method == "topsis":
            result = rank_topsis(material_values, criteria, ranking.run_sensitivity)
        elif ranking.method == "promethee":
            # PROMETHEE compares materials pairwise, so it genuinely cannot
            # score fewer than two complete candidates — a nested M6
            # constraint tree can easily narrow a run to 0-1 candidates, and
            # unlike weighted_sum/TOPSIS (which handle that case gracefully),
            # rank_promethee raises. Letting that ValidationError propagate
            # here would turn it into an HTTP error that discards the whole
            # run response (funnel, candidates, everything) instead of the
            # normal empty/near-empty ranking the frontend already has an
            # empty-state for. Only the specific "too few candidates" error
            # is degraded this way — any other ValidationError from this call
            # (e.g. a zero total weight) still propagates as a real error.
            try:
                result = rank_promethee(material_values, criteria, ranking.run_sensitivity)
            except ValidationError as exc:
                if str(exc) != PROMETHEE_TOO_FEW_CANDIDATES:
                    raise
                result = degrade_promethee_for_few_candidates(material_values, criteria)
        else:
            result = rank(
                material_values,
                criteria,
                Normalization(ranking.normalization),
                ranking.run_sensitivity,
            )
        return RankingResultOut(
            normalization=result.normalization,
            method=ranking.method,
            criteria=result.criteria,
            ranked=[
                RankedMaterialOut(
                    record_id=r.record_id,
                    name=r.name,
                    score=r.score,
                    rank=r.rank,
                    contributions=[
                        ContributionOut(
                            key=c.key,
                            label=c.label,
                            raw=c.raw,
                            normalized=c.normalized,
                            weight=c.weight,
                            contribution=c.contribution,
                        )
                        for c in r.contributions
                    ],
                )
                for r in result.ranked
            ],
            excluded=[
                ExcludedMaterialOut(
                    record_id=e.record_id,
                    name=e.name,
                    missing_keys=e.missing_keys,
                    missing_labels=e.missing_labels,
                )
                for e in result.excluded
            ],
            sensitivity=[
                SensitivityScenarioOut(
                    description=s.description,
                    weights=s.weights,
                    top_record_id=s.top_record_id,
                    top_record_name=s.top_record_name,
                    changed=s.changed,
                )
                for s in result.sensitivity
            ],
        )

    # --- run (full pipeline) ---------------------------------------------

    def run(self, request: RunRequest) -> RunResultOut:
        self._check_stage_conflict(request.constraints, request.root_group, request.stages)
        self._check_root_group_conflict(request.constraints, request.root_group)
        self._load_catalogue(request.universe)
        self._check_unique_criteria(request.ranking.criteria if request.ranking else [])
        stages = self._request_stages(
            request.combinator,
            request.constraints,
            request.root_group,
            request.stages,
            request.universe,
        )
        return self._run_with_stages(
            stages, request.index, request.ranking, universe=request.universe
        )

    def _run_with_root_node(
        self, root_node: ConstraintGroupNode, index: IndexIn | None, ranking: RankingIn | None
    ) -> RunResultOut:
        """One constraint tree, run as a one-stage pipeline.

        The single-stage path through `_run_with_stages`, which reports the flat
        funnel exactly as it did before P0-1 — this is what keeps the flat and
        `root_group` payloads, and every study saved through them, unchanged.
        """
        return self._run_with_stages(
            [SelectionStageNode(kind="limit", label=None, enabled=True, root=root_node)],
            index,
            ranking,
        )

    def _run_with_stages(
        self,
        stages: list[SelectionStageNode],
        index: IndexIn | None,
        ranking: RankingIn | None,
        universe: str = "material",
    ) -> RunResultOut:
        snapshots = self._records(universe, stages)
        eliminated: list[EliminatedOut] = []
        stage_outs, steps, candidate_snaps = self._apply_stages(snapshots, stages, eliminated)

        index_out = None
        index_value_by_id: dict[int, float | None] = {}
        if index is not None:
            index_out = self._index_result(
                index.expression, index.goal, index.name, candidate_snaps
            )
            index_value_by_id = {v.record_id: v.value for v in index_out.values}

        ranking_out = None
        rank_by_id: dict[int, int] = {}
        score_by_id: dict[int, float] = {}
        if ranking is not None and ranking.criteria:
            ranking_out = self._rank(candidate_snaps, ranking, index)
            for r in ranking_out.ranked:
                rank_by_id[r.record_id] = r.rank
                score_by_id[r.record_id] = r.score

        candidates = [
            CandidateOut(
                record_id=m.id,
                name=m.name,
                class_name=m.class_name,
                index_value=index_value_by_id.get(m.id),
                rank=rank_by_id.get(m.id),
                score=score_by_id.get(m.id),
            )
            for m in candidate_snaps
        ]
        # Order candidates by rank, else by index value (goal-aware), else name.
        if rank_by_id:
            candidates.sort(key=lambda c: (c.rank is None, c.rank or 0, c.name))
        elif index_out is not None:
            reverse = index.goal == "maximize"  # type: ignore[union-attr]
            candidates.sort(
                key=lambda c: (
                    c.index_value is None,
                    -(c.index_value or 0) if reverse else (c.index_value or 0),
                )
            )
        else:
            candidates.sort(key=lambda c: c.name)

        return RunResultOut(
            universe=universe,
            initial_count=len(snapshots),
            combinator=self._pipeline_combinator(stages),
            final_count=len(candidate_snaps),
            funnel=steps,
            candidates=candidates,
            stages=stage_outs,
            index=index_out,
            ranking=ranking_out,
            winner=self._winner(candidates, ranking_out, index_out),
            eliminated=eliminated,
            includes_demo=self._includes_demo(universe, [c.record_id for c in candidates]),
            computed_left_out=self._computed_left_out,
        )

    def _includes_demo(self, universe: str, record_ids: list[int]) -> bool:
        """D-265: the candidates, or the sources their values cite, are demonstration data."""
        if universe == "process":
            return includes_demo(self.demo_flags.process_flags(record_ids))
        return includes_demo(
            self.demo_flags.material_flags(record_ids),
            self.demo_flags.source_flags(record_ids),
        )

    @staticmethod
    def _winner(candidates: list[CandidateOut], ranking_out, index_out) -> WinnerOut:
        """Name the winner from the numbers the run produced (D-85)."""
        picked = pick_winner(
            candidate_count=len(candidates),
            ranked=[
                {
                    "record_id": r.record_id,
                    "name": r.name,
                    "score": r.score,
                    "rank": r.rank,
                    "contributions": r.contributions,
                }
                for r in (ranking_out.ranked if ranking_out is not None else [])
            ],
            method=ranking_out.method if ranking_out is not None else None,
            index_goal=index_out.goal if index_out is not None else None,
            index_values=[(c.record_id, c.index_value) for c in candidates],
            names={c.record_id: c.name for c in candidates},
        )
        return WinnerOut(
            kind=picked.kind,
            names=picked.names,
            reason=picked.reason,
            score=picked.score,
            method=picked.method,
            contributions=picked.contributions,
            index_value=picked.index_value,
            value=picked.value,
            maximize=picked.maximize,
        )

    # --- weight budget and top-N preview (D-87) ---------------------------

    def _check_unique_criteria(self, criteria: list[CriterionIn]) -> None:
        """Refuse a ranking that names the same criterion twice.

        Two rows for one property double its weight behind the reader's back,
        and the contributions table then shows two lines that are the same
        column. Checked where a ranking *enters* (``run``, ``create_study``) and
        deliberately not in ``run_study`` or the exporters: a study saved before
        this rule has to keep opening and re-running.
        """
        seen: set[str] = set()
        for criterion in criteria:
            if criterion.key in seen:
                if criterion.key == INDEX_KEY:
                    name = "índice de desempenho"
                else:
                    prop = self._props.get(criterion.key)
                    name = prop.name if prop is not None else criterion.key
                raise ValidationError(
                    f"Critério repetido: {name}. Cada critério entra uma vez no ranking. "
                    "Some os pesos numa linha só."
                )
            seen.add(criterion.key)

    def _rankable_keys(self) -> set[str]:
        """What may be a criterion in the catalogue in force: every material
        property, every process attribute except the discrete ones (D-59)."""
        return {
            slug
            for slug, prop in self._props.items()
            if getattr(prop, "kind", None) is not ProcessAttributeKind.DISCRETO
        }

    @staticmethod
    def _stage_constrains(stage: SelectionStageNode) -> bool:
        """Whether an enabled stage narrows anything — a limit stage with no
        constraint in its tree admits everyone and does not count."""
        if not stage.enabled:
            return False
        if stage.kind != "limit":
            return True

        def has_items(group: ConstraintGroupNode | None) -> bool:
            if group is None:
                return False
            return bool(group.constraints) or any(has_items(c) for c in group.children)

        return has_items(stage.root)

    def weights_preview(self, request: WeightsPreviewRequest) -> WeightsPreviewOut:
        """The weight budget of the criteria as typed, and the top-N they rank.

        The budget is computed first and never fails because of the selection:
        whatever goes wrong in the pipeline (a constraint half-typed, an
        expression that does not parse) becomes ``unavailable_reason`` with the
        backend's own message, and the budget still reaches the screen.

        The ranking runs over the rows that are already sound, with sensitivity
        off (this answers on every pause in the typing), and with the weights
        renormalized when they do not close — exactly what ``/run`` would do.
        """
        self._load_catalogue(request.universe)
        budget = weight_budget(
            [WeightEntry(key=c.key, weight=c.weight) for c in request.criteria],
            self._rankable_keys(),
            index_available=request.index is not None,
        )
        out = WeightsPreviewOut(
            budget=WeightBudgetOut.model_validate(asdict(budget)),
            method=request.method,
            renormalized=budget.status not in ("empty", "complete"),
        )

        sound = [
            CriterionIn(key=c.key, label=c.label, direction=c.direction, weight=c.weight)
            for c, row in zip(request.criteria, budget.rows, strict=True)
            if row.issue is None and c.weight is not None and c.weight > 0
        ]
        if not sound:
            out.unavailable_reason = "no_criteria"
            out.unavailable_message = (
                "Escolha um critério e dê um peso a ele para ver a prévia da classificação."
            )
            return out

        try:
            stages = self._request_stages("AND", [], None, request.stages or None, request.universe)
            snapshots = self._records(request.universe, stages)
            _, _, candidates = self._apply_stages(snapshots, stages)
            out.initial_count = len(snapshots)
            out.candidate_count = len(candidates)
            out.constraints_applied = any(self._stage_constrains(s) for s in stages)
            if not candidates:
                out.unavailable_reason = "no_candidates"
                out.unavailable_message = (
                    "Nenhum registro passa pelos limites atuais: não há o que ordenar."
                )
                return out
            ranking = self._rank(
                candidates,
                RankingIn(
                    normalization=request.normalization,
                    method=request.method,
                    criteria=sound,
                    run_sensitivity=False,
                ),
                request.index,
            )
        except (DomainError, UnitError) as exc:
            out.unavailable_reason = "pipeline_error"
            out.unavailable_message = str(exc)
            return out

        out.ranked_count = len(ranking.ranked)
        if not ranking.ranked:
            out.unavailable_reason = "all_excluded"
            out.unavailable_message = (
                "Nenhum candidato tem valor em todos os critérios escolhidos: "
                "não há o que ordenar."
            )
            return out
        class_by_id = {c.id: c.class_name for c in candidates}
        out.top = [
            PreviewCandidateOut(
                rank=r.rank,
                record_id=r.record_id,
                name=r.name,
                class_name=class_by_id.get(r.record_id),
                score=r.score,
            )
            for r in ranking.ranked[: request.top_n]
        ]
        return out

    @staticmethod
    def _pipeline_combinator(stages: list[SelectionStageNode]) -> str:
        """What `RunResultOut.combinator` reports — see the field's own note.

        One limit stage: its root group's own operator, exactly as before P0-1.
        Anything else: "AND", because that is how stages combine, and reporting
        a stage's internal "OR" would describe the pipeline as something it is
        not.
        """
        if len(stages) == 1 and stages[0].kind == "limit" and stages[0].root is not None:
            return stages[0].root.operator
        return "AND"

    # --- performance-index catalogue -------------------------------------

    def list_indices(self) -> list[PerformanceIndexOut]:
        self._load()  # populate props for dimension computation
        return [self._index_to_out(i) for i in self.repo.list_indices()]

    def _index_to_out(self, index: PerformanceIndex) -> PerformanceIndexOut:
        try:
            _, _, dimension = self._validate_expression(index.expression)
        except ValidationError:
            dimension = None  # a seeded index referencing a since-deleted property
        return PerformanceIndexOut(
            id=index.id,
            name=index.name,
            slug=index.slug,
            expression=index.expression,
            goal=index.goal,
            description=index.description,
            assumptions=index.assumptions,
            dimension=dimension,
            is_demo=index.is_demo,
        )

    def create_index(self, payload) -> PerformanceIndexOut:
        self._load()
        self._validate_expression(payload.expression)  # reject unsafe/unknown up front
        slug = slugify(payload.name)
        if not slug or self.repo.index_slug_exists(slug):
            raise ValidationError("Nome de índice inválido ou já usado. Escolha outro nome.")
        index = PerformanceIndex(
            name=payload.name.strip(),
            slug=slug,
            expression=payload.expression,
            goal=payload.goal,
            description=payload.description,
            assumptions=payload.assumptions,
            is_demo=False,
        )
        self.repo.add(index)
        self.repo.flush()
        record_change(
            self.audit_repo,
            self.user,
            entity_type=AuditEntityType.PERFORMANCE_INDEX,
            entity_id=index.id,
            entity_label=index.name,
            action=AuditAction.CRIADO,
        )
        self.repo.commit()
        return self._index_to_out(index)

    # --- ready-made studies (D-210) ----------------------------------------

    def list_templates(self) -> list[StudyTemplateOut]:
        """The classic formulations, checked against the live catalogue.

        Only the property catalogue is read — never the materials — because a
        template carries no data: what has to be true is that every property
        its index names exists, and that the expression parses with a dimension.
        """
        self._props = {p.slug: p for p in self.repo.list_properties()}
        self._universe = "material"
        indices = {i.slug: i for i in self.repo.list_indices()}
        return [self._template_to_out(t, indices) for t in STUDY_TEMPLATES]

    def _template_to_out(self, template: StudyTemplate, indices: dict) -> StudyTemplateOut:
        missing = [slug for slug in template.required_properties if slug not in self._props]
        catalogue_index = indices.get(template.index_slug) if template.index_slug else None
        index = IndexIn(
            name=catalogue_index.name if catalogue_index else template.index_name,
            expression=(
                catalogue_index.expression if catalogue_index else template.index_expression
            ),
            goal=catalogue_index.goal if catalogue_index else template.index_goal,  # type: ignore[arg-type]
        )
        available = not missing
        if available:
            try:
                self._validate_expression(index.expression)
            except ValidationError:
                available = False
        return StudyTemplateOut(
            slug=template.slug,
            name=template.name,
            summary=template.summary,
            function_text=template.function_text,
            objective_text=template.objective_text,
            design_constraint=template.design_constraint,
            free_variables=list(template.free_variables),
            universe="material",
            stages=[
                StageIn(
                    kind="limit",
                    root_group=ConstraintGroupIn(
                        operator="AND",
                        constraints=[
                            ConstraintIn(operator="exists", property_slug=slug)
                            for slug in template.required_properties
                        ],
                    ),
                )
            ],
            index=index,
            index_slug=catalogue_index.slug if catalogue_index else None,
            criteria=[CriterionIn(key=INDEX_CRITERION_KEY, weight=1)],
            reference=template.reference,
            available=available,
            missing_properties=missing,
        )

    # --- comparing two runs (D-210) -------------------------------------------

    @staticmethod
    def run_diff(request: RunDiffRequest) -> RunDiffOut:
        """Rank by rank, what changed between two runs. Pure; no catalogue read."""
        return SelectionService._diff_out(
            diff_runs(
                [RunEntry(e.record_id, e.name, e.rank) for e in request.before],
                [RunEntry(e.record_id, e.name, e.rank) for e in request.after],
            )
        )

    @staticmethod
    def _diff_out(diff) -> RunDiffOut:
        return RunDiffOut(
            rows=[
                RunDiffRowOut(
                    record_id=r.record_id,
                    name=r.name,
                    rank_before=r.rank_before,
                    rank_after=r.rank_after,
                    change=r.change,
                    positions=r.positions,
                )
                for r in diff.rows
            ],
            entered=diff.entered,
            left=diff.left,
            moved=diff.moved,
            unchanged=diff.unchanged,
            winners_before=diff.winners_before,
            winners_after=diff.winners_after,
            winner_changed=diff.winner_changed,
        )

    # --- saved studies ----------------------------------------------------

    def list_studies(self) -> list[StudySummaryOut]:
        return [
            StudySummaryOut(
                id=s.id,
                name=s.name,
                description=s.description,
                created_at=s.created_at,
                constraint_count=len(s.constraints),
                stage_count=len(s.stages),
                criterion_count=len(s.criteria),
                universe=s.universe,
                has_notes=bool(s.notes) or any(st.notes for st in s.stages),
                notes=s.notes,
            )
            for s in self.repo.list_studies(self.project_id)
        ]

    def get_study(self, study_id: int) -> StudyOut:
        study = self.repo.get_study(study_id, self.project_id)
        if study is None:
            raise NotFoundError("Estudo não encontrado. Ele pode ter sido apagado.")
        return self._study_to_out(study)

    def create_study(self, payload: StudyIn) -> StudyOut:
        self._check_stage_conflict(payload.constraints, payload.root_group, payload.stages)
        self._check_root_group_conflict(payload.constraints, payload.root_group)
        if self.repo.study_name_exists(payload.name, self.project_id):
            raise ConflictError(
                f"Já existe um estudo chamado “{payload.name}”. Escolha outro nome."
            )
        self._check_unique_criteria(payload.criteria)
        # Refused at save time, not only at run time: a study that cannot be run
        # is not a study worth storing, and finding out later is worse.
        self._check_ranking_inputs(
            payload.universe,
            payload.index,
            RankingIn(criteria=payload.criteria) if payload.criteria else None,
        )
        # A study's own `combinator` column always mirrors its root
        # ConstraintGroup's operator (Task 6's invariant) — when the caller
        # supplies a real tree via root_group, that is the root's operator,
        # not the (possibly stale, since unused) flat `payload.combinator`.
        combinator = (
            payload.root_group.operator if payload.root_group is not None else payload.combinator
        )
        if payload.stages is not None:
            # With an explicit pipeline the study's own `combinator` column
            # mirrors the first limit stage's root operator — the field a
            # pre-P0-1 reader will use, kept as close to true as one value can
            # be. `stages` is the structure.
            first_limit = next((s for s in payload.stages if s.kind == "limit"), None)
            if first_limit is not None:
                combinator = (
                    first_limit.root_group.operator
                    if first_limit.root_group is not None
                    else first_limit.combinator
                )
        study = SelectionStudy(
            name=payload.name.strip(),
            project_id=self.project_id,
            description=payload.description,
            function_text=payload.function_text,
            objective_text=payload.objective_text,
            free_variables=payload.free_variables,
            combinator=combinator,
            index_name=payload.index.name if payload.index else None,
            index_expression=payload.index.expression if payload.index else None,
            index_goal=payload.index.goal if payload.index else None,
            normalization=payload.normalization,
            method=payload.method,
            universe=payload.universe,
            notes=payload.notes,
        )
        self.repo.add(study)
        self.repo.flush()  # assigns study.id, needed by the root group below

        if payload.stages is not None:
            # P0-1: an explicit pipeline. Validated first — one bad stage must
            # not leave half a pipeline behind — then persisted in order.
            for stage_in in payload.stages:
                self._check_stage_universe(stage_in, payload.universe)
                self._check_stage_shape(stage_in, payload.universe)
            for position, stage_in in enumerate(payload.stages):
                self._persist_stage(study, stage_in, position)
            self._persist_criteria(study, payload)
            return self._finish_study_creation(study)

        # P0-1: every study owns at least one stage, and every ConstraintGroup
        # belongs to one. A study saved through the flat/root_group payload is
        # a single enabled limit stage — the same shape the migration's
        # backfill gives every pre-P0-1 study.
        stage = SelectionStage(
            study_id=study.id,
            position=0,
            kind="limit",
            label=None,
            enabled=True,
            class_slugs=[],
            include_descendants=True,
        )
        self.repo.add(stage)
        self.repo.flush()  # assigns stage.id, needed by every group below

        if payload.root_group is not None:
            # M6: an explicit nested tree — persist it for real, root first
            # then children depth-first, each SelectionConstraint pointing at
            # its own owning group.
            self._persist_group_tree(
                study, payload.root_group, parent_group_id=None, position=0, stage_id=stage.id
            )
        else:
            # M6: every study gets exactly one root ConstraintGroup, mirroring
            # the study's own combinator — this keeps a flat-payload study
            # consistent with the shape the migration's backfill gives every
            # pre-existing one: a flat list of constraints combined by a
            # single AND/OR root.
            root_group = ConstraintGroup(
                study_id=study.id,
                parent_group_id=None,
                stage_id=stage.id,
                operator=payload.combinator,
                position=0,
            )
            self.repo.add(root_group)
            self.repo.flush()  # assigns root_group.id, needed by each constraint

            for position, c in enumerate(payload.constraints):
                study.constraints.append(
                    SelectionConstraint(
                        group_id=root_group.id,
                        position=position,
                        operator=c.operator,
                        property_slug=c.property_slug,
                        value=c.value,
                        value_min=c.value_min,
                        value_max=c.value_max,
                        unit=c.unit,
                        class_slugs=c.class_slugs,
                        text=c.text,
                        label=c.label,
                    )
                )
        self._persist_criteria(study, payload)
        return self._finish_study_creation(study)

    def export_study(self, study_id: int) -> dict:
        """A saved study of this project as the study file's dict (D-122).

        Goes through ``get_study``, so a study of another project is the same
        404 it has always been — there is no second path to someone else's.
        """
        return build_study_file(self.get_study(study_id))

    def import_study(self, body: bytes) -> StudyOut:
        """Create a study of this project from an uploaded study file (D-122).

        The file is untrusted: ``parse_study_file`` bounds and validates it, then
        ``create_study`` checks it against this user's catalogue as if they had
        typed it. A name already taken in the project is not an error — a class
        re-imports the same file — it gets an "(importado)" suffix, so nothing
        is overwritten.
        """
        payload = parse_study_file(body)
        # Saving a study does not resolve the slugs it names (that happens when
        # it runs), so a file naming a property this catalogue does not have
        # would be stored and only fail later. Running it once, in memory,
        # before anything is written is what makes "imports" mean "re-runs".
        self.run(
            RunRequest(
                universe=payload.universe,
                stages=payload.stages,
                combinator=payload.combinator,
                constraints=payload.constraints,
                root_group=payload.root_group,
                index=payload.index,
                ranking=(
                    RankingIn(
                        normalization=payload.normalization,
                        method=payload.method,
                        criteria=payload.criteria,
                        run_sensitivity=False,
                    )
                    if payload.criteria
                    else None
                ),
            )
        )
        name = self._free_study_name(payload.name.strip())
        return self.create_study(payload.model_copy(update={"name": name}))

    def _free_study_name(self, name: str) -> str:
        if not self.repo.study_name_exists(name, self.project_id):
            return name
        for attempt in range(1, 100):
            suffix = " (importado)" if attempt == 1 else f" (importado {attempt})"
            candidate = f"{name[: 200 - len(suffix)]}{suffix}"
            if not self.repo.study_name_exists(candidate, self.project_id):
                return candidate
        raise ConflictError(f"Já existem muitos estudos chamados “{name}”. Escolha outro nome.")

    def _persist_stage(self, study: SelectionStudy, stage_in: StageIn, position: int) -> None:
        """One stage row, plus its own constraint tree when it is a limit stage."""
        chart = stage_in.chart
        stage = SelectionStage(
            study_id=study.id,
            position=position,
            kind=stage_in.kind,
            label=stage_in.label,
            enabled=stage_in.enabled,
            class_slugs=list(stage_in.class_slugs),
            process_slugs=list(stage_in.process_slugs),
            process_class_slugs=list(stage_in.process_class_slugs),
            material_class_slugs=(
                [] if stage_in.kind == "list" else list(stage_in.material_class_slugs)
            ),
            # D-233: the list stage's ids have their own column (D-232 kept them
            # as integers in `material_class_slugs`, which holds folder slugs).
            material_ids=(
                self._distinct_ids(stage_in.material_ids) if stage_in.kind == "list" else []
            ),
            include_descendants=stage_in.include_descendants,
            notes=stage_in.notes,
            # NULL when there is no chart, and NULL for each bound the reader did
            # not draw — the columns are nullable precisely so an absent limit
            # and a limit of zero stay different things.
            chart_x_slug=chart.x.property_slug if chart else None,
            chart_x_expression=chart.x.expression if chart else None,
            chart_y_slug=chart.y.property_slug if chart else None,
            chart_y_expression=chart.y.expression if chart else None,
            chart_x_min=chart.x.min_value if chart else None,
            chart_x_max=chart.x.max_value if chart else None,
            chart_y_min=chart.y.min_value if chart else None,
            chart_y_max=chart.y.max_value if chart else None,
            chart_index_expression=chart.index_expression if chart else None,
            chart_index_goal=chart.index_goal if chart else None,
            chart_index_level=chart.index_level if chart else None,
        )
        self.repo.add(stage)
        self.repo.flush()  # assigns stage.id, needed by the groups below
        if stage_in.kind != "limit":
            return

        root_in = stage_in.root_group or ConstraintGroupIn(
            operator=stage_in.combinator, constraints=list(stage_in.constraints), groups=[]
        )
        self._persist_group_tree(
            study, root_in, parent_group_id=None, position=0, stage_id=stage.id
        )

    def _persist_criteria(self, study: SelectionStudy, payload: StudyIn) -> None:
        for position, cr in enumerate(payload.criteria):
            study.criteria.append(
                RankingCriterion(
                    position=position,
                    key=cr.key,
                    # Stored exactly as given, including "not given". See the
                    # model: a default here would shadow the property or index
                    # it was supposed to stand in for.
                    label=cr.label,
                    direction=cr.direction,
                    weight=cr.weight,
                )
            )

    def _finish_study_creation(self, study: SelectionStudy) -> StudyOut:
        self.repo.flush()
        record_change(
            self.audit_repo,
            self.user,
            entity_type=AuditEntityType.SELECTION_STUDY,
            entity_id=study.id,
            entity_label=study.name,
            action=AuditAction.CRIADO,
            project_id=self.project_id,
        )
        self.repo.commit()
        return self._study_to_out(study)

    def patch_study_notes(self, study_id: int, payload: StudyNotesPatch) -> StudyOut:
        """FL-c (D-240): change only the study's own note, audited like any edit."""
        study = self.repo.get_study(study_id, self.project_id)
        if study is None:
            raise NotFoundError("Estudo não encontrado. Ele pode ter sido apagado.")
        if study.notes != payload.notes:
            record_change(
                self.audit_repo,
                self.user,
                entity_type=AuditEntityType.SELECTION_STUDY,
                entity_id=study.id,
                entity_label=study.name,
                action=AuditAction.ATUALIZADO,
                changes={"notes": {"before": study.notes, "after": payload.notes}},
                project_id=self.project_id,
            )
            study.notes = payload.notes
            self.repo.commit()
        return self._study_to_out(study)

    def delete_study(self, study_id: int) -> None:
        study = self.repo.get_study(study_id, self.project_id)
        if study is None:
            raise NotFoundError("Estudo não encontrado. Ele pode ter sido apagado.")
        record_change(
            self.audit_repo,
            self.user,
            entity_type=AuditEntityType.SELECTION_STUDY,
            entity_id=study.id,
            entity_label=study.name,
            action=AuditAction.EXCLUIDO,
            project_id=self.project_id,
        )
        self.repo.delete(study)
        self.repo.commit()

    def run_study(self, study_id: int) -> RunResultOut:
        study = self.repo.get_study(study_id, self.project_id)
        if study is None:
            raise NotFoundError("Estudo não encontrado. Ele pode ter sido apagado.")
        self._load_catalogue(study.universe)  # the catalogue the stages resolve against
        stages = self._load_stages(study)
        index, ranking = self._study_index_and_ranking(study)
        return self._run_with_stages(stages, index, ranking, universe=study.universe)

    # --- run history (D-245) ----------------------------------------------

    def _owned_study(self, study_id: int) -> SelectionStudy:
        study = self.repo.get_study(study_id, self.project_id)
        if study is None:
            raise NotFoundError("Estudo não encontrado. Ele pode ter sido apagado.")
        return study

    @staticmethod
    def _run_to_out(run: SelectionRun) -> SavedRunOut:
        return SavedRunOut(
            id=run.id,
            study_id=run.study_id,
            label=run.label,
            universe=run.universe,
            initial_count=run.initial_count,
            final_count=run.final_count,
            winner_names=list(run.winner_names or []),
            created_at=run.created_at,
        )

    def save_run(self, study_id: int, payload: SavedRunIn) -> SavedRunCreatedOut:
        """Run a saved study now and keep the answer in its history.

        The run is the ordinary `run_study`; what is stored is what it returned
        (entries, counts, winners) plus the study as it is at this moment, so
        the record stands on its own when the catalogue changes later.
        """
        study = self._owned_study(study_id)
        if self.repo.count_runs(study.id) >= MAX_RUNS_PER_STUDY:
            raise ConflictError(
                f"O histórico deste estudo já guarda {MAX_RUNS_PER_STUDY} execuções. "
                "Apague uma antiga antes de salvar outra."
            )
        result = self.run_study(study.id)
        run = SelectionRun(
            study_id=study.id,
            label=payload.label,
            universe=result.universe,
            initial_count=result.initial_count,
            final_count=result.final_count,
            winner_names=list(result.winner.names) if result.winner else [],
            study_snapshot=self._study_to_out(study).model_dump(mode="json"),
            entries=[
                SavedRunEntryOut(
                    record_id=c.record_id,
                    name=c.name,
                    class_name=c.class_name,
                    rank=c.rank,
                    score=c.score,
                    index_value=c.index_value,
                ).model_dump()
                for c in result.candidates
            ],
        )
        self.repo.add(run)
        self.repo.commit()
        return SavedRunCreatedOut(run=self._run_to_out(run), result=result)

    def latest_run(self, top: int) -> LatestRunOut | None:
        """The last kept run of a material study, its first ``top`` candidates (D-250).

        ``None`` when the project has kept none. The ranks are the stored ones
        (:func:`ranked_first`); only records still in the catalogue for this
        reader are handed on, and the rest are counted in ``gone``.
        """
        run = self.repo.latest_run(self.project_id, "material")
        if run is None:
            return None
        entries = [SavedRunEntryOut(**e) for e in run.entries or []]
        present = self.repo.present_material_ids({e.record_id for e in entries})
        chosen = ranked_first(
            [RunEntry(e.record_id, e.name, e.rank) for e in entries], present, top
        )
        by_id = {e.record_id: e for e in entries}
        return LatestRunOut(
            study_id=run.study_id,
            study_name=run.study.name,
            run=self._run_to_out(run),
            top=[by_id[e.record_id] for e in chosen],
            gone=sum(1 for e in entries if e.record_id not in present),
        )

    def list_runs(self, study_id: int) -> list[SavedRunOut]:
        study = self._owned_study(study_id)
        return [self._run_to_out(r) for r in self.repo.list_runs(study.id)]

    def _owned_run(self, study_id: int, run_id: int) -> SelectionRun:
        study = self._owned_study(study_id)
        run = self.repo.get_run(study.id, run_id)
        if run is None:
            raise NotFoundError("Execução não encontrada. Ela pode ter sido apagada.")
        return run

    def get_run(self, study_id: int, run_id: int) -> SavedRunDetailOut:
        run = self._owned_run(study_id, run_id)
        return SavedRunDetailOut(
            **self._run_to_out(run).model_dump(),
            entries=[SavedRunEntryOut(**e) for e in run.entries or []],
            study=dict(run.study_snapshot or {}),
        )

    def delete_run(self, study_id: int, run_id: int) -> None:
        run = self._owned_run(study_id, run_id)
        self.repo.delete(run)
        self.repo.commit()

    def compare_runs(self, study_id: int, before_id: int, after_id: int) -> RunDiffOut:
        """Two kept runs, record by record — the same `diff_runs` the wizard uses
        between consecutive runs, over the stored entries. Nothing is re-run."""
        before = self._owned_run(study_id, before_id)
        after = self._owned_run(study_id, after_id)

        def entries(run: SelectionRun) -> list[RunEntry]:
            return [RunEntry(e["record_id"], e["name"], e.get("rank")) for e in run.entries or []]

        return self._diff_out(diff_runs(entries(before), entries(after)))

    def _study_to_out(self, study: SelectionStudy) -> StudyOut:
        index = None
        if study.index_expression:
            index = IndexIn(
                name=study.index_name,
                expression=study.index_expression,
                goal=study.index_goal or "maximize",
            )
        stages_out = self._stages_to_out(study)
        root_group_out = None
        first_limit = next((s for s in stages_out if s.kind == "limit"), None)
        if first_limit is not None and first_limit.root_group is not None:
            root_group_out = first_limit.root_group
        elif study.constraint_groups:
            constraints_by_group: dict[int, list[SelectionConstraint]] = {}
            for c in study.constraints:
                constraints_by_group.setdefault(c.group_id, []).append(c)
            root_group_out = self._group_rows_to_in(
                list(study.constraint_groups), constraints_by_group
            )
        return StudyOut(
            id=study.id,
            name=study.name,
            universe=study.universe,
            description=study.description,
            function_text=study.function_text,
            objective_text=study.objective_text,
            free_variables=list(study.free_variables or []),
            combinator=study.combinator,
            constraints=[self._constraint_to_in(c) for c in study.constraints],
            root_group=root_group_out,
            stages=stages_out,
            index=index,
            normalization=study.normalization,
            method=study.method,
            criteria=[self._criterion_to_in(c) for c in study.criteria],
            notes=study.notes,
            created_at=study.created_at,
        )

    @staticmethod
    def _stage_row_to_chart_in(stage: SelectionStage) -> ChartStageIn:
        """A persisted chart stage's eleven columns as the payload they came from.

        One place, read by both sides — `_load_stages` to run the stage and
        `_stages_to_out` to hand it back to the editor — so a study cannot
        re-open as one plane and run as another.
        """
        return ChartStageIn(
            x=ChartAxisIn(
                property_slug=stage.chart_x_slug,
                expression=stage.chart_x_expression,
                min_value=stage.chart_x_min,
                max_value=stage.chart_x_max,
            ),
            y=ChartAxisIn(
                property_slug=stage.chart_y_slug,
                expression=stage.chart_y_expression,
                min_value=stage.chart_y_min,
                max_value=stage.chart_y_max,
            ),
            index_expression=stage.chart_index_expression,
            index_goal=stage.chart_index_goal or "maximize",
            index_level=stage.chart_index_level,
        )

    def _stages_to_out(self, study: SelectionStudy) -> list[StageOut]:
        """A study's pipeline, read back whole.

        A limit stage's `root_group` carries its real tree, nesting included —
        which is also what closes the gap M6 left on the read side: a saved
        nested study used to come back as a flat constraint list, so reopening
        it silently dropped the parentheses.
        """
        groups_by_stage: dict[int | None, list[ConstraintGroup]] = {}
        for group in study.constraint_groups:
            groups_by_stage.setdefault(group.stage_id, []).append(group)

        constraints_by_group: dict[int, list[SelectionConstraint]] = {}
        for c in study.constraints:
            constraints_by_group.setdefault(c.group_id, []).append(c)

        if not study.stages:
            root_group = self._group_rows_to_in(list(study.constraint_groups), constraints_by_group)
            return [
                StageOut(
                    position=0,
                    kind="limit",
                    label=None,
                    enabled=True,
                    root_group=root_group,
                    class_slugs=[],
                    process_slugs=[],
                    process_class_slugs=[],
                    material_class_slugs=[],
                    chart=None,
                    include_descendants=True,
                )
            ]

        outs: list[StageOut] = []
        for stage in study.stages:
            root_group = None
            if stage.kind == "limit":
                stage_groups = groups_by_stage.get(stage.id, [])
                if not stage_groups and len(study.stages) == 1 and None in groups_by_stage:
                    stage_groups = groups_by_stage[None]
                root_group = self._group_rows_to_in(stage_groups, constraints_by_group)
            outs.append(
                StageOut(
                    position=stage.position,
                    kind=stage.kind,
                    label=stage.label,
                    enabled=stage.enabled,
                    root_group=root_group,
                    class_slugs=list(stage.class_slugs or []),
                    process_slugs=list(stage.process_slugs or []),
                    process_class_slugs=list(stage.process_class_slugs or []),
                    material_class_slugs=list(stage.material_class_slugs or []),
                    material_ids=self._stored_material_ids(stage),
                    chart=self._stage_row_to_chart_in(stage) if stage.kind == "chart" else None,
                    include_descendants=stage.include_descendants,
                    notes=stage.notes,
                )
            )
        return outs

    def _group_rows_to_in(
        self,
        groups: list[ConstraintGroup],
        constraints_by_group: dict[int, list[SelectionConstraint]],
    ) -> ConstraintGroupIn | None:
        """Rebuild a ConstraintGroupIn tree from one stage's group rows.

        The read-side mirror of `_persist_group_tree`. Returns None for a stage
        with no group at all rather than an empty AND group, so a caller can
        tell "no tree stored" from "a tree that restricts nothing".
        """
        children_by_parent: dict[int | None, list[ConstraintGroup]] = {}
        for g in groups:
            children_by_parent.setdefault(g.parent_group_id, []).append(g)

        roots = children_by_parent.get(None, [])
        if not roots:
            return None

        roots.sort(key=lambda x: x.position if x.position is not None else 0)

        def build(g: ConstraintGroup) -> ConstraintGroupIn:
            raw_constraints = list(constraints_by_group.get(g.id, []))
            raw_constraints.sort(key=lambda x: x.position if x.position is not None else 0)
            child_groups = list(children_by_parent.get(g.id, []))
            child_groups.sort(key=lambda x: x.position if x.position is not None else 0)
            return ConstraintGroupIn(
                operator=g.operator,
                constraints=[self._constraint_to_in(c) for c in raw_constraints],
                groups=[build(child) for child in child_groups],
            )

        return build(roots[0])

    def _study_index_and_ranking(
        self, study: SelectionStudy
    ) -> tuple[IndexIn | None, RankingIn | None]:
        index = None
        if study.index_expression:
            index = IndexIn(
                name=study.index_name,
                expression=study.index_expression,
                goal=study.index_goal or "maximize",
            )
        ranking = None
        if study.criteria:
            ranking = RankingIn(
                normalization=study.normalization,
                method=study.method,
                criteria=[self._criterion_to_in(c) for c in study.criteria],
            )
        return index, ranking

    @staticmethod
    def _constraint_to_in(c: SelectionConstraint) -> ConstraintIn:
        return ConstraintIn(
            operator=c.operator,
            label=c.label,
            property_slug=c.property_slug,
            value=c.value,
            value_min=c.value_min,
            value_max=c.value_max,
            unit=c.unit,
            class_slugs=list(c.class_slugs or []),
            text=c.text,
            labels=list(c.labels or []),
        )

    @staticmethod
    def _criterion_to_in(c: RankingCriterion) -> CriterionIn:
        return CriterionIn(key=c.key, label=c.label, direction=c.direction, weight=c.weight)
