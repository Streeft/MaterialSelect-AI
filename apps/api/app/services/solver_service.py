"""Engineering Solver and Performance Index Finder: the catalogue side (P2).

The Finder is ``list_cases``: it hands back the load-case catalogue with each
case's function, constraint and objective, and the index that falls out of the
derivation — **joined to the catalogued index at read time**, so the expression
a reader sees is the one the solver will run. Nothing here authors a formula.

The Solver is ``solve``: same catalogue, one case, plus the design numbers, and
an **objective** — the mass, or the material cost of the part (D-65). The
objective chooses which of the case's two catalogued indices runs and nothing
else; the structural factor is the same number either way, which is the whole
reason one derivation serves both.

Both read materials through ``ChartRepository``, like ``SimilarityService``, so
the P1-4 visibility filter is applied in the one place that already applies it.
"""

from __future__ import annotations

from sqlalchemy.orm import Session

from app.calculations.expressions import ExpressionError, variables_in
from app.calculations.load_cases import COST_OBJECTIVE_LABEL, LOAD_CASES, LoadCase, by_key
from app.calculations.solver import RecordValues, SolverError, solve
from app.domain.errors import NotFoundError, ValidationError
from app.models.material import Material
from app.models.performance_index import PerformanceIndex
from app.repositories.chart_repository import ChartRepository
from app.repositories.selection_repository import SelectionRepository
from app.schemas.solver import (
    DesignVariableOut,
    LoadCaseOut,
    SolvedRecordOut,
    SolveRequest,
    SolveResultOut,
    SolverExcludedOut,
    SupportConditionOut,
)


