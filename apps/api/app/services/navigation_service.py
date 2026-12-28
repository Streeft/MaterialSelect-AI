"""The menu's pins and recents on the account: read them, replace a list (D-322)."""

from __future__ import annotations

from sqlalchemy.orm import Session

from app.models.user_navigation import UserNavigation
from app.repositories.user_navigation_repository import UserNavigationRepository
from app.schemas.navigation import NavigationIO

LISTS = ("pinned", "recents", "pinned_maps")


class NavigationService:
    def __init__(self, db: Session, user_id: int) -> None:
        self.repo = UserNavigationRepository(db)
        self.user_id = user_id

    def get(self) -> NavigationIO:
        row = self.repo.get(self.user_id)
        if row is None:
            return NavigationIO()
        return NavigationIO(**{name: getattr(row, name) for name in LISTS})

    def put(self, payload: NavigationIO) -> NavigationIO:
        """Each list sent replaces the stored one; the others are left alone, so a
        page visited on one device never undoes a pin made on another."""
        row = self.repo.get(self.user_id)
        if row is None:
            row = UserNavigation(user_id=self.user_id)
            self.repo.add(row)
        for name, value in payload.model_dump(exclude_none=True).items():
            setattr(row, name, value)
        self.repo.commit()
        return self.get()
