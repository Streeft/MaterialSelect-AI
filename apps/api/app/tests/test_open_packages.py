"""D-308: a listed open-data bundle enters beside the demo; anything else is refused."""

from __future__ import annotations

from pathlib import Path

import pytest
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.catalog import open_packages
from app.catalog.bundle import VerifiedBundle, verify_bundle
from app.catalog.importer import OfficialCatalogImporter, OfficialCatalogImportError
from app.db.clear_demo import clear_demo_data
from app.models.material import Material
from app.models.user import User
from app.tests.test_official_catalog_import import _write_bundle

SLUG = "official-test-r1"


@pytest.fixture
def bundle(tmp_path: Path) -> VerifiedBundle:
    return verify_bundle(_write_bundle(tmp_path))


@pytest.fixture
def reviewer(db_session: Session) -> User:
    user = User(google_sub="open-reviewer", email="open@example.com", name="Revisor")
    db_session.add(user)
    db_session.flush()
    return user


def _count(db: Session, demo: bool) -> int:
    return db.scalar(select(func.count(Material.id)).where(Material.is_demo.is_(demo))) or 0


def test_a_listed_bundle_enters_and_deletes_nothing(
    bundle: VerifiedBundle, reviewer: User, db_session: Session, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setitem(open_packages.OPEN_PACKAGES, SLUG, bundle.manifest_sha256)
    demo, real = _count(db_session, True), _count(db_session, False)
    assert demo > 0
    importer = OfficialCatalogImporter(db_session, bundle, reviewer.email, keep_demo=True)
    assert importer.run()["counts"]["materials_created"] == 1
    assert (_count(db_session, True), _count(db_session, False)) == (demo, real + 1)

    # Clearing the demo later still works, and leaves the open data alone.
    clear_demo_data(db_session)
    assert (_count(db_session, True), _count(db_session, False)) == (0, real + 1)


@pytest.mark.parametrize("listed", [None, "0" * 64])
def test_an_unlisted_or_changed_bundle_is_refused(
    bundle: VerifiedBundle,
    reviewer: User,
    db_session: Session,
    monkeypatch: pytest.MonkeyPatch,
    listed: str | None,
) -> None:
    if listed is not None:
        monkeypatch.setitem(open_packages.OPEN_PACKAGES, SLUG, listed)
    with pytest.raises(OfficialCatalogImportError, match="não está na lista"):
        OfficialCatalogImporter(db_session, bundle, reviewer.email, keep_demo=True)


def test_without_the_flag_the_demo_still_blocks_a_listed_bundle(
    bundle: VerifiedBundle, reviewer: User, db_session: Session, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setitem(open_packages.OPEN_PACKAGES, SLUG, bundle.manifest_sha256)
    with pytest.raises(OfficialCatalogImportError, match="excluir_demo"):
        OfficialCatalogImporter(db_session, bundle, reviewer.email).run()
