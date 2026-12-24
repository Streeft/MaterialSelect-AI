"""Chemical composition: how a row is built, and how a search condition reads it (D-105).

A composition is a list of elements, each with what the source said about its
mass fraction: a range ``[mín., máx.]``, only a maximum ("C ≤ 0,08"), only a
minimum ("Cu ≥ 99,9"), a nominal value, or one of two states that carry no
number at all — **balance** ("Fe: resto") and **declared absent**.

Three rules the rest of the system relies on, all enforced here:

1. **Balance is declared, never computed.** ``100 − Σ`` would be a number the
   source never wrote, inheriting every rounding and every element it did not
   list. A balance row has no numeric field, by construction and by ``CHECK``.
2. **Absence is absence (D-24, principle 3).** A material with no composition
   row is not "0 % of everything", and an element a composition does not list
   is not 0 % either: standards list the elements they control. A search over
   such a material is *undetermined* — it does not pass, under ``NOT`` neither —
   and the response counts it.
3. **A range is read by reach.** See ``admitted_interval`` and ``evaluate``.

A material may hold more than one composition, one per **condition** the
source states it for — "fundido", "laminado" (TM2-c, D-117). ``condition_label``
``None`` is "no condition stated", a composition of its own. A search that
names no condition reads every composition of the material and joins their
verdicts by Kleene ``OR`` (``evaluate_material``): reach over every product
the material is sold as, so ``NOT comp:Cr<12`` still is the guarantee — in
every condition.

Everything here is pure: no session, no SQL. The repository asks this module
for a verdict per material and compiles only the answer.
"""

from __future__ import annotations

import enum
import math
import re
import unicodedata
from collections.abc import Iterable, Mapping
from dataclasses import dataclass

from app.calculations.units import UnitError, to_canonical
from app.domain.elements import Element, element_for

#: Composition is stored as mass percent. "percent" is Pint's name for 1/100.
CANONICAL_UNIT = "percent"

#: The units a composition may be written in, as a source writes them, mapped to
#: the Pint unit the conversion uses. The basis is **mass**; a composition is
#: never *stored* in atomic percent, because turning it into mass percent needs
#: every other element's fraction and atomic mass — a calculation over the whole
#: row, not a unit conversion. A *search* may ask in atomic percent (D-305): the
#: number compared is then the derived one of ``calculations.atomic_percent``.
UNIT_ALIASES: dict[str, str] = {
    "%": "percent",
    "percent": "percent",
    "wt%": "percent",
    "wt.%": "percent",
    "% massa": "percent",
    "% (massa)": "percent",
    "%m": "percent",
    "ppm": "ppm",
    "ppm (massa)": "ppm",
    "fração mássica": "dimensionless",
    "dimensionless": "dimensionless",
}


class CompositionError(ValueError):
    """A composition row or condition that cannot be used. Message in Portuguese."""


def resolve_element(raw: str) -> Element:
    element = element_for(raw)
    if element is None:
        raise CompositionError(f"'{raw.strip()}' não é símbolo de elemento químico.")
    return element


@dataclass(frozen=True)
class NormalizedComposition:
    """One row, ready to be written: original values kept, canonical ones added.

    ``value_*`` are what the source wrote, in ``original_unit``;
    ``normalized_*`` are mass percent. Every numeric field is ``None`` for a
    balance or a declared-absent row — never 0.
    """

    element: str
    is_balance: bool = False
    is_missing: bool = False
    #: The condition the source states this row for (TM2-c); ``None`` = none.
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


#: Longest condition label a row may carry (also the column's ``CHECK``).
CONDITION_LABEL_MAX = 60


def normalize_condition_label(raw: str | None) -> str | None:
    """The condition as stored: trimmed, inner whitespace collapsed; blank is ``None``.

    Case and accents are kept as the source wrote them ("Laminado a quente");
    two labels that differ only in them are the same condition, which
    ``condition_key`` decides and ``validate_composition`` enforces.
    """
    if raw is None:
        return None
    label = " ".join(raw.split())
    if not label:
        return None
    if len(label) > CONDITION_LABEL_MAX:
        raise CompositionError(
            f"Condição '{label[:20]}…' passa de {CONDITION_LABEL_MAX} caracteres."
        )
    if "@" in label or '"' in label:
        raise CompositionError(
            f"Condição '{label}' não pode conter '@' nem aspas: são a sintaxe da busca "
            "(comp:Cr>=12@laminado)."
        )
    return label


