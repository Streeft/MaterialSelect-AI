"""A person's own processes (D-320): what they keep, and who never sees them."""

from __future__ import annotations

import pytest
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.clear_demo import clear_demo_processes
from app.models.audit import AuditEvent
from app.models.material import Material
from app.models.process import MaterialProcess, Process, ProcessClass
from app.models.process_attribute import ProcessAttributeValue
from app.models.tray import TrayItem
from app.repositories.process_visibility import bind_process_viewer, every_process_owner


def _family(db: Session) -> int:
    return db.execute(select(ProcessClass.id).order_by(ProcessClass.id)).scalars().first()


def _payload(db: Session, **changes) -> dict:
    return {
        "name": "Prensagem do laboratório",
        "class_id": _family(db),
        "description": "Prensa manual",
        "values": [
            {
                "attribute_slug": "faixa-massa",
                "value_min": 100,
                "value_max": 2000,
                "unit": "g",
                "source_label": "Caderno do laboratório",
                "data_quality": "MEDIDO",
            },
            {"attribute_slug": "espessura-secao", "is_missing": True},
        ],
        **changes,
    }


def _create(client, db: Session, **changes) -> dict:
    response = client.post("/api/processes", json=_payload(db, **changes))
    assert response.status_code == 201, response.text
    return response.json()


def _value(body: dict, slug: str) -> dict:
    return next(v for v in body["attributes"] if v["attribute_slug"] == slug)


# --- creating and editing ---------------------------------------------------


def test_created_process_keeps_the_unit_trail_and_the_absence(client, db_session):
    body = _create(client, db_session)
    assert body["is_own_record"] is True
    assert body["is_demo"] is False
    mass = _value(body, "faixa-massa")
    assert (mass["value_min"], mass["value_max"], mass["original_unit"]) == (100, 2000, "g")
    assert mass["canonical_unit"] == "kg"
    assert mass["normalized_min"] == pytest.approx(0.1)
    assert mass["normalized_max"] == pytest.approx(2)
    assert mass["source_label"] == "Caderno do laboratório"
    absent = _value(body, "espessura-secao")
    assert absent["is_missing"] is True
    assert absent["normalized_value"] is None and absent["value_min"] is None


def test_edit_replaces_values_and_keeps_links_that_were_not_sent(client, db_session):
    material = db_session.execute(select(Material.id).order_by(Material.id)).scalars().first()
    body = _create(client, db_session, material_ids=[material])
    assert [m["id"] for m in body["materials"]] == [material]
    payload = _payload(db_session, name="Prensagem nova")
    payload["values"][0]["value_max"] = 3000
    edited = client.put(f"/api/processes/{body['slug']}", json=payload)
    assert edited.status_code == 200, edited.text
    assert edited.json()["name"] == "Prensagem nova"
    assert edited.json()["slug"] == body["slug"]
    assert _value(edited.json(), "faixa-massa")["normalized_max"] == pytest.approx(3)
    assert [m["id"] for m in edited.json()["materials"]] == [material]
    cleared = client.put(f"/api/processes/{body['slug']}", json={**payload, "material_ids": []})
    assert cleared.json()["materials"] == []


@pytest.mark.parametrize(
    "value",
    [
        {"attribute_slug": "faixa-massa", "value_min": 5, "value_max": 1, "unit": "kg"},
        {"attribute_slug": "faixa-massa", "value_min": 1, "value_max": 5, "unit": "m"},
        {"attribute_slug": "faixa-massa", "value": 5, "unit": "kg"},
        {"attribute_slug": "lote-economico"},
    ],
)
def test_bad_values_are_refused(client, db_session, value):
    response = client.post("/api/processes", json=_payload(db_session, values=[value]))
    assert response.status_code == 400, response.text


def test_label_outside_the_vocabulary_is_refused(client, db_session):
    attributes = client.get("/api/processes/attributes").json()
    discrete = next(a for a in attributes if a["kind"] == "DISCRETO")
    good = {"attribute_slug": discrete["slug"], "labels": discrete["allowed_labels"][:1]}
    body = _create(client, db_session, values=[good])
    assert _value(body, discrete["slug"])["labels"] == discrete["allowed_labels"][:1]
    bad = {**good, "labels": [*good["labels"], "inventado"]}
    response = client.post("/api/processes", json=_payload(db_session, name="Outro", values=[bad]))
    assert response.status_code == 400


def test_repeated_name_is_a_conflict(client, db_session):
    _create(client, db_session)
    assert client.post("/api/processes", json=_payload(db_session)).status_code == 409


# --- duplicating ------------------------------------------------------------


def test_duplicate_of_a_catalogue_process_copies_every_stored_value(client, db_session):
    original = (
        db_session.execute(
            select(Process).join(ProcessAttributeValue).order_by(Process.id).distinct()
        )
        .scalars()
        .first()
    )
    response = client.post(f"/api/processes/{original.slug}/duplicar")
    assert response.status_code == 201, response.text
    copy = response.json()
    assert copy["name"] == f"{original.name} (cópia)"
    assert copy["is_own_record"] is True
    assert copy["is_demo"] is original.is_demo
    assert copy["copied_from"] == {"name": original.name, "slug": original.slug}
    source = client.get(f"/api/processes/{original.slug}").json()
    assert copy["attributes"] == source["attributes"]
    assert copy["material_count"] == source["material_count"]
    again = client.post(f"/api/processes/{original.slug}/duplicar").json()
    assert again["name"] == f"{original.name} (cópia 2)"


def test_shared_catalogue_stays_read_only(client, db_session):
    slug = db_session.execute(select(Process.slug)).scalars().first()
    refused = client.put(f"/api/processes/{slug}", json=_payload(db_session))
    assert refused.status_code == 400
    assert client.delete(f"/api/processes/{slug}").status_code == 400
    assert client.get(f"/api/processes/{slug}").status_code == 200


