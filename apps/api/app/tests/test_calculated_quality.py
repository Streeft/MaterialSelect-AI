"""D-302: a simulated value is written, counted and ranked as CALCULADO."""

import hashlib
import json
import zipfile
from pathlib import Path

import pytest
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.calculations.synthesis import worst_quality
from app.catalog.bundle import BundleValidationError, verify_bundle
from app.catalog.importer import OfficialCatalogImporter
from app.db.clear_demo import clear_demo_data
from app.exporters.cae.card import _QUALITY_RANK
from app.models.enums import DataQuality
from app.models.material import Material
from app.models.material_property_value import MaterialPropertyValue
from app.models.user import User
from app.repositories.material_repository import MaterialRepository
from app.tests.test_official_catalog_identity import BASE

Q = DataQuality


def _bundle(tmp_path: Path, declared: str | None) -> Path:
    encoded = {
        name: "".join(json.dumps(row) + "\n" for row in rows).encode()
        for name, rows in BASE.items()
    }
    dataset = {
        "slug": "simulated-r1",
        "name": "Conjunto simulado de teste",
        "release": "R1",
        "source_sha256": hashlib.sha256(b"simulated").hexdigest(),
        "license_label": "CC BY 4.0",
    }
    if declared is not None:
        dataset["data_quality"] = declared
    manifest = {
        "schema_version": 1,
        "dataset": dataset,
        "files": {
            name: {"sha256": hashlib.sha256(raw).hexdigest(), "count": len(BASE[name])}
            for name, raw in encoded.items()
        },
    }
    path = tmp_path / "simulated.zip"
    with zipfile.ZipFile(path, "w") as archive:
        archive.writestr("manifest.json", json.dumps(manifest))
        for name, raw in encoded.items():
            archive.writestr(name, raw)
    return path


@pytest.mark.parametrize(
    ("declared", "expected"), [(None, Q.IMPORTADO), ("CALCULADO", Q.CALCULADO)]
)
def test_the_dataset_says_the_quality_of_what_it_carries(
    tmp_path: Path, db_session: Session, declared: str | None, expected: DataQuality
) -> None:
    bundle = verify_bundle(_bundle(tmp_path, declared))
    clear_demo_data(db_session)
    reviewer = User(google_sub="sim-reviewer", email="rev-sim@example.com", name="Revisor")
    db_session.add(reviewer)
    db_session.flush()
    OfficialCatalogImporter(db_session, bundle, reviewer_email=reviewer.email).run()
    material = db_session.execute(
        select(Material).where(Material.name == "Inoxidável oficial de teste")
    ).scalar_one()
    assert material.composition
    assert {entry.data_quality for entry in material.composition} == {expected}


@pytest.mark.parametrize("declared", ["MEDIDO", "ESTIMADO", "calculado", 1])
def test_a_bundle_never_claims_another_quality(tmp_path: Path, declared: object) -> None:
    with pytest.raises(BundleValidationError, match="data_quality"):
        verify_bundle(_bundle(tmp_path, declared))  # type: ignore[arg-type]


def test_a_calculated_input_ranks_between_imported_and_estimated() -> None:
    assert worst_quality([Q.MEDIDO, Q.CALCULADO]) is Q.CALCULADO
    assert worst_quality([Q.IMPORTADO, Q.CALCULADO]) is Q.CALCULADO
    assert worst_quality([Q.CALCULADO, Q.ESTIMADO]) is Q.ESTIMADO
    # The CAE card keeps its own table, worst first: both must agree.
    assert sorted(_QUALITY_RANK, key=_QUALITY_RANK.__getitem__, reverse=True) == [
        q.value for q in DataQuality
    ]


def test_a_calculated_value_is_counted_apart(client, db_session: Session) -> None:
    value = db_session.execute(
        select(MaterialPropertyValue).where(MaterialPropertyValue.is_missing.is_(False)).limit(1)
    ).scalar_one()
    before = MaterialRepository(db_session).value_facts([value.material_id])[value.material_id]
    value.data_quality = Q.CALCULADO
    db_session.flush()
    after = MaterialRepository(db_session).value_facts([value.material_id])[value.material_id]
    assert (after.calculado, after.estimado) == (before.calculado + 1, before.estimado - 1)

    listed = client.get("/api/materials").json()
    items = listed["items"] if isinstance(listed, dict) else listed
    row = next(m for m in items if m["id"] == value.material_id)
    assert row["quality"]["calculado"] == 1

    sources = client.get("/api/dashboard/sources").json()
    assert sum(s["calculado"] for s in sources["sources"]) == 1
    assert sources["values"] == sum(s["values"] for s in sources["sources"])
    for s in sources["sources"]:
        parts = ("medido", "importado", "calculado", "estimado")
        assert s["values"] == sum(s[p] for p in parts)
