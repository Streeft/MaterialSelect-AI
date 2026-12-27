"""D-309: the computed crystals stay out of a whole-catalogue reading unless asked for."""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.catalog.collectors import jarvis, wikidata
from app.models.material import Material
from app.models.material_class import MaterialClass
from app.models.material_property_value import MaterialPropertyValue
from app.models.property_definition import PropertyDefinition
from app.repositories.visibility import COMPUTED_CLASS_PREFIXES

NAME = "Zz2O3 (R-3c, JVASP-1)"
CHILD = "jarvis-dft-3d-trigonal"
AXES = {"x": "densidade", "y": "modulo_young"}


@pytest.fixture
def crystal(db_session: Session) -> Material:
    root = MaterialClass(name="JARVIS-DFT 3D", slug="jarvis-dft-3d")
    db_session.add(root)
    db_session.flush()
    child = MaterialClass(name="JARVIS-DFT 3D: trigonal", slug=CHILD, parent_id=root.id)
    db_session.add(child)
    db_session.flush()
    material = Material(name=NAME, class_id=child.id, is_demo=False)
    db_session.add(material)
    db_session.flush()
    for slug, value in {"densidade": 9.9e4, "modulo_young": 9.9e12}.items():
        prop = db_session.execute(
            select(PropertyDefinition).where(PropertyDefinition.slug == slug)
        ).scalar_one()
        db_session.add(
            MaterialPropertyValue(
                material_id=material.id,
                property_id=prop.id,
                value_scalar=value,
                normalized_value=value,
                original_unit=prop.canonical_unit,
                canonical_unit=prop.canonical_unit,
                data_quality="CALCULADO",
            )
        )
    db_session.commit()
    return material


def test_the_catalogue_leaves_it_out_and_says_so(client: TestClient, crystal: Material) -> None:
    out = client.get("/api/materials/busca").json()
    assert NAME not in {i["name"] for i in out["items"]}
    assert out["computed_left_out"] == 1
    assert NAME not in {i["name"] for i in client.get("/api/materials").json()}


@pytest.mark.parametrize("params", [{"calculados": "true"}, {"classe": "jarvis-dft-3d"}])
def test_the_catalogue_brings_it_when_asked(
    client: TestClient, crystal: Material, params: dict
) -> None:
    out = client.get("/api/materials/busca", params=params).json()
    assert NAME in {i["name"] for i in out["items"]}
    assert out["computed_left_out"] == 0


@pytest.mark.parametrize("slug", ["wikidata-mp-elementos", "wikidata-mp-materiais"])
def test_the_materials_project_follows_the_same_rule(
    client: TestClient, db_session: Session, crystal: Material, slug: str
) -> None:
    """D-314: a second calculated bundle, set aside and brought in like the first."""
    crystal.material_class.slug = slug
    db_session.commit()
    out = client.get("/api/materials/busca").json()
    assert NAME not in {i["name"] for i in out["items"]} and out["computed_left_out"] == 1
    asked = client.get("/api/materials/busca", params={"calculados": "true"}).json()
    assert NAME in {i["name"] for i in asked["items"]}


def test_every_calculated_collector_writes_a_class_the_rule_knows() -> None:
    """A new calculated bundle cannot reach the catalogue unnoticed by the filter."""
    empty = {"elements": [], "labels": {}, "items": {}}
    bundles = [jarvis.records([], item)[0] for item in jarvis.ITEMS.values()]
    bundles.append(wikidata.records(empty, calculated=True)[0])
    slugs = [row["slug"] for files in bundles for row in files["material_classes.ndjson"]]
    assert len(slugs) == 4 and all(slug.startswith(COMPUTED_CLASS_PREFIXES) for slug in slugs)
    measured = wikidata.records(empty)[0]["material_classes.ndjson"]
    assert not any(row["slug"].startswith(COMPUTED_CLASS_PREFIXES) for row in measured)


def test_the_class_count_says_what_choosing_it_opens(client: TestClient, crystal: Material) -> None:
    out = client.get("/api/materials/busca", params={"facetas": "true", "limit": 1}).json()
    everything = client.get("/api/materials/busca").json()
    assert out["total"] == everything["total"]
    assert out["facets"]["classe"]["jarvis-dft-3d"] == 1
    assert sum(out["facets"]["demo"].values()) == out["total"]


