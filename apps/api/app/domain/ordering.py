"""Moving one thing within an ordered list, and nothing else (D-298).

``position`` on a part of a project and on an item of the tray used to be stored
as sent, so "put this first" tied with whatever was already first and the tie
was broken by age. Here ``position`` is the *place* the thing takes, and the
others make room.
"""

from __future__ import annotations

from collections.abc import Iterable
from typing import Protocol, TypeVar


class _Placed(Protocol):
    id: int
    position: int


T = TypeVar("T", bound=_Placed)


def place_at(items: Iterable[T], moved: T, place: int) -> None:
    """Puts ``moved`` at ``place`` (0-based) among ``items`` and renumbers them all.

    ``items`` may or may not contain ``moved``. A place past the end is the end.
    The others keep their order, ties read by id as every listing reads them.
    """
    others = sorted((i for i in items if i.id != moved.id), key=lambda i: (i.position, i.id))
    others.insert(min(max(place, 0), len(others)), moved)
    for index, item in enumerate(others):
        item.position = index
