"""Measurement of real use (D-279): keep a batch, purge, summarize.

The browser sends events in batches (``sendBeacon`` when the page is hidden);
the server keeps each as a row with no user id, no session and no IP. Keeping
them never fails the request: a database error is logged by class name only
and the browser still gets 204, because it would not retry anyway.
"""

from __future__ import annotations

import logging
from datetime import UTC, datetime, timedelta

from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.domain.usage_summary import SummaryRow, summarize
from app.models.usage_event import UsageEvent
from app.repositories.usage_event_repository import UsageEventRepository
from app.schemas.usage import UsageBatchIn

logger = logging.getLogger(__name__)


class UsageService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.repo = UsageEventRepository(db)

    def record(self, batch: UsageBatchIn) -> int:
        """Keep every event of the batch; how many were kept (0 on a database error)."""
        rows = [
            UsageEvent(kind=e.kind, route=e.route, name=e.name, value=e.value) for e in batch.events
        ]
        try:
            with self.db.begin_nested():
                self.repo.add_all(rows)
            self.db.commit()
        except SQLAlchemyError as exc:
            logger.warning("Medições de uso não gravadas: %s", type(exc).__name__)
            return 0
        return len(rows)

    def purge(self, *, retention_days: int, everything: bool = False) -> int:
        """Delete the rows past the ceiling, or every row. Commits."""
        if everything:
            deleted = self.repo.delete_all()
        else:
            deleted = self.repo.delete_before(datetime.now(UTC) - timedelta(days=retention_days))
        self.db.commit()
        return deleted

    def summary(self, *, days: int | None) -> list[SummaryRow]:
        cutoff = datetime.now(UTC) - timedelta(days=days) if days else None
        return summarize(self.repo.tuples_since(cutoff))
