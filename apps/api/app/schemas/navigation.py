"""Contracts for the menu's memory on the account (D-322)."""

from __future__ import annotations

from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field

#: An address of the app itself: never another site, never a protocol-relative one.
AppHref = Annotated[str, Field(pattern=r"^/app(?:[/?#][^\s\\]*)?$", max_length=500)]


class NavEntryIO(BaseModel):
    model_config = ConfigDict(extra="forbid")

    href: AppHref
    label: str = Field(min_length=1, max_length=200)


class PinnedMapIO(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: int = Field(ge=1)
    name: str = Field(max_length=200)


class NavigationIO(BaseModel):
    """The three lists. In a write, one left out keeps what the account has; in a
    read, ``null`` is a list this account never saved."""

    model_config = ConfigDict(extra="forbid")

    pinned: list[NavEntryIO] | None = Field(default=None, max_length=12)
    recents: list[NavEntryIO] | None = Field(default=None, max_length=8)
    pinned_maps: list[PinnedMapIO] | None = Field(default=None, max_length=30)
