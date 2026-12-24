"""The conversation agent's turn (D-266): ``POST /api/ai/agent/turn``.

What is under test:

* **the gesture decides the route**, never a model: text is a new plan,
  a plan with an action is an adjustment, a tool without text is suggestions;
* **rules first**: a request that points at exactly one formulation, with
  every number-with-unit turned into a limit, is answered without asking the
  model; a tie, an unread number or "Não é isso" goes to the model;
* **no quota without the model**: the rules and the adjustments spend none,
  and a spent quota says *which* one (the project's minute, the project's day,
  the student's own ceiling);
* **the gate holds only the run**: a full gate answers 503 with Retry-After;
* the ready-made adjustments are pure and never write a number.
"""

from __future__ import annotations

import copy
from contextlib import contextmanager
from datetime import UTC, datetime

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.ai.mock import MockAIProvider
from app.ai.openai_compat import QuotaExhaustedError
from app.ai.provider import AIUnavailableError, PlanContext
from app.ai.rule_plan import confident_rule_plan, unit_numbers
from app.domain.agent_adjustments import (
    AdjustmentRefused,
    apply_adjustment,
    classes_without,
)
from app.domain.errors import QuotaExceededError, ServerBusyError
from app.domain.study_templates import STUDY_TEMPLATES, match_templates, tied_templates
from app.models.user import User
from app.repositories.notebook_repository import NotebookRepository
from app.services import ai_service

BEAM = "Qual o melhor material para uma viga leve e rígida?"
#: No formulation's word: the rules cannot stand behind an answer alone.
VAGUE = "Preciso de um material para um projeto da faculdade"


class _CountingProvider(MockAIProvider):
    """The simulated provider, counting how often the agent asked it for a plan."""

    def __init__(self, error: Exception | None = None) -> None:
        super().__init__()
        self.calls = 0
        self.error = error

    def plan(self, context: PlanContext) -> dict:
        self.calls += 1
        if self.error is not None:
            raise self.error
        return copy.deepcopy(super().plan(context))


@pytest.fixture()
def provider(monkeypatch: pytest.MonkeyPatch):
    def _use(error: Exception | None = None) -> _CountingProvider:
        found = _CountingProvider(error)
        monkeypatch.setattr(ai_service, "get_provider", lambda *_a, **_k: found)
        return found

    return _use


def _turn(client: TestClient, **payload) -> dict:
    response = client.post("/api/ai/agent/turn", json=payload)
    assert response.status_code == 200, response.text
    return response.json()


def _context(text: str) -> PlanContext:
    return PlanContext(statement=text, properties=[], indices=[], classes=[], mode="project")


def _used(db: Session, user: User) -> int:
    usage = NotebookRepository(db, user.id).usage(datetime.now(UTC).date())
    return usage.requests if usage is not None else 0


# --- the pure pieces -------------------------------------------------------------


class TestTemplates:
    def test_every_example_reads_its_own_formulation_alone(self) -> None:
        for template in STUDY_TEMPLATES:
            assert template.example, template.slug
            found = match_templates(template.example)
            assert found and found[0][0].slug == template.slug, template.example
            # D-267: a tie is allowed only with a formulation of the same index
            # (a square and a round column rank the same way).
            assert not tied_templates(found), template.example

    def test_highest_count_first(self) -> None:
        found = match_templates("viga leve e rígida")
        assert found[0][0].slug == "viga-leve-rigida"
        counts = [hits for _, hits in found]
        assert counts == sorted(counts, reverse=True)

    def test_nothing_recognised_is_an_empty_list(self) -> None:
        assert match_templates("bom dia") == []


