"""The agent's ready-made adjustments, as pure operations on a plan (D-266).

"sem polímeros", "só metais", "mais barato", "trocar objetivo para custo":
buttons under an answer that change the plan the person is looking at without
asking any model. Each one is a deterministic edit of one plan component, read
and written as a plain dict in the shape of ``PlanComponentRunIn`` — the same
shape ``/ai/plan/run`` runs — so the result runs through the same checks as a
choice the person made by hand.

No numbers: an adjustment names classes, a property and a direction, or a
catalogue index by slug. It never writes a limit value.

Pure: no database, no FastAPI. What the catalogue holds (the class tree and the
index slugs) is passed in by the caller.
"""

from __future__ import annotations

from collections.abc import Mapping
from dataclasses import dataclass

#: The class that "sem polímeros" removes and the one "só metais" keeps.
POLYMERS = "polimeros"
METALS = "metais"
#: The cost property every cost index in the catalogue reads (``custo_massa``).
COST_PROPERTY = "custo_massa"
#: Suffix of a catalogue index's cost variant: ``viga-leve-rigidez`` →
#: ``viga-leve-rigidez-custo`` (``app/db/seed.py``).
COST_INDEX_SUFFIX = "-custo"


@dataclass(frozen=True)
class Adjustment:
    """One ready-made button: its id and how it reads on the screen."""

    id: str
    label: str


ADJUSTMENTS: tuple[Adjustment, ...] = (
    Adjustment("sem-polimeros", "Sem polímeros"),
    Adjustment("so-metais", "Só metais"),
    Adjustment("mais-barato", "Mais barato"),
    Adjustment("objetivo-custo", "Trocar objetivo para custo"),
)


class AdjustmentRefused(ValueError):
    """The adjustment cannot apply to this plan; the message says why, in Portuguese."""


@dataclass(frozen=True)
class Adjusted:
    """The component after the adjustment and one sentence saying what changed."""

    component: dict
    said: str


def adjustment_by_id(adjustment_id: str) -> Adjustment | None:
    return next((a for a in ADJUSTMENTS if a.id == adjustment_id), None)


def apply_adjustment(
    component: Mapping,
    adjustment_id: str,
    *,
    class_parents: Mapping[str, str | None],
    index_slugs: set[str],
) -> Adjusted:
    """``component`` with ``adjustment_id`` applied. Raises :class:`AdjustmentRefused`.

    ``class_parents`` maps every class slug to its parent's slug (``None`` for
    a root); ``index_slugs`` is every index the catalogue has.
    """
    out = dict(component)
    out["criteria"] = [dict(c) for c in component.get("criteria") or []]
    out["class_slugs"] = list(component.get("class_slugs") or [])
    if adjustment_id == "so-metais":
        if METALS not in class_parents:
            raise AdjustmentRefused("O catálogo não tem a classe dos metais.")
        out["class_slugs"] = [METALS]
        return Adjusted(out, "Só metais entram na seleção.")
    if adjustment_id == "sem-polimeros":
        if POLYMERS not in class_parents:
            raise AdjustmentRefused("O catálogo não tem a classe dos polímeros.")
        allowed = out["class_slugs"] or roots(class_parents)
        kept = classes_without(allowed, POLYMERS, class_parents)
        if not kept:
            raise AdjustmentRefused("Sem os polímeros, não sobra nenhuma classe na seleção.")
        out["class_slugs"] = kept
        return Adjusted(out, "Os polímeros saem da seleção.")
    if adjustment_id == "mais-barato":
        out["criteria"] = [c for c in out["criteria"] if c.get("property") != COST_PROPERTY]
        out["criteria"].append({"property": COST_PROPERTY, "direction": "min"})
        return Adjusted(out, "O custo por quilo passa a pesar no ranking: o mais barato sobe.")
    if adjustment_id == "objetivo-custo":
        index = component.get("index_slug")
        if index and index.endswith(COST_INDEX_SUFFIX):
            raise AdjustmentRefused("O objetivo já é o custo.")
        cost_index = f"{index}{COST_INDEX_SUFFIX}" if index else None
        if cost_index and cost_index in index_slugs:
            out["index_slug"] = cost_index
            return Adjusted(out, "O índice passa a medir o custo em vez da massa.")
        out["criteria"] = [c for c in out["criteria"] if c.get("property") != COST_PROPERTY]
        out["criteria"].append({"property": COST_PROPERTY, "direction": "min"})
        return Adjusted(
            out,
            "O catálogo não tem a versão de custo deste índice; o custo por quilo passa a "
            "ordenar junto com ele.",
        )
    raise AdjustmentRefused(f"Ajuste desconhecido: {adjustment_id}.")


def roots(class_parents: Mapping[str, str | None]) -> list[str]:
    """The classes with no parent, in slug order."""
    return sorted(slug for slug, parent in class_parents.items() if parent is None)


def classes_without(
    allowed: list[str], excluded: str, class_parents: Mapping[str, str | None]
) -> list[str]:
    """The folders that cover ``allowed`` minus ``excluded`` and everything under it.

    A folder that is ``excluded`` or under it is dropped; a folder *above* it is
    replaced by its children (recursively down the path), so its other
    branches stay in. Folders are picked with their descendants, which is how
    the selection's tree stage reads them.
    """
    children: dict[str, list[str]] = {}
    for slug, parent in class_parents.items():
        if parent is not None:
            children.setdefault(parent, []).append(slug)

    def ancestors(slug: str) -> set[str]:
        seen: set[str] = set()
        current = class_parents.get(slug)
        while current is not None and current not in seen:
            seen.add(current)
            current = class_parents.get(current)
        return seen

    above = ancestors(excluded)
    removed = {excluded} | _descendants(excluded, children)
    result: list[str] = []

    def cover(slug: str) -> None:
        if slug in removed:
            return
        if slug in above:
            for child in sorted(children.get(slug, [])):
                cover(child)
            return
        if slug not in result:
            result.append(slug)

    for slug in allowed:
        cover(slug)
    return result


def _descendants(slug: str, children: Mapping[str, list[str]]) -> set[str]:
    found: set[str] = set()
    stack = list(children.get(slug, []))
    while stack:
        current = stack.pop()
        if current in found:
            continue
        found.add(current)
        stack.extend(children.get(current, []))
    return found