def condition_key(label: str | None) -> str | None:
    """How two condition labels are compared: case- and accent-insensitive."""
    if label is None:
        return None
    decomposed = unicodedata.normalize("NFKD", " ".join(label.split()).casefold())
    return "".join(ch for ch in decomposed if not unicodedata.combining(ch))


def _convert(value: float, unit: str) -> tuple[float, str]:
    pint_unit = UNIT_ALIASES.get(unit.strip().casefold())
    if pint_unit is None:
        accepted = ", ".join(sorted(UNIT_ALIASES))
        raise CompositionError(
            f"Unidade de composição não aceita: '{unit}'. Use uma de: {accepted} (base mássica)."
        )
    try:
        return to_canonical(value, pint_unit, CANONICAL_UNIT)
    except UnitError as exc:  # pragma: no cover - the aliases are all convertible
        raise CompositionError(str(exc)) from exc


def build_composition_entry(
    element: str,
    *,
    value_min: float | None = None,
    value_max: float | None = None,
    value_nominal: float | None = None,
    unit: str | None = None,
    is_balance: bool = False,
    is_missing: bool = False,
    condition_label: str | None = None,
) -> NormalizedComposition:
    """Validate one row and convert its numbers to mass percent.

    Raises ``CompositionError`` for an unknown element, a balance or absent row
    that carries a number, a numeric row with no number, an inverted range, a
    nominal outside its range, a value outside 0–100 %, or a condition label
    that is too long or uses the search syntax.
    """
    symbol = resolve_element(element).symbol
    condition = normalize_condition_label(condition_label)
    numbers = (value_min, value_max, value_nominal)
    if is_balance and is_missing:
        raise CompositionError(
            f"{symbol}: um elemento não pode ser resto e ausente ao mesmo tempo."
        )
    if is_balance or is_missing:
        if any(n is not None for n in numbers):
            state = "resto" if is_balance else "ausente"
            raise CompositionError(
                f"{symbol}: um elemento declarado {state} não leva número. Apague o valor ou mude "
                "a declaração."
            )
        return NormalizedComposition(
            element=symbol,
            is_balance=is_balance,
            is_missing=is_missing,
            condition_label=condition,
        )

    if all(n is None for n in numbers):
        raise CompositionError(
            f"{symbol}: informe mínimo, máximo ou valor nominal, ou declare o elemento como resto "
            "ou ausente."
        )
    if unit is None or not unit.strip():
        raise CompositionError(f"{symbol}: falta a unidade da composição. Escolha uma.")
    for n in numbers:
        if n is not None and not math.isfinite(n):
            raise CompositionError(f"{symbol}: o valor precisa ser um número finito.")

    converted: dict[str, float | None] = {}
    method: str | None = None
    for name, value in (("min", value_min), ("max", value_max), ("nominal", value_nominal)):
        if value is None:
            converted[name] = None
            continue
        converted[name], method = _convert(value, unit)

    low, high, nominal = converted["min"], converted["max"], converted["nominal"]
    for value in (low, high, nominal):
        if value is not None and not (0.0 <= value <= 100.0):
            raise CompositionError(f"{symbol}: teor fora de 0–100 % em massa.")
    if low is not None and high is not None and low > high:
        raise CompositionError(f"{symbol}: o mínimo está maior que o máximo. Troque os dois.")
    if nominal is not None and (
        (low is not None and nominal < low) or (high is not None and nominal > high)
    ):
        raise CompositionError(f"{symbol}: valor nominal fora da faixa declarada.")

    return NormalizedComposition(
        element=symbol,
        condition_label=condition,
        value_min=value_min,
        value_max=value_max,
        value_nominal=value_nominal,
        original_unit=unit,
        normalized_min=low,
        normalized_max=high,
        normalized_nominal=nominal,
        canonical_unit=CANONICAL_UNIT,
        conversion_method=method,
    )


