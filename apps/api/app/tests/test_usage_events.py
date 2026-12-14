"""Measurement of real use (D-279): what is kept, without whom, and the summary.

* a valid batch is kept, one row per event, and the row has no user, session,
  IP or free text column;
* the contract refuses what does not fit its kind, an unknown field, a route
  with a query or an id-like free text, a non-finite value and a big body;
* the route is public, answers 204, and writes nothing when turned off;
* its own rate bucket stops a loop;
* the purge deletes what is past the ceiling; the summary's numbers are
  checked by hand.
"""

from __future__ import annotations

import json
from datetime import UTC, datetime, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import inspect, select
from sqlalchemy.orm import Session

from app.admin import purge_usage_events, usage_summary
from app.config import settings
from app.domain.usage_summary import percentile, summarize
from app.models.usage_event import UsageEvent
from app.services.rate_limit_service import reset_rate_limits
from app.services.usage_service import UsageService

URL = "/api/usage/events"


def _post(client: TestClient, events: list[dict], **kw) -> int:
    body = json.dumps({"events": events})
    return client.post(URL, content=body, headers={"Content-Type": "text/plain"}, **kw).status_code


def _rows(db: Session) -> list[UsageEvent]:
    db.expire_all()
    return list(db.execute(select(UsageEvent).order_by(UsageEvent.id)).scalars().all())


VITAL = {"kind": "vital", "route": "/app/selecao", "name": "LCP", "value": 1840.5}
INFO = {"kind": "info_open", "route": "/app/mapas", "name": "densidade"}
ANSWER = {"kind": "answer", "route": "/app/selecao", "name": "selecao", "value": 0.5}


