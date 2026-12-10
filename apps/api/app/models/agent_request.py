"""AgentRequest: a request the conversation agent did not resolve (D-268).

Only what the curation needs, and nothing that ties a row to a person: **no
``user_id``, no conversation id**, no time taken, no tokens, no channel. A
request the agent answered with an index is not stored at all, unless the
student clicked "Não é isso" (``rule_rejected``). Because no row can be traced
back to a student, there is no consent screen and no "delete my requests";
the rows are purged at the end of the test period, with a configurable
ceiling (``AGENT_LOG_RETENTION_DAYS``, 180 days).

``plan_snapshot`` is the structure of the plan the agent returned (parts,
index slugs, scenario ids, refusals), **never a property value**.
"""

from __future__ import annotations

from datetime import UTC, datetime

from sqlalchemy import JSON, DateTime, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base

#: The outcomes worth curating, in the words of the design.
AGENT_OUTCOMES = ("no_index", "rejected_by_guardrail", "provider_error", "rule_rejected")


def _utcnow() -> datetime:
    return datetime.now(UTC)


class AgentRequest(Base):
    __tablename__ = "agent_request"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=_utcnow, index=True
    )
    #: Where the student was (a ``SuggestTool`` id) and where the request went.
    tool: Mapped[str | None] = mapped_column(String(32), nullable=True)
    route: Mapped[str] = mapped_column(String(16), nullable=False)
    text: Mapped[str] = mapped_column(Text, nullable=False)
    answered_by: Mapped[str] = mapped_column(String(8), nullable=False)
    outcome: Mapped[str] = mapped_column(String(32), nullable=False, index=True)
    plan_snapshot: Mapped[dict | None] = mapped_column(JSON, nullable=True)
