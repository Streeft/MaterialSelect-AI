"""Summary of the usage events, per kind, screen and name (D-279).

Pure and deterministic: the workflow prints this table, so it is the number the
author reads. The percentile is the linear interpolation between the closest
ranks (the "type 7" of Hyndman and Fan, also NumPy's default), which keeps a
p75 of two values between them instead of jumping to the larger.
"""

from __future__ import annotations

from collections import defaultdict
from collections.abc import Iterable, Sequence
from dataclasses import dataclass


@dataclass(frozen=True)
class SummaryRow:
    kind: str
    route: str
    name: str
    count: int
    #: Mean, median and p75 of the values; ``None`` when no row has a value.
    mean: float | None
    median: float | None
    p75: float | None


def percentile(sorted_values: Sequence[float], fraction: float) -> float:
    """The ``fraction`` percentile (0..1) of already sorted values, interpolated."""
    if not sorted_values:
        raise ValueError("percentile of no values")
    if not 0.0 <= fraction <= 1.0:
        raise ValueError("fraction outside 0..1")
    position = (len(sorted_values) - 1) * fraction
    lower = int(position)
    upper = min(lower + 1, len(sorted_values) - 1)
    weight = position - lower
    return sorted_values[lower] * (1.0 - weight) + sorted_values[upper] * weight


def summarize(rows: Iterable[tuple[str, str, str, float | None]]) -> list[SummaryRow]:
    """One line per ``(kind, route, name)``, most counted first, then by key."""
    counts: dict[tuple[str, str, str], int] = defaultdict(int)
    values: dict[tuple[str, str, str], list[float]] = defaultdict(list)
    for kind, route, name, value in rows:
        key = (kind, route, name)
        counts[key] += 1
        if value is not None:
            values[key].append(float(value))
    out: list[SummaryRow] = []
    for key, count in counts.items():
        data = sorted(values.get(key, []))
        out.append(
            SummaryRow(
                kind=key[0],
                route=key[1],
                name=key[2],
                count=count,
                mean=sum(data) / len(data) if data else None,
                median=percentile(data, 0.5) if data else None,
                p75=percentile(data, 0.75) if data else None,
            )
        )
    out.sort(key=lambda r: (-r.count, r.kind, r.route, r.name))
    return out
