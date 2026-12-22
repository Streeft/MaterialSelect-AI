"""Designations and curves: source and quality restated or kept, one row at a time (D-299).

Two silent losses this file pins down. Saving the list of designations deleted
and rewrote every row, and the declared equivalences (D-115) went with them. And
editing a curve by hand wrote ``ESTIMADO`` over an ``IMPORTADO`` one and dropped
the measure it declared (D-119), which the elastoplastic card depends on.
"""

from __future__ import annotations

import pytest
from sqlalchemy import select

from app.models.material import Material
from app.models.source import Source

UNS = {"system": "UNS", "code": "S30400", "source_label": "Norma de teste"}
EN = {"system": "EN", "code": "1.4301", "source_label": "Norma de teste"}


def _mid(db_session, name: str = "Aço Demo B") -> int:
    return db_session.execute(select(Material.id).where(Material.name == name)).scalar_one()


def _by_code(body: dict) -> dict[str, dict]:
    return {d["code"]: d for d in body["designations"]}


@pytest.fixture()
def mid(client, db_session) -> int:
    material_id = _mid(db_session)
    body = client.put(f"/api/materials/{material_id}/designacoes", json={"designations": [UNS, EN]})
    assert body.status_code == 200, body.text
    return material_id


class TestDesignations:
    def _declare(self, client, db_session, mid: int) -> tuple[int, dict[str, dict]]:
        rows = _by_code(client.get(f"/api/materials/{mid}").json())
        group = client.post(
            "/api/equivalencias",
            json={
                "kind": "EQUIVALENTE",
                "source_id": rows["S30400"]["source_id"],
                "designation_ids": [rows["S30400"]["id"], rows["1.4301"]["id"]],
            },
        )
        assert group.status_code == 201, group.text
        return group.json()["id"], rows

    def test_saving_the_list_keeps_the_declared_equivalences(self, client, db_session, mid) -> None:
        group, before = self._declare(client, db_session, mid)
        response = client.put(
            f"/api/materials/{mid}/designacoes",
            json={"designations": [{**UNS, "region": "Europa"}, EN]},
        )
        after = _by_code(response.json())
        assert {c: d["id"] for c, d in after.items()} == {c: d["id"] for c, d in before.items()}
        assert after["S30400"]["region"] == "Europa"
        members = client.get(f"/api/equivalencias/{group}").json()["members"]
        assert {m["code"] for m in members} == {"S30400", "1.4301"}

    def test_one_row_is_edited_in_place_and_keeps_its_source(self, client, db_session, mid) -> None:
        group, rows = self._declare(client, db_session, mid)
        response = client.put(
            f"/api/materials/{mid}/designacoes/linhas/{rows['S30400']['id']}",
            json={"system": "UNS", "code": "S30403"},
        )
        assert response.status_code == 200, response.text
        edited = _by_code(response.json())["S30403"]
        assert edited["id"] == rows["S30400"]["id"]
        assert edited["source_label"] == "Norma de teste"
        members = client.get(f"/api/equivalencias/{group}").json()["members"]
        assert {m["code"] for m in members} == {"S30403", "1.4301"}

    def test_add_and_remove_one_row_leave_the_others_alone(self, client, mid) -> None:
        body = client.post(
            f"/api/materials/{mid}/designacoes/linhas",
            json={"system": "JIS", "code": "SUS304", "source_label": "Norma de teste"},
        )
        assert body.status_code == 201, body.text
        rows = _by_code(body.json())
        assert set(rows) == {"S30400", "1.4301", "SUS304"}
        left = client.delete(f"/api/materials/{mid}/designacoes/linhas/{rows['SUS304']['id']}")
        assert set(_by_code(left.json())) == {"S30400", "1.4301"}

    def test_a_new_row_needs_a_source_and_a_code_nobody_has(self, client, mid) -> None:
        url = f"/api/materials/{mid}/designacoes/linhas"
        missing = client.post(url, json={"system": "JIS", "code": "SUS304"})
        assert missing.status_code == 400
        assert "Informe a fonte" in missing.json()["detail"]
        repeated = client.post(url, json={**UNS, "code": "s30400"})
        assert repeated.status_code == 400
        assert "repetida" in repeated.json()["detail"]

    def test_a_row_of_another_material_is_404(self, client, db_session, mid) -> None:
        row = _by_code(client.get(f"/api/materials/{mid}").json())["S30400"]
        other = _mid(db_session, "Polímero Demo C")
        url = f"/api/materials/{other}/designacoes/linhas/{row['id']}"
        assert client.put(url, json=UNS).status_code == 404
        assert client.delete(url).status_code == 404

    def test_a_registered_source_is_chosen_by_id(self, client, db_session, mid) -> None:
        source = db_session.execute(
            select(Source).where(Source.label == "Norma de teste")
        ).scalar_one()
        url = f"/api/materials/{mid}/designacoes/linhas"
        row = {"system": "JIS", "code": "SUS304", "source_id": source.id}
        assert client.post(url, json=row).status_code == 201
        both = {**row, "code": "SUS316", "source_label": "Outra"}
        assert client.post(url, json=both).status_code == 422
        assert (
            client.post(url, json={**row, "code": "SUS316", "source_id": 999999}).status_code == 400
        )


