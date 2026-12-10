"""Data access for the agent's curation log (D-268). No row names a user."""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.models.agent_request import AgentRequest


class AgentRequestRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def add(self, row: AgentRequest) -> AgentRequest:
        self.db.add(row)
        self.db.flush()
        return row

    def list_all(self) -> list[AgentRequest]:
        """Every row, oldest first: the order the curation reads them in."""
        stmt = select(AgentRequest).order_by(AgentRequest.created_at, AgentRequest.id)
        return list(self.db.execute(stmt).scalars().all())

    def delete_before(self, cutoff: datetime) -> int:
        """Delete the rows created before ``cutoff``; how many went."""
        result = self.db.execute(delete(AgentRequest).where(AgentRequest.created_at < cutoff))
        return int(result.rowcount or 0)

    def delete_all(self) -> int:
        result = self.db.execute(delete(AgentRequest))
        return int(result.rowcount or 0)
