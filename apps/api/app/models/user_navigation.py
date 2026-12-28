"""UserNavigation: the pins and recents of the menu, kept on the account (D-322).

They used to live in each device's ``localStorage`` (D-207, D-221), so what was
pinned on the laptop was not on the phone. One row per user, like the appearance
(D-249). Each list is written on its own, and ``NULL`` means "this account never
said", which is what lets a device offer the lists it already has.

These are addresses inside the app and the names they had when visited. Opening
one asks for the record again, with the reader's own permission.
"""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Any

from sqlalchemy import JSON, DateTime, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


def _utcnow() -> datetime:
    return datetime.now(UTC)


class UserNavigation(Base):
    __tablename__ = "user_navigation"

    user_id: Mapped[int] = mapped_column(
        ForeignKey("user.id", ondelete="CASCADE"), primary_key=True
    )
    #: ``[{"href", "label"}]``, in the order they were pinned.
    pinned: Mapped[list[dict[str, Any]] | None] = mapped_column(JSON(none_as_null=True))
    #: ``[{"href", "label"}]``, most recent first.
    recents: Mapped[list[dict[str, Any]] | None] = mapped_column(JSON(none_as_null=True))
    #: ``[{"id", "name"}]``: the saved maps pinned to the home screen.
    pinned_maps: Mapped[list[dict[str, Any]] | None] = mapped_column(JSON(none_as_null=True))
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow
    )