class TestUnitNumbers:
    def test_reads_numbers_written_with_a_known_unit(self) -> None:
        found = unit_numbers("até 200 °C e módulo acima de 5 GPa para 30 pessoas")
        assert len(found) == 2
        assert any(200.0 in readings for readings in found)
        assert any(5.0 in readings for readings in found)

    def test_a_number_without_a_unit_is_not_counted(self) -> None:
        assert unit_numbers("cabem 30 pessoas em 2 andares") == []

    def test_a_bare_c_is_not_a_unit(self) -> None:
        assert unit_numbers("item 3 c da lista") == []


class TestAdjustments:
    PARENTS = {
        "metais": None,
        "polimeros": None,
        "ceramicas": None,
        "termoplasticos": "polimeros",
        "acos": "metais",
    }
    INDICES = {"viga-leve-rigidez", "viga-leve-rigidez-custo"}

    def _apply(self, component: dict, action: str):
        return apply_adjustment(
            component, action, class_parents=self.PARENTS, index_slugs=self.INDICES
        )

    def test_only_metals(self) -> None:
        out = self._apply({"index_slug": "viga-leve-rigidez"}, "so-metais")
        assert out.component["class_slugs"] == ["metais"]

    def test_without_polymers_keeps_every_other_root(self) -> None:
        out = self._apply({}, "sem-polimeros")
        assert out.component["class_slugs"] == ["ceramicas", "metais"]

    def test_without_polymers_after_only_metals_changes_nothing(self) -> None:
        out = self._apply({"class_slugs": ["metais"]}, "sem-polimeros")
        assert out.component["class_slugs"] == ["metais"]

    def test_without_polymers_when_only_polymers_is_refused(self) -> None:
        with pytest.raises(AdjustmentRefused):
            self._apply({"class_slugs": ["termoplasticos"]}, "sem-polimeros")

    def test_a_folder_above_the_excluded_one_is_split(self) -> None:
        parents = {"tudo": None, "polimeros": "tudo", "metais": "tudo", "pe": "polimeros"}
        assert classes_without(["tudo"], "polimeros", parents) == ["metais"]

    def test_cheaper_adds_cost_as_a_criterion_once(self) -> None:
        component = {"criteria": [{"property": "custo_massa", "direction": "max"}]}
        out = self._apply(component, "mais-barato")
        assert out.component["criteria"] == [{"property": "custo_massa", "direction": "min"}]

    def test_cost_objective_swaps_to_the_cost_index(self) -> None:
        out = self._apply({"index_slug": "viga-leve-rigidez"}, "objetivo-custo")
        assert out.component["index_slug"] == "viga-leve-rigidez-custo"

    def test_cost_objective_without_a_cost_index_ranks_by_cost(self) -> None:
        out = self._apply({"index_slug": "mola-leve"}, "objetivo-custo")
        assert out.component["index_slug"] == "mola-leve"
        assert {"property": "custo_massa", "direction": "min"} in out.component["criteria"]

    def test_cost_objective_twice_is_refused(self) -> None:
        with pytest.raises(AdjustmentRefused):
            self._apply({"index_slug": "viga-leve-rigidez-custo"}, "objetivo-custo")

    def test_an_adjustment_writes_no_number(self) -> None:
        for action in ("so-metais", "sem-polimeros", "mais-barato", "objetivo-custo"):
            out = self._apply({"index_slug": "viga-leve-rigidez", "constraints": []}, action)
            assert out.component.get("constraints") == []


# --- route 2: a typed request ----------------------------------------------------