def test_deleted_process_leaves_every_list(client, db_session):
    body = _create(client, db_session)
    assert client.delete(f"/api/processes/{body['slug']}").status_code == 204
    assert client.get(f"/api/processes/{body['slug']}").status_code == 404
    assert client.get("/api/my-records").json()["own_processes"] == []


# --- isolation --------------------------------------------------------------

SECRET = "Processo secreto da Ana"


@pytest.fixture()
def secret(client, db_session):
    material = db_session.execute(select(Material.id).order_by(Material.id)).scalars().first()
    return _create(client, db_session, name=SECRET, material_ids=[material])


def _reads(secret: dict, family: str) -> list[str]:
    material = secret["materials"][0]["id"]
    return [
        "/api/processes",
        "/api/processes/classes",
        f"/api/processes/classes/{family}",
        "/api/processes/matrix",
        "/api/processes/matrix?massa=1",
        f"/api/materials/{material}",
        "/api/dashboard/processes",
        "/api/my-records",
        "/api/search?q=secreto",
        "/api/audit?limit=100",
        "/api/tray",
    ]


def test_owner_finds_it_and_nobody_else_does(client, secret, other_user, login_as):
    reads = _reads(secret, secret["class_slug"])
    seen = {path: client.get(path) for path in reads}
    assert SECRET in seen["/api/processes"].text
    assert SECRET in seen["/api/my-records"].text
    assert {r.status_code for r in seen.values()} == {200}, seen
    with login_as(other_user):
        for path in reads:
            response = client.get(path)
            assert response.status_code == 200, path
            assert SECRET not in response.text, path
            assert secret["slug"] not in response.text, path


def test_a_stranger_gets_404_on_every_write_and_read(
    client, db_session, secret, other_user, login_as
):
    slug, id_ = secret["slug"], secret["id"]
    with login_as(other_user):
        assert client.get(f"/api/processes/{slug}").status_code == 404
        payload = _payload(db_session)
        assert client.put(f"/api/processes/{slug}", json=payload).status_code == 404
        assert client.delete(f"/api/processes/{slug}").status_code == 404
        assert client.post(f"/api/processes/{slug}/duplicar").status_code == 404
        assert client.put(f"/api/my-records/favorites/process/{id_}").status_code == 404
        assert client.post(f"/api/my-records/recents/process/{id_}").status_code == 404
        # The name is free for them: a conflict would tell it exists.
        taken = client.post("/api/processes", json=_payload(db_session, name=SECRET))
        assert taken.status_code == 201
    assert client.get(f"/api/processes/{slug}").status_code == 200


def test_every_shape_of_query_is_filtered(client, db_session, secret, test_user, other_user):
    """Entity, column, join, aliased subquery, get and relationship load, at once."""

    def names(db: Session) -> set[str]:
        db.expunge_all()
        found = set(db.execute(select(Process.name)).scalars())
        found |= {p.name for p in db.execute(select(Process)).scalars()}
        inner = select(Process.id).where(Process.name == SECRET)
        linked = select(MaterialProcess.process_id).where(MaterialProcess.process_id.in_(inner))
        if db.execute(linked).first():
            found.add(SECRET)
        row = db.get(Process, secret["id"])
        found |= {row.name} if row else set()
        db.expunge_all()
        material = db.get(Material, secret["materials"][0]["id"])
        lazy = {p.name for p in material.processes}
        assert (SECRET in lazy) is (SECRET in found)
        return found

    assert SECRET not in names(db_session)  # nobody said who reads: shared only
    bind_process_viewer(db_session, other_user.id)
    assert SECRET not in names(db_session)
    bind_process_viewer(db_session, test_user.id)
    assert SECRET in names(db_session)
    bind_process_viewer(db_session, None)
    with every_process_owner(db_session):
        assert SECRET in names(db_session)
    assert SECRET not in names(db_session)


def test_a_tray_row_over_a_strangers_process_names_nothing(
    client, db_session, secret, other_user, login_as
):
    db_session.add(
        TrayItem(user_id=other_user.id, process_id=secret["id"], compartment="ferramenta")
    )
    db_session.commit()
    with login_as(other_user):
        response = client.get("/api/tray")
        assert response.status_code == 200
        assert SECRET not in response.text


def test_changes_are_audited_for_the_owner_only(client, db_session, secret):
    events = db_session.execute(
        select(AuditEvent).where(AuditEvent.entity_id == secret["id"])
    ).scalars()
    assert any(e.entity_label == SECRET for e in events)
    assert SECRET in client.get("/api/audit?limit=100").text


def test_clearing_demo_data_reaches_copies_and_spares_real_ones(client, db_session, secret):
    slug = db_session.execute(select(Process.slug).where(Process.is_demo)).scalars().first()
    copy = client.post(f"/api/processes/{slug}/duplicar").json()
    clear_demo_processes(db_session)
    db_session.flush()
    with every_process_owner(db_session):
        left = set(db_session.execute(select(Process.id)).scalars())
    assert copy["id"] not in left
    assert secret["id"] in left


def test_the_studio_job_reads_for_the_notebook_owner(db_session, secret, test_user, monkeypatch):
    """The background job opens a session of its own; it must say who reads."""
    from contextlib import nullcontext

    from app.services import studio_service

    seen: list[set[str]] = []
    monkeypatch.setattr(
        studio_service.StudioService,
        "run",
        lambda self, _id: seen.append(set(self.db.execute(select(Process.name)).scalars())),
    )
    bind_process_viewer(db_session, None)
    studio_service.run_job(lambda: nullcontext(db_session), test_user.id, 1)
    assert SECRET in seen[0]
