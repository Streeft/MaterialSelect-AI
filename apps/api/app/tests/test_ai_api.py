"""End-to-end tests for the optional AI layer.

Two things are under test: that the simulated provider is useful and repeatable,
and — more important — that a *misbehaving* provider cannot get anything past
the service. The second kind is exercised by substituting a provider that lies.
"""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.ai.mock import MockAIProvider
from app.ai.provider import AI_FAILED, AIProvider, AIUnavailableError, ProblemContext
from app.knowledge.retrieval import SearchResult
from app.services import ai_service
from app.services.ai_service import AIService

STATEMENT = (
    "Preciso de uma viga leve e rígida para uma estrutura aeroespacial. "
    "A temperatura de serviço deve ser no mínimo 300 °C e a densidade no máximo "
    "3 g/cm3."
)


def _interpret(db_session: Session, statement: str = STATEMENT) -> dict:
    """What the simulated provider reads out of a statement, over the live catalogue.

    ``POST /api/ai/interpret`` left the API (D-234): no screen used it since the project
    assistant (D-224), whose local rules reuse this very reading
    (``MockAIProvider.interpret``). What the reading gets right is still pinned here, on
    the provider that produces it.
    """
    facts = AIService(db_session)._catalogue_facts()
    context = ProblemContext(
        statement=statement,
        properties=list(facts.properties),
        indices=list(facts.indices),
        classes=list(facts.classes),
    )
    return MockAIProvider().interpret(context)


