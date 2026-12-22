"""The D-298 migration: ``user_appearance.ambience`` up and down, keeping the row."""

from __future__ import annotations

from pathlib import Path

import pytest
import sqlalchemy as sa

from alembic import command
from app.config import settings
from app.tests.test_migration_aparencia import _config

PRE_REVISION = "d279b4c2e8a1"
REVISION = "d298a1b2c3d4"


def test_a_saved_choice_survives_and_says_nothing_about_the_ambience(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    url = f"sqlite:///{tmp_path / 'ambiente.db'}"
    monkeypatch.setattr(settings, "database_url", url)
    config = _config(url)
    command.upgrade(config, PRE_REVISION)
    engine = sa.create_engine(url)
    try:
        with engine.begin() as conn:
            conn.execute(
                sa.text(
                    "INSERT INTO user_appearance (user_id, color, contrast, motion, rail, updated_at)"
                    " VALUES (1, 'rosa', 'high', 'reduced', 'light', '2026-12-01')"
                )
            )
        command.upgrade(config, REVISION)
        with engine.connect() as conn:
            row = conn.execute(sa.text("SELECT color, ambience FROM user_appearance")).one()
        assert tuple(row) == ("rosa", None)
        command.downgrade(config, PRE_REVISION)
        with engine.connect() as conn:
            assert conn.execute(sa.text("SELECT color FROM user_appearance")).scalar_one() == "rosa"
        columns = {c["name"] for c in sa.inspect(engine).get_columns("user_appearance")}
        assert "ambience" not in columns
    finally:
        engine.dispose()