def validate_composition(entries: Iterable[NormalizedComposition]) -> None:
    """Rules over a material's whole composition, not over one row.

    Each condition (TM2-c) is a composition of its own, and within one: one row
    per element (two would make a search depend on row order), at most one
    balance (two "the rest" are a contradiction), and the declared minima
    cannot add up past 100 % — a specification no heat could meet. The last is
    a consistency check on what was written, not a balance computation: nothing
    is stored from it. Two labels that differ only in case or accents are one
    condition written twice, and are refused rather than kept apart.
    """
    seen: set[tuple[str | None, str]] = set()
    spelling: dict[str | None, str | None] = {}
    balances: dict[str | None, int] = {}
    minima: dict[str | None, float] = {}
    for entry in entries:
        key = condition_key(entry.condition_label)
        written = spelling.setdefault(key, entry.condition_label)
        if written != entry.condition_label:
            raise CompositionError(
                f"As condições '{written}' e '{entry.condition_label}' diferem só na "
                "grafia: escreva a mesma condição do mesmo jeito."
            )
        where = _in_condition(entry.condition_label)
        if (key, entry.element) in seen:
            raise CompositionError(f"{entry.element} aparece mais de uma vez na composição{where}.")
        seen.add((key, entry.element))
        balances[key] = balances.get(key, 0) + int(entry.is_balance)
        if entry.normalized_min is not None:
            minima[key] = minima.get(key, 0.0) + entry.normalized_min
    for key, count in balances.items():
        if count > 1:
            raise CompositionError(
                f"Só um elemento pode ser declarado como resto{_in_condition(spelling[key])}."
            )
    for key, total in minima.items():
        if total > 100.0 + 1e-9:
            raise CompositionError(
                "Os teores mínimos declarados somam mais de 100 %"
                f"{_in_condition(spelling[key])}."
            )


def condition_order(labels: Iterable[str | None]) -> list[str | None]:
    """The conditions of a material in reading order: no condition first, then
    each label in the order it first appears (the source's order, by position)."""
    seen: list[str | None] = []
    for label in labels:
        if label not in seen:
            seen.append(label)
    return sorted(seen, key=lambda label: label is not None)


def _in_condition(label: str | None) -> str:
    return "" if label is None else f" na condição '{label}'"


# --- search -------------------------------------------------------------------


class Comparison(str, enum.Enum):
    """What a ``comp:`` condition asks of an element's declared content."""

    CONTAINS = "contains"
    GE = ">="
    GT = ">"
    LE = "<="
    LT = "<"
    EQ = "="
    BETWEEN = "between"


@dataclass(frozen=True)
class CompositionCondition:
    """One ``comp:`` atom of a query, already validated.

    ``low``/``high`` hold the number(s) the reader typed, in mass percent:
    ``low`` for ``>=``/``>``/``=``, ``high`` for ``<=``/``<``, both for a range.
    ``condition_label`` is the material condition after ``@`` (TM2-c), or
    ``None`` to read every condition the material has. ``atomic`` says the
    numbers are atomic percent (``at%``, D-305), compared with the atomic percent
    derived from the whole composition.
    """

    element: str
    comparison: Comparison
    low: float | None = None
    high: float | None = None
    condition_label: str | None = None
    atomic: bool = False

    def label(self) -> str:
        """The condition in words, as the response and the screen state it."""
        text = self._content_label()
        if self.condition_label is None:
            return text
        return f"{text} (condição: {self.condition_label})"

    def _content_label(self) -> str:
        symbol = self.element
        unit = "% atômico" if self.atomic else "%"
        if self.comparison is Comparison.CONTAINS:
            return f"contém {symbol}"
        if self.comparison is Comparison.BETWEEN:
            return f"{symbol} entre {_pt(self.low)} e {_pt(self.high)} {unit}"
        sign = {
            Comparison.GE: "≥",
            Comparison.GT: ">",
            Comparison.LE: "≤",
            Comparison.LT: "<",
            Comparison.EQ: "=",
        }[self.comparison]
        number = self.high if self.comparison in (Comparison.LE, Comparison.LT) else self.low
        return f"{symbol} {sign} {_pt(number)} {unit}"


def _pt(value: float | None) -> str:
    if value is None:  # pragma: no cover - a validated condition always has its numbers
        return "?"
    text = f"{value:.6g}"
    return text.replace(".", ",")


