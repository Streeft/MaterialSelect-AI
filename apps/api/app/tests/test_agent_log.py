"""The agent's curation log (D-268): what is kept, without whom, and for how long.

* a request the agent resolved (a part with an index) is **not** kept;
* a request it did not resolve is kept with its outcome, and the row has no
  user id and no conversation id;
* "Não é isso" is kept as ``rule_rejected``, whatever the model answered;
* the purge deletes what is past the ceiling, or everything;
* the export folds the text, escapes formulas and prints only the count.
"""

from __future__ import annotations

import csv
import io
from datetime import UTC, datetime, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import inspect, select
from sqlalchemy.orm import Session

from app.admin import export_agent_requests, purge_agent_requests
from app.ai.provider import AIUnavailableError
from app.models.agent_request import AgentRequest
from app.services import ai_service
from app.services.agent_log_service import (
    EXPORT_COLUMNS,
    AgentLogService,
    export_row,
    normalize_text,
    outcome_for,
    write_csv,
)
from app.tests.test_ai_agent import BEAM, VAGUE, _turn, provider  # noqa: F401

pytestmark = pytest.mark.usefixtures("provider")


@pytest.fixture()
def ai_off(monkeypatch: pytest.MonkeyPatch) -> None:
    """No provider: the rules answer every request."""

    def _off(*_a, **_k):
        raise AIUnavailableError("A IA está desligada")

    monkeypatch.setattr(ai_service, "get_provider", _off)


def _rows(db: Session) -> list[AgentRequest]:
    db.expire_all()
    return list(db.execute(select(AgentRequest)).scalars().all())


class TestWhatIsKept:
    def test_a_resolved_request_is_not_kept(
        self, client: TestClient, db_session: Session, provider  # noqa: F811
    ) -> None:
        provider()
        body = _turn(client, text=BEAM)
        assert body["plan"]["components"][0]["index"] is not None
        assert _rows(db_session) == []

    def test_a_request_the_model_answered_is_not_kept(
        self, client: TestClient, db_session: Session, provider  # noqa: F811
    ) -> None:
        provider()
        assert _turn(client, text=VAGUE)["answered_by"] == "model"
        assert _rows(db_session) == []

    def test_a_request_the_rules_did_not_recognise_is_kept(
        self, client: TestClient, db_session: Session, ai_off
    ) -> None:
        body = _turn(client, text=VAGUE, tool="dimensionar")
        assert body["answered_by"] == "rules"
        [row] = _rows(db_session)
        assert row.outcome == "no_index"
        assert row.text == VAGUE
        assert row.tool == "dimensionar"
        assert row.route == "plan"

    def test_a_provider_failure_is_kept_as_such(
        self, client: TestClient, db_session: Session, provider  # noqa: F811
    ) -> None:
        provider(AIUnavailableError("tempo esgotado"))
        _turn(client, text=VAGUE)
        [row] = _rows(db_session)
        assert row.outcome == "provider_error"
        assert row.answered_by == "rules"

    def test_nao_e_isso_is_kept_as_rule_rejected(
        self, client: TestClient, db_session: Session, provider  # noqa: F811
    ) -> None:
        provider()
        _turn(client, text=BEAM, force_model=True)
        [row] = _rows(db_session)
        assert row.outcome == "rule_rejected"
        assert row.answered_by == "model"

    def test_the_row_cannot_name_the_student(self) -> None:
        columns = {c.key for c in inspect(AgentRequest).columns}
        assert not {c for c in columns if "user" in c or "conversation" in c or "session" in c}

    def test_a_tie_without_the_model_is_kept(
        self, client: TestClient, db_session: Session, ai_off
    ) -> None:
        _turn(client, text="Qual material para uma viga?")
        [row] = _rows(db_session)
        assert row.outcome == "no_index"

    def test_the_snapshot_carries_no_value(
        self, client: TestClient, db_session: Session, ai_off
    ) -> None:
        _turn(client, text=VAGUE)
        [row] = _rows(db_session)
        part = row.plan_snapshot["components"][0]
        assert set(part) == {"name", "index", "scenarios", "class_slugs", "rejected"}


