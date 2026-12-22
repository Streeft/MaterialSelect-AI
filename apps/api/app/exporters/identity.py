"""Composition and designations as text, for every export (D-105, TM2-d).

One module so a spreadsheet, an HTML report and a CAE card write the same
sentence for the same row. It holds **no** escaping: ``cells.py`` neutralises a
formula for spreadsheets, ``html.escape`` neutralises markup, and the CAE
renderers fold to ASCII or escape as XML. Each renderer applies its own; none
of that is repeated here (CLAUDE.md, escape per format).

Rules carried from D-105:

* No composition row is "sem composição cadastrada", never 0 % of anything.
* The balance is declared by the source, never ``100 - sum``.
* A bound the source did not write is not written either: ``C <= 0.08`` has no
  minimum, and that is not 0.
* A row the source declared absent says so.
* A row with no condition (TM2-c, D-117) says "sem condição declarada" in the
  condition column — written, never a blank cell.
"""

from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass

from app.exporters.cells import format_number
from app.exporters.report import Sheet

NO_COMPOSITION = "sem composição cadastrada"
NO_DESIGNATION = "sem designação cadastrada"
BALANCE_TEXT = "resto (declarado pela fonte, não calculado)"
ABSENT_TEXT = "ausente (declarado pela fonte)"
NO_CONDITION = "sem condição declarada"
LE = "≤"
GE = "≥"


@dataclass(frozen=True)
class CompositionLine:
    """One element row, in mass percent (the canonical unit)."""

    element: str
    #: ``faixa``, ``resto`` or ``ausente`` — the states of ``CompositionEntryOut``.
    state: str
    minimum: float | None
    maximum: float | None
    nominal: float | None
    data_quality: str
    source_label: str
    citation: str | None = None
    is_demo: bool = False
    #: The condition the source states the row for (TM2-c); ``None`` = none.
    condition_label: str | None = None
    #: D-299: atomic percent derived from the whole composition (D-117), or why not.
    atomic_min: float | None = None
    atomic_max: float | None = None
    atomic_absence: str | None = None


@dataclass(frozen=True)
class DesignationLine:
    system_label: str
    code: str
    region: str | None
    source_label: str
    citation: str | None = None
    is_demo: bool = False


def content_text(line: CompositionLine, *, ascii_only: bool = False) -> str:
    """The content of one element in mass percent, as the source stated it."""
    if line.state == "resto":
        return BALANCE_TEXT
    if line.state == "ausente":
        return ABSENT_TEXT
    le, ge = ("<=", ">=") if ascii_only else (LE, GE)
    lo, hi, nom = line.minimum, line.maximum, line.nominal
    if lo is not None and hi is not None:
        text = format_number(lo) if lo == hi else f"{format_number(lo)} a {format_number(hi)}"
    elif hi is not None:
        text = f"{le} {format_number(hi)}"
    elif lo is not None:
        text = f"{ge} {format_number(lo)}"
    else:
        assert nom is not None  # CHECK ck_material_composition_has_number
        return f"nominal {format_number(nom)} %"
    if nom is not None and not (lo is not None and lo == hi):
        text += f"; nominal {format_number(nom)}"
    return f"{text} %"


def _share(value: float) -> str:
    return format_number(round(value, 3))


def atomic_text(line: CompositionLine) -> str:
    """The derived atomic percent of one element, or the written absence."""
    if line.atomic_min is None or line.atomic_max is None:
        reason = (line.atomic_absence or "").rstrip(".")
        return f"ausente: {reason}" if reason else "ausente"
    low, high = _share(line.atomic_min), _share(line.atomic_max)
    return f"{low} %" if low == high else f"{low} a {high} %"


def atomic_summary(lines: Sequence[CompositionLine]) -> str:
    """One line for a deck: every element's atomic percent, or each reason once."""
    if not lines:
        return NO_COMPOSITION
    parts: list[str] = []
    for line in lines:
        where = f" [{line.condition_label}]" if line.condition_label else ""
        if line.atomic_min is None:
            part = f"{atomic_text(line)}{where}"
            if part in parts:
                continue
        else:
            part = f"{line.element} {atomic_text(line)}{where}"
        parts.append(part)
    return "; ".join(parts)


def composition_summary(lines: Sequence[CompositionLine], *, ascii_only: bool = False) -> str:
    """One line (``ascii_only`` for solver decks, which fold ``≤`` away): ``Fe resto (...); Cr 16 a 18 %``; or the written absence."""
    if not lines:
        return NO_COMPOSITION
    return "; ".join(
        f"{line.element} {content_text(line, ascii_only=ascii_only)}"
        + (f" [{line.condition_label}]" if line.condition_label else "")
        for line in lines
    )


def designation_summary(lines: Sequence[DesignationLine]) -> str:
    if not lines:
        return NO_DESIGNATION
    out = []
    for line in lines:
        region = f" ({line.region})" if line.region else ""
        out.append(f"{line.system_label} {line.code}{region}")
    return "; ".join(out)


def composition_sheet(
    items: Sequence[tuple[str, Sequence[CompositionLine]]],
) -> Sheet:
    """A material with no row still appears, with the absence written."""
    rows: list[list[object]] = []
    for name, lines in items:
        if not lines:
            rows.append([name, "—", "—", NO_COMPOSITION, "—", "—", "—", "—"])
            continue
        for line in lines:
            rows.append(
                [
                    name,
                    line.element,
                    line.condition_label or NO_CONDITION,
                    content_text(line),
                    atomic_text(line),
                    line.data_quality,
                    line.source_label,
                    line.citation or "—",
                ]
            )
    return Sheet(
        name="Composição",
        header=[
            "Material",
            "Elemento",
            "Condição",
            "Teor (% em massa)",
            "% atômica (derivada)",
            "Qualidade do dado",
            "Fonte",
            "Citação",
        ],
        rows=rows,
        notes=[
            "Teor em % em massa, como a fonte o declarou (faixa, limite, nominal). "
            "'resto' é declarado pela fonte, nunca calculado como 100 menos a soma. "
            "Elemento que a composição não lista é desconhecido, não 0 %. "
            "Material sem composição aparece como 'sem composição cadastrada'. "
            "Cada condição (fundido, laminado…) é uma composição própria; "
            "'sem condição declarada' é a composição que a fonte não atrelou a condição.",
            "A % atômica é calculada a partir da % em massa e dos pesos atômicos da IUPAC. "
            "Ela só existe quando a composição fecha em 100 %. Sem isso, o motivo vai escrito.",
        ],
    )


def designation_sheet(
    items: Sequence[tuple[str, Sequence[DesignationLine]]],
) -> Sheet:
    rows: list[list[object]] = []
    for name, lines in items:
        if not lines:
            rows.append([name, "—", NO_DESIGNATION, "—", "—", "—"])
            continue
        for line in lines:
            rows.append(
                [
                    name,
                    line.system_label,
                    line.code,
                    line.region or "—",
                    line.source_label,
                    line.citation or "—",
                ]
            )
    return Sheet(
        name="Designações",
        header=[
            "Material",
            "Sistema",
            "Código",
            "Região",
            "Fonte",
            "Citação",
        ],
        rows=rows,
        notes=[
            "Designação pertence a um único registro: dois materiais com o mesmo "
            "código não são declarados o mesmo material."
        ],
    )
