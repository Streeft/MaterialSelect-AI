"""The one predicate that decides which material rows a reader may see (P1-4).

``Material.is_active`` is filtered by hand in eleven places across four
repositories, and that repetition is survivable: forgetting it shows a
withdrawn material, which is an annoyance. Ownership is not survivable the same
way — forgetting it shows *another person's record*, which is a leak. So the
rule is written once, here, and every statement that selects materials applies
it by calling this function rather than by remembering the shape of the
comparison.

**It fails closed.** A reader with no identity (``viewer_id is None``) sees the
shared catalogue and nothing else. That is the safe direction of the mistake: a
service constructed without a viewer renders fewer rows than it could, never
more than it may. Every default in this feature points the same way.
"""

from __future__ import annotations

from sqlalchemy import ColumnElement, Select, and_, func, or_, select
from sqlalchemy.orm import Session

from app.models.material import Material
from app.models.material_class import MaterialClass

#: Classes of the crystals computed by DFT, and of their subclasses: JARVIS (D-305,
#: ``jarvis-dft-3d``, ``jarvis-dft-3d-cubico``…) and the Materials Project carried by
#: Wikidata (D-314, ``wikidata-mp-elementos``…). A new calculated bundle adds its own here.
COMPUTED_CLASS_PREFIXES = ("jarvis-dft-", "wikidata-mp-")


def _computed_classes() -> Select[tuple[int]]:
    return select(MaterialClass.id).where(
        or_(*(MaterialClass.slug.startswith(p, autoescape=True) for p in COMPUTED_CLASS_PREFIXES))
    )


def visible_materials(viewer_id: int | None) -> ColumnElement[bool]:
    """Rows ``viewer_id`` may read: the shared catalogue, plus their own records.

    Note this says nothing about ``is_active``. The two filters answer different
    questions — "may I see it" and "is it still in the catalogue" — and a caller
    that needs both applies both, so that a future surface which deliberately
    shows withdrawn records (an undelete screen) cannot get ownership wrong as a
    side effect of getting deactivation right.
    """
    shared = Material.owner_id.is_(None)
    if viewer_id is None:
        return shared
    return or_(shared, Material.owner_id == viewer_id)


def computed_crystals() -> ColumnElement[bool]:
    """Shared crystals whose every value came out of a simulation (D-309).

    A reader's own record is never one of them, whatever class it was filed in:
    this rule sets catalogue rows aside, and must not hide a person's work.
    """
    return and_(Material.owner_id.is_(None), Material.class_id.in_(_computed_classes()))


def without_computed_crystals() -> ColumnElement[bool]:
    """The catalogue a selection of engineering materials reads by default (D-309).

    Thousands of ideal crystals would bury the alloys in a map or a ranking. They
    are set aside from whole-catalogue readings, never from a reading that names
    them: by class, by id, or by asking for them.
    """
    return or_(
        Material.owner_id.is_not(None),
        Material.class_id.not_in(_computed_classes()),
    )


def is_computed_crystal(material: Material) -> bool:
    """:func:`computed_crystals` over a loaded row, with its class."""
    return material.owner_id is None and material.material_class.slug.startswith(
        COMPUTED_CLASS_PREFIXES
    )


def count_computed_crystals(db: Session) -> int:
    """How many the default reading leaves out, so the screen can say it."""
    stmt = select(func.count(Material.id)).where(Material.is_active.is_(True), computed_crystals())
    return int(db.execute(stmt).scalar_one())


# There is deliberately **no** second predicate for writing, and the reason is
# worth stating because its absence looks like an omission.
#
# Writing needs no rule of its own because the read filter already yields
# exactly the writable set. A material a reader can see is either shared —
# communally writable since D-42, and My Records does not quietly revoke that —
# or their own, which they may write by definition. The case a write predicate
# would exist to catch, "visible but not mine", cannot occur: a record owned by
# somebody else is not visible in the first place, so every mutation in
# ``MaterialService`` already fails at ``get_material`` with the 404 that
# ``test_my_records_isolation`` asserts. A predicate with no reachable branch
# would read as protection while protecting nothing.