class TestRoute:
    def test_a_batch_is_kept_one_row_per_event(
        self, anon_client: TestClient, db_session: Session
    ) -> None:
        assert _post(anon_client, [VITAL, INFO, ANSWER]) == 204
        rows = _rows(db_session)
        assert [(r.kind, r.route, r.name, r.value) for r in rows] == [
            ("vital", "/app/selecao", "LCP", 1840.5),
            ("info_open", "/app/mapas", "densidade", None),
            ("answer", "/app/selecao", "selecao", 0.5),
        ]

    def test_the_row_has_nothing_that_names_anyone(self) -> None:
        columns = {c.key for c in inspect(UsageEvent).columns}
        assert columns == {"id", "created_at", "kind", "route", "name", "value"}

    def test_json_content_type_is_accepted_too(
        self, anon_client: TestClient, db_session: Session
    ) -> None:
        assert anon_client.post(URL, json={"events": [INFO]}).status_code == 204
        assert len(_rows(db_session)) == 1

    @pytest.mark.parametrize(
        "event",
        [
            {**VITAL, "name": "FID"},
            {**VITAL, "value": None},
            {**ANSWER, "value": 0.7},
            {**INFO, "value": 1},
            {**INFO, "route": "/app/selecao?estudo=42"},
            {**INFO, "route": "app/sem-barra"},
            {**INFO, "name": "nome com espaço"},
            {**INFO, "extra": "x"},
            {**VITAL, "value": -1},
            {**VITAL, "kind": "click"},
        ],
    )
    def test_the_contract_refuses_what_does_not_fit(
        self, anon_client: TestClient, db_session: Session, event: dict
    ) -> None:
        assert _post(anon_client, [INFO, event]) == 422
        assert _rows(db_session) == []

    def test_non_finite_and_empty_batches_are_refused(self, anon_client: TestClient) -> None:
        raw = '{"events": [{"kind": "vital", "route": "/", "name": "CLS", "value": NaN}]}'
        assert anon_client.post(URL, content=raw).status_code == 422
        assert _post(anon_client, []) == 422
        assert _post(anon_client, [INFO] * 21) == 422
        assert anon_client.post(URL, content="não é json").status_code == 422

    def test_a_big_body_is_refused_before_parsing(self, anon_client: TestClient) -> None:
        assert anon_client.post(URL, content="x" * 9000).status_code == 413

    def test_turned_off_it_answers_204_and_writes_nothing(
        self, anon_client: TestClient, db_session: Session, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        monkeypatch.setattr(settings, "usage_events_enabled", False)
        assert _post(anon_client, [VITAL]) == 204
        assert _rows(db_session) == []

    def test_its_own_rate_bucket_stops_a_loop(
        self, anon_client: TestClient, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        monkeypatch.setattr(settings, "rate_limit_enabled", True)
        monkeypatch.setattr(settings, "rate_limit_usage_per_minute", 3)
        reset_rate_limits()
        assert [_post(anon_client, [INFO]) for _ in range(4)] == [204, 204, 204, 429]


class TestPurgeAndSummary:
    def _add(self, db: Session, *, days_ago: int, **fields) -> None:
        row = UsageEvent(**{**INFO, **fields})
        row.created_at = datetime.now(UTC) - timedelta(days=days_ago)
        db.add(row)
        db.flush()

    def test_the_purge_keeps_what_is_inside_the_ceiling(self, db_session: Session) -> None:
        self._add(db_session, days_ago=200)
        self._add(db_session, days_ago=10)
        assert UsageService(db_session).purge(retention_days=180) == 1
        assert len(_rows(db_session)) == 1
        assert UsageService(db_session).purge(retention_days=180, everything=True) == 1

    def test_the_purge_cli_prints_the_count(
        self, db_session: Session, monkeypatch: pytest.MonkeyPatch, capsys
    ) -> None:
        self._add(db_session, days_ago=1)

        class _Session:
            def __enter__(self):
                return db_session

            def __exit__(self, *_exc):
                return False

        monkeypatch.setattr(purge_usage_events, "SessionLocal", _Session)
        purge_usage_events.main(["--all"])
        assert "1 registros apagados (todas)" in capsys.readouterr().out

    def test_the_summary_cli_reads_only_the_window(
        self, db_session: Session, monkeypatch: pytest.MonkeyPatch, capsys
    ) -> None:
        self._add(db_session, days_ago=2, kind="vital", name="LCP", value=1000.0)
        self._add(db_session, days_ago=2, kind="vital", name="LCP", value=3000.0)
        self._add(db_session, days_ago=60, kind="vital", name="LCP", value=9000.0)

        class _Session:
            def __enter__(self):
                return db_session

            def __exit__(self, *_exc):
                return False

        monkeypatch.setattr(usage_summary, "SessionLocal", _Session)
        usage_summary.main(["--days", "30"])
        out = capsys.readouterr().out
        assert "2 eventos (últimos 30 dias)" in out
        # mean 2000, median 2000, p75 = 1000 + 0.75·2000 = 2500
        assert "vital\t/app/mapas\tLCP\t2\t2000\t2000\t2500" in out


class TestSummaryMath:
    def test_percentile_interpolates_between_ranks(self) -> None:
        values = [1.0, 2.0, 3.0, 4.0]
        assert percentile(values, 0.5) == pytest.approx(2.5)
        assert percentile(values, 0.75) == pytest.approx(3.25)
        assert percentile(values, 0.0) == 1.0
        assert percentile(values, 1.0) == 4.0
        assert percentile([7.0], 0.75) == 7.0

    def test_percentile_refuses_nothing_and_a_bad_fraction(self) -> None:
        with pytest.raises(ValueError):
            percentile([], 0.5)
        with pytest.raises(ValueError):
            percentile([1.0], 1.5)

    def test_summarize_groups_counts_and_orders(self) -> None:
        rows = summarize(
            [
                ("answer", "/app/selecao", "selecao", 1.0),
                ("answer", "/app/selecao", "selecao", 0.0),
                ("answer", "/app/selecao", "selecao", 1.0),
                ("info_open", "/app/mapas", "densidade", None),
            ]
        )
        assert [(r.kind, r.count) for r in rows] == [("answer", 3), ("info_open", 1)]
        first = rows[0]
        assert first.mean == pytest.approx(2 / 3)
        assert first.median == 1.0
        assert first.p75 == 1.0
        assert (rows[1].mean, rows[1].median, rows[1].p75) == (None, None, None)
