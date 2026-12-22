"""ORM rows of composition and designation -> the export value objects (TM2-d)."""

from __future__ import annotations

from app.calculations.atomic_percent import AtomicComposition, derive_atomic_percent
from app.domain.composition import EntryFacts
from app.domain.designation import system_label
from app.exporters.identity import CompositionLine, DesignationLine
from app.models.material import Material


def _atomic_by_condition(material: Material) -> dict[str | None, AtomicComposition]:
    """The derived atomic percent of each condition's composition (D-117, D-299).

    The same calculation the sheet shows, made here on every export and never
    stored: a composition that does not close at 100 % has none, with the reason.
    """
    entries: dict[str | None, list[tuple[str, EntryFacts]]] = {}
    for row in material.composition:
        entries.setdefault(row.condition_label, []).append(
            (
                row.element,
                EntryFacts(
                    is_balance=row.is_balance,
                    is_missing=row.is_missing,
                    normalized_min=row.normalized_min,
                    normalized_max=row.normalized_max,
                    normalized_nominal=row.normalized_nominal,
                ),
            )
        )
    return {label: derive_atomic_percent(rows) for label, rows in entries.items()}


def composition_lines(material: Material) -> list[CompositionLine]:
    lines: list[CompositionLine] = []
    atomic = _atomic_by_condition(material)
    for entry in material.composition:
        if entry.is_balance:
            state = "resto"
        elif entry.is_missing:
            state = "ausente"
        else:
            state = "faixa"
        derived = atomic[entry.condition_label]
        share = next((r for r in derived.rows if r.element == entry.element), None)
        lines.append(
            CompositionLine(
                element=entry.element,
                state=state,
                minimum=entry.normalized_min,
                maximum=entry.normalized_max,
                nominal=entry.normalized_nominal,
                data_quality=entry.data_quality.value,
                source_label=entry.source.label,
                citation=entry.citation,
                # A demo source makes the row fictitious too (D-104 rule).
                is_demo=entry.is_demo or entry.source.is_demo,
                condition_label=entry.condition_label,
                atomic_min=share.atomic_min if share else None,
                atomic_max=share.atomic_max if share else None,
                atomic_absence=derived.message,
            )
        )
    return lines


def designation_lines(material: Material) -> list[DesignationLine]:
    return [
        DesignationLine(
            system_label=system_label(d.system),
            code=d.code,
            region=d.region,
            source_label=d.source.label,
            citation=d.citation,
            is_demo=d.is_demo or d.source.is_demo,
        )
        for d in material.designations
    ]
