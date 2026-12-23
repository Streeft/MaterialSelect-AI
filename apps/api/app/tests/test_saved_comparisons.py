"""Saved comparisons (D-303): the comparator's link, kept by name in the account."""

from __future__ import annotations

import pytest

from app.schemas.saved_view import MAX_ADDRESS

ADDRESS = "materiais=1%2C2&referencia=2&indice=modulo_young%2Fdensidade&propriedades=densidade"


def _comparison(address: str | None = ADDRESS, **over):
    config = {} if address is None else {"address": address}
    return {
        "scope": "comparador",
        "name": "Aço x alumínio",
        "kind": "table",
        "config": config,
        **over,
    }


def test_a_comparison_is_kept_and_read_back_as_written(client):
    created = client.post("/api/saved-views", json=_comparison())
    assert created.status_code == 201
    listing = client.get("/api/saved-views", params={"scope": "comparador"}).json()
    assert [v["config"]["address"] for v in listing] == [ADDRESS]

    changed = client.patch(
        f"/api/saved-views/{created.json()['id']}",
        json={"config": {"address": "materiais=3"}},
    )
    assert changed.json()["config"]["address"] == "materiais=3"


@pytest.mark.parametrize(
    "address",
    [
        "materiais=1&next=https%3A%2F%2Fexemplo.com",  # a key the comparator does not own
        "referencia=2",  # nothing to compare
        "materiais=",
        "",
        "materiais=" + "1" * MAX_ADDRESS,
        "&".join(["indice=a"] * 60) + "&materiais=1",
    ],
)
def test_refuses_an_address_the_comparator_would_not_write(client, address):
    assert client.post("/api/saved-views", json=_comparison(address)).status_code == 422


def test_only_the_comparator_keeps_an_address_and_it_always_does(client):
    assert client.post("/api/saved-views", json=_comparison(None)).status_code == 400
    assert client.post("/api/saved-views", json=_comparison(scope="catalogo")).status_code == 400
    view = client.post("/api/saved-views", json=_comparison()).json()
    emptied = client.patch(f"/api/saved-views/{view['id']}", json={"config": {}})
    assert emptied.status_code == 400


def test_another_reader_does_not_see_it(client, other_user, login_as):
    client.post("/api/saved-views", json=_comparison())
    with login_as(other_user):
        assert client.get("/api/saved-views", params={"scope": "comparador"}).json() == []
