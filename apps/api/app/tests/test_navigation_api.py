"""The menu's memory on the account: ``GET/PUT /api/me/navigation`` (D-322)."""

from __future__ import annotations

import pytest

URL = "/api/me/navigation"
STEEL = {"href": "/app/materiais/7", "label": "Aço 1020"}
MAPS = {"href": "/app/mapas?estado=abc", "label": "Mapas"}
EMPTY = {"pinned": None, "recents": None, "pinned_maps": None}


def test_a_new_account_says_it_never_saved_any_list(client):
    assert client.get(URL).json() == EMPTY


def test_a_list_left_out_is_kept(client):
    client.put(URL, json={"pinned": [STEEL]})
    client.put(URL, json={"recents": [MAPS, STEEL]})
    body = client.put(URL, json={"pinned_maps": [{"id": 3, "name": "Vigas"}]}).json()
    assert body == client.get(URL).json()
    assert body["pinned"] == [STEEL]
    assert body["recents"] == [MAPS, STEEL]
    assert body["pinned_maps"] == [{"id": 3, "name": "Vigas"}]


def test_an_emptied_list_is_saved_as_empty_not_as_never_saved(client):
    client.put(URL, json={"pinned": [STEEL]})
    client.put(URL, json={"pinned": []})
    assert client.get(URL).json()["pinned"] == []


@pytest.mark.parametrize(
    "href",
    [
        "https://exemplo.com",
        "//exemplo.com",
        "javascript:alert(1)",
        "/application",
        "/app/a b",
        "/app\\x",
        "/app/" + "a" * 600,
    ],
)
def test_only_an_address_of_the_app_is_kept(client, href):
    reply = client.put(URL, json={"pinned": [{"href": href, "label": "x"}]})
    assert reply.status_code == 422
    assert client.get(URL).json() == EMPTY


@pytest.mark.parametrize(("name", "size"), [("pinned", 13), ("recents", 9)])
def test_a_list_longer_than_the_menu_holds_is_refused(client, name, size):
    assert client.put(URL, json={name: [STEEL] * size}).status_code == 422


def test_each_account_has_its_own(client, other_user, login_as):
    client.put(URL, json={"pinned": [STEEL]})
    with login_as(other_user):
        assert client.get(URL).json() == EMPTY
        client.put(URL, json={"pinned": []})
    assert client.get(URL).json()["pinned"] == [STEEL]


def test_it_needs_a_login(anon_client):
    assert anon_client.get(URL).status_code == 401
    assert anon_client.put(URL, json={"pinned": []}).status_code == 401
