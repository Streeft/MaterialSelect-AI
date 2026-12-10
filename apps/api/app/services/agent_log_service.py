"""Which agent requests are kept for curation, and the rows of the export (D-268).

A request is kept only when the agent did **not** resolve it:

* ``rule_rejected`` — the student clicked "Não é isso" (``force_model``): the
  rules' reading was wrong, whatever the model answered after;
* otherwise, a request that was **not understood** is kept, with the reason:
  ``provider_error`` (the model failed and the rules answered),
  ``rejected_by_guardrail`` (the guardrails refused something) or ``no_index``.

Understood means the model answered, or the rules recognised a formulation
(one, without a tie) or an archetype of several parts. The plan's index alone
does not say it: when nothing names one, the server starts the ranking from a
ready formulation (``ai_plan._ensure_ranking``), so a plan almost always has an
index. A request that was understood is not kept. Nothing that names the
student is written (no user id, no conversation id), and recording never fails
the turn: a database error here is logged by class name and the answer goes on.

The export writes the text twice — as typed and folded (lower case, no
accents, no punctuation, so variants of one question group together) — and
every cell passes through the spreadsheet escape (``exporters/cells.py``),
because the text is free.
"""

from __future__ import annotations

import csv
import logging
import re
from collections.abc import Iterable
from datetime import UTC, datetime, timedelta
from typing import TextIO

from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.domain.text_fold import fold_accents
from app.exporters.cells import safe_text
from app.models.agent_request import AgentRequest
from app.repositories.agent_request_repository import AgentRequestRepository
from app.schemas.ai import ProjectPlanOut

logger = logging.getLogger(__name__)

#: The columns of the curation CSV, in order.
EXPORT_COLUMNS = (
    "criado_em",
    "ferramenta",
    "rota",
    "texto",
    "texto_normalizado",
    "respondido_por",
    "desfecho",
    "plano",
)

_PUNCTUATION = re.compile(r"[^\w\s]+", re.UNICODE)
_SPACES = re.compile(r"\s+")


def normalize_text(text: str) -> str:
    """Lower case, no accents, no punctuation, single spaces."""
    folded = fold_accents(text).lower()
    return _SPACES.sub(" ", _PUNCTUATION.sub(" ", folded)).strip()


def outcome_for(
    plan: ProjectPlanOut,
    *,
    force_model: bool,
    provider_failed: bool,
    understood: bool = False,
) -> str | None:
    """The outcome to record for one typed request, or ``None`` to keep nothing."""
    if force_model:
        return "rule_rejected"
    has_index = any(component.index is not None for component in plan.components)
    if understood and has_index:
        return None
    if provider_failed:
        return "provider_error"
    if plan.rejected or any(component.rejected for component in plan.components):
        return "rejected_by_guardrail"
    return "no_index"


def plan_snapshot(plan: ProjectPlanOut) -> dict:
    """The structure of the plan: parts, indices, scenarios, refusals. No values."""
    return {
        "summary": plan.summary,
        "open_questions": list(plan.open_questions),
        "rejected": list(plan.rejected),
        "components": [
            {
                "name": component.name,
                "index": component.index.slug if component.index is not None else None,
                "scenarios": list(component.scenarios),
                "class_slugs": list(component.class_slugs),
                "rejected": list(component.rejected),
            }
            for component in plan.components
        ],
    }


class AgentLogService:
    """Records the unresolved requests and serves the curation export."""

    def __init__(self, db: Session) -> None:
        self.db = db
        self.repo = AgentRequestRepository(db)

    def record(
        self,
        *,
        text: str,
        tool: str | None,
        answered_by: str,
        plan: ProjectPlanOut,
        force_model: bool,
        provider_failed: bool,
        understood: bool,
    ) -> str | None:
        """Keep the request when it was not resolved; the outcome kept, or ``None``."""
        outcome = outcome_for(
            plan,
            force_model=force_model,
            provider_failed=provider_failed,
            understood=understood,
        )
        if outcome is None:
            return None
        row = AgentRequest(
            tool=tool,
            route="plan",
            text=text,
            answered_by=answered_by,
            outcome=outcome,
            plan_snapshot=plan_snapshot(plan),
        )
        try:
            with self.db.begin_nested():
                self.repo.add(row)
            self.db.commit()
        except SQLAlchemyError as exc:
            # Never the text, never the message (it can quote the row).
            logger.warning("Registro do agente não gravado: %s", type(exc).__name__)
            return None
        return outcome

    def purge(self, *, retention_days: int, everything: bool = False) -> int:
        """Delete the rows past the retention ceiling, or every row. Commits."""
        if everything:
            deleted = self.repo.delete_all()
        else:
            cutoff = datetime.now(UTC) - timedelta(days=retention_days)
            deleted = self.repo.delete_before(cutoff)
        self.db.commit()
        return deleted

    def export_rows(self) -> list[list[str]]:
        return [export_row(row) for row in self.repo.list_all()]


def export_row(row: AgentRequest) -> list[str]:
    """One CSV line, every cell escaped for a spreadsheet."""
    created = row.created_at.isoformat() if row.created_at else ""
    snapshot = row.plan_snapshot or {}
    indices = [c.get("index") or "sem índice" for c in snapshot.get("components", [])]
    values = (
        created,
        row.tool or "",
        row.route,
        row.text,
        normalize_text(row.text),
        row.answered_by,
        row.outcome,
        "; ".join(indices),
    )
    return [safe_text(value) for value in values]


def write_csv(rows: Iterable[list[str]], out: TextIO) -> int:
    """Write the header and the rows; how many rows."""
    writer = csv.writer(out)
    writer.writerow(EXPORT_COLUMNS)
    count = 0
    for row in rows:
        writer.writerow(row)
        count += 1
    return count