def _curve(**overrides) -> dict:
    return {
        "kind": "TENSAO_DEFORMACAO",
        "title": "Tração",
        "x_quantity": "deformacao",
        "x_unit": "%",
        "y_quantity": "tensao",
        "y_unit": "MPa",
        "series": [{"points": [{"x": 0, "y": 0}, {"x": 1, "y": 100}]}],
        **overrides,
    }


class TestCurves:
    def _create(self, client, mid: int, **overrides) -> int:
        body = _curve(source_label="Ensaio de teste", data_quality="IMPORTADO", **overrides)
        response = client.post(f"/api/materials/{mid}/curvas", json=body)
        assert response.status_code == 201, response.text
        return response.json()["id"]

    def _read(self, client, mid: int, cid: int) -> dict:
        return client.get(f"/api/materials/{mid}/curvas/{cid}").json()

    def test_a_new_curve_states_its_quality(self, client, db_session) -> None:
        url = f"/api/materials/{_mid(db_session)}/curvas"
        response = client.post(url, json=_curve(source_label="Ensaio de teste"))
        assert response.status_code == 400
        assert "qualidade do dado" in response.json()["detail"]

    def test_an_edit_keeps_what_it_does_not_restate(self, client, db_session) -> None:
        mid = _mid(db_session)
        cid = self._create(client, mid, strain_measure="engineering")
        url = f"/api/materials/{mid}/curvas/{cid}"
        assert client.put(url, json=_curve(title="Tração revista")).status_code == 200
        curve = self._read(client, mid, cid)
        assert curve["title"] == "Tração revista"
        assert curve["data_quality"] == "IMPORTADO"
        assert curve["source_label"] == "Ensaio de teste"
        assert curve["strain_measure"] == "engineering"

    def test_the_measure_can_be_declared_and_withdrawn(self, client, db_session) -> None:
        mid = _mid(db_session)
        cid = self._create(client, mid)
        url = f"/api/materials/{mid}/curvas/{cid}"
        assert self._read(client, mid, cid)["strain_measure"] is None
        client.put(url, json=_curve(strain_measure="true"))
        assert self._read(client, mid, cid)["strain_measure"] == "true"
        client.put(url, json=_curve(strain_measure=None))
        assert self._read(client, mid, cid)["strain_measure"] is None

    def test_a_measure_where_it_means_nothing_is_refused(self, client, db_session) -> None:
        body = _curve(source_label="X", data_quality="ESTIMADO", modulus_kind="young")
        response = client.post(f"/api/materials/{_mid(db_session)}/curvas", json=body)
        assert response.status_code == 400
        assert "eixo y é um módulo" in response.json()["detail"]