_NUMBER = r"\d+(?:[.,]\d+)?"
#: The unit after a number: ``%`` (mass, the default) or ``at%`` (atomic, D-305).
_UNIT = r"\s*(?:%|at\.?%?)?"
_CONDITION = re.compile(
    rf"""^(?P<element>[A-Za-z]{{1,3}})
        (?:
            (?P<op>>=|<=|≥|≤|>|<|=)(?P<value>{_NUMBER})(?P<unit>{_UNIT})
          | :(?P<low>{_NUMBER})(?P<low_unit>{_UNIT})\s*[-–]\s*
             (?P<high>{_NUMBER})(?P<high_unit>{_UNIT})
        )?$""",
    re.VERBOSE | re.IGNORECASE,
)

_OPERATORS = {
    ">=": Comparison.GE,
    "≥": Comparison.GE,
    ">": Comparison.GT,
    "<=": Comparison.LE,
    "≤": Comparison.LE,
    "<": Comparison.LT,
    "=": Comparison.EQ,
}


def _number(text: str) -> float:
    return float(text.replace(",", "."))


def parse_condition(text: str) -> CompositionCondition:
    """Parse what follows ``comp:`` — ``Cr``, ``Cr>=12``, ``C<=0,08``, ``Ni:8-10``.

    The number is mass percent; a trailing ``%`` is accepted and changes
    nothing. ``at%`` (or ``at``, ``at.%``) makes it atomic percent:
    ``Cr>=12at%``, ``Ni:8-10at%`` (D-305). A decimal comma is accepted, as everywhere a reader types a number
    in this application (D-30). An optional ``@condição`` at the end narrows the
    question to the composition the source states for that condition (TM2-c):
    ``Cr>=12@laminado``; a label with spaces goes in quotes,
    ``comp:"Cr>=12@laminado a quente"``. Without it, every condition is read.
    """
    raw, at, condition_text = text.strip().partition("@")
    raw = raw.strip()
    condition_label: str | None = None
    if at:
        condition_label = normalize_condition_label(condition_text)
        if condition_label is None:
            raise CompositionError(
                "Depois de '@' vem o nome da condição. Por exemplo: comp:Cr>=12@laminado."
            )
    if not raw:
        raise CompositionError("'comp:' precisa de um elemento. Por exemplo: comp:Cr>=12.")
    return _parse_content(raw, condition_label)


def _parse_content(raw: str, condition_label: str | None) -> CompositionCondition:
    match = _CONDITION.match(raw)
    if match is None:
        raise CompositionError(
            f"Não entendi a condição de composição '{raw}'. Use comp:Cr (contém), comp:Cr>=12, "
            "comp:C<=0,08 ou comp:Ni:8-10 (faixa), sem espaços. A condição do material vem no "
            "fim, depois de '@' (comp:Cr>=12@laminado). Para percentual atômico, escreva at% "
            "depois do número (comp:Cr>=12at%)."
        )
    symbol = resolve_element(match.group("element")).symbol
    if match.group("op"):
        value = _number(match.group("value"))
        atomic = _is_atomic(match.group("unit"))
        _check_percent(value)
        comparison = _OPERATORS[match.group("op")]
        if comparison in (Comparison.LE, Comparison.LT):
            return CompositionCondition(
                symbol, comparison, high=value, condition_label=condition_label, atomic=atomic
            )
        return CompositionCondition(
            symbol, comparison, low=value, condition_label=condition_label, atomic=atomic
        )
    if match.group("low"):
        low, high = _number(match.group("low")), _number(match.group("high"))
        _check_percent(low)
        _check_percent(high)
        if low > high:
            raise CompositionError(
                f"Faixa invertida em '{raw}': o primeiro número tem de ser o menor."
            )
        low_unit, high_unit = match.group("low_unit"), match.group("high_unit")
        atomic = _is_atomic(high_unit)
        if low_unit.strip() and _is_atomic(low_unit) != atomic:
            raise CompositionError(
                f"A faixa '{raw}' mistura percentual em massa e atômico. Use o mesmo nos dois."
            )
        return CompositionCondition(
            symbol,
            Comparison.BETWEEN,
            low=low,
            high=high,
            condition_label=condition_label,
            atomic=atomic,
        )
    return CompositionCondition(symbol, Comparison.CONTAINS, condition_label=condition_label)


def _is_atomic(unit: str | None) -> bool:
    return (unit or "").strip() not in ("", "%")


def _check_percent(value: float) -> None:
    if not 0.0 <= value <= 100.0:
        raise CompositionError("Um teor vai de 0 a 100 %.")


