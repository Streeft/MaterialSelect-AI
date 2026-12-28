"""Data access for the menu's memory on the account (D-322)."""

from __future__ import annotations

from sqlalchemy.orm import Session

from app.models.user_navigation import UserNavigation


class UserNavigationRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get(self, user_id: int) -> UserNavigation | None:
        return self.db.get(UserNavigation, user_id)

    def add(self, row: UserNavigation) -> None:
        self.db.add(row)

    def commit(self) -> None:
        self.db.commit()