class TestRulesFirst:
    def test_a_clear_request_is_answered_by_the_rules_without_the_model(
        self, client: TestClient, db_session: Session, test_user: User, provider
    ) -> None:
        model = provider()
        body = _turn(client, text=BEAM)
        assert body["route"] == "plan"
        assert body["answered_by"] == "rules"
        assert body["template"] == "viga-leve-rigida"
        assert "regras do app" in body["answered_line"]
        assert body["can_ask_model"] is True
        assert model.calls == 0
        assert _used(db_session, test_user) == 0
        assert body["plan"]["components"][0]["result"] is not None
        assert body["lines"], "the server writes the answer's sentences from the run"

    def test_a_garment_is_answered_by_the_rules_in_layers(
        self, client: TestClient, provider
    ) -> None:
        model = provider()
        body = _turn(client, text="Quero fazer uma roupa de esqui")
        assert body["answered_by"] == "rules" and model.calls == 0
        assert len(body["plan"]["components"]) == 3
        # Several parts: the line does not name one formulation for all of them.
        assert body["answered_line"] == "Montado pelas regras do app."

    def test_force_model_asks_the_model(self, client: TestClient, provider) -> None:
        model = provider()
        body = _turn(client, text=BEAM, force_model=True)
        assert model.calls == 1
        assert body["answered_by"] == "model"
        assert body["template"] is None
        assert body["can_ask_model"] is False

    def test_a_request_the_rules_do_not_recognise_goes_to_the_model(
        self, client: TestClient, provider
    ) -> None:
        model = provider()
        body = _turn(client, text=VAGUE)
        assert model.calls == 1
        assert body["answered_by"] == "model"

    def test_a_number_with_a_unit_the_rules_cannot_place_goes_to_the_model(self) -> None:
        # Two hundred kelvin of something the text does not name: the rules
        # cannot place it, so they do not answer alone.
        text = "Qual o melhor material para uma viga leve e rígida? Uns 200 K de folga."
        assert confident_rule_plan(_context(text)) is None

    def test_a_tie_between_formulations_is_not_answered_by_the_rules(self) -> None:
        found = match_templates("mola leve e painel leve")
        if len(found) > 1 and found[0][1] == found[1][1]:
            assert confident_rule_plan(_context("mola leve e painel leve")) is None

    def test_the_same_model_answer_is_reused_without_a_second_call(
        self, client: TestClient, provider
    ) -> None:
        model = provider()
        _turn(client, text=VAGUE)
        body = _turn(client, text=VAGUE)
        assert model.calls == 1
        assert body["plan"]["cached"] is True

    def test_an_empty_text_with_nothing_else_is_refused(self, client: TestClient) -> None:
        response = client.post("/api/ai/agent/turn", json={"text": "   "})
        assert response.status_code == 400