class SolverService:
    """Turns a design brief into masses or costs, and a facet into an index."""

    def __init__(self, db: Session, viewer_id: int | None = None) -> None:
        self.viewer_id = viewer_id
        self.repo = ChartRepository(db, viewer_id)
        self.selection_repo = SelectionRepository(db, viewer_id)

    # --- Performance Index Finder -----------------------------------------

    def list_cases(self) -> list[LoadCaseOut]:
        """Every case, with the two catalogued indices it yields."""
        indices = {index.slug: index for index in self.selection_repo.list_indices()}
        return [
            self._case_out(case, indices.get(case.index_slug), indices.get(case.cost_index_slug))
            for case in LOAD_CASES
        ]

    def get_case(self, key: str) -> LoadCaseOut:
        case = by_key(key)
        if case is None:
            raise NotFoundError(f"Caso de carga não encontrado: {key}")
        indices = {index.slug: index for index in self.selection_repo.list_indices()}
        return self._case_out(case, indices.get(case.index_slug), indices.get(case.cost_index_slug))

    # --- Engineering Solver -----------------------------------------------

    def solve(self, request: SolveRequest) -> SolveResultOut:
        case = by_key(request.case_key)
        if case is None:
            raise NotFoundError(f"Caso de carga não encontrado: {request.case_key}")

        # Which index answers the brief is the objective's only consequence, and
        # the case decides it — a caller never names an index (D-35, D-65).
        wanted = case.index_slug_for(request.objective)
        catalogued = {index.slug: index for index in self.selection_repo.list_indices()}
        index = catalogued.get(wanted)
        if index is None:
            # The load-case catalogue is code and the index catalogue is data;
            # a database the seed never reached can have one without the other.
            raise NotFoundError(f"O índice {wanted}, que este caso produz, não está no catálogo.")
        cost_index = catalogued.get(case.cost_index_slug)
        mass_index = catalogued.get(case.index_slug)

        definitions = {p.slug: p for p in self.repo.list_properties()}
        try:
            needed = variables_in(index.expression) | variables_in(case.free_material)
        except ExpressionError as exc:
            raise ValidationError(f"Expressão inválida no catálogo: {exc}") from exc
        unknown = sorted(needed - set(definitions))
        if unknown:
            raise ValidationError(
                "O índice deste caso usa propriedades que não estão no catálogo: "
                + ", ".join(unknown)
            )

        basis = sorted(needed)
        # Every visible material, but only the values of the case's basis
        # (D-231): ``_values`` reads nothing else, and the full catalogue with
        # every value cost ~170 MB per solve. A brief that names its materials
        # (D-270: the tray, a selection's candidates) narrows the pool here,
        # through the same visibility filter, so a hidden id simply is not there.
        materials = self.repo.list_materials(
            material_ids=request.material_ids, property_slugs=basis
        )
        by_id = {material.id: material for material in materials}
        records: list[RecordValues] = [
            (material.id, material.name, self._values(material, basis)) for material in materials
        ]
        property_units = {slug: definitions[slug].canonical_unit for slug in basis}

        try:
            result = solve(
                case,
                index_expression=index.expression,
                index_goal=index.goal,
                index_variables=variables_in(index.expression),
                inputs=dict(request.inputs),
                records=records,
                property_units=property_units,
                objective=request.objective,
                limit=request.limit,
            )
        except SolverError as exc:
            raise ValidationError(str(exc)) from exc

        def label(slug: str) -> str:
            """The property as a reader knows it — never the slug on screen."""
            definition = definitions.get(slug)
            return definition.name if definition else slug

        return SolveResultOut(
            case=self._case_out(case, mass_index, cost_index),
            inputs=dict(request.inputs),
            objective=result.objective,
            objective_label=case.objective_label_for(request.objective),
            index_slug=index.slug,
            index_name=index.name,
            index_expression=index.expression,
            structural_factor=result.structural_factor,
            free_structural_factor=result.free_structural_factor,
            objective_unit=result.objective_unit,
            free_unit=result.free_unit,
            objective_dimension=result.objective_dimension,
            free_dimension=result.free_dimension,
            objective_note=result.objective_note,
            solved=[
                SolvedRecordOut(
                    record_id=record.record_id,
                    name=record.name,
                    class_name=by_id[record.record_id].material_class.name,
                    class_slug=by_id[record.record_id].material_class.slug,
                    is_demo=by_id[record.record_id].is_demo,
                    is_own_record=by_id[record.record_id].owner_id is not None,
                    rank=record.rank,
                    index_value=record.index_value,
                    objective_value=record.objective_value,
                    free_value=record.free_value,
                )
                for record in result.solved
            ],
            excluded=[
                SolverExcludedOut(
                    record_id=item.record_id,
                    name=item.name,
                    missing_slugs=item.missing_keys,
                    missing_labels=[label(slug) for slug in item.missing_keys],
                    reason=item.reason,
                )
                for item in result.excluded
            ],
        )

    def required_mass(
        self, case_key: str, inputs: dict[str, float], material_id: int
    ) -> tuple[LoadCase, float | None, str, str | None]:
        """The minimum mass one material needs to carry a brief (D-261).

        The same ``solve`` as a ranking run, over a pool of one: ``(case, mass,
        unit, reason)``, with ``mass`` ``None`` and ``reason`` in words when the
        material lacks a property the case needs or its index cannot be
        inverted. A material the reader cannot see reads the same as one with
        no data — it is never named.

        Raises:
            NotFoundError: an unknown case, or one whose index is not catalogued.
            ValidationError: inputs the case cannot use.
        """
        case = by_key(case_key)
        if case is None:
            raise NotFoundError(f"Caso de carga não encontrado: {case_key}")
        catalogued = {index.slug: index for index in self.selection_repo.list_indices()}
        index = catalogued.get(case.index_slug)
        if index is None:
            raise NotFoundError(
                f"O índice {case.index_slug}, que este caso produz, não está no catálogo."
            )
        definitions = {p.slug: p for p in self.repo.list_properties()}
        try:
            basis = sorted(variables_in(index.expression) | variables_in(case.free_material))
        except ExpressionError as exc:
            raise ValidationError(f"Expressão inválida no catálogo: {exc}") from exc
        unknown = sorted(set(basis) - set(definitions))
        if unknown:
            raise ValidationError(
                "O índice deste caso usa propriedades que não estão no catálogo: "
                + ", ".join(unknown)
            )
        materials = self.repo.list_materials(material_ids=[material_id], property_slugs=basis)
        try:
            result = solve(
                case,
                index_expression=index.expression,
                index_goal=index.goal,
                index_variables=variables_in(index.expression),
                inputs=dict(inputs),
                records=[(m.id, m.name, self._values(m, basis)) for m in materials],
                property_units={slug: definitions[slug].canonical_unit for slug in basis},
                limit=1,
            )
        except SolverError as exc:
            raise ValidationError(str(exc)) from exc
        if result.solved:
            return case, result.solved[0].objective_value, result.objective_unit, None
        if result.excluded:
            missing = [
                definitions[slug].name if slug in definitions else slug
                for slug in result.excluded[0].missing_keys
            ]
            reason = (
                "O material não tem: " + ", ".join(missing) + "."
                if missing
                else result.excluded[0].reason
            )
            return case, None, result.objective_unit, reason
        return case, None, result.objective_unit, "O material não está disponível."

    # --- shaping ----------------------------------------------------------

    @staticmethod
    def _case_out(
        case: LoadCase,
        index: PerformanceIndex | None,
        cost_index: PerformanceIndex | None,
    ) -> LoadCaseOut:
        return LoadCaseOut(
            key=case.key,
            label=case.label,
            summary=case.summary,
            # The function is the case's own label; the manual's flow reads
            # função → restrição → objetivo, and these three are the facets.
            function_label=case.label,
            constraint_label=case.constraint_label,
            objective_label=case.objective_label,
            free_variable_label=case.free_variable_label,
            fixed_labels=list(case.fixed_labels),
            derivation=list(case.derivation),
            reference=case.reference,
            index_slug=case.index_slug,
            index_name=index.name if index else None,
            index_expression=index.expression if index else None,
            index_goal=index.goal if index else None,
            cost_index_slug=case.cost_index_slug,
            cost_index_name=cost_index.name if cost_index else None,
            cost_index_expression=cost_index.expression if cost_index else None,
            cost_objective_label=COST_OBJECTIVE_LABEL,
            objective_unit=case.objective_unit,
            free_unit=case.free_unit,
            variables=[
                DesignVariableOut(
                    key=variable.key,
                    label=variable.label,
                    unit=variable.unit,
                    help_text=variable.help_text,
                    example=variable.example,
                )
                for variable in case.variables
            ],
            supports=[
                SupportConditionOut(
                    key=support.key,
                    label=support.label,
                    variable_key=support.variable_key,
                    value=support.value,
                    note=support.note,
                )
                for support in case.supports
            ],
        )

    @staticmethod
    def _values(material: Material, basis: list[str]) -> dict[str, float | None]:
        """One material's canonical values over the properties this case needs.

        ``None`` for a property the material declares missing, holds no
        normalised value for, or has no row for at all — three data states with
        one answer to this question: it cannot be dimensioned (principle 3).
        """
        by_slug = {v.property_definition.slug: v for v in material.property_values}
        values: dict[str, float | None] = {}
        for slug in basis:
            value = by_slug.get(slug)
            if value is None or value.is_missing or value.normalized_value is None:
                values[slug] = None
            else:
                values[slug] = float(value.normalized_value)
        return values
