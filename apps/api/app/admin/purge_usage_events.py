"""Delete the usage events past the retention ceiling, or all of them (D-279).

Run with::

    python -m app.admin.purge_usage_events          # older than USAGE_EVENTS_RETENTION_DAYS
    python -m app.admin.purge_usage_events --all    # every row

Dispatched by the ``limpar_uso_vencido`` action of ``admin-banco.yml``. Prints
only the count; a database error prints only the class name.
"""

from __future__ import annotations

import argparse
import sys

from sqlalchemy.exc import SQLAlchemyError

from app.config import Settings
from app.config import settings as default_settings
from app.db.base import SessionLocal
from app.services.usage_service import UsageService


def _parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument(
        "--all", action="store_true", help="Apaga todas as medições, não só as vencidas."
    )
    return parser


def main(argv: list[str] | None = None, *, settings: Settings = default_settings) -> None:
    args = _parser().parse_args(argv if argv is not None else [])
    days = settings.usage_events_retention_days
    try:
        with SessionLocal() as db:
            deleted = UsageService(db).purge(retention_days=days, everything=args.all)
    except SQLAlchemyError as exc:
        print(f"::error::[medições de uso] falha no banco: {type(exc).__name__}.")
        sys.exit(1)
    scope = "todas" if args.all else f"mais antigas que {days} dias"
    print(f"[medições de uso] {deleted} registros apagados ({scope}).")


if __name__ == "__main__":  # pragma: no cover
    main(sys.argv[1:])
