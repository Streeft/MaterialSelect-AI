"""UsageEvent: one measurement of real use, with nobody behind it (D-279).

Three kinds, one table (stage 5 of the UX plan):

* ``vital`` — a Web Vital of a page load (LCP, INP, CLS, FCP, TTFB), in the
  browser's own unit (ms; CLS has none);
* ``info_open`` — an "i" (D-272) that stayed open long enough to be read;
* ``answer`` — the one-line question at the end of the selection
  ("Conseguiu o que queria?"): 1 yes, 0.5 in part, 0 no.

The row is what is needed to count and nothing else: **no user id, no session,
no IP, no text typed**. ``route`` is the path with its ids replaced by ``[id]``
and no query string, so it names a screen, never a record. Kept for
``USAGE_EVENTS_RETENTION_DAYS`` (180) and purged by the database workflow.
"""

from __future__ import annotations

from datetime import UTC, datetime

from sqlalchemy import DateTime, Float, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base

USAGE_KINDS = ("vital", "info_open", "answer")
VITAL_NAMES = ("LCP", "INP", "CLS", "FCP", "TTFB")
ANSWER_VALUES = (0.0, 0.5, 1.0)


def _utcnow() -> datetime:
    return datetime.now(UTC)


class UsageEvent(Base):
    __tablename__ = "usage_event"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=_utcnow, index=True
    )
    kind: Mapped[str] = mapped_column(String(16), nullable=False, index=True)
    route: Mapped[str] = mapped_column(String(64), nullable=False)
    name: Mapped[str] = mapped_column(String(48), nullable=False)
    value: Mapped[float | None] = mapped_column(Float, nullable=True)