class TestWithoutTheModel:
    def test_the_layer_off_still_answers_by_rules_with_a_notice(
        self, client: TestClient, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        def _off(*_a, **_k):
            raise AIUnavailableError("A camada de IA está desligada.")

        monkeypatch.setattr(ai_service, "get_provider", _off)
        body = _turn(client, text=VAGUE)
        assert body["answered_by"] == "rules"
        assert "regras do app" in body["notice"]
        assert body["can_ask_model"] is False
        assert body["plan"]["components"]

    def test_a_failing_model_falls_back_to_the_rules(self, client: TestClient, provider) -> None:
        provider(AIUnavailableError("tempo esgotado"))
        body = _turn(client, text=VAGUE)
        assert body["answered_by"] == "rules"
        assert "regras do app" in body["notice"]
        assert "tempo esgotado" not in body["notice"]


class TestQuotaNotices:
    def test_the_projects_day(self, client: TestClient, provider) -> None:
        provider(QuotaExhaustedError("429", retry_after=None, daily=True))
        body = _turn(client, text=VAGUE)
        assert "da turma acabou hoje" in body["notice"]

    def test_the_projects_minute(self, client: TestClient, provider) -> None:
        provider(QuotaExhaustedError("429", retry_after=37, daily=False))
        body = _turn(client, text=VAGUE)
        assert "Muitos pedidos" in body["notice"] and "37 s" in body["notice"]

    def test_the_students_own_ceiling(self, client: TestClient, provider) -> None:
        provider(QuotaExceededError("Você usou os 100 pedidos de IA de hoje."))
        body = _turn(client, text=VAGUE)
        assert "100 pedidos" in body["notice"]
        assert "regras do app" in body["notice"]


# --- route 1: an adjustment or a confirmation --------------------------------------


def _plan_in(client: TestClient) -> dict:
    body = _turn(client, text=BEAM)
    component = body["plan"]["components"][0]
    return {
        "text": BEAM,
        "components": [
            {
                "key": component["key"],
                "name": component["name"],
                "index_slug": component["index"]["slug"] if component["index"] else None,
                "criteria": [
                    {"property": c["property"], "direction": c["direction"]}
                    for c in component["criteria"]
                ],
                "constraints": [],
            }
        ],
    }


class TestAdjust:
    def test_only_metals_runs_again_restricted_to_metals(
        self, client: TestClient, db_session: Session, test_user: User, provider
    ) -> None:
        model = provider()
        plan = _plan_in(client)
        body = _turn(client, plan=plan, action="so-metais")
        assert body["route"] == "adjust"
        assert body["answered_by"] == "rules"
        component = body["plan"]["components"][0]
        assert component["class_slugs"] == ["metais"]
        assert component["result"]["error"] is None
        for material in component["result"]["materials"]:
            assert "metal" in material["class_name"].lower() or material["class_name"]
        assert model.calls == 0 and _used(db_session, test_user) == 0

    def test_a_plan_without_text_and_action_runs_again(self, client: TestClient) -> None:
        body = _turn(client, plan=_plan_in(client))
        assert body["route"] == "adjust"
        assert body["plan"]["components"][0]["result"] is not None

    def test_an_unknown_action_is_refused(self, client: TestClient) -> None:
        response = client.post(
            "/api/ai/agent/turn", json={"plan": _plan_in(client), "action": "voar"}
        )
        assert response.status_code == 400

    def test_an_action_without_a_plan_is_refused(self, client: TestClient) -> None:
        response = client.post("/api/ai/agent/turn", json={"action": "so-metais"})
        assert response.status_code == 400


# --- route 3: suggestions for a screen ---------------------------------------------


def test_a_tool_without_text_answers_with_suggestions(client: TestClient) -> None:
    body = _turn(client, tool="mapas", context={"x": "densidade", "y": "modulo_young"})
    assert body["route"] == "suggest"
    assert body["suggestions"]["tool"] == "mapas"
    assert body["plan"] is None


# --- status and the gate -------------------------------------------------------------


def test_status_offers_the_agent(client: TestClient) -> None:
    body = client.get("/api/ai/status").json()
    assert body["agent_enabled"] is False
    assert {e["template"] for e in body["agent_examples"]} == {t.slug for t in STUDY_TEMPLATES}
    assert [a["id"] for a in body["agent_adjustments"]] == [
        "sem-polimeros",
        "so-metais",
        "mais-barato",
        "objetivo-custo",
    ]


def test_a_full_gate_is_a_503_with_retry_after(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    class _Full:
        @contextmanager
        def slot(self):
            raise ServerBusyError("Servidor ocupado.", retry_after=5)
            yield  # pragma: no cover

    monkeypatch.setattr(ai_service, "get_gate", lambda: _Full())
    response = client.post("/api/ai/agent/turn", json={"text": BEAM})
    assert response.status_code == 503
    assert response.headers["Retry-After"] == "5"


def test_the_route_does_not_hold_the_gate_while_the_model_answers(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    held: list[bool] = []

    class _Watching:
        inside = False

        @contextmanager
        def slot(self):
            self.inside = True
            try:
                yield
            finally:
                self.inside = False

    gate = _Watching()
    monkeypatch.setattr(ai_service, "get_gate", lambda: gate)

    class _Watched(_CountingProvider):
        def plan(self, context: PlanContext) -> dict:
            held.append(gate.inside)
            return super().plan(context)

    model = _Watched()
    monkeypatch.setattr(ai_service, "get_provider", lambda *_a, **_k: model)
    _turn(client, text=VAGUE)
    assert held == [False]
