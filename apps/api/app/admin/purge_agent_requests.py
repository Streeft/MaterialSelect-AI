"""Delete the agent's curation rows past the retention ceiling, or all of them.

Run with::

    python -m app.admin.purge_agent_requests          # older than AGENT_LOG_RETENTION_DAYS
    python -m app.admin.purge_agent_requests --all    # every row, at the end of the tests

Dispatched by the ``limpar_pedidos_agente`` action of ``admin-banco.yml``
(D-268). Prints only the count; a database error prints only the class name.
"""

from __future__ import annotations

import argparse
import sys

from sqlalchemy.exc import SQLAlchemyError

from app.config import Settings
from app.config import settings as default_settings
from app.db.base import SessionLocal
from app.services.agent_log_service import AgentLogService


def _parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument(
        "--all", action="store_true", help="Apaga todos os registros, não só os vencidos."
    )
    return parser


def main(argv: list[str] | None = None, *, settings: Settings = default_settings) -> None:
    args = _parser().parse_args(argv if argv is not None else [])
    try:
        with SessionLocal() as db:
            deleted = AgentLogService(db).purge(
                retention_days=settings.agent_log_retention_days, everything=args.all
            )
    except SQLAlchemyError as exc:
        print(f"::error::[pedidos do agente] falha no banco: {type(exc).__name__}.")
        sys.exit(1)
    scope = "todos" if args.all else f"mais antigos que {settings.agent_log_retention_days} dias"
    print(f"[pedidos do agente] {deleted} registros apagados ({scope}).")


if __name__ == "__main__":  # pragma: no cover
    main(sys.argv[1:])