class TestOutcome:
    def _plan(self, *, index: bool, rejected: bool = False):
        from app.schemas.ai import ProjectPlanOut

        component = {
            "key": "c0",
            "name": "Peça",
            "index": (
                {"slug": "x", "name": "X", "expression": "a / b", "goal": "maximize"}
                if index
                else None
            ),
            "rejected": ["recusado"] if rejected else [],
            "study": {"name": "Peça"},
        }
        return ProjectPlanOut.model_validate(
            {
                "text": "t",
                "mode": "single",
                "summary": "s",
                "components": [component],
                "provider": "mock",
                "simulated": True,
                "disclaimer": "d",
            }
        )

    def test_the_order_of_the_outcomes(self) -> None:
        with_index, without = self._plan(index=True), self._plan(index=False)
        guarded = self._plan(index=False, rejected=True)
        assert (
            outcome_for(with_index, force_model=False, provider_failed=False, understood=True)
            is None
        )
        assert outcome_for(with_index, force_model=False, provider_failed=False) == "no_index"
        assert outcome_for(with_index, force_model=True, provider_failed=False) == "rule_rejected"
        assert outcome_for(without, force_model=False, provider_failed=True) == "provider_error"
        assert outcome_for(guarded, force_model=False, provider_failed=False) == (
            "rejected_by_guardrail"
        )
        assert outcome_for(without, force_model=False, provider_failed=False) == "no_index"


def _add(db: Session, text: str, *, days_ago: int = 0) -> None:
    db.add(
        AgentRequest(
            created_at=datetime.now(UTC) - timedelta(days=days_ago),
            tool=None,
            route="plan",
            text=text,
            answered_by="rules",
            outcome="no_index",
            plan_snapshot={"components": [{"index": None}]},
        )
    )
    db.flush()


class TestRetention:
    def test_the_purge_deletes_only_what_is_past_the_ceiling(self, db_session: Session) -> None:
        _add(db_session, "velho", days_ago=200)
        _add(db_session, "novo", days_ago=1)
        assert AgentLogService(db_session).purge(retention_days=180) == 1
        assert [r.text for r in _rows(db_session)] == ["novo"]

    def test_the_purge_can_delete_everything(self, db_session: Session) -> None:
        _add(db_session, "a")
        _add(db_session, "b", days_ago=3)
        assert AgentLogService(db_session).purge(retention_days=180, everything=True) == 2
        assert _rows(db_session) == []


class TestExport:
    def test_the_text_is_folded(self) -> None:
        assert normalize_text("  Qual é o MELHOR material?!  ") == "qual e o melhor material"

    def test_a_formula_is_escaped(self, db_session: Session) -> None:
        _add(db_session, '=HYPERLINK("http://x")')
        [row] = _rows(db_session)
        cells = export_row(row)
        assert cells[EXPORT_COLUMNS.index("texto")].startswith("'=")

    def test_the_csv_has_the_header_and_one_line_per_row(self, db_session: Session) -> None:
        _add(db_session, "um pedido")
        out = io.StringIO()
        assert write_csv(AgentLogService(db_session).export_rows(), out) == 1
        lines = list(csv.reader(io.StringIO(out.getvalue())))
        assert tuple(lines[0]) == EXPORT_COLUMNS
        assert lines[1][EXPORT_COLUMNS.index("plano")] == "sem índice"

    def test_the_cli_prints_only_the_count(
        self, db_session: Session, monkeypatch: pytest.MonkeyPatch, capsys, tmp_path
    ) -> None:
        secret = "pedido secreto de um aluno"
        _add(db_session, secret)

        class _Session:
            def __enter__(self):
                return db_session

            def __exit__(self, *_exc):
                return False

        monkeypatch.setattr(export_agent_requests, "SessionLocal", _Session)
        target = tmp_path / "pedidos.csv"
        export_agent_requests.main(["--out", str(target)])
        printed = capsys.readouterr().out
        assert "1 linhas exportadas" in printed
        assert secret not in printed
        assert secret in target.read_text(encoding="utf-8")

    def test_the_purge_cli_prints_the_count(
        self, db_session: Session, monkeypatch: pytest.MonkeyPatch, capsys
    ) -> None:
        _add(db_session, "a")

        class _Session:
            def __enter__(self):
                return db_session

            def __exit__(self, *_exc):
                return False

        monkeypatch.setattr(purge_agent_requests, "SessionLocal", _Session)
        purge_agent_requests.main(["--all"])
        assert "1 registros apagados (todos)" in capsys.readouterr().out
