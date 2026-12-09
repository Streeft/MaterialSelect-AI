"""The "Dado de demonstração" flag of an answer (D-265).

The rule lives in ``app.domain.demo_flag``; the API tests check that each answer
the screen badges — the material sheet and list, the property map — carries it,
from the records actually used.
"""

from __future__ import annotations

from app.domain.demo_flag import includes_demo
from app.tests.test_crud_api import _new_material_payload


def test_no_flag_is_not_demo():
    assert includes_demo([False, False], [False]) is False


def test_flag_on_a_material_only():
    assert includes_demo([False, True], [False]) is True


def test_flag_on_a_source_only():
    assert includes_demo([False], [False, True]) is True


def test_material_without_any_source():
    assert includes_demo([False]) is False
    assert includes_demo([True]) is True


def test_nothing_used_is_not_demo():
    assert includes_demo([], []) is False


def test_seeded_demo_material_sheet_and_list_carry_the_flag(client):
    listed = client.get("/api/materials").json()
    demo = next(m for m in listed if m["is_demo"])
    assert demo["includes_demo"] is True
    detail = client.get(f"/api/materials/{demo['id']}").json()
    assert detail["includes_demo"] is True


def test_own_material_without_demo_source_is_not_flagged(client):
    created = client.post("/api/materials", json=_new_material_payload(client))
    assert created.status_code == 201
    detail = created.json()
    assert detail["is_demo"] is False
    assert detail["includes_demo"] is False
    listed = client.get("/api/materials").json()
    assert next(m for m in listed if m["id"] == detail["id"])["includes_demo"] is False


def test_property_map_over_demo_points_carries_the_flag(client):
    body = client.post(
        "/api/charts/property-map",
        json={"x": "densidade", "y": "modulo_young", "scale": "log"},
    ).json()
    assert body["points"]
    assert body["includes_demo"] is True