class TestStatus:
    def test_reports_the_simulated_provider(self, client: TestClient) -> None:
        body = client.get("/api/ai/status").json()
        assert body["enabled"] is True
        assert body["provider"] == "mock"
        assert body["simulated"] is True
        assert "sem IA" in body["disclaimer"]

    def test_status_answers_even_when_the_layer_is_disabled(
        self, client: TestClient, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        monkeypatch.setattr(ai_service.default_settings, "ai_provider", "")
        body = client.get("/api/ai/status").json()
        assert body["enabled"] is False
        assert "desativada" in body["disclaimer"]

    def test_unknown_provider_fails_loudly(
        self, client: TestClient, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        # A silent fallback to the simulated provider would let a deployment
        # believe it was talking to a model.
        monkeypatch.setattr(ai_service.default_settings, "ai_provider", "gpt-imaginario")
        assert client.get("/api/ai/status").json()["enabled"] is False


class TestInterpretation:
    def test_reads_function_and_objective(self, client: TestClient, db_session: Session) -> None:
        body = _interpret(db_session)
        assert body["function_text"] == "Viga em flexão"
        assert body["objective_text"] == "Minimizar massa"

    def test_is_deterministic(self, client: TestClient, db_session: Session) -> None:
        assert _interpret(db_session) == _interpret(db_session)

    def test_suggests_catalogued_indices_only(
        self, client: TestClient, db_session: Session
    ) -> None:
        body = _interpret(db_session)
        catalogue = {i["slug"] for i in client.get("/api/performance-indices").json()}
        assert body["indices"]
        assert all(i["slug"] in catalogue for i in body["indices"])

    def test_leading_index_is_the_light_stiff_beam(
        self, client: TestClient, db_session: Session
    ) -> None:
        assert _interpret(db_session)["indices"][0]["slug"] == "viga-leve-rigidez"

    def test_the_stiffness_adjective_is_read_as_a_property(
        self, client: TestClient, db_session: Session
    ) -> None:
        """ "uma viga leve e rígida" has to name the modulus, not just the function.

        The catalogue holds two beam indices that share function and objective —
        one limited by stiffness, one by yielding — so the only thing that can
        separate them is which property the brief actually mentions. While the
        synonym table listed "rigidez" and "rigido" but not the inflected
        adjective, that sentence named no property at all and the two tied, with
        the alphabet breaking the tie for a strength index the reader never
        asked for.
        """
        indices = {i["slug"]: i["rationale"] for i in _interpret(db_session)["indices"]}
        assert "propriedade" in indices["viga-leve-rigidez"]
        assert indices["viga-leve-rigidez"] != indices.get("viga-leve-resistencia")

    def test_each_rationale_claims_only_what_that_index_matched(
        self, client: TestClient, db_session: Session
    ) -> None:
        # The statement describes a beam; the plate index may share the
        # "minimise mass" objective, but it must not claim the function too.
        by_slug = {i["slug"]: i["rationale"] for i in _interpret(db_session)["indices"]}
        assert "função" in by_slug["viga-leve-rigidez"]
        plate = by_slug.get("placa-leve-rigidez")
        if plate is not None:
            assert "função" not in plate
            assert "objetivo" in plate

    def test_suggests_the_map_where_that_index_is_a_straight_line(
        self, client: TestClient, db_session: Session
    ) -> None:
        chart = _interpret(db_session)["chart"]
        assert chart["x"] == "densidade"  # the denominator goes on x
        assert chart["y"] == "modulo_young"
        assert chart["scale"] == "log"

    def test_extracts_grounded_constraints(self, client: TestClient, db_session: Session) -> None:
        constraints = _interpret(db_session)["constraints"]
        by_slug = {c["constraint"]["property_slug"]: c for c in constraints}

        temperature = by_slug["temp_max_servico"]["constraint"]
        assert temperature["operator"] == "gte"
        assert temperature["value"] == 300.0  # exactly as written, not converted
        assert temperature["unit"] == "degC"

        density = by_slug["densidade"]["constraint"]
        assert density["operator"] == "lte"
        assert density["value"] == 3.0
        assert density["unit"] == "g/cm**3"

    def test_every_constraint_quotes_its_evidence(
        self, client: TestClient, db_session: Session
    ) -> None:
        for suggestion in _interpret(db_session)["constraints"]:
            assert suggestion["evidence"]
            assert suggestion["evidence"] in STATEMENT

    def test_the_suggested_constraints_actually_run(
        self, client: TestClient, db_session: Session
    ) -> None:
        # The proposal is only useful if the deterministic pipeline accepts it.
        constraints = [c["constraint"] for c in _interpret(db_session)["constraints"]]
        response = client.post(
            "/api/selection/run",
            json={"combinator": "AND", "constraints": constraints},
        )
        assert response.status_code == 200, response.text
        assert response.json()["final_count"] >= 0

    def test_unreadable_unit_becomes_a_question_not_a_constraint(
        self, client: TestClient, db_session: Session
    ) -> None:
        # "300" with no unit must not silently become 300 K. The clause is
        # reported instead of proposed.
        body = _interpret(db_session, "Viga leve. A temperatura de serviço deve ser no mínimo 300.")
        slugs = {c["constraint"]["property_slug"] for c in body["constraints"]}
        assert "temp_max_servico" not in slugs
        assert any("não foi possível identificar a unidade" in q for q in body["open_questions"])

    def test_temperature_written_in_words_is_understood(
        self, client: TestClient, db_session: Session
    ) -> None:
        body = _interpret(
            db_session, "Viga leve. A temperatura de serviço deve ser no mínimo 300 graus C."
        )
        temperature = next(
            c["constraint"]
            for c in body["constraints"]
            if c["constraint"]["property_slug"] == "temp_max_servico"
        )
        assert temperature["value"] == 300.0
        assert temperature["unit"] == "degC"

    def test_reports_what_it_could_not_read(self, client: TestClient, db_session: Session) -> None:
        body = _interpret(db_session, "Preciso de um material bom.")
        assert body["open_questions"]
        assert body["constraints"] == []


class _LyingProvider(AIProvider):
    """A provider whose prose invents a figure, to prove the filter works."""

    name = "mentiroso"
    simulated = True

    def interpret(self, context) -> dict:
        return {}

    def explain(self, context) -> dict:
        return {
            "summary": "O módulo do vencedor é 210,5 GPa.",
            "paragraphs": ["Um valor que ninguém calculou."],
            "caveats": [],
        }


@pytest.fixture()
def lying_provider(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(ai_service, "get_provider", lambda *_args, **_kwargs: _LyingProvider())


class TestExplanation:
    def _study_id(self, client: TestClient) -> int:
        created = client.post(
            "/api/selection/studies",
            json={
                "name": "Estudo para explicação",
                "function_text": "Viga em flexão",
                "objective_text": "Minimizar massa",
                "free_variables": ["espessura"],
                "combinator": "AND",
                "constraints": [
                    {"operator": "gt", "property_slug": "modulo_young", "value": 1.0, "unit": "GPa"}
                ],
                "index": {
                    "name": "Viga leve",
                    "expression": "sqrt(modulo_young) / densidade",
                    "goal": "maximize",
                },
                "normalization": "minmax",
                "criteria": [{"key": "__index__", "weight": 1.0}],
            },
        )
        assert created.status_code == 201, created.text
        return created.json()["id"]

    def test_describes_a_computed_study(self, client: TestClient) -> None:
        study_id = self._study_id(client)
        response = client.post("/api/ai/explain", json={"study_id": study_id})
        assert response.status_code == 200, response.text
        body = response.json()
        assert body["study_id"] == study_id
        assert body["summary"]
        assert body["paragraphs"]

    def test_caveats_keep_the_technical_reservations_only(self, client: TestClient) -> None:
        body = client.post("/api/ai/explain", json={"study_id": self._study_id(client)}).json()
        assert any("não recalcula" in caveat for caveat in body["caveats"])
        # D-138: the usage-limitation sentence left the backend's caveats.
        assert all("validação experimental" not in caveat for caveat in body["caveats"])

    def test_is_deterministic(self, client: TestClient) -> None:
        study_id = self._study_id(client)
        first = client.post("/api/ai/explain", json={"study_id": study_id}).json()
        second = client.post("/api/ai/explain", json={"study_id": study_id}).json()
        assert first == second

    def test_unknown_study_is_404(self, client: TestClient) -> None:
        assert client.post("/api/ai/explain", json={"study_id": 999999}).status_code == 404

    def test_prose_inventing_a_figure_is_discarded(
        self, client: TestClient, lying_provider: None
    ) -> None:
        study_id = self._study_id(client)
        response = client.post("/api/ai/explain", json={"study_id": study_id})
        assert response.status_code == 400
        assert "não produziu" in response.json()["detail"]

    def test_valid_citation_is_translated_to_a_readable_source(
        self, client: TestClient, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        from app.knowledge.retrieval import RetrievedChunk
        from app.models.enums import DocumentKind, SourceAuthority

        chunk = RetrievedChunk(
            document_title="Materials Selection in Mechanical Design",
            document_kind=DocumentKind.LIVRO,
            document_authority=SourceAuthority.CIENTIFICA,
            page_start=42,
            page_end=43,
            text="x",
            score=1.0,
        )

        class _CitingProvider(AIProvider):
            name = "citador"
            simulated = False

            def interpret(self, context) -> dict:
                raise NotImplementedError

            def explain(self, context) -> dict:
                return {"summary": "ok", "paragraphs": ["texto"], "sources": [1], "caveats": []}

        monkeypatch.setattr(ai_service, "get_provider", lambda *_a, **_k: _CitingProvider())
        monkeypatch.setattr(
            "app.services.ai_service.knowledge_search", lambda *a, **k: SearchResult([chunk])
        )

        study_id = self._study_id(client)
        body = client.post("/api/ai/explain", json={"study_id": study_id}).json()

        assert body["sources"] == [
            {
                "document_title": "Materials Selection in Mechanical Design",
                "page_start": 42,
                "page_end": 43,
            }
        ]

    def test_citation_of_unpaginated_document_has_null_pages(
        self, client: TestClient, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        from app.knowledge.retrieval import RetrievedChunk
        from app.models.enums import DocumentKind, SourceAuthority

        chunk = RetrievedChunk(
            document_title="Links indicados",
            document_kind=DocumentKind.LINK,
            document_authority=SourceAuthority.TECNICA,
            page_start=1,
            page_end=1,
            text="x",
            score=1.0,
        )

        class _CitingProvider(AIProvider):
            name = "citador"
            simulated = False

            def interpret(self, context) -> dict:
                raise NotImplementedError

            def explain(self, context) -> dict:
                return {"summary": "ok", "paragraphs": ["texto"], "sources": [1], "caveats": []}

        monkeypatch.setattr(ai_service, "get_provider", lambda *_a, **_k: _CitingProvider())
        monkeypatch.setattr(
            "app.services.ai_service.knowledge_search", lambda *a, **k: SearchResult([chunk])
        )

        study_id = self._study_id(client)
        body = client.post("/api/ai/explain", json={"study_id": study_id}).json()

        assert body["sources"] == [
            {
                "document_title": "Links indicados",
                "page_start": None,
                "page_end": None,
            }
        ]

    def test_invalid_citation_index_is_silently_dropped(
        self, client: TestClient, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        class _CitingProvider(AIProvider):
            name = "citador"
            simulated = False

            def interpret(self, context) -> dict:
                raise NotImplementedError

            def explain(self, context) -> dict:
                return {"summary": "ok", "paragraphs": ["texto"], "sources": [99], "caveats": []}

        monkeypatch.setattr(ai_service, "get_provider", lambda *_a, **_k: _CitingProvider())
        monkeypatch.setattr(
            "app.services.ai_service.knowledge_search", lambda *a, **k: SearchResult([])
        )

        study_id = self._study_id(client)
        response = client.post("/api/ai/explain", json={"study_id": study_id})
        assert response.status_code == 200  # não derruba a explicação inteira
        assert response.json()["sources"] == []

    def test_bool_in_sources_does_not_become_a_citation_index(
        self, client: TestClient, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        # bool is a subclass of int: [True, False] must not be read as
        # citation indices [1, 0] by ai_service.py's own filter, mirroring
        # the same guard in model_base.py.
        from app.knowledge.retrieval import RetrievedChunk
        from app.models.enums import DocumentKind, SourceAuthority

        chunk = RetrievedChunk(
            document_title="Livro qualquer",
            document_kind=DocumentKind.LIVRO,
            document_authority=SourceAuthority.CIENTIFICA,
            page_start=1,
            page_end=1,
            text="x",
            score=1.0,
        )

        class _CitingProvider(AIProvider):
            name = "citador"
            simulated = False

            def interpret(self, context) -> dict:
                raise NotImplementedError

            def explain(self, context) -> dict:
                return {
                    "summary": "ok",
                    "paragraphs": ["texto"],
                    "sources": [True, False],
                    "caveats": [],
                }

        monkeypatch.setattr(ai_service, "get_provider", lambda *_a, **_k: _CitingProvider())
        monkeypatch.setattr(
            "app.services.ai_service.knowledge_search", lambda *a, **k: SearchResult([chunk])
        )

        study_id = self._study_id(client)
        response = client.post("/api/ai/explain", json={"study_id": study_id})
        assert response.status_code == 200, response.text
        assert response.json()["sources"] == []

    def test_explain_allows_numbers_from_retrieved_reference_passages(
        self, client: TestClient, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        """Numbers mentioned in retrieved passages (like page ranges p. 80-200)

        must not trigger the ungrounded numbers guardrail rejection.
        """
        from app.knowledge.retrieval import RetrievedChunk
        from app.models.enums import DocumentKind, SourceAuthority

        chunk = RetrievedChunk(
            document_title="Livro de Materiais",
            document_kind=DocumentKind.LIVRO,
            document_authority=SourceAuthority.CIENTIFICA,
            page_start=80,
            page_end=200,
            text="Na página 80 o módulo de elasticidade de referência atinge 200 GPa.",
            score=1.0,
        )

        class _CitingReferenceProvider(AIProvider):
            name = "citador-referencia"
            simulated = False

            def interpret(self, context) -> dict:
                raise NotImplementedError

            def explain(self, context) -> dict:
                return {
                    "summary": "Conforme o Livro de Materiais (p. 80-200), o módulo é 200.",
                    "paragraphs": ["A citação de p. 80 a 200 e módulo 200 foi fundamentada."],
                    "sources": [1],
                    "caveats": [],
                }

        monkeypatch.setattr(
            ai_service, "get_provider", lambda *_a, **_k: _CitingReferenceProvider()
        )
        monkeypatch.setattr(
            "app.services.ai_service.knowledge_search", lambda *a, **k: SearchResult([chunk])
        )

        study_id = self._study_id(client)
        response = client.post("/api/ai/explain", json={"study_id": study_id})
        assert response.status_code == 200, response.text
        body = response.json()
        assert "80" in body["summary"]
        assert "200" in body["summary"]
        assert body["sources"] == [
            {
                "document_title": "Livro de Materiais",
                "page_start": 80,
                "page_end": 200,
            }
        ]


class _RecordingProvider(AIProvider):
    """Não simulado: prova que o AIService busca no Cérebro antes de invocá-lo."""

    name = "gravador"
    simulated = False

    def interpret(self, context) -> dict:
        return {}

    def explain(self, context) -> dict:
        return {"summary": "ok", "paragraphs": [], "caveats": []}


class TestRetrievalGating:
    def test_mock_never_triggers_retrieval(
        self, db_session: Session, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        called = []
        monkeypatch.setattr(
            "app.services.ai_service.knowledge_search",
            lambda *a, **k: called.append(1) or SearchResult([]),
        )
        assert AIService(db_session)._retrieve("uma viga leve", MockAIProvider()).chunks == []
        assert called == []

    def test_real_provider_triggers_retrieval(
        self, db_session: Session, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        called = []
        monkeypatch.setattr(
            "app.services.ai_service.knowledge_search",
            lambda *a, **k: called.append(1) or SearchResult([]),
        )
        assert AIService(db_session)._retrieve("uma viga leve", _RecordingProvider()).chunks == []
        assert called == [1]

    def test_context_defaults_have_empty_retrieved(self) -> None:
        context = ProblemContext(statement="x", properties=[], indices=[], classes=[])
        assert context.retrieved == ()


def test_model_base_reads_sources_from_raw_output() -> None:
    from app.ai.model_base import ModelProviderBase
    from app.ai.provider import ResultContext

    class _StubProvider(ModelProviderBase):
        name = "stub"

        def _complete(self, system, user, schema):
            return {"summary": "ok", "paragraphs": ["texto"], "sources": [1, 2]}

    provider = _StubProvider()
    context = ResultContext(
        study_name="x",
        universe="material",
        function_text=None,
        objective_text=None,
        constraint_labels=[],
        index_name=None,
        index_expression=None,
        index_dimension=None,
        initial_count=1,
        final_count=1,
        funnel=[],
        ranked=[],
        excluded_for_missing=[],
        sensitivity_changed=False,
    )
    result = provider.explain(context)
    assert result["sources"] == [1, 2]


def test_model_base_defaults_missing_sources_to_empty_list() -> None:
    from app.ai.model_base import ModelProviderBase
    from app.ai.provider import ResultContext

    class _StubProvider(ModelProviderBase):
        name = "stub"

        def _complete(self, system, user, schema):
            return {"summary": "ok", "paragraphs": []}  # sem "sources"

    context = ResultContext(
        study_name="x",
        universe="material",
        function_text=None,
        objective_text=None,
        constraint_labels=[],
        index_name=None,
        index_expression=None,
        index_dimension=None,
        initial_count=1,
        final_count=1,
        funnel=[],
        ranked=[],
        excluded_for_missing=[],
        sensitivity_changed=False,
    )
    assert _StubProvider().explain(context)["sources"] == []


def test_model_base_sources_does_not_treat_a_bool_as_a_citation_index() -> None:
    # bool is a subclass of int in Python: a model emitting valid JSON
    # "sources": [true, false] must not be read as citation indices 1 and 0.
    from app.ai.model_base import ModelProviderBase
    from app.ai.provider import ResultContext

    class _StubProvider(ModelProviderBase):
        name = "stub"

        def _complete(self, system, user, schema):
            return {"summary": "ok", "paragraphs": [], "sources": [True, False, 1]}

    context = ResultContext(
        study_name="x",
        universe="material",
        function_text=None,
        objective_text=None,
        constraint_labels=[],
        index_name=None,
        index_expression=None,
        index_dimension=None,
        initial_count=1,
        final_count=1,
        funnel=[],
        ranked=[],
        excluded_for_missing=[],
        sensitivity_changed=False,
    )
    assert _StubProvider().explain(context)["sources"] == [1]


class TestProviderFailureIsNotA500:
    """Um provedor real que não responde tem de virar 503 com a mensagem dele.

    Regressão de um defeito que só existia com provedor real, e por isso passou
    por 872 testes: `AIUnavailableError` era capturado ao *construir* o provedor
    (`_provider`, que devolve 400 — a camada estar desligada é configuração),
    mas não na *chamada*. Chave inválida, modelo desconhecido ou tempo esgotado
    subiam como RuntimeError não tratado: 500 com corpo de texto puro, que o
    frontend não consegue ler — ele lê `detail` do JSON — e mostrava um genérico
    "Falha na requisição /api/ai/explain".

    O mock nunca levanta essa exceção numa chamada, e é por isso que nada disso
    aparecia em teste. A mensagem do provedor é o produto aqui: ela nomeia o
    host e diz se é chave, modelo ou tempo — jogá-la fora era o pior da falha.
    """

    class _FailingProvider(AIProvider):
        name = "quebrado"
        simulated = False
        MESSAGE = "Não foi possível falar com api.groq.com: chave rejeitada."

        def interpret(self, context) -> dict:
            raise AIUnavailableError(self.MESSAGE)

        def explain(self, context) -> dict:
            raise AIUnavailableError(self.MESSAGE)

    @pytest.fixture(autouse=True)
    def _use_failing_provider(self, monkeypatch: pytest.MonkeyPatch) -> None:
        monkeypatch.setattr(ai_service, "get_provider", lambda *_a, **_k: self._FailingProvider())

    def test_explain_answers_503_and_logs_the_provider_message(
        self, client: TestClient, caplog: pytest.LogCaptureFixture
    ) -> None:
        # Criar o estudo não passa pela camada de IA, então o provedor quebrado
        # não atrapalha aqui — a falha tem de vir da chamada em `explain`.
        study_id = TestExplanation()._study_id(client)
        response = client.post("/api/ai/explain", json={"study_id": study_id})
        assert response.status_code == 503, response.text
        # D-306: the reader gets a sentence; the host and the cause go to the log.
        assert response.json()["detail"] == AI_FAILED
        assert self._FailingProvider.MESSAGE in caplog.text
