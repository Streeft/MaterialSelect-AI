"""Data access for the usage events (D-279). No row names anyone."""

from __future__ import annotations

from collections.abc import Iterable
from datetime import datetime

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.models.usage_event import UsageEvent


class UsageEventRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def add_all(self, rows: Iterable[UsageEvent]) -> None:
        self.db.add_all(list(rows))
        self.db.flush()

    def tuples_since(self, cutoff: datetime | None) -> list[tuple[str, str, str, float | None]]:
        """``(kind, route, name, value)`` of every row since ``cutoff`` (all with ``None``)."""
        stmt = select(UsageEvent.kind, UsageEvent.route, UsageEvent.name, UsageEvent.value)
        if cutoff is not None:
            stmt = stmt.where(UsageEvent.created_at >= cutoff)
        return [(k, r, n, v) for k, r, n, v in self.db.execute(stmt).all()]

    def delete_before(self, cutoff: datetime) -> int:
        result = self.db.execute(delete(UsageEvent).where(UsageEvent.created_at < cutoff))
        return int(result.rowcount or 0)

    def delete_all(self) -> int:
        result = self.db.execute(delete(UsageEvent))
        return int(result.rowcount or 0)