class UndeterminedReason(str, enum.Enum):
    """Why a condition could not be decided for a material — each one a sentence."""

    SEM_COMPOSICAO = "sem_composicao"
    #: The material has a composition, but not for the condition asked (TM2-c).
    SEM_COMPOSICAO_NA_CONDICAO = "sem_composicao_na_condicao"
    ELEMENTO_NAO_DECLARADO = "elemento_nao_declarado"
    DECLARADO_AUSENTE = "declarado_ausente"
    RESTO_SEM_NUMERO = "resto_sem_numero"
    #: Asked in atomic percent, and the composition does not allow deriving it (D-305).
    ATOMICO_NAO_DERIVADO = "atomico_nao_derivado"


@dataclass(frozen=True)
class EntryFacts:
    """What the evaluator reads from one stored row — canonical numbers only."""

    is_balance: bool
    is_missing: bool
    normalized_min: float | None
    normalized_max: float | None
    normalized_nominal: float | None


@dataclass(frozen=True)
class Verdict:
    """``True``/``False`` when the data decides; ``None`` (with the reason) when it cannot."""

    value: bool | None
    reason: UndeterminedReason | None = None


def admitted_interval(entry: EntryFacts) -> tuple[float, float]:
    """The contents a declared specification admits, in mass percent.

    A range admits ``[mín., máx.]``. "≤ máx." admits ``[0, máx.]`` — that is
    what a maximum in a standard *means*: any content up to it conforms,
    including none. "≥ mín." admits ``[mín., 100]``. A nominal value alone
    admits the point. When a range is given, the nominal does not narrow it:
    the range is what conformity is judged against, and the nominal is only its
    representative point (the D-59 split between envelope and point).

    Only for a numeric row; balance and absent rows have no interval.
    """
    low, high, nominal = entry.normalized_min, entry.normalized_max, entry.normalized_nominal
    if low is not None:
        lo = low
    elif high is not None:
        lo = 0.0
    else:
        assert nominal is not None
        lo = nominal
    if high is not None:
        hi = high
    elif low is not None:
        hi = 100.0
    else:
        assert nominal is not None
        hi = nominal
    return lo, hi


def evaluate(
    condition: CompositionCondition, entry: EntryFacts | None, *, has_composition: bool
) -> Verdict:
    """Does this material's declared composition satisfy the condition?

    **By reach**: a range satisfies ``≥ x`` when its maximum reaches ``x`` — some
    conforming heat has that much. The false side is therefore the strong one:
    ``NOT comp:Cr<12`` is "no conforming heat has less than 12 %", which is how
    a reader asks for a guarantee. ``comp:Fe`` (contains) is ``> 0`` by reach,
    and a balance row contains its element by definition.

    A balance row cannot be compared with a number (it has none), an absent row
    states that the source gave none, and an element the composition does not
    list is unknown, not zero: all three are *undetermined*, as is a material
    with no composition at all.
    """
    if entry is None:
        reason = (
            UndeterminedReason.ELEMENTO_NAO_DECLARADO
            if has_composition
            else UndeterminedReason.SEM_COMPOSICAO
        )
        return Verdict(None, reason)
    if entry.is_missing:
        return Verdict(None, UndeterminedReason.DECLARADO_AUSENTE)
    if entry.is_balance:
        if condition.comparison is Comparison.CONTAINS:
            return Verdict(True)
        return Verdict(None, UndeterminedReason.RESTO_SEM_NUMERO)

    return _reaches(condition, *admitted_interval(entry))


def evaluate_atomic(condition: CompositionCondition, entries: Mapping[str, EntryFacts]) -> Verdict:
    """The same reach rule over the element's **derived** atomic percent (D-305).

    The atomic percent depends on every constituent, so it is derived from the
    whole composition or not at all (``calculations.atomic_percent``): one
    balance, one absent content or a sum that does not close leaves the material
    *undetermined*, never compared with an approximation.
    """
    # Imported here: that module reads this one's ``EntryFacts``.
    from app.calculations.atomic_percent import derive_atomic_percent

    if condition.element not in entries:
        return Verdict(None, UndeterminedReason.ELEMENTO_NAO_DECLARADO)
    derived = derive_atomic_percent(list(entries.items()))
    row = next((r for r in derived.rows if r.element == condition.element), None)
    if row is None:
        return Verdict(None, UndeterminedReason.ATOMICO_NAO_DERIVADO)
    # The division leaves a residue (49.99999999999999): the reader's 50 must meet it.
    return _reaches(condition, round(row.atomic_min, 9), round(row.atomic_max, 9))


