"""Write the agent's curation CSV to a file (D-268).

Run with::

    python -m app.admin.export_agent_requests --out pedidos.csv

The CSV carries the text as typed and folded, the tool, the outcome and the
indices of the plan; every cell is escaped for a spreadsheet. **Only the count
is printed**: the Actions logs of this repository are public, so the text of a
request never reaches standard output. The workflow encrypts the file before
it becomes an artifact. A database error prints only the class name.
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

from sqlalchemy.exc import SQLAlchemyError

from app.db.base import SessionLocal
from app.services.agent_log_service import AgentLogService, write_csv


def _parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--out", required=True, help="Arquivo CSV a gravar.")
    return parser


def main(argv: list[str] | None = None) -> None:
    args = _parser().parse_args(argv if argv is not None else [])
    try:
        with SessionLocal() as db:
            rows = AgentLogService(db).export_rows()
    except SQLAlchemyError as exc:
        print(f"::error::[pedidos do agente] falha no banco: {type(exc).__name__}.")
        sys.exit(1)
    with Path(args.out).open("w", encoding="utf-8", newline="") as out:
        count = write_csv(rows, out)
    print(f"[pedidos do agente] {count} linhas exportadas.")


if __name__ == "__main__":  # pragma: no cover
    main(sys.argv[1:])
