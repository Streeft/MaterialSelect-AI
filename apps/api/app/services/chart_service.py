"""Visualisation services: Ashby property maps and material comparison.

The methodological commitment of this layer is that the *client draws, the
server decides*. Slopes, iso-index endpoints, class envelopes, normalised
comparison scores and every unit conversion are computed here, deterministically,
from stored values only. Nothing on a chart is estimated, extrapolated or filled
in: a material that cannot be placed is returned in ``excluded`` with the reason,
and a missing comparison cell stays ``None`` all the way to the axis.
"""

from __future__ import annotations

import math
from collections.abc import Callable, Mapping, Sequence
from dataclasses import dataclass
from typing import TypeVar

from app.calculations.expression_render import friendly_label
from app.calculations.expressions import (
    ExpressionError,
    is_multiplicative,
    result_dimension,
    safe_variable,
    validate_names,
    variables_in,
)
from app.calculations.performance import IndexEvaluation, evaluate_index
from app.calculations.powerlaw import (
    IndexLine,
    better_arrow,
    index_line,
    level_steps,
    median_level,
    nearest_step,
    segment_handle,
)
from app.calculations.units import (
    UnitError,
    is_ratio_scale,
    pretty_unit,
    to_canonical,
    to_canonical_delta,
)
from app.domain.axis_domain import open_selection_bounds
from app.domain.demo_flag import includes_demo
from app.domain.display_units import Reading, reading_for, readings_for
from app.domain.errors import NotFoundError, ValidationError
from app.domain.geometry import Point, convex_hull, fitted_ellipse
from app.domain.map_presets import MAP_PRESETS
from app.domain.ranking import Direction, Normalization, normalize_column
from app.domain.spread import best_ids, exceeds, spread_pct
from app.models.enums import BetterDirection, DataQuality, ProcessAttributeKind
from app.models.material import Material
from app.models.material_property_value import MaterialPropertyValue
from app.models.process_attribute import ProcessAttributeDefinition, ProcessAttributeValue
from app.models.property_definition import PropertyDefinition
from app.repositories.chart_repository import ChartRepository
from app.repositories.demo_flag_repository import DemoFlagRepository
from app.repositories.visibility import count_computed_crystals
from app.schemas.charts import (
    MAX_INDEX_LEVELS,
    ClassEnvelopeOut,
    CompareAxisOut,
    CompareCellOut,
    CompareMaterialOut,
    CompareOut,
    CompareRequest,
    ComputedColumnOut,
    ComputedValueOut,
    DifferenceState,
    ExcludedPointOut,
    IndexLevelOut,
    IndexLineOut,
    IndexLineRequest,
    IndexOverlayOut,
    MapAxisOut,
    MapBoxIn,
    MapBoxOut,
    MapBoxRequest,
    MapPointOut,
    MapPresetIndexOut,
    MapPresetOut,
    OpenBoundsOut,
    OpenSidesOut,
    PropertyMapOut,
    PropertyMapRequest,
)
from app.schemas.selection import IndexIn

# Half a decade. Used only to give an index line somewhere to be drawn when
# every plotted material shares the same abscissa.
_HALF_DECADE = 10.0**0.5

# Two index values closer than this (in relative terms) describe the same line.
_LEVEL_TOLERANCE = 1e-9

#: D-269: the side of an index line that holds the best materials, as the
#: reader is told it. Which side it is comes from the expression
#: (:meth:`IndexLine.better_side`); this is only its wording.
BETTER_SIDE_LABELS = {
    "above": "Os melhores ficam acima da linha.",
    "below": "Os melhores ficam abaixo da linha.",
    "right": "Os melhores ficam à direita da linha.",
    "left": "Os melhores ficam à esquerda da linha.",
}

T = TypeVar("T")


#: How far a class cloud reaches past its outermost grade. Chosen by eye
#: against the reference an Ashby chart sets: enough air that the blob reads as
#: a family, little enough that a reader is not misled about where the class
#: ends. A padded cloud is indicative, not a bounding region — whoever draws
#: one says so where it is read.
ELLIPSE_PAD = 1.18

#: Floor for each semi-axis, as a fraction of the span of everything plotted.
#: Without it a class holding one catalogued material is a dot and one holding
#: two is a segment — which is most classes in a teaching catalogue.
ELLIPSE_MIN_SEMI_AXIS_FRACTION = 0.055


@dataclass(frozen=True)
class _AxisSample:
    """One material's or process's placement on one axis — a property value or an index value.

    ``bounds`` already carries its axis's ``x_``/``y_`` prefix (built by
    :meth:`ChartService._bounds`), so it drops straight into ``MapPointOut`` as
    keyword arguments; empty for an index axis, which has no interval or
    uncertainty of its own to report.
    """

    value: float | None
    quality: DataQuality | None
    bounds: dict[str, float | bool | None]
    missing: bool


AxisGetter = Callable[[Material, dict[str, MaterialPropertyValue]], _AxisSample]