def _evaluate_entries(
    condition: CompositionCondition, entries: Mapping[str, EntryFacts]
) -> Verdict:
    if condition.atomic:
        return evaluate_atomic(condition, entries)
    return evaluate(condition, entries.get(condition.element), has_composition=True)


def _reaches(condition: CompositionCondition, lo: float, hi: float) -> Verdict:
    """Does the interval ``[lo, hi]`` satisfy the condition, by reach?"""
    match condition.comparison:
        case Comparison.CONTAINS:
            return Verdict(hi > 0.0)
        case Comparison.GE:
            assert condition.low is not None
            return Verdict(hi >= condition.low)
        case Comparison.GT:
            assert condition.low is not None
            return Verdict(hi > condition.low)
        case Comparison.LE:
            assert condition.high is not None
            return Verdict(lo <= condition.high)
        case Comparison.LT:
            assert condition.high is not None
            return Verdict(lo < condition.high)
        case Comparison.EQ:
            assert condition.low is not None
            return Verdict(lo <= condition.low <= hi)
        case Comparison.BETWEEN:
            assert condition.low is not None and condition.high is not None
            return Verdict(lo <= condition.high and hi >= condition.low)
    raise AssertionError(condition.comparison)  # pragma: no cover


#: A material's declared compositions: condition label (``None`` = no condition
#: stated) → element symbol → the stored row. Empty or ``None`` is "no
#: composition registered".
MaterialComposition = Mapping[str | None, Mapping[str, EntryFacts]]


def evaluate_material(
    condition: CompositionCondition, composition: MaterialComposition | None
) -> Verdict:
    """The verdict for one material, over the composition(s) the condition reads.

    With ``@condição`` only that composition is read (labels compared by
    ``condition_key``); a material with compositions but none for that condition
    is *undetermined* — its composition there was never stated. Without it,
    every composition is read and the verdicts join by Kleene ``OR`` in a fixed
    order (no condition first, then by label): true if any condition satisfies
    the reach, false only if every one decides false, undetermined otherwise,
    with the first undetermined reason. A material with a single composition
    reads exactly as before TM2-c.
    """
    if not composition:
        return Verdict(None, UndeterminedReason.SEM_COMPOSICAO)
    if condition.condition_label is not None:
        wanted = condition_key(condition.condition_label)
        for label, entries in composition.items():
            if condition_key(label) == wanted:
                return _evaluate_entries(condition, entries)
        return Verdict(None, UndeterminedReason.SEM_COMPOSICAO_NA_CONDICAO)

    undetermined: Verdict | None = None
    decided_false = False
    for label in sorted(composition, key=lambda c: (c is not None, condition_key(c) or "")):
        verdict = _evaluate_entries(condition, composition[label])
        if verdict.value is True:
            return verdict
        if verdict.value is None and undetermined is None:
            undetermined = verdict
        decided_false = decided_false or verdict.value is False
    if undetermined is not None:
        return undetermined
    assert decided_false
    return Verdict(False)


#: The rule, in the words the response and the screen use. One string, so the
#: documents and the catalogue cannot describe two different rules.
RULE_TEXT = (
    "Composição por alcance da faixa: uma faixa atende 'Cr ≥ 12 %' quando o máximo declarado "
    "chega a 12 %. Faixa só com máximo começa em 0 %. Faixa só com mínimo vai até 100 %. Para "
    "exigir a faixa toda, negue o contrário: NOT comp:Cr<12. Sem o dado, o material não passa, "
    "nem com NOT. Falta o dado sem composição cadastrada, com o elemento não declarado, ou "
    "declarado ausente ou como resto. O resto nunca é calculado. Com condição "
    "(comp:Cr>=12@laminado), vale só aquela condição. Sem '@', basta uma condição atender, e "
    "NOT exige todas. Com 'at%' no número (comp:Cr>=12at%), a conta é em percentual atômico, "
    "derivado da composição inteira. Ele só existe quando todos os teores têm número e fecham "
    "100 %. Sem isso, o material fica de fora como sem dado."
)