def test_the_sheet_always_opens(client: TestClient, crystal: Material) -> None:
    assert client.get(f"/api/materials/{crystal.id}").json()["name"] == NAME


def test_a_persons_own_record_is_never_set_aside(
    client: TestClient, crystal: Material, db_session: Session
) -> None:
    me = client.get("/api/auth/me").json()
    crystal.owner_id = me["id"]
    db_session.commit()
    out = client.get("/api/materials/busca").json()
    assert NAME in {i["name"] for i in out["items"]}
    assert out["computed_left_out"] == 0


@pytest.mark.parametrize(
    ("extra", "inside"),
    [
        ({}, False),
        ({"include_computed": True}, True),
        ({"class_slugs": [CHILD]}, True),
        ({"class_slugs": ["jarvis-dft-3d"]}, False),
    ],
)
def test_the_map(client: TestClient, crystal: Material, extra: dict, inside: bool) -> None:
    res = client.post("/api/charts/property-map", json={**AXES, **extra})
    assert res.status_code == 200, res.text
    out = res.json()
    assert (NAME in {p["material_name"] for p in out["points"]}) is inside
    assert out["computed_left_out"] == (0 if extra else 1)


def test_the_map_by_id_and_the_index_line_follow_the_map(
    client: TestClient, crystal: Material
) -> None:
    by_id = client.post("/api/charts/property-map", json={**AXES, "material_ids": [crystal.id]})
    assert [p["material_name"] for p in by_id.json()["points"]] == [NAME]
    index = {"expression": "modulo_young / densidade", "goal": "maximize"}
    for asked in (False, True):
        res = client.post(
            "/api/charts/index-line", json={**AXES, "index": index, "include_computed": asked}
        )
        assert res.status_code == 200, res.text
        out = res.json()
        assert (crystal.id in out["better_ids"] + out["worse_ids"]) is asked


@pytest.mark.parametrize(
    ("stages", "inside"),
    [
        ([], False),
        ([{"kind": "tree", "class_slugs": ["jarvis-dft-3d"]}], True),
        ([{"kind": "tree", "class_slugs": ["jarvis-dft-3d"], "enabled": False}], False),
        (
            [
                {
                    "kind": "limit",
                    "constraints": [{"operator": "in_class", "class_slugs": [CHILD]}],
                }
            ],
            True,
        ),
        (
            [
                {
                    "kind": "limit",
                    "constraints": [{"operator": "not_in_class", "class_slugs": ["metais"]}],
                }
            ],
            False,
        ),
        ([{"kind": "list", "material_ids": ["ID"]}], True),
    ],
)
def test_a_selection_reads_it_only_when_a_stage_names_it(
    client: TestClient, crystal: Material, stages: list[dict], inside: bool
) -> None:
    for stage in stages:
        if "material_ids" in stage:
            stage["material_ids"] = [crystal.id]
    res = client.post("/api/selection/run", json={"stages": stages} if stages else {})
    assert res.status_code == 200, res.text
    out = res.json()
    assert (NAME in {c["name"] for c in out["candidates"]}) is inside
    assert out["computed_left_out"] == (0 if inside else 1)


def test_similar_to_a_crystal_still_answers(client: TestClient, crystal: Material) -> None:
    body = {"property_slugs": ["densidade", "modulo_young"], "limit": 5}
    res = client.post(f"/api/materials/{crystal.id}/similares", json=body)
    assert res.status_code == 200, res.text


def test_the_quick_search_lists_crystals_after_the_rest(
    client: TestClient, crystal: Material
) -> None:
    hits = client.get("/api/search", params={"q": "JVASP-1"}).json()["items"]
    assert NAME in {h["name"] for h in hits}


def test_the_dashboard_counts_without_it(client: TestClient, crystal: Material) -> None:
    out = client.get("/api/dashboard/overview").json()
    assert out["computed_left_out"] == 1
    assert out["materials"] == client.get("/api/materials/busca").json()["total"]