class ChartService:
    """Builds property maps and comparison matrices."""

    def __init__(
        self,
        db,
        viewer_id: int | None = None,
        unit_choices: Mapping[str, str] | None = None,
    ) -> None:
        # Who is looking. A figure shows this reader's own records alongside the
        # shared catalogue and nobody else's (P1-4); `None` is the shared
        # catalogue alone, which is the safe direction for a caller that never
        # said.
        self.viewer_id = viewer_id
        # E em que unidade este leitor pediu para ler cada grandeza (D-70).
        self.unit_choices: Mapping[str, str] = unit_choices or {}
        self.repo = ChartRepository(db, viewer_id)
        self.demo_flags = DemoFlagRepository(db)

    # --- property map -----------------------------------------------------

    def property_map(self, request: PropertyMapRequest) -> PropertyMapOut:
        if request.universe == "process":
            chart = self._process_property_map(request)
        else:
            chart = self._material_property_map(request)
        chart.open_bounds = self._open_bounds(chart)
        chart.includes_demo = self._includes_demo(request.universe, chart.points)
        return chart

    def _includes_demo(self, universe: str, points: list[MapPointOut]) -> bool:
        """D-265: a plotted record, or a source its values cite, is demonstration data."""
        flags = [p.is_demo for p in points]
        if universe == "process":
            return includes_demo(flags)
        return includes_demo(flags, self.demo_flags.source_flags([p.record_id for p in points]))

    @staticmethod
    def _open_bounds(chart: PropertyMapOut) -> OpenBoundsOut:
        """Extents for the open sides of a selection box, in the points' own units."""
        xs = [p.x for p in chart.points]
        ys = [p.y for p in chart.points]
        linear = open_selection_bounds(xs, ys, log=False)
        log = open_selection_bounds(xs, ys, log=True)
        return OpenBoundsOut(
            linear=OpenSidesOut(x=linear.x, y=linear.y),
            log=OpenSidesOut(x=log.x, y=log.y),
        )

    def _material_property_map(self, request: PropertyMapRequest) -> PropertyMapOut:
        return self._read_map(self._material_map_canonical(request))

    def _material_map_canonical(self, request: PropertyMapRequest) -> PropertyMapOut:
        """The material map in canonical units, before :meth:`_read_map` rescales it."""
        if (request.x is None) == (request.x_index is None):
            raise ValidationError("Informe x ou x_index no eixo X — nunca os dois, nunca nenhum.")
        if (request.y is None) == (request.y_index is None):
            raise ValidationError("Informe y ou y_index no eixo Y — nunca os dois, nunca nenhum.")
        if request.index is not None and (
            request.x_index is not None or request.y_index is not None
        ):
            raise ValidationError(
                "Não é possível sobrepor um índice quando um eixo já é um índice."
            )
        self._require_classes(request.class_slugs)

        materials = self.repo.list_materials(
            material_ids=request.material_ids,
            class_slugs=request.class_slugs,
            property_slugs=self._map_value_slugs(request),
            include_computed=request.include_computed,
        )
        variables = self._material_variables(materials)

        x_meta, x_label, x_get = self._resolve_axis("x", request.x, request.x_index, variables)
        y_meta, y_label, y_get = self._resolve_axis("y", request.y, request.y_index, variables)

        if (
            not x_meta.is_index
            and not y_meta.is_index
            and x_meta.property_slug == y_meta.property_slug
        ):
            raise ValidationError("Escolha duas propriedades diferentes para os eixos.")
        if x_meta.is_index and y_meta.is_index and x_meta.expression == y_meta.expression:
            raise ValidationError("Escolha dois eixos diferentes para o mapa.")

        notes: list[str] = []
        points: list[MapPointOut] = []
        excluded: list[ExcludedPointOut] = []

        for material in materials:
            by_slug = {v.property_definition.slug: v for v in material.property_values}
            x_sample = x_get(material, by_slug)
            y_sample = y_get(material, by_slug)

            absent = [
                label
                for label, sample in ((x_label, x_sample), (y_label, y_sample))
                if sample.missing
            ]
            if absent:
                excluded.append(
                    ExcludedPointOut(
                        material_id=material.id,
                        record_id=material.id,
                        name=material.name,
                        reason=f"Sem valor para: {', '.join(absent)}.",
                    )
                )
                continue

            x = x_sample.value  # type: ignore[assignment]
            y = y_sample.value  # type: ignore[assignment]
            if request.scale == "log" and (x <= 0 or y <= 0):
                excluded.append(
                    ExcludedPointOut(
                        material_id=material.id,
                        record_id=material.id,
                        name=material.name,
                        reason="Valor não positivo: indefinido em escala logarítmica.",
                    )
                )
                continue

            points.append(
                MapPointOut(
                    material_id=material.id,
                    record_id=material.id,
                    material_name=material.name,
                    class_name=material.material_class.name,
                    class_slug=material.material_class.slug,
                    is_demo=material.is_demo,
                    x=x,
                    y=y,
                    **x_sample.bounds,  # type: ignore[arg-type]
                    **y_sample.bounds,  # type: ignore[arg-type]
                    x_quality=x_sample.quality,
                    y_quality=y_sample.quality,
                )
            )

        if request.scale == "log":
            for meta in (x_meta, y_meta):
                if not meta.is_index and not meta.allows_log_scale:
                    notes.append(
                        f"A propriedade '{meta.property_name}' está marcada como imprópria para "
                        "escala logarítmica no catálogo."
                    )

        envelopes = (
            self._envelopes(points, request.scale, request.envelope_shape)
            if request.include_envelopes
            else []
        )
        alt_scale = "linear" if request.scale == "log" else "log"
        envelopes_alt = (
            self._envelopes(
                [p for p in points if not (alt_scale == "log" and (p.x <= 0 or p.y <= 0))],
                alt_scale,
                request.envelope_shape,
            )
            if request.include_envelopes
            else []
        )
        overlay = self._index_overlay(request, points, variables, notes)

        return PropertyMapOut(
            scale=request.scale,
            x_axis=x_meta.model_copy(update=self._range(points, "x")),
            y_axis=y_meta.model_copy(update=self._range(points, "y")),
            points=points,
            envelopes=envelopes,
            envelopes_alt=envelopes_alt,
            excluded=excluded,
            index=overlay,
            considered_count=len(materials),
            plotted_count=len(points),
            computed_left_out=(
                0
                if request.include_computed
                or request.class_slugs
                or request.material_ids is not None
                else count_computed_crystals(self.repo.db)
            ),
            notes=notes,
        )

    def _map_reading(self, slug: str | None) -> tuple[Reading | None, str | None]:
        """The reading a map axis is drawn in, or ``None`` when it stays canonical.

        One rule for everything that crosses a map's coordinates: :meth:`_read_map`
        draws with it and :meth:`map_box` converts a Chart Stage region with it
        (D-81). Two copies of this decision could disagree about which axes move,
        and a region would then land on a different place than the points it
        was drawn around — plausibly, with nothing on screen to show it.

        Returns the reading (``None`` for an index axis, an axis already read in
        its canonical unit, or a unit that is not a pure scale factor) and, for
        that last case, the note the map prints about it.
        """
        # Um eixo de índice não tem unidade de catálogo para ler: a dimensão
        # dele é derivada da expressão, e o D-35 já diz que o índice é lido
        # do catálogo e nunca reescrito ao lado.
        if not slug:
            return None, None
        definition = self._require_property(slug)
        reading = reading_for(
            canonical_unit=definition.canonical_unit,
            display_unit=definition.display_unit,
            accepted_units=definition.accepted_units or [],
            requested=self.unit_choices.get(definition.slug),
        )
        if reading.is_canonical:
            return None, None
        if not is_ratio_scale(reading.unit):
            return None, (
                f"'{definition.name}' não é desenhada em {pretty_unit(reading.unit)}: "
                "a conversão não é um fator de escala, e uma lei de potência deixaria "
                f"de ser reta no eixo. O mapa usa {pretty_unit(definition.canonical_unit)}."
            )
        return reading, None

    def map_box(self, request: MapBoxRequest) -> MapBoxOut:
        """Move a Chart Stage region between map coordinates and canonical units (D-81).

        The stage compares in canonical units (D-60) and the map draws in reading
        units (D-70). Only the region's own numbers move: an index axis and an axis
        the map keeps canonical pass through untouched — exactly the axes
        :meth:`_read_map` leaves alone, because both ask :meth:`_map_reading`.

        A process map is never rescaled (only the material map reads in D-70
        units), so a process region passes through whole.

        ``None`` bounds stay ``None``: no limit is not a limit of zero.
        """
        box = request.box
        if request.universe == "process":
            units = [
                self._require_process_attribute(slug).canonical_unit if slug else None
                for slug in (request.x, request.y)
            ]
            return MapBoxOut(box=box.model_copy(), x_unit=units[0], y_unit=units[1])

        def convert(value: float | None, reading: Reading | None) -> float | None:
            if value is None or reading is None:
                return value
            if request.to == "display":
                converted = reading.value(value)
            else:
                converted, _method = to_canonical(value, reading.unit, reading.canonical_unit)
            # A region's edge is where a reader let go of the mouse, not a
            # measured value: 1.646 g/cm³ must reach the stage as 1646, not as
            # the 1645.9999999999998 the float factor leaves behind. Twelve
            # significant digits drop that noise and nothing a reader drew.
            return float(f"{converted:.12g}")

        def unit_of(slug: str | None, reading: Reading | None) -> str | None:
            if not slug:
                return None
            if reading is None:
                return self._require_property(slug).canonical_unit
            return reading.unit if request.to == "display" else reading.canonical_unit

        rx, _ = self._map_reading(request.x)
        ry, _ = self._map_reading(request.y)
        return MapBoxOut(
            box=MapBoxIn(
                x_min=convert(box.x_min, rx),
                x_max=convert(box.x_max, rx),
                y_min=convert(box.y_min, ry),
                y_max=convert(box.y_max, ry),
            ),
            x_unit=unit_of(request.x, rx),
            y_unit=unit_of(request.y, ry),
        )

    def _read_map(self, chart: PropertyMapOut) -> PropertyMapOut:
        """Reescala o mapa inteiro para a unidade de leitura (D-70).

        **Converte-se no fim, e não na entrada.** Toda saída geométrica deste
        mapa é um par de coordenadas — os vértices do envelope, os extremos de
        cada linha iso-índice, os pontos e as faixas —, e a imagem afim de um
        par é o par convertido. Então reescalar no fim é exato, e deixa
        intocado tudo o que roda antes: o fecho convexo, o ajuste da elipse, a
        linha de índice e — o que mais importa — a comparação que o Chart Stage
        faz para reprovar um registro. O [D-60](../../docs/DECISIONS.md) fez
        figura e funil concordarem por construção; converter a montante os
        separaria, e o funil passaria a reprovar por um número que a figura não
        desenha.

        **Uma unidade que não é puro fator de escala é recusada aqui**, com a
        razão nas notas, e o eixo fica na canônica. Uma escala com offset (°C) é
        afim mas não linear, e uma lei de potência só é reta num eixo
        logarítmico enquanto a mudança de unidade for multiplicativa:
        `log(x − 273,15)` não é `log x` deslocado. Aceitar °C num mapa
        entortaria a linha de índice sem entortar nada mais, e a figura
        continuaria parecendo certa.
        """
        readings: dict[str, Reading | None] = {}
        for key, axis in (("x", chart.x_axis), ("y", chart.y_axis)):
            slug = None if axis.is_index else axis.property_slug
            readings[key], note = self._map_reading(slug)
            if note:
                chart.notes.append(note)

        rx, ry = readings["x"], readings["y"]
        if rx is None and ry is None:
            return chart

        def sx(value: float | None) -> float | None:
            return rx.value(value) if rx is not None else value

        def sy(value: float | None) -> float | None:
            return ry.value(value) if ry is not None else value

        if rx is not None:
            chart.x_axis.unit = rx.unit
            chart.x_axis.min_value = sx(chart.x_axis.min_value)
            chart.x_axis.max_value = sx(chart.x_axis.max_value)
        if ry is not None:
            chart.y_axis.unit = ry.unit
            chart.y_axis.min_value = sy(chart.y_axis.min_value)
            chart.y_axis.max_value = sy(chart.y_axis.max_value)

        for point in chart.points:
            point.x = sx(point.x)  # type: ignore[assignment]
            point.y = sy(point.y)  # type: ignore[assignment]
            point.x_min, point.x_max = sx(point.x_min), sx(point.x_max)
            point.y_min, point.y_max = sy(point.y_min), sy(point.y_max)
            # Incerteza é **diferença**, e numa escala de razão `delta` e `value`
            # coincidem — mas dizer qual é qual aqui é o que impede o dia em que
            # um eixo com offset for aceito de virar um erro silencioso.
            if rx is not None:
                point.x_uncertainty = rx.delta(point.x_uncertainty)
            if ry is not None:
                point.y_uncertainty = ry.delta(point.y_uncertainty)

        for envelope in (*chart.envelopes, *chart.envelopes_alt):
            envelope.polygon = [[sx(vx), sy(vy)] for vx, vy in envelope.polygon]  # type: ignore[misc]

        if chart.index is not None:
            for level in chart.index.levels:
                level.points = [[sx(px), sy(py)] for px, py in level.points]  # type: ignore[misc]

        return chart

    def _process_property_map(self, request: PropertyMapRequest) -> PropertyMapOut:
        """Build an Ashby-style 2D map for the manufacturing process universe (P1-2 / P0-4)."""
        if request.x_index is not None or request.y_index is not None or request.index is not None:
            raise ValidationError("Índices de mérito não são suportados no universo de processos.")
        if request.x is None or request.y is None:
            raise ValidationError("Informe x e y com os slugs dos atributos de processo a plotar.")
        if request.x == request.y:
            raise ValidationError("Escolha dois atributos de processo diferentes para os eixos.")

        self._require_process_classes(request.class_slugs)
        x_def = self._require_process_attribute(request.x)
        y_def = self._require_process_attribute(request.y)

        # Regra D-59: dispersão contínua não plota atributos discretos com vocabulário fechado.
        if x_def.kind is ProcessAttributeKind.DISCRETO:
            raise ValidationError(
                f"O atributo '{x_def.name}' é do tipo DISCRETO e não pode "
                "compor eixos de dispersão contínua (Regra D-59)."
            )
        if y_def.kind is ProcessAttributeKind.DISCRETO:
            raise ValidationError(
                f"O atributo '{y_def.name}' é do tipo DISCRETO e não pode "
                "compor eixos de dispersão contínua (Regra D-59)."
            )

        filter_ids = (
            request.process_ids if request.process_ids is not None else request.material_ids
        )
        processes = self.repo.list_processes(
            process_ids=filter_ids, class_slugs=request.class_slugs
        )

        x_meta = MapAxisOut(
            is_index=False,
            property_slug=x_def.slug,
            property_name=x_def.name,
            symbol=x_def.symbol,
            unit=x_def.canonical_unit or "",
            category=None,
            better_direction=x_def.better_direction,
            allows_log_scale=True,
        )
        y_meta = MapAxisOut(
            is_index=False,
            property_slug=y_def.slug,
            property_name=y_def.name,
            symbol=y_def.symbol,
            unit=y_def.canonical_unit or "",
            category=None,
            better_direction=y_def.better_direction,
            allows_log_scale=True,
        )

        notes: list[str] = []
        points: list[MapPointOut] = []
        excluded: list[ExcludedPointOut] = []

        for process in processes:
            by_slug = {v.attribute.slug: v for v in process.attribute_values}
            x_sample = self._process_axis_sample(by_slug.get(x_def.slug), x_def, "x")
            y_sample = self._process_axis_sample(by_slug.get(y_def.slug), y_def, "y")

            absent = [
                label
                for label, sample in ((x_def.name, x_sample), (y_def.name, y_sample))
                if sample.missing
            ]
            if absent:
                excluded.append(
                    ExcludedPointOut(
                        material_id=process.id,
                        record_id=process.id,
                        name=process.name,
                        reason=f"Sem valor para: {', '.join(absent)}.",
                    )
                )
                continue

            x = x_sample.value  # type: ignore[assignment]
            y = y_sample.value  # type: ignore[assignment]
            if request.scale == "log" and (x <= 0 or y <= 0):
                excluded.append(
                    ExcludedPointOut(
                        material_id=process.id,
                        record_id=process.id,
                        name=process.name,
                        reason="Valor não positivo: indefinido em escala logarítmica.",
                    )
                )
                continue

            points.append(
                MapPointOut(
                    material_id=process.id,
                    record_id=process.id,
                    material_name=process.name,
                    class_name=process.process_class.name,
                    class_slug=process.process_class.slug,
                    is_demo=process.is_demo,
                    x=x,
                    y=y,
                    **x_sample.bounds,  # type: ignore[arg-type]
                    **y_sample.bounds,  # type: ignore[arg-type]
                    x_quality=x_sample.quality,
                    y_quality=y_sample.quality,
                )
            )

        envelopes = (
            self._envelopes(points, request.scale, request.envelope_shape)
            if request.include_envelopes
            else []
        )
        alt_scale = "linear" if request.scale == "log" else "log"
        envelopes_alt = (
            self._envelopes(
                [p for p in points if not (alt_scale == "log" and (p.x <= 0 or p.y <= 0))],
                alt_scale,
                request.envelope_shape,
            )
            if request.include_envelopes
            else []
        )

        return PropertyMapOut(
            scale=request.scale,
            x_axis=x_meta.model_copy(update=self._range(points, "x")),
            y_axis=y_meta.model_copy(update=self._range(points, "y")),
            points=points,
            envelopes=envelopes,
            envelopes_alt=envelopes_alt,
            excluded=excluded,
            index=None,
            considered_count=len(processes),
            plotted_count=len(points),
            notes=notes,
        )

    @staticmethod
    def _process_axis_sample(
        value: ProcessAttributeValue | None,
        definition: ProcessAttributeDefinition,
        axis: str,
    ) -> _AxisSample:
        """Extract plottable canonical coordinate and bounds for one process attribute."""
        if value is None or value.is_missing:
            return _AxisSample(None, None, {}, True)

        rep: float | None = None
        if value.normalized_value is not None:
            rep = value.normalized_value
        elif value.value_scalar is not None:
            rep = value.value_scalar
        elif value.value_typical is not None:
            rep = value.value_typical
        elif value.normalized_min is not None and value.normalized_max is not None:
            rep = (value.normalized_min + value.normalized_max) / 2.0
        elif value.value_min is not None and value.value_max is not None:
            rep = (value.value_min + value.value_max) / 2.0

        if rep is None:
            return _AxisSample(None, None, {}, True)

        low = value.normalized_min if value.normalized_min is not None else value.value_min
        high = value.normalized_max if value.normalized_max is not None else value.value_max
        bounds: dict[str, float | bool | None] = {
            f"{axis}_min": low,
            f"{axis}_max": high,
            f"{axis}_uncertainty": value.uncertainty,
            f"{axis}_is_interval": low is not None and high is not None,
        }
        return _AxisSample(rep, value.data_quality, bounds, False)

    def _resolve_axis(
        self,
        axis_key: str,
        slug: str | None,
        index_in: IndexIn | None,
        variables: dict[int, dict[str, float]],
    ) -> tuple[MapAxisOut, str, AxisGetter]:
        """Build one axis's metadata, its display label, and its per-material sample.

        ``variables`` is the whole request's material→canonical-values snapshot
        (:meth:`_material_variables`), computed once and shared with the overlay
        index so an index axis and an overlaid index never disagree about a
        material's own values.
        """
        if index_in is not None:
            used, dimension = self._validate_expression(index_in.expression)
            # The grammar form is backend information (D-191): an unnamed index
            # is titled by its reading, "Módulo de Young / Densidade".
            label = index_in.name or friendly_label(
                index_in.expression, self.repo.list_properties()
            )
            meta = MapAxisOut(
                is_index=True,
                property_name=label,
                expression=index_in.expression,
                unit=dimension,
                better_direction=(
                    BetterDirection.HIGHER if index_in.goal == "maximize" else BetterDirection.LOWER
                ),
                allows_log_scale=True,
            )

            def get_index(material: Material, by_slug: dict) -> _AxisSample:
                evaluation = evaluate_index(
                    index_in.expression, used, variables.get(material.id, {})
                )
                if evaluation.value is None:
                    return _AxisSample(None, None, {}, True)
                return _AxisSample(evaluation.value, None, {}, False)

            return meta, label, get_index

        definition = self._require_property(slug)  # type: ignore[arg-type]
        meta = MapAxisOut(
            property_slug=definition.slug,
            property_name=definition.name,
            symbol=definition.symbol,
            unit=definition.canonical_unit,
            category=definition.category,
            better_direction=definition.better_direction,
            allows_log_scale=definition.allows_log_scale,
        )

        def get_property(material: Material, by_slug: dict) -> _AxisSample:
            value_obj = self._plottable(by_slug.get(definition.slug))
            if value_obj is None:
                return _AxisSample(None, None, {}, True)
            return _AxisSample(
                value_obj.normalized_value,
                value_obj.data_quality,
                self._bounds(value_obj, definition, axis_key),
                False,
            )

        return meta, definition.name, get_property

    def _map_value_slugs(self, request: PropertyMapRequest) -> list[str] | None:
        """The properties a material map reads from each material, or ``None`` for all (D-231).

        The axes' properties plus every property an index on the map names (an
        index axis or the overlay). Loading only those values gives the same
        map for a fraction of the memory: the full demo catalogue holds ~32
        thousand values, a map reads two to four properties of each material.
        An expression that does not parse, or names something that is not a
        property, falls back to every value, so the validation further on
        refuses it exactly as before.
        """
        slugs = {slug for slug in (request.x, request.y) if slug}
        expressions = [
            index.expression
            for index in (request.x_index, request.y_index, request.index)
            if index is not None
        ]
        if expressions:
            by_variable = {safe_variable(p.slug): p.slug for p in self.repo.list_properties()}
            for expression in expressions:
                try:
                    names = variables_in(expression)
                except ExpressionError:
                    return None
                for name in names:
                    slug = by_variable.get(name)
                    if slug is None:
                        return None
                    slugs.add(slug)
        return sorted(slugs)

    @staticmethod
    def _material_variables(materials: list[Material]) -> dict[int, dict[str, float]]:
        """Every material's canonical values, keyed by safe variable name.

        Shared by an index axis and the overlay index so both evaluate from the
        same snapshot — the same guarantee D-35 already makes between a saved
        study and a chart, extended to a map whose own axis is an index.
        """
        return {
            m.id: {
                safe_variable(v.property_definition.slug): v.normalized_value
                for v in m.property_values
                if not v.is_missing and v.normalized_value is not None
            }
            for m in materials
        }

    @staticmethod
    def _range(points: list[MapPointOut], axis: str) -> dict[str, float | None]:
        values = [getattr(p, axis) for p in points]
        return {
            "min_value": min(values) if values else None,
            "max_value": max(values) if values else None,
        }

    @staticmethod
    def _plottable(value: MaterialPropertyValue | None) -> MaterialPropertyValue | None:
        """Return the value only if it can be placed on an axis."""
        if value is None or value.is_missing or value.normalized_value is None:
            return None
        return value

    @staticmethod
    def _bounds(
        value: MaterialPropertyValue, definition: PropertyDefinition, axis: str
    ) -> dict[str, float | bool | None]:
        """Convert interval bounds and uncertainty of one axis to canonical units.

        ``value_min``/``value_max``/``uncertainty`` are stored in the *original*
        unit; the axis is drawn in the canonical one. Bounds are absolute values
        (plain conversion) while the uncertainty is a difference (offset-aware
        conversion), so ±5 °C stays ±5 K instead of becoming ±278 K.

        A conversion failure degrades to "no error bar" rather than failing the
        whole chart — the point itself is already normalised and trustworthy.
        """
        source_unit = value.original_unit or definition.canonical_unit
        canonical = definition.canonical_unit

        def absolute(raw: float | None) -> float | None:
            if raw is None:
                return None
            try:
                converted, _ = to_canonical(raw, source_unit, canonical)
            except UnitError:
                return None
            return converted

        def difference(raw: float | None) -> float | None:
            if raw is None:
                return None
            try:
                return to_canonical_delta(raw, source_unit, canonical)
            except UnitError:
                return None

        low = absolute(value.value_min)
        high = absolute(value.value_max)
        return {
            f"{axis}_min": low,
            f"{axis}_max": high,
            f"{axis}_uncertainty": difference(value.uncertainty),
            f"{axis}_is_interval": low is not None and high is not None,
        }

    @staticmethod
    def _envelopes(
        points: list[MapPointOut], scale: str, shape: str = "hull"
    ) -> list[ClassEnvelopeOut]:
        """Convex hull or fitted ellipse per class, computed in the space the
        chart displays.

        The ellipse is drawn as a *cloud*, the way an Ashby chart is read: a
        little air around the outermost grade, and a floor so a class with one
        or two catalogued materials still reads as a family instead of a dot
        or a stroke. The hull stays literal — it is the shape to pick when the
        question is "exactly which region do these materials occupy".

        Both constants are relative to the span of everything plotted, so they
        mean the same thing on a log axis (where the span is in decades) and a
        linear one, and on a catalogue of five materials or five hundred.
        """
        grouped: dict[str, list[MapPointOut]] = {}
        for point in points:
            grouped.setdefault(point.class_slug, []).append(point)

        def to_space(p: MapPointOut) -> Point:
            return (math.log10(p.x), math.log10(p.y)) if scale == "log" else (p.x, p.y)

        cloud = shape == "ellipse"
        min_semi_axis = 0.0
        if cloud and points:
            in_space = [to_space(p) for p in points]
            span_x = max(q[0] for q in in_space) - min(q[0] for q in in_space)
            span_y = max(q[1] for q in in_space) - min(q[1] for q in in_space)
            min_semi_axis = ELLIPSE_MIN_SEMI_AXIS_FRACTION * max(span_x, span_y)

        def envelope_fn(raw: list[Point]) -> list[Point]:
            if not cloud:
                return convex_hull(raw)
            return fitted_ellipse(raw, pad=ELLIPSE_PAD, min_semi_axis=min_semi_axis)

        envelopes: list[ClassEnvelopeOut] = []
        for class_slug, members in sorted(grouped.items()):
            if scale == "log":
                raw: list[Point] = [(math.log10(p.x), math.log10(p.y)) for p in members]
                polygon = [[10.0**hx, 10.0**hy] for hx, hy in envelope_fn(raw)]
            else:
                polygon = [[hx, hy] for hx, hy in envelope_fn([(p.x, p.y) for p in members])]
            envelopes.append(
                ClassEnvelopeOut(
                    class_slug=class_slug,
                    class_name=members[0].class_name,
                    point_count=len(members),
                    polygon=polygon,
                )
            )
        return envelopes

    # --- movable index line (D-211) --------------------------------------

    def index_line(self, request: IndexLineRequest) -> IndexLineOut:
        """Place one iso-index line where the reader moved it, and split the map by it.

        The line is the map's own overlay (same evaluation, same
        :meth:`_draw_levels`), computed over the same points the map plots —
        so the segment drawn here and the "lado favorável" count of a level
        typed on the map always agree. A ``through`` point arrives in reading
        units and is taken back to canonical by the same rule the map was
        drawn with (:meth:`_map_reading`) before the level is read off the
        expression; the segment goes out in reading units again.
        """
        if request.level is not None and request.through is not None:
            raise ValidationError("Informe o nível M ou um ponto do mapa — nunca os dois.")
        chart = self._material_map_canonical(
            PropertyMapRequest(
                x=request.x,
                y=request.y,
                scale=request.scale,
                class_slugs=request.class_slugs,
                material_ids=request.material_ids,
                include_computed=request.include_computed,
                include_envelopes=False,
                index=request.index,
            )
        )
        overlay = chart.index
        assert overlay is not None  # the request always carries an index
        defined = {p.material_id: p.index_value for p in chart.points if p.index_value is not None}
        undefined = sorted(p.material_id for p in chart.points if p.index_value is None)
        out = IndexLineOut(
            available=False,
            dimension=overlay.dimension,
            orientation=overlay.orientation,
            slope=overlay.slope,
            undefined_ids=undefined,
            steps=level_steps(list(defined.values())),
        )
        if not overlay.available:
            out.unavailable_reason = overlay.unavailable_reason
            return out
        line = index_line(
            request.index.expression, safe_variable(request.x), safe_variable(request.y)
        )

        rx, _ = self._map_reading(request.x)
        ry, _ = self._map_reading(request.y)
        if request.through is not None:
            cx = self._canonical(request.through.x, rx)
            cy = self._canonical(request.through.y, ry)
            level = line.level_at(cx, cy)
            if level is None:
                raise ValidationError("O índice não tem valor definido neste ponto do mapa.")
        elif request.level is not None:
            level = request.level
        else:
            level = median_level(list(defined.values()))
            if level is None:
                out.unavailable_reason = "Nenhum material do mapa tem o índice definido."
                return out

        drawn = self._draw_levels(line, [(level, None, None)], chart.points, overlay.goal, defined)
        out.value = level
        out.step_index = nearest_step(out.steps, level)
        if not drawn:
            out.unavailable_reason = "Este nível não cruza o intervalo de dados do mapa."
            return out
        better = set(drawn[0].superior_material_ids)
        # D-269: the side is part of the answer, like the slope (ADR 0004).
        out.better_side = line.better_side(overlay.goal)
        if out.better_side is not None:
            out.better_side_label = BETTER_SIDE_LABELS[out.better_side]
        out.available = True
        out.better_ids = sorted(better)
        out.worse_ids = sorted(mid for mid in defined if mid not in better)
        out.points = [
            [self._read(px, rx), self._read(py, ry)]  # type: ignore[misc]
            for px, py in drawn[0].points
        ]
        out.handle = segment_handle(out.points, request.scale == "log")
        # D-292: the "melhor para cá" arrow, in the map's scale like the handle.
        if out.better_side in ("above", "below"):
            along = [self._read(p.y, ry) for p in chart.points]
        else:
            along = [self._read(p.x, rx) for p in chart.points]
        span = (min(along), max(along)) if along else None
        out.better_arrow = better_arrow(out.handle, out.better_side, span, request.scale == "log")
        return out

    @staticmethod
    def _canonical(value: float, reading: Reading | None) -> float:
        if reading is None:
            return value
        converted, _method = to_canonical(value, reading.unit, reading.canonical_unit)
        return converted

    @staticmethod
    def _read(value: float, reading: Reading | None) -> float:
        return reading.value(value) if reading is not None else value  # type: ignore[return-value]

    # --- classic map presets (D-211) -------------------------------------

    def map_presets(self) -> list[MapPresetOut]:
        """The classic Ashby charts, each marked available or not for this catalogue."""
        properties = {p.slug: p for p in self.repo.list_properties()}
        indices = {i.slug: i for i in self.repo.list_performance_indices()}
        out: list[MapPresetOut] = []
        for preset in MAP_PRESETS:
            needed = [preset.x, preset.y]
            index_out: MapPresetIndexOut | None = None
            if preset.index is not None:
                needed += [
                    slug
                    for slug in sorted(variables_in(preset.index.expression))
                    if slug not in needed
                ]
                catalogued = indices.get(preset.index.slug) if preset.index.slug else None
                same = catalogued is not None and _same_expression(
                    catalogued.expression, preset.index.expression
                )
                index_out = MapPresetIndexOut(
                    name=catalogued.name if same and catalogued else preset.index.name,
                    expression=preset.index.expression,
                    goal=preset.index.goal,
                    slug=preset.index.slug if same else None,
                )
            missing = [slug for slug in needed if slug not in properties]
            out.append(
                MapPresetOut(
                    slug=preset.slug,
                    name=preset.name,
                    description=preset.description,
                    x=preset.x,
                    y=preset.y,
                    x_name=properties[preset.x].name if preset.x in properties else None,
                    y_name=properties[preset.y].name if preset.y in properties else None,
                    scale=preset.scale,
                    index=index_out,
                    available=not missing,
                    missing_properties=missing,
                )
            )
        return out

    # --- index overlay ----------------------------------------------------

    def _index_overlay(
        self,
        request: PropertyMapRequest,
        points: list[MapPointOut],
        variables: dict[int, dict[str, float]],
        notes: list[str],
    ) -> IndexOverlayOut | None:
        if request.index is None:
            return None
        # Guaranteed by property_map's own guard: the overlay is only ever
        # requested alongside two property axes, never an axis that is itself
        # an index (see the "Não é possível sobrepor..." check).
        assert request.x is not None and request.y is not None

        expression = request.index.expression
        used, dimension = self._validate_expression(expression)
        properties = self.repo.list_properties()
        names = {safe_variable(p.slug): p.name for p in properties}

        evaluations: dict[int, IndexEvaluation] = {
            point.material_id: evaluate_index(
                expression, used, variables.get(point.material_id, {}), names
            )
            for point in points
        }
        for point in points:
            evaluation = evaluations[point.material_id]
            point.index_value = evaluation.value
            point.index_undefined_reason = evaluation.undefined_reason

        defined = {mid: e.value for mid, e in evaluations.items() if e.value is not None}
        overlay = IndexOverlayOut(
            name=request.index.name or friendly_label(expression, properties),
            expression=expression,
            goal=request.index.goal,
            dimension=dimension,
            available=False,
            defined_count=len(defined),
            undefined_count=len(evaluations) - len(defined),
        )

        try:
            line = index_line(expression, safe_variable(request.x), safe_variable(request.y))
        except ExpressionError as exc:
            overlay.unavailable_reason = str(exc)
            return overlay

        overlay.orientation = line.orientation
        overlay.slope = line.slope

        levels = self._collect_levels(request, defined, points, notes)
        overlay.levels = self._draw_levels(line, levels, points, request.index.goal, defined)
        overlay.available = True
        if not overlay.levels and levels:
            overlay.available = False
            overlay.unavailable_reason = (
                "Nenhum nível pôde ser traçado no intervalo de dados do mapa."
            )
        return overlay

    def _validate_expression(self, expression: str) -> tuple[set[str], str]:
        """Validate the expression against the property catalogue; return vars + dimension."""
        properties = {p.slug: p for p in self.repo.list_properties()}
        var_to_slug = {safe_variable(slug): slug for slug in properties}
        try:
            used = validate_names(expression, set(var_to_slug))
            dimension = result_dimension(
                expression,
                {var: properties[var_to_slug[var]].canonical_unit for var in used},
            )
        except ExpressionError as exc:
            raise ValidationError(str(exc)) from exc
        return used, dimension

    @staticmethod
    def _collect_levels(
        request: PropertyMapRequest,
        defined: dict[int, float],
        points: list[MapPointOut],
        notes: list[str],
    ) -> list[tuple[float, int | None, str | None]]:
        """Assemble the requested iso-index levels as ``(value, material_id, name)``."""
        names = {p.material_id: p.material_name for p in points}
        requested: list[tuple[float, int | None, str | None]] = []

        for material_id in request.index_level_material_ids:
            value = defined.get(material_id)
            if value is None:
                notes.append(
                    f"Sem linha de índice para o material {material_id}: índice indefinido "
                    "ou material fora do mapa."
                )
                continue
            requested.append((value, material_id, names.get(material_id)))

        for value in request.index_levels:
            if math.isfinite(value):
                requested.append((value, None, None))

        deduplicated: list[tuple[float, int | None, str | None]] = []
        for level in requested:
            if not any(
                math.isclose(level[0], kept[0], rel_tol=_LEVEL_TOLERANCE, abs_tol=0.0)
                for kept in deduplicated
            ):
                deduplicated.append(level)

        if len(deduplicated) > MAX_INDEX_LEVELS:
            notes.append(
                f"{len(deduplicated) - MAX_INDEX_LEVELS} linha(s) de índice além do limite de "
                f"{MAX_INDEX_LEVELS} não foram traçadas."
            )
            deduplicated = deduplicated[:MAX_INDEX_LEVELS]
        return deduplicated

    @staticmethod
    def _span(values: list[float]) -> tuple[float, float] | None:
        """Positive drawing span for a coordinate, widened when degenerate."""
        positive = [v for v in values if v > 0]
        if not positive:
            return None
        low, high = min(positive), max(positive)
        if low == high:
            return low / _HALF_DECADE, high * _HALF_DECADE
        return low, high

    @classmethod
    def _draw_levels(
        cls,
        line: IndexLine,
        levels: list[tuple[float, int | None, str | None]],
        points: list[MapPointOut],
        goal: str,
        defined: dict[int, float],
    ) -> list[IndexLevelOut]:
        """Turn each level into a drawable two-point segment.

        Index lines live on the positive quadrant (a power law with a fractional
        exponent has no real branch elsewhere), so the span is taken over the
        positive plotted coordinates only.

        Each orientation needs only the span it actually spends: an oblique line
        is sampled at the two extreme abscissas, while a vertical one takes its
        abscissa from the level itself and needs only somewhere on the y axis to
        stretch between.
        """
        x_span = cls._span([p.x for p in points])
        y_span = cls._span([p.y for p in points])
        if y_span is None:
            return []
        is_vertical = line.orientation == "vertical"
        if not is_vertical and x_span is None:
            return []

        drawn: list[IndexLevelOut] = []
        for value, material_id, material_name in levels:
            if is_vertical:
                x = line.x_for_level(value)
                if x is None:
                    continue
                segment = [[x, y_span[0]], [x, y_span[1]]]
            else:
                ends = [line.y_for_x(value, x) for x in x_span]  # type: ignore[union-attr]
                if any(end is None for end in ends):
                    continue
                segment = [[x_span[i], ends[i]] for i in range(2)]  # type: ignore[list-item]

            superior = sorted(
                mid
                for mid, index_value in defined.items()
                if (index_value >= value if goal == "maximize" else index_value <= value)
            )
            drawn.append(
                IndexLevelOut(
                    value=value,
                    material_id=material_id,
                    material_name=material_name,
                    points=segment,
                    superior_material_ids=superior,
                )
            )
        return drawn

    # --- comparison -------------------------------------------------------

    def compare(self, request: CompareRequest) -> CompareOut:
        property_slugs = _unique(request.property_slugs)
        material_ids = _unique(request.material_ids)

        definitions = {p.slug: p for p in self.repo.list_properties()}
        unknown_properties = [slug for slug in property_slugs if slug not in definitions]
        if unknown_properties:
            raise NotFoundError(f"Propriedades não encontradas: {', '.join(unknown_properties)}")

        materials = {m.id: m for m in self.repo.list_materials(material_ids=material_ids)}
        unknown_materials = [str(mid) for mid in material_ids if mid not in materials]
        if unknown_materials:
            raise NotFoundError(
                f"Materiais não encontrados ou inativos: {', '.join(unknown_materials)}"
            )

        # Requested order is preserved: it may carry meaning (a ranking).
        ordered = [materials[mid] for mid in material_ids]

        # P2: a reference outside the table would have the rows measured against
        # something the reader cannot see — every percentage would be
        # uncheckable. So it has to be one of the compared materials.
        reference_id = request.reference_id
        if reference_id is not None and reference_id not in materials:
            raise ValidationError(
                "A referência precisa ser um dos materiais comparados: " f"{reference_id}"
            )
        method = Normalization(request.normalization)
        notes: list[str] = []

        values_by_material = {
            material.id: {v.property_definition.slug: v for v in material.property_values}
            for material in ordered
        }
        raw: dict[str, dict[int, MaterialPropertyValue]] = {}
        for slug in property_slugs:
            column: dict[int, MaterialPropertyValue] = {}
            for material in ordered:
                value = self._plottable(values_by_material[material.id].get(slug))
                if value is not None:
                    column[material.id] = value
            raw[slug] = column

        normalized: dict[str, dict[int, float]] = {}
        axes: list[CompareAxisOut] = []
        for slug in property_slugs:
            definition = definitions[slug]
            column = raw[slug]
            present_ids = list(column)
            values = [column[mid].normalized_value for mid in present_ids]

            direction = (
                Direction.MIN
                if definition.better_direction is BetterDirection.LOWER
                else Direction.MAX
            )
            scores = normalize_column([float(v) for v in values], direction, method)  # type: ignore[arg-type]
            normalized[slug] = dict(zip(present_ids, scores, strict=True))

            missing_ids = [m.id for m in ordered if m.id not in column]
            if missing_ids:
                notes.append(
                    f"'{definition.name}' está ausente em {len(missing_ids)} material(is); "
                    "esses pontos ficam em branco no radar, nas coordenadas paralelas e no heatmap."
                )
            if len(values) > 1 and len(set(values)) == 1:
                notes.append(
                    f"Todos os valores de '{definition.name}' são iguais: a normalização "
                    "atribui 1,0 a todos, sem diferenciar os materiais."
                )
            if definition.better_direction is BetterDirection.NEUTRAL:
                notes.append(
                    f"'{definition.name}' não tem direção preferida: a escala normalizada "
                    "indica posição relativa, não mérito."
                )

            axes.append(
                CompareAxisOut(
                    property_slug=slug,
                    property_name=definition.name,
                    symbol=definition.symbol,
                    unit=definition.canonical_unit,
                    category=definition.category,
                    better_direction=definition.better_direction,
                    allows_log_scale=definition.allows_log_scale,
                    min_value=min(values) if values else None,  # type: ignore[type-var]
                    max_value=max(values) if values else None,  # type: ignore[type-var]
                    present_count=len(values),
                    missing_material_ids=missing_ids,
                    best_material_ids=best_ids(
                        {mid: float(column[mid].normalized_value) for mid in present_ids},  # type: ignore[arg-type]
                        definition.better_direction.value,
                    ),
                    all_equal=len(values) > 1 and len(set(values)) == 1,
                )
            )

        # Whether a *ratio* means anything is a fact about the unit, so it is
        # settled once per property rather than re-derived in every cell.
        ratio_scale = {
            slug: is_ratio_scale(definitions[slug].canonical_unit) for slug in property_slugs
        }
        # A leitura é resolvida ao lado de `ratio_scale` e **não entra nele**: um
        # é sobre como o número aparece, o outro sobre se uma razão entre dois
        # números significa algo. Confundi-los faria uma escolha de leitura
        # ligar ou desligar a coluna de diferença percentual.
        readings = readings_for([definitions[slug] for slug in property_slugs], self.unit_choices)
        threshold = request.highlight_threshold_pct
        for axis in axes:
            spread, state = spread_pct(
                [float(column_value.normalized_value) for column_value in raw[axis.property_slug].values()],  # type: ignore[arg-type]
                ratio_scale=ratio_scale[axis.property_slug],
            )
            axis.spread_pct = spread
            axis.spread_state = state
            axis.exceeds_threshold = exceeds(spread, threshold)
        for slug in property_slugs:
            if reference_id is not None and not ratio_scale[slug]:
                notes.append(
                    f"'{definitions[slug].name}' está numa escala sem zero verdadeiro "
                    f"({definitions[slug].canonical_unit}): uma diferença percentual não "
                    "significa nada ali e não é calculada."
                )

        rows = [
            CompareMaterialOut(
                material_id=material.id,
                name=material.name,
                class_name=material.material_class.name,
                class_slug=material.material_class.slug,
                is_demo=material.is_demo,
                cells=[
                    self._cell(
                        slug,
                        raw[slug].get(material.id),
                        normalized[slug].get(material.id),
                        difference=self._difference(
                            value=raw[slug].get(material.id),
                            reference=raw[slug].get(reference_id) if reference_id else None,
                            reference_id=reference_id,
                            material_id=material.id,
                            ratio_scale=ratio_scale[slug],
                        ),
                        reading=readings[slug],
                    )
                    for slug in property_slugs
                ],
                complete=all(material.id in raw[slug] for slug in property_slugs),
            )
            for material in ordered
        ]

        # D-128: a cell is flagged on its own difference from the reference.
        if threshold is not None:
            for row in rows:
                for cell in row.cells:
                    cell.exceeds_threshold = exceeds(cell.difference_pct, threshold)

        computed = self._computed_columns(request.computed, ordered, threshold)
        return CompareOut(
            normalization=method.value,
            properties=axes,
            materials=rows,
            threshold_pct=threshold,
            computed=computed,
            notes=notes,
        )

    def _computed_columns(
        self,
        indices: Sequence[IndexIn],
        materials: list[Material],
        threshold: float | None = None,
    ) -> list[ComputedColumnOut]:
        """Evaluate each requested index for every compared material (D-128).

        Same validator, evaluator and variable snapshot as the property maps:
        an index here and on a map can never disagree. A material without any
        input gets the evaluator's written reason, never a zero.
        """
        variables = self._material_variables(materials)
        properties = self.repo.list_properties()
        units = {safe_variable(p.slug): p.canonical_unit for p in properties}
        names = {safe_variable(p.slug): p.name for p in properties}
        columns: list[ComputedColumnOut] = []
        for index in indices:
            used, dimension = self._validate_expression(index.expression)
            values: list[ComputedValueOut] = []
            for material in materials:
                evaluation = evaluate_index(
                    index.expression, used, variables.get(material.id, {}), names
                )
                values.append(
                    ComputedValueOut(
                        material_id=material.id,
                        value=evaluation.value,
                        undefined_reason=evaluation.undefined_reason,
                    )
                )
            defined_values = [v.value for v in values if v.value is not None]
            defined = len(defined_values)
            # A percentage of an index only means something when the index keeps
            # a true zero: no + or -, and every input on a ratio scale.
            spread, spread_state = spread_pct(
                defined_values,
                ratio_scale=is_multiplicative(index.expression)
                and all(is_ratio_scale(units[var]) for var in used),
            )
            columns.append(
                ComputedColumnOut(
                    name=index.name or friendly_label(index.expression, properties),
                    expression=index.expression,
                    goal=index.goal,
                    dimension=dimension,
                    variables=sorted(used),
                    values=values,
                    defined_count=defined,
                    undefined_count=len(values) - defined,
                    spread_pct=spread,
                    spread_state=spread_state,
                    exceeds_threshold=exceeds(spread, threshold),
                )
            )
        return columns

    @staticmethod
    def _difference(
        *,
        value: MaterialPropertyValue | None,
        reference: MaterialPropertyValue | None,
        reference_id: int | None,
        material_id: int,
        ratio_scale: bool,
    ) -> tuple[float | None, DifferenceState]:
        """The percentage difference from the reference, or why there is none.

        The order of these tests is the order a reader would ask them in, and
        each one returns a *named* absence rather than a blank: a cell with no
        value and a cell whose unit has no true zero look identical on screen and
        mean nothing alike (D-24).
        """
        if reference_id is None:
            return None, "sem_referencia"
        if material_id == reference_id:
            # Zero by definition — and saying "this is the reference" is more
            # use to a reader than printing 0 %, which invites the question.
            return None, "referencia"
        if not ratio_scale:
            return None, "escala_sem_zero"
        if reference is None or reference.normalized_value is None:
            return None, "referencia_ausente"
        if value is None or value.normalized_value is None:
            return None, "valor_ausente"
        base = float(reference.normalized_value)
        if base == 0:
            return None, "referencia_zero"
        return (float(value.normalized_value) - base) / base * 100.0, "calculada"

    @staticmethod
    def _cell(
        slug: str,
        value: MaterialPropertyValue | None,
        normalized: float | None,
        difference: tuple[float | None, DifferenceState] = (None, "sem_referencia"),
        reading: Reading | None = None,
    ) -> CompareCellOut:
        """Uma célula da tabela, com a leitura ao lado do registro (D-70).

        `difference_pct` **não** recebe a leitura, e não é esquecimento: ela já
        chega pronta, calculada sobre o canônico, e é sobre o canônico que ela
        tem de ser calculada. Ver a nota em `CompareCellOut.difference_pct`.
        """
        difference_pct, difference_state = difference
        display = reading.read(value) if (reading is not None and value is not None) else {}
        display.pop("display_typical", None)
        if value is None:
            return CompareCellOut(
                property_slug=slug,
                is_missing=True,
                difference_pct=difference_pct,
                difference_state=difference_state,
                display_unit=reading.unit if reading is not None else None,
            )
        return CompareCellOut(
            property_slug=slug,
            is_missing=False,
            difference_pct=difference_pct,
            difference_state=difference_state,
            **display,
            value=value.normalized_value,
            normalized=normalized,
            value_min=value.value_min,
            value_max=value.value_max,
            original_value=(
                value.value_scalar if value.value_scalar is not None else value.value_typical
            ),
            original_unit=value.original_unit,
            conversion_method=value.conversion_method,
            uncertainty=value.uncertainty,
            data_quality=value.data_quality,
            source_label=value.source.label if value.source else None,
            measurement_condition=value.measurement_condition,
        )

    # --- shared lookups ---------------------------------------------------

    def _require_property(self, slug: str) -> PropertyDefinition:
        definition = self.repo.get_property(slug)
        if definition is None:
            raise NotFoundError(f"Propriedade não encontrada: {slug}")
        return definition

    def _require_process_attribute(self, slug: str) -> ProcessAttributeDefinition:
        definition = self.repo.get_process_attribute(slug)
        if definition is None:
            raise NotFoundError(f"Atributo de processo não encontrado: {slug}")
        return definition

    def _require_classes(self, slugs: list[str]) -> None:
        if not slugs:
            return
        unknown = sorted(set(slugs) - self.repo.existing_class_slugs(slugs))
        if unknown:
            raise NotFoundError(f"Classes desconhecidas: {', '.join(unknown)}")

    def _require_process_classes(self, slugs: list[str]) -> None:
        if not slugs:
            return
        unknown = sorted(set(slugs) - self.repo.existing_process_class_slugs(slugs))
        if unknown:
            raise NotFoundError(f"Classes de processo desconhecidas: {', '.join(unknown)}")


def _same_expression(left: str, right: str) -> bool:
    """Whether two index expressions are the same text once whitespace is ignored."""
    return "".join(left.split()) == "".join(right.split())


def _unique(items: Sequence[T]) -> list[T]:
    """Deduplicate while preserving the caller's order."""
    seen: set[T] = set()
    result: list[T] = []
    for item in items:
        if item not in seen:
            seen.add(item)
            result.append(item)
    return result
