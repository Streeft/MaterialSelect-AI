"""Whose processes a session may read (D-320), enforced once for every query.

About twenty-five statements read ``Process``: the catalogue, the maps, the
selection, the search, the dashboard, the material sheet, the tray. Asking each
one to remember an owner filter would make a single miss show **another person's
record**, so the filter is not theirs to remember: an ORM event adds it to every
``SELECT`` that touches ``Process``, relationship loads included.

**It fails closed.** A session that never said who is reading sees the shared
catalogue only. ``get_current_user`` says it for a request; the operator commands
that must see every row (clearing the demo data, importing a catalogue) say so
explicitly with ``every_process_owner``.
"""

from __future__ import annotations

from collections.abc import Iterator
from contextlib import contextmanager

from sqlalchemy import event, or_
from sqlalchemy.orm import ORMExecuteState, Session, with_loader_criteria

from app.models.process import Process

_VIEWER = "process_viewer_id"
_EVERYONE = "process_every_owner"


def bind_process_viewer(db: Session, user_id: int | None) -> None:
    """Say who is reading, so their own processes join the shared ones."""
    db.info[_VIEWER] = user_id


@contextmanager
def every_process_owner(db: Session) -> Iterator[None]:
    """Read every process, whoever owns it. Operator commands only, never a request."""
    before = db.info.get(_EVERYONE, False)
    db.info[_EVERYONE] = True
    try:
        yield
    finally:
        db.info[_EVERYONE] = before


@event.listens_for(Session, "do_orm_execute")
def _only_visible_processes(state: ORMExecuteState) -> None:
    if not state.is_select or state.is_column_load or state.session.info.get(_EVERYONE):
        return
    viewer_id = state.session.info.get(_VIEWER)
    shared = Process.owner_id.is_(None)
    visible = shared if viewer_id is None else or_(shared, Process.owner_id == viewer_id)
    state.statement = state.statement.options(
        with_loader_criteria(Process, visible, include_aliases=True)
    )
