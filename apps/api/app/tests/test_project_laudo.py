"""The issued laudo of a project with parts (D-304)."""

from __future__ import annotations

import io
from pathlib import Path

import pytest
import sqlalchemy as sa
from alembic.config import Config
from docx import Document
from pptx import Presentation
from sqlalchemy import select

from alembic import command
from app.config import settings
from app.exporters.laudo import DRAFT_MARK, laudo_digest
from app.exporters.laudo_frozen import document_from_issued
from app.models.issued_report import IssuedReport
from app.tests.test_assembly_report import table  # noqa: F401  (the fixture)

SIGNATORY = {
    "engineer_name": "Ana Souza",
    "engineer_title": "Engenheira mecânica",
    "engineer_registration": "CREA-SP 1",
    "city": "São Carlos",
    "issue_date": "2026-12-23",
}


def _base(project_id: int) -> str:
    return f"/api/exports/projetos/{project_id}/laudo"


def test_the_preview_leads_with_the_trial_and_has_no_seal(client, table):  # noqa: F811
    trial = client.get(f"/api/assemblies/{table['id']}/trial").json()
    page = client.get(f"{_base(table['id'])}/previa.html", params={"responsavel": "Ana <Souza>"})
    assert page.status_code == 200
    body = page.text
    assert DRAFT_MARK in body
    assert "Resultado do ensaio" in body and trial["verdict_label"] in body
    assert "Ana &lt;Souza&gt;" in body and "Mesa &lt;b&gt;de&lt;/b&gt; jantar" in body
    # What a project has no use for is not printed as missing.
    for absent in ("Material recomendado", "Interpretação técnica (IA)", "Código de verificação"):
        assert absent not in body
    # The whole D-263 document is the annex.
    for sheet in ("Peças", "Soma do projeto", "Ensaio", "Casos de carga declarados"):
        assert sheet in body
    # The failing part is named with what it fails.
    failing = next(p for p in trial["parts"] if p["status"] == "falha")
    assert f"{failing['name']}: não atende" in body


def test_issue_freezes_a_numbered_version_that_a_later_change_does_not_touch(
    client, db_session, table  # noqa: F811
):
    base = _base(table["id"])
    first = client.post(f"{base}/emitir", json=SIGNATORY)
    assert first.status_code == 201, first.text
    issued = first.json()
    assert (issued["subject_kind"], issued["assembly_id"], issued["study_id"]) == (
        "projeto",
        table["id"],
        None,
    )
    assert issued["version"] == 1
    frozen = client.get(f"{base}/versoes/1.html").text
    assert issued["short_code"] in frozen and DRAFT_MARK not in frozen
    assert laudo_digest(frozen) == issued["content_sha256"]

    client.patch(f"/api/assemblies/{table['id']}", json={"name": "Outro nome"})
    assert client.get(f"{base}/versoes/1.html").text == frozen
    assert client.post(f"{base}/emitir", json=SIGNATORY).json()["version"] == 2
    listing = client.get(f"{base}/versoes").json()
    assert [(v["version"], v["study_name"]) for v in listing] == [
        (2, "Outro nome"),
        (1, "Mesa <b>de</b> jantar"),
    ]

    check = client.get(f"/api/laudos/verificar/{issued['short_code']}").json()
    assert (check["subject_kind"], check["version"]) == ("projeto", 1)
    page = client.get(
        f"/api/laudos/verificar/{issued['short_code']}", headers={"accept": "text/html"}
    ).text
    assert "<dt>Projeto</dt>" in page and "<dt>Estudo</dt>" not in page


def test_the_email_says_project_and_verdict(client, table):  # noqa: F811
    verdict = client.get(f"/api/assemblies/{table['id']}/trial").json()["verdict_label"]
    issued = client.post(f"{_base(table['id'])}/emitir", json=SIGNATORY).json()
    mail = client.post(
        f"/api/exports/laudos/{issued['id']}/enviar/previa", json={"to": ["cliente@example.com"]}
    )
    assert mail.status_code == 200, mail.text
    text = mail.json()["text"]
    assert f"Resultado do ensaio: {verdict}" in text
    assert "Projeto: Mesa <b>de</b> jantar (versão 1)" in text
    assert "Material recomendado" not in text


def test_refuses_without_signatory_or_parts_and_hides_other_people(
    client, other_user, login_as, table  # noqa: F811
):
    base = _base(table["id"])
    missing = client.post(f"{base}/emitir", json={**SIGNATORY, "city": " "})
    assert missing.status_code == 400 and "cidade de emissão" in missing.json()["detail"]
    empty = client.post("/api/assemblies", json={"name": "Vazio"}).json()
    refused = client.post(f"{_base(empty['id'])}/emitir", json=SIGNATORY)
    assert refused.status_code == 400 and "ainda não tem peças" in refused.json()["detail"]
    client.post(f"{base}/emitir", json=SIGNATORY)
    with login_as(other_user):
        assert client.get(f"{base}/previa.html").status_code == 404
        assert client.get(f"{base}/versoes").status_code == 404
        assert client.get(f"{base}/versoes/1.html").status_code == 404
        assert client.post(f"{base}/emitir", json=SIGNATORY).status_code == 404


