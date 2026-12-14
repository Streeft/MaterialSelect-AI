"""Print the summary of the usage events, per kind, screen and name (D-279).

Run with::

    python -m app.admin.usage_summary              # the last 30 days
    python -m app.admin.usage_summary --days 0     # everything kept

Dispatched by the ``resumo_uso`` action of ``admin-banco.yml``. The rows name no
one and carry no text typed, so the table can go to the public log: counts,
mean, median and p75 per line (ms for the vitals, none for CLS; 1/0.5/0 for the
answers, so the mean is the share of "sim").
"""

from __future__ import annotations

import argparse
import sys

from sqlalchemy.exc import SQLAlchemyError

from app.db.base import SessionLocal
from app.domain.usage_summary import SummaryRow
from app.services.usage_service import UsageService


def _parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument(
        "--days", type=int, default=30, help="Janela em dias; 0 lê tudo o que está guardado."
    )
    return parser


def _fmt(value: float | None) -> str:
    if value is None:
        return "-"
    return f"{value:.3f}" if abs(value) < 10 else f"{value:.0f}"


def format_table(rows: list[SummaryRow]) -> str:
    lines = ["tipo\ttela\tnome\tn\tmédia\tmediana\tp75"]
    for r in rows:
        lines.append(
            f"{r.kind}\t{r.route}\t{r.name}\t{r.count}\t{_fmt(r.mean)}\t{_fmt(r.median)}\t{_fmt(r.p75)}"
        )
    return "\n".join(lines)


def main(argv: list[str] | None = None) -> None:
    args = _parser().parse_args(argv if argv is not None else [])
    days = args.days if args.days > 0 else None
    try:
        with SessionLocal() as db:
            rows = UsageService(db).summary(days=days)
    except SQLAlchemyError as exc:
        print(f"::error::[medições de uso] falha no banco: {type(exc).__name__}.")
        sys.exit(1)
    window = f"últimos {days} dias" if days else "tudo o que está guardado"
    print(f"[medições de uso] {sum(r.count for r in rows)} eventos ({window}).")
    print(format_table(rows))


if __name__ == "__main__":  # pragma: no cover
    main(sys.argv[1:])
