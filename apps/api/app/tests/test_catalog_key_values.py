"""The key properties an envelope shows (D-298): ``GET /api/materials/busca?resumo=true``."""

from __future__ import annotations

from sqlalchemy import select

from app.models.material_property_value import MaterialPropertyValue
from app.models.property_definition import PropertyDefinition

KEYS = ["densidade", "modulo_young", "limite_escoamento"]


def _items(client, **params):
    resp = client.get("/api/materials/busca", params=params)
    assert resp.status_code == 200, resp.text
    return resp.json()["items"]


def test_they_come_only_when_asked_for(client):
    assert all(item["key_values"] == [] for item in _items(client))
    items = _items(client, resumo="true", limit=5)
    assert items
    for item in items:
        assert [v["property_slug"] for v in item["key_values"]] == KEYS
        assert all(v["property_name"] for v in item["key_values"])


def test_each_agrees_with_the_order_by_that_property_in_the_readers_unit(client):
    by_order = {i["id"]: i["sort_value"] for i in _items(client, ordenar="modulo_young")}
    for item in _items(client, resumo="true"):
        shown = next(v for v in item["key_values"] if v["property_slug"] == "modulo_young")
        stored = by_order[item["id"]]
        assert {k: shown[k] for k in stored} == stored


def test_an_absent_value_stays_absent_and_has_no_quality(client, db_session):
    row = (
        db_session.execute(
            select(MaterialPropertyValue)
            .join(PropertyDefinition)
            .where(PropertyDefinition.slug == "densidade")
            .where(MaterialPropertyValue.is_missing.is_(False))
        )
        .scalars()
        .first()
    )
    row.is_missing = True
    row.normalized_value = None
    db_session.flush()
    item = next(i for i in _items(client, resumo="true") if i["id"] == row.material_id)
    density = item["key_values"][0]
    assert density["value"] is None and density["is_missing"] is True
    assert density["quality"] is None