def test_word_and_powerpoint_of_an_issued_version_lead_with_the_trial(
    client, other_user, login_as, table  # noqa: F811
):
    trial = client.get(f"/api/assemblies/{table['id']}/trial").json()
    base = _base(table["id"])
    issued = client.post(f"{base}/emitir", json=SIGNATORY).json()
    client.patch(f"/api/assemblies/{table['id']}", json={"name": "Outro nome"})

    word = client.get(f"{base}/versoes/1.docx")
    assert word.status_code == 200, word.text
    body = Document(io.BytesIO(word.content))
    cells = [c.text for t in body.tables for r in t.rows for c in r.cells]
    text = "\n".join([*(p.text for p in body.paragraphs), *cells])
    deck = client.get(f"{base}/versoes/1.pptx")
    assert deck.status_code == 200, deck.text
    slides = "\n".join(
        shape.text_frame.text
        for slide in Presentation(io.BytesIO(deck.content)).slides
        for shape in slide.shapes
        if shape.has_text_frame
    )
    for content in (text, slides):
        assert "RESULTADO DO ENSAIO" in content and trial["verdict_label"] in content
        assert "PROJETO COM PEÇAS" in content and "O que falta" in content
        assert issued["short_code"] in content
        # The frozen name, and nothing that only a study has.
        assert "Mesa <b>de</b> jantar" in content and "Outro nome" not in content
        for absent in ("MATERIAL RECOMENDADO", "Interpretação técnica (IA)", "o funil"):
            assert absent not in content
    for part in trial["parts"]:
        assert part["name"] in text

    assert client.get(f"{base}/versoes/1.csv").status_code == 400
    assert client.get(f"{base}/versoes/9.docx").status_code == 404
    with login_as(other_user):
        assert client.get(f"{base}/versoes/1.docx").status_code == 404


def test_the_frozen_project_reads_back_the_trial_status(client, db_session, table):  # noqa: F811
    trial = client.get(f"/api/assemblies/{table['id']}/trial").json()
    issued = client.post(f"{_base(table['id'])}/emitir", json=SIGNATORY).json()
    document = document_from_issued(db_session.get(IssuedReport, issued["id"]))
    assert document.trial is not None
    assert document.trial.verdict == trial["verdict_label"]
    assert document.trial.status in ("ok", "warn", "fail", "na") and document.trial.summary
    assert document.recommendation is None and document.no_recommendation is None


def test_the_document_outlives_the_project(client, db_session, table):  # noqa: F811
    issued = client.post(f"{_base(table['id'])}/emitir", json=SIGNATORY).json()
    assert client.delete(f"/api/assemblies/{table['id']}").status_code == 204
    row = db_session.execute(select(IssuedReport).where(IssuedReport.id == issued["id"])).scalar()
    db_session.refresh(row)
    assert (row.assembly_id, row.subject_kind) == (None, "projeto")
    assert client.get(f"/api/laudos/verificar/{issued['short_code']}").status_code == 200


def test_many_parts_fold_into_one_line_with_the_worst_status(client):
    project = client.post("/api/assemblies", json={"name": "Grande"}).json()
    for i in range(14):
        client.post(f"/api/assemblies/{project['id']}/parts", json={"name": f"Peça {i}"})
    body = client.get(f"{_base(project['id'])}/previa.html").text
    assert "Mais 3 peças" in body
    assert "Mais 2 peças no anexo técnico." in body


def test_the_migration_keeps_existing_rows_as_studies(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    url = f"sqlite:///{tmp_path / 'laudo.db'}"
    monkeypatch.setattr(settings, "database_url", url)
    root = Path(__file__).resolve().parents[2]
    config = Config(str(root / "alembic.ini"))
    config.set_main_option("script_location", str(root / "alembic"))
    config.set_main_option("sqlalchemy.url", url)
    insert = (
        "INSERT INTO issued_report (project_id, study_name, version, engineer_name, inputs, html,"
        " content_sha256, issued_at{extra}) VALUES (1, 'E', 1, 'Ana', '{{}}', 'x', '{sha}',"
        " '2026-12-23'{value})"
    )
    command.upgrade(config, "d298a1b2c3d4")
    engine = sa.create_engine(url)
    with engine.begin() as db:
        db.execute(sa.text(insert.format(extra="", value="", sha="a").replace(":", "\\:")))
    command.upgrade(config, "d304c5d6e7f8")
    with engine.begin() as db:
        assert db.execute(sa.text("SELECT subject_kind FROM issued_report")).scalars().all() == [
            "estudo"
        ]
        db.execute(sa.text(insert.format(extra=", subject_kind", value=", 'projeto'", sha="b")))
    command.downgrade(config, "d298a1b2c3d4")
    with engine.begin() as db:
        assert db.execute(sa.text("SELECT content_sha256 FROM issued_report")).scalars().all() == [
            "a"
        ]
    engine.dispose()
