"""Process universe endpoints (P0-2).

Requires login but not project scoping — the process catalogue is shared
reference data, exactly like the material taxonomy (see ``app.dependencies``).

The shared catalogue is read-only here. What is written is the caller's **own**
process (D-320): created from scratch or duplicated, visible to them alone.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.db.base import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.schemas.process import (
    ProcessAttributeOut,
    ProcessClassDetailOut,
    ProcessClassOut,
    ProcessDetailOut,
    ProcessIn,
    ProcessMatrixOut,
    ProcessOut,
)
from app.services.process_record_service import ProcessRecordService
from app.services.process_service import ProcessService

router = APIRouter(prefix="/processes", tags=["processes"])


# Declared before the parameterised path below, so "classes" is never read as a
# process slug. P0-4 added that path, which is what makes the order load-bearing
# rather than merely tidy.
@router.get("/classes", response_model=list[ProcessClassOut])
def list_process_classes(
    db: Session = Depends(get_db), user: User = Depends(get_current_user)
) -> list[ProcessClassOut]:
    """List the process taxonomy, with how many processes sit directly in each folder."""
    return ProcessService(db).list_classes()


# Right after "/classes" and well before "/{slug}": a folder slug and a process
# slug live in different namespaces, and the path segment is what separates them.
@router.get("/classes/{slug}", response_model=ProcessClassDetailOut)
def get_process_class(
    slug: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)
) -> ProcessClassDetailOut:
    """One process family as a record: prose, breadcrumb, subfolders, processes (P1-4)."""
    return ProcessService(db).get_class(slug)


@router.get("/attributes", response_model=list[ProcessAttributeOut])
def list_process_attributes(
    db: Session = Depends(get_db), user: User = Depends(get_current_user)
) -> list[ProcessAttributeOut]:
    """List the process attribute catalogue (P0-4) — what a limit stage over
    processes can select on, and which shape of value each attribute holds."""
    return ProcessService(db).list_attributes()


@router.get("/matrix", response_model=ProcessMatrixOut)
def process_matrix(
    massa: float | None = Query(default=None, ge=0),
    massa_unidade: str = Query(default="kg", max_length=20),
    espessura: float | None = Query(default=None, ge=0),
    espessura_unidade: str = Query(default="mm", max_length=20),
    lote: float | None = Query(default=None, ge=0),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> ProcessMatrixOut:
    """Material family × process matrix, optionally narrowed by what the process can make (D-219)."""
    return ProcessService(db).matrix(
        mass=massa,
        mass_unit=massa_unidade,
        thickness=espessura,
        thickness_unit=espessura_unidade,
        batch=lote,
    )


@router.get("", response_model=list[ProcessOut])
def list_processes(
    db: Session = Depends(get_db), user: User = Depends(get_current_user)
) -> list[ProcessOut]:
    """List active processes, each with how many materials it applies to."""
    return ProcessService(db).list_processes()


# Last, so "classes" and "attributes" above are never read as a process slug.
@router.get("/{slug}", response_model=ProcessDetailOut)
def get_process(
    slug: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)
) -> ProcessDetailOut:
    """One process with its attributes and their provenance — the process datasheet."""
    return ProcessService(db).get_process(slug)


# --- the caller's own processes (D-320) ------------------------------------


@router.post("", response_model=ProcessDetailOut, status_code=status.HTTP_201_CREATED)
def create_process(
    payload: ProcessIn, db: Session = Depends(get_db), user: User = Depends(get_current_user)
) -> ProcessDetailOut:
    """Create a process of the caller's own."""
    return ProcessRecordService(db, user).create(payload)


@router.post(
    "/{slug}/duplicar", response_model=ProcessDetailOut, status_code=status.HTTP_201_CREATED
)
def duplicate_process(
    slug: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)
) -> ProcessDetailOut:
    """Copy any process the caller can read into an editable one of their own."""
    return ProcessRecordService(db, user).duplicate(slug)


@router.put("/{slug}", response_model=ProcessDetailOut)
def update_process(
    slug: str,
    payload: ProcessIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> ProcessDetailOut:
    """Replace one of the caller's own processes."""
    return ProcessRecordService(db, user).update(slug, payload)


@router.delete("/{slug}", status_code=status.HTTP_204_NO_CONTENT)
def delete_process(
    slug: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)
) -> Response:
    """Withdraw one of the caller's own processes."""
    ProcessRecordService(db, user).withdraw(slug)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
