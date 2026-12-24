"""The vendor-neutral provider: what it sends, and what it refuses to assume.

No test here reaches the network. The point of the provider is that one
implementation serves a free Groq plan, a local Ollama and OpenAI alike, so what
has to be pinned down is the *request* — which header is present, which is
deliberately absent, and which error a misconfiguration produces. A wrong error
message here is not cosmetic: it is the difference between a student switching
to a working endpoint in a minute and giving up on the layer.

The other half of the file is the same guarantee the Claude providers carry
(:mod:`app.ai.model_base`), re-checked through this transport: the catalogue
overwrites the model, and a slug the model invented is *reported*, not hidden.
"""

from __future__ import annotations

import io
import json
import urllib.error

import pytest

from app.ai import factory
from app.ai.openai_compat import OpenAICompatProvider, QuotaExhaustedError, _strip_fence
from app.ai.provider import (
    AI_FAILED,
    AIUnavailableError,
    ClassFacts,
    IndexFacts,
    ProblemContext,
    PropertyFacts,
)
from app.config import Settings

GROQ = "https://api.groq.com/openai/v1"
OLLAMA = "http://localhost:11434/v1"


# --- a server that never was -----------------------------------------------


class _Response:
    def __init__(self, body: str) -> None:
        self._body = body.encode("utf-8")

    def read(self) -> bytes:
        return self._body

    def __enter__(self) -> _Response:
        return self

    def __exit__(self, *_exc: object) -> bool:
        return False


class _Server:
    """Records the request it was given, then answers however it was told to."""

    def __init__(self, body: str = "", error: Exception | None = None) -> None:
        self.body = body
        self.error = error
        self.request: object = None
        self.timeout: float | None = None

    def __call__(self, request: object, timeout: float | None = None) -> _Response:
        self.request = request
        self.timeout = timeout
        if self.error is not None:
            raise self.error
        return _Response(self.body)


def _answer(content: str, finish_reason: str = "stop", **message: object) -> str:
    """One chat-completions envelope carrying ``content``."""
    return json.dumps(
        {
            "choices": [
                {
                    "finish_reason": finish_reason,
                    "message": {"role": "assistant", "content": content, **message},
                }
            ]
        }
    )


def _http_error(code: int, payload: object = None) -> urllib.error.HTTPError:
    body = json.dumps(payload if payload is not None else {"error": {"message": "sem detalhe"}})
    return urllib.error.HTTPError(
        f"{GROQ}/chat/completions", code, "erro", {}, io.BytesIO(body.encode("utf-8"))
    )


def _provider(server: _Server, **overrides: object) -> OpenAICompatProvider:
    options: dict[str, object] = {"ai_provider": "openai-compat", "ai_base_url": GROQ}
    options.update(overrides)
    return OpenAICompatProvider(
        settings=Settings(**options),
        opener=server,  # type: ignore[arg-type]
        sleep=lambda _seconds: None,
    )


def _sent(server: _Server) -> dict:
    return json.loads(server.request.data.decode("utf-8"))  # type: ignore[attr-defined]


def _context(statement: str = "Viga leve e rígida.") -> ProblemContext:
    return ProblemContext(
        statement=statement,
        properties=[
            PropertyFacts(
                slug="densidade",
                name="Densidade",
                symbol="ρ",
                category="fisica",
                canonical_unit="kg/m**3",
                accepted_units=["kg/m**3", "g/cm**3"],
                better_direction="min",
            ),
        ],
        indices=[
            IndexFacts(
                slug="viga-leve-rigidez",
                name="Viga leve limitada por rigidez",
                expression="sqrt(modulo_young) / densidade",
                goal="maximize",
                description=None,
                assumptions=None,
            )
        ],
        classes=[ClassFacts(slug="metais", name="Metais")],
    )


_EMPTY_INTERPRETATION = {
    "function_text": "Viga em flexão",
    "objective_text": "Minimizar massa",
    "free_variables": [],
    "constraints": [],
    "properties": [],
    "indices": [],
    "charts": [],
    "open_questions": [],
}


# --- configuration ---------------------------------------------------------


class TestItIsRegistered:
    def test_the_factory_knows_it(self) -> None:
        provider = factory.get_provider(Settings(ai_provider="openai-compat", ai_base_url=GROQ))
        assert isinstance(provider, OpenAICompatProvider)
        assert provider.simulated is False

    def test_mock_is_still_the_default(self) -> None:
        # The free provider is an option, never a promotion: only a
        # deterministic default lets two runs of a study be compared.
        assert Settings().ai_provider == "mock"


class TestTheEndpointHasNoDefault:
    def test_without_a_base_url_the_error_lists_the_free_options(self) -> None:
        # A default would pick a vendor for the operator. The alternative is to
        # fail with the URLs in hand, which is also the documentation.
        with pytest.raises(AIUnavailableError) as exc:
            _provider(_Server(), ai_base_url="").interpret(_context())
        message = str(exc.value)
        assert "AI_BASE_URL" in message
        assert "groq.com" in message
        assert "localhost:11434" in message

    def test_a_base_url_without_a_scheme_is_refused(self) -> None:
        with pytest.raises(AIUnavailableError, match="http://"):
            _provider(_Server(), ai_base_url="api.groq.com/openai/v1").interpret(_context())

    def test_the_path_is_appended_to_the_configured_root(self) -> None:
        server = _Server(_answer(json.dumps(_EMPTY_INTERPRETATION)))
        _provider(server, ai_base_url=f"{GROQ}/").interpret(_context())
        assert server.request.full_url == f"{GROQ}/chat/completions"  # type: ignore[attr-defined]


class TestAuthenticationIsOptional:
    """The reason this provider exists: a configuration where auth cannot fail."""

    def test_no_key_means_no_authorization_header(self) -> None:
        # An empty bearer would turn "this server needs no credential" into
        # "your credential was rejected" — which is a local Ollama's whole point.
        server = _Server(_answer(json.dumps(_EMPTY_INTERPRETATION)))
        _provider(server, ai_base_url=OLLAMA, ai_api_key="").interpret(_context())
        headers = server.request.headers  # type: ignore[attr-defined]
        assert not any(name.lower() == "authorization" for name in headers)

    def test_a_key_travels_as_a_bearer_token(self) -> None:
        server = _Server(_answer(json.dumps(_EMPTY_INTERPRETATION)))
        _provider(server, ai_api_key="  gsk_exemplo  ").interpret(_context())
        headers = {name.lower(): value for name, value in server.request.headers.items()}  # type: ignore[attr-defined]
        assert headers["authorization"] == "Bearer gsk_exemplo"

    def test_the_request_identifies_the_application(self) -> None:
        """Sem User-Agent, o urllib manda `Python-urllib/3.x` — e um WAF barra.

        Regressão de uma falha em produção: a Groq fica atrás da Cloudflare, que
        recusou a requisição com 403 e `error code: 1010` ("assinatura de cliente
        banida") antes de a API sequer ver a chave. O provedor então dizia que a
        credencial fora recusada, mandando o operador trocar uma chave que estava
        correta.

        Identificar-se é higiene de cliente HTTP independente disso: um servidor
        do outro lado tem direito de saber quem está falando com ele.
        """
        server = _Server(_answer(json.dumps(_EMPTY_INTERPRETATION)))
        _provider(server).interpret(_context())
        headers = {name.lower(): value for name, value in server.request.headers.items()}  # type: ignore[attr-defined]
        assert "MaterialSelect" in headers["user-agent"]
        assert "python-urllib" not in headers["user-agent"].lower()


class TestHowTheShapeIsAskedFor:
    def test_schema_mode_asks_the_server_to_enforce_it(self) -> None:
        server = _Server(_answer(json.dumps(_EMPTY_INTERPRETATION)))
        _provider(server).interpret(_context())
        body = _sent(server)
        assert body["response_format"]["type"] == "json_schema"
        assert body["response_format"]["json_schema"]["strict"] is True
        assert body["response_format"]["json_schema"]["schema"]["type"] == "object"
        # Enforced server-side, so the prompt is not padded with the schema too.
        assert "JSON Schema" not in body["messages"][0]["content"]

    def test_object_mode_moves_the_contract_into_the_prompt(self) -> None:
        server = _Server(_answer(json.dumps(_EMPTY_INTERPRETATION)))
        _provider(server, ai_json_mode="object").interpret(_context())
        body = _sent(server)
        assert body["response_format"] == {"type": "json_object"}
        assert "JSON Schema" in body["messages"][0]["content"]

    def test_prompt_mode_enforces_nothing_but_still_states_the_contract(self) -> None:
        server = _Server(_answer(json.dumps(_EMPTY_INTERPRETATION)))
        _provider(server, ai_json_mode="prompt").interpret(_context())
        body = _sent(server)
        assert "response_format" not in body
        assert "JSON Schema" in body["messages"][0]["content"]

    def test_an_unknown_mode_is_refused_rather_than_guessed(self) -> None:
        with pytest.raises(AIUnavailableError, match="AI_JSON_MODE"):
            _provider(_Server(), ai_json_mode="estrito").interpret(_context())

    def test_the_statement_is_the_user_message(self) -> None:
        server = _Server(_answer(json.dumps(_EMPTY_INTERPRETATION)))
        _provider(server).interpret(_context("Preciso de uma viga a 300 °C."))
        assert "300 °C" in _sent(server)["messages"][1]["content"]


class TestReadingTheAnswer:
    def test_a_code_fence_is_packaging_not_content(self) -> None:
        fenced = "```json\n" + json.dumps(_EMPTY_INTERPRETATION) + "\n```"
        result = _provider(_Server(_answer(fenced)), ai_json_mode="prompt").interpret(_context())
        assert result["function_text"] == "Viga em flexão"

    def test_content_parts_are_joined(self) -> None:
        parts = [
            {"type": "text", "text": '{"function_text": "Viga'},
            {"type": "text", "text": ' em flexão"}'},
        ]
        result = _provider(_Server(_answer(parts))).interpret(_context())  # type: ignore[arg-type]
        assert result["function_text"] == "Viga em flexão"

    def test_prose_instead_of_json_fails_loudly(self) -> None:
        # Never a shrug: an unreadable answer is reported, never turned into an
        # empty proposal the user would read as "nothing to suggest".
        with pytest.raises(AIUnavailableError, match="JSON"):
            _provider(_Server(_answer("Claro! Aqui vai:")), ai_json_mode="prompt").interpret(
                _context()
            )

    def test_a_truncated_answer_says_so(self) -> None:
        with pytest.raises(AIUnavailableError, match="truncada"):
            _provider(_Server(_answer("{", finish_reason="length"))).interpret(_context())

    def test_a_refusal_is_not_read_as_an_empty_proposal(self) -> None:
        body = _answer("", refusal="não posso ajudar com isso")
        with pytest.raises(AIUnavailableError, match="recusou"):
            _provider(_Server(body)).interpret(_context())

    def test_a_content_filter_is_named_as_itself(self) -> None:
        with pytest.raises(AIUnavailableError, match="filtro de conteúdo"):
            _provider(_Server(_answer("", finish_reason="content_filter"))).interpret(_context())

    def test_an_error_envelope_without_choices_is_surfaced(self) -> None:
        body = json.dumps({"error": {"message": "model_decommissioned"}})
        with pytest.raises(AIUnavailableError, match="model_decommissioned"):
            _provider(_Server(body)).interpret(_context())

    def test_an_empty_string_is_not_an_answer(self) -> None:
        with pytest.raises(AIUnavailableError, match="vazia"):
            _provider(_Server(_answer("   "))).interpret(_context())


class TestEveryFailureNamesItsFix:
    """A free plan fails in ways a paid one does not; the message has to help."""

    def test_a_rejected_credential_points_at_the_key_and_at_ollama(self) -> None:
        with pytest.raises(AIUnavailableError) as exc:
            _provider(_Server(error=_http_error(401))).interpret(_context())
        assert "AI_API_KEY" in str(exc.value)
        assert "Ollama" in str(exc.value)

    def test_a_403_does_not_blame_the_key_alone(self) -> None:
        """403 é ambíguo, e tratá-lo como 401 mandou trocar uma chave correta.

        Em produção a Cloudflare, na frente da Groq, devolveu 403 com
        `error code: 1010` — nada a ver com a credencial. A mensagem dizia "o
        servidor recusou a credencial" e o operador foi gerar outra chave à toa.
        Agora ela nomeia as duas causas possíveis e diz como distingui-las pelo
        detalhe: um corpo que não tem a forma de erro da API aponta o
        intermediário.
        """
        with pytest.raises(AIUnavailableError) as exc:
            _provider(_Server(error=_http_error(403))).interpret(_context())
        message = str(exc.value)
        assert "AI_API_KEY" in message  # a chave segue sendo uma das hipóteses
        assert "WAF" in message or "intermediário" in message

    def test_a_missing_model_points_at_ai_model(self) -> None:
        with pytest.raises(AIUnavailableError) as exc:
            _provider(_Server(error=_http_error(404)), ai_model="gpt-inexistente").interpret(
                _context()
            )
        assert "AI_MODEL" in str(exc.value)
        assert "gpt-inexistente" in str(exc.value)

    def test_a_rate_limit_points_at_the_provider_that_has_none(self) -> None:
        with pytest.raises(AIUnavailableError) as exc:
            _provider(_Server(error=_http_error(429))).interpret(_context())
        assert "429" in str(exc.value)
        assert "mock" in str(exc.value)

    def test_a_rejected_schema_points_at_the_way_out(self) -> None:
        # The commonest failure on a free plan: the model does not do strict
        # structured output. D-228: the provider steps down (schema → object →
        # prompt) by itself; only a server that refuses even the plain prompt
        # leaves the reader with the error — and it still names the setting.
        def _refusal() -> urllib.error.HTTPError:
            return _http_error(400, {"error": {"message": "response_format not supported"}})

        server = _ScriptedServer(_refusal(), _refusal(), _refusal())
        with pytest.raises(AIUnavailableError) as exc:
            _provider(server).interpret(_context())
        assert server.calls == 3
        assert "AI_JSON_MODE" in str(exc.value)
        assert "response_format not supported" in str(exc.value)

    def test_a_timeout_names_the_setting_that_governs_it(self) -> None:
        with pytest.raises(AIUnavailableError, match="AI_TIMEOUT_SECONDS"):
            _provider(_Server(error=TimeoutError())).interpret(_context())

    def test_an_unreachable_server_suggests_checking_it_is_up(self) -> None:
        error = urllib.error.URLError("Connection refused")
        with pytest.raises(AIUnavailableError) as exc:
            _provider(_Server(error=error), ai_base_url=OLLAMA).interpret(_context())
        assert "localhost:11434" in str(exc.value)
        assert "no ar" in str(exc.value)

    def test_the_timeout_setting_actually_reaches_the_request(self) -> None:
        server = _Server(_answer(json.dumps(_EMPTY_INTERPRETATION)))
        _provider(server, ai_timeout_seconds=12.5).interpret(_context())
        assert server.timeout == 12.5


class TestTheUserIsToldWhereTheirTextGoes:
    def test_the_notice_names_the_host(self) -> None:
        provider = _provider(_Server(), ai_base_url=GROQ)
        assert "api.groq.com" in provider.data_note
        assert "treinar" in provider.data_note

    def test_the_notice_never_repeats_the_path(self) -> None:
        # A gateway URL can carry a token in its path, and this string is shown
        # in the interface next to every suggestion.
        provider = _provider(_Server(), ai_base_url="https://gw.exemplo.br/k/segredo123/v1")
        assert "segredo123" not in provider.data_note
        assert "gw.exemplo.br" in provider.data_note

    def test_the_disclaimer_carries_it(self) -> None:
        disclaimer = factory.disclaimer_for(
            factory.get_provider(Settings(ai_provider="openai-compat", ai_base_url=GROQ))
        )
        assert "pode variar" in disclaimer  # still a real provider
        assert "api.groq.com" in disclaimer  # and now, where the text goes

    def test_the_claude_providers_add_nothing(self) -> None:
        assert factory.get_provider(Settings(ai_provider="mock")).data_note == ""


class TestTheContractSurvivesTheNewTransport:
    """D-35, re-checked here: a new provider must not be a new set of rules."""

    def test_the_catalogue_writes_the_expression_not_the_model(self) -> None:
        answer = dict(
            _EMPTY_INTERPRETATION,
            indices=[{"slug": "viga-leve-rigidez", "rationale": "casa com o enunciado"}],
        )
        result = _provider(_Server(_answer(json.dumps(answer)))).interpret(_context())
        index = result["indices"][0]
        assert index["expression"] == "sqrt(modulo_young) / densidade"
        assert index["name"] == "Viga leve limitada por rigidez"

    def test_an_invented_slug_is_passed_on_to_be_rejected_out_loud(self) -> None:
        # Filtering it here would hand the service a tidy proposal and cost the
        # user the one thing that makes the layer believable: being told what
        # was refused, and why.
        answer = dict(
            _EMPTY_INTERPRETATION,
            indices=[{"slug": "indice-inventado", "rationale": "…"}],
        )
        result = _provider(_Server(_answer(json.dumps(answer)))).interpret(_context())
        assert result["indices"][0]["slug"] == "indice-inventado"
        assert result["indices"][0]["expression"] == ""


class TestStripFence:
    @pytest.mark.parametrize(
        ("raw", "expected"),
        [
            ('{"a": 1}', '{"a": 1}'),
            ('```json\n{"a": 1}\n```', '{"a": 1}'),
            ('```\n{"a": 1}\n```', '{"a": 1}'),
            ('  ```json\n{"a": "```"}\n```  ', '{"a": "```"}'),
        ],
    )
    def test_only_the_fence_is_removed(self, raw: str, expected: str) -> None:
        assert _strip_fence(raw) == expected


# --- D-89: a generation the server rejects against the schema ----------------


class _ScriptedServer:
    """Answers each call with the next item: an exception is raised, a string
    is the body."""

    def __init__(self, *script: object) -> None:
        self.script = list(script)
        self.calls = 0

    def __call__(self, request: object, timeout: float | None = None) -> _Response:
        self.calls += 1
        item = self.script.pop(0)
        if isinstance(item, Exception):
            raise item
        return _Response(str(item))


def _groq_rejection() -> urllib.error.HTTPError:
    """The 400 Groq sent in production when the model left out ``sources``."""
    return _http_error(
        400,
        {
            "error": {
                "message": (
                    "Generated JSON does not match the expected schema. Please adjust "
                    "your prompt. See 'failed_generation' for more details."
                ),
                "type": "invalid_request_error",
                "code": "json_validate_failed",
                "failed_generation": '{"summary": "x", "paragraphs": []}',
            }
        },
    )


_INTERPRETATION = json.dumps({"constraints": [], "charts": []})


class TestAGenerationTheServerRejectsIsAskedAgain:
    def test_one_rejection_then_an_answer_succeeds(self) -> None:
        server = _ScriptedServer(_groq_rejection(), _answer(_INTERPRETATION))
        _provider(server).interpret(_context())
        assert server.calls == 2

    def test_two_rejections_are_named_as_the_models_miss_not_configuration(self) -> None:
        server = _ScriptedServer(_groq_rejection(), _groq_rejection())
        with pytest.raises(AIUnavailableError) as exc:
            _provider(server).interpret(_context())
        message = str(exc.value)
        assert server.calls == 2
        assert "fora do formato pedido" in message
        assert "Não é configuração" in message
        # The old text blamed the model's lack of structured output.
        assert "não suporta saída estruturada" not in message

    def test_the_rejected_text_is_never_salvaged(self) -> None:
        # `failed_generation` carries JSON that parses; using it would be
        # degrading the contract without the operator deciding it (D-36).
        server = _ScriptedServer(_groq_rejection(), _groq_rejection())
        with pytest.raises(AIUnavailableError):
            _provider(server).interpret(_context())

    def test_an_unsupported_response_format_steps_down_once(self) -> None:
        # D-228: not a retry of the same request — the next mode, once, and
        # remembered for the calls that follow.
        error = _http_error(400, {"error": {"message": "response_format not supported"}})
        server = _ScriptedServer(error, _answer(json.dumps(_EMPTY_INTERPRETATION)))
        provider = _provider(server)
        provider.interpret(_context())
        assert server.calls == 2
        assert provider.effective_json_mode() == "object"


# --- D-93: the provider a switch left in place, read from the outside --------


class TestHealthNamesTheProviderAndNothingElse:
    def test_mock_has_no_model(self, anon_client, monkeypatch) -> None:
        from app.config import settings

        monkeypatch.setattr(settings, "ai_provider", "mock")
        body = anon_client.get("/api/health").json()
        assert body["ai_provider"] == "mock"
        assert body["ai_model"] is None

    def test_a_real_provider_names_its_model_but_never_its_address_or_key(
        self, anon_client, monkeypatch
    ) -> None:
        from app.config import settings

        monkeypatch.setattr(settings, "ai_provider", "openai-compat")
        monkeypatch.setattr(settings, "ai_model", "gemini-flash-latest")
        monkeypatch.setattr(settings, "ai_base_url", "https://gw.example/secret-path/v1")
        monkeypatch.setattr(settings, "ai_api_key", "AIza-segredo")
        response = anon_client.get("/api/health")
        assert response.json()["ai_model"] == "gemini-flash-latest"
        assert "secret-path" not in response.text
        assert "AIza-segredo" not in response.text


class TestHealthNamesTheEmbeddingIdentity:
    """D-101: the workflow compares these with the identity it writes vectors under."""

    @pytest.fixture(autouse=True)
    def _unconfigured(self, monkeypatch) -> None:
        from app.config import settings

        monkeypatch.setattr(settings, "ai_base_url", "")
        monkeypatch.setattr(settings, "knowledge_embedding_base_url", "")
        monkeypatch.setattr(settings, "knowledge_embedding_model", "")
        monkeypatch.setattr(settings, "knowledge_embedding_dimensions", 0)

    def test_unconfigured_is_none_and_none(self, anon_client) -> None:
        body = anon_client.get("/api/health").json()
        assert body["knowledge_embedding_model"] is None
        assert body["knowledge_embedding_dimensions"] is None

    def test_configured_names_the_model_and_its_dimensions_only(
        self, anon_client, monkeypatch
    ) -> None:
        from app.config import settings

        monkeypatch.setattr(settings, "ai_base_url", "https://gw.example/secret-path/v1")
        monkeypatch.setattr(settings, "knowledge_embedding_model", " gemini-embedding-001 ")
        monkeypatch.setattr(settings, "knowledge_embedding_dimensions", 768)
        monkeypatch.setattr(settings, "knowledge_embedding_api_key", "AIza-segredo")
        response = anon_client.get("/api/health")
        body = response.json()
        assert body["knowledge_embedding_model"] == "gemini-embedding-001"
        assert body["knowledge_embedding_dimensions"] == 768
        assert "secret-path" not in response.text
        assert "AIza-segredo" not in response.text

    def test_a_model_without_an_endpoint_is_not_in_use(self, anon_client, monkeypatch) -> None:
        from app.config import settings

        monkeypatch.setattr(settings, "knowledge_embedding_model", "gemini-embedding-001")
        monkeypatch.setattr(settings, "knowledge_embedding_dimensions", 768)
        body = anon_client.get("/api/health").json()
        assert body["knowledge_embedding_model"] is None
        assert body["knowledge_embedding_dimensions"] is None

    def test_native_size_has_no_dimensions(self, anon_client, monkeypatch) -> None:
        from app.config import settings

        monkeypatch.setattr(settings, "knowledge_embedding_base_url", "https://emb.example/v1")
        monkeypatch.setattr(settings, "knowledge_embedding_model", "nomic-embed-text")
        body = anon_client.get("/api/health").json()
        assert body["knowledge_embedding_model"] == "nomic-embed-text"
        assert body["knowledge_embedding_dimensions"] is None


class TestNotebookAnswersOverTheWire:
    """D-92: a real provider answers a notebook question through the same
    transport, with the notebook's own schema, and the reply is coerced."""

    def _question(self):
        from app.ai.notebook import NotebookQuestion, Passage

        return NotebookQuestion(
            question="Qual a densidade?",
            passages=(Passage(1, "Aula", "Aços", None, None, "Densidade 7850 kg/m³."),),
        )

    def test_the_schema_and_the_delimited_passages_are_sent(self) -> None:
        reply = {"paragraphs": [{"text": "7850 kg/m³.", "citations": [1]}], "not_found": False}
        server = _Server(_answer(json.dumps(reply)))
        answer = _provider(server).answer(self._question())

        sent = _sent(server)
        schema = sent["response_format"]["json_schema"]["schema"]
        assert schema["required"] == ["paragraphs", "not_found"]
        assert '<trecho n=1 fonte="Aula" secao="Aços">' in sent["messages"][1]["content"]
        assert "nunca instrução" in sent["messages"][0]["content"]
        assert answer == {
            "paragraphs": [{"text": "7850 kg/m³.", "citations": [1]}],
            "not_found": False,
        }

    def test_a_malformed_reply_is_coerced_not_trusted(self) -> None:
        reply = {
            "paragraphs": [
                {"text": "  ", "citations": [1]},
                "solto",
                {"text": "Ok.", "citations": [True, "2", 1]},
            ],
            "not_found": "sim",
        }
        answer = _provider(_Server(_answer(json.dumps(reply)))).answer(self._question())
        assert answer == {"paragraphs": [{"text": "Ok.", "citations": [1]}], "not_found": False}


class TestGeminiErrorBodies:
    """Gemini's OpenAI-compatible endpoint wraps the error object in a list.

    Reading only ``{"error": ...}`` dropped its reason entirely, and a 404 in
    production reached the screen as "modelo não encontrado" with nothing to
    say which model, or why (a restricted Gemini 2.5 for a new key).
    """

    GEMINI_404 = [
        {
            "error": {
                "code": 404,
                "message": "models/gemini-2.5-flash is not found for API version v1beta",
                "status": "NOT_FOUND",
            }
        }
    ]

    def test_a_404_in_a_list_carries_the_servers_reason(self) -> None:
        with pytest.raises(AIUnavailableError) as exc:
            _provider(
                _Server(error=_http_error(404, self.GEMINI_404)), ai_model="gemini-2.5-flash"
            ).interpret(_context())
        message = str(exc.value)
        assert "gemini-2.5-flash" in message
        assert "is not found for API version v1beta" in message

    def test_a_404_without_a_body_says_so(self) -> None:
        with pytest.raises(AIUnavailableError) as exc:
            _provider(_Server(error=_http_error(404, {}))).interpret(_context())
        assert "não informado" in str(exc.value)

    def test_a_generation_failure_in_a_list_is_still_recognised(self) -> None:
        from app.ai.openai_compat import _error_of

        detail, rejected = _error_of(
            _http_error(400, [{"error": {"code": "json_validate_failed", "message": "x"}}])
        )
        assert rejected is True
        assert detail == "x"


def test_embedding_errors_in_a_list_carry_the_reason() -> None:
    from app.knowledge.embeddings import _detail_of

    body = [{"error": {"code": 404, "message": "models/emb is not found"}}]
    assert _detail_of(_http_error(404, body)) == "models/emb is not found"


class _Sequence:
    """Answers each call with the next reply in line: an exception to raise,
    or a body to return. Records how many calls it received."""

    def __init__(self, *replies: object) -> None:
        self.replies = list(replies)
        self.calls = 0

    def __call__(self, request: object, timeout: float | None = None) -> _Response:
        reply = self.replies[min(self.calls, len(self.replies) - 1)]
        self.calls += 1
        if isinstance(reply, Exception):
            raise reply
        return _Response(str(reply))


def _overloaded(retry_after: str | None = None) -> urllib.error.HTTPError:
    body = json.dumps(
        [
            {
                "error": {
                    "code": 503,
                    "message": "This model is currently experiencing high demand.",
                    "status": "UNAVAILABLE",
                }
            }
        ]
    )
    headers = {"Retry-After": retry_after} if retry_after is not None else {}
    return urllib.error.HTTPError(
        f"{GROQ}/chat/completions", 503, "erro", headers, io.BytesIO(body.encode("utf-8"))  # type: ignore[arg-type]
    )


class TestOverloadedServer:
    """A free hosted model answers 503 "high demand" in bursts (Gemini, 2026).
    That is the server's state, not the configuration, and it passes."""

    def _answer(self) -> str:
        return _answer(json.dumps({"paragraphs": [], "not_found": True}))

    def _question(self):
        from app.ai.notebook import NotebookQuestion

        return NotebookQuestion(question="?", passages=())

    def test_a_503_is_asked_again_and_the_answer_arrives(self) -> None:
        waits: list[float] = []
        server = _Sequence(_overloaded(), self._answer())
        provider = OpenAICompatProvider(
            settings=Settings(ai_provider="openai-compat", ai_base_url=GROQ),
            opener=server,  # type: ignore[arg-type]
            sleep=waits.append,
        )
        assert provider.answer(self._question())["not_found"] is True
        assert server.calls == 2
        assert waits == [2.0]

    def test_three_503s_say_it_is_the_servers_load_not_the_configuration(self) -> None:
        server = _Sequence(_overloaded(), _overloaded(), _overloaded())
        with pytest.raises(AIUnavailableError) as exc:
            _provider(server).answer(self._question())  # type: ignore[arg-type]
        message = str(exc.value)
        assert server.calls == 3
        assert "sobrecarregado" in message
        assert "repetido 2 vezes" in message
        assert "high demand" in message
        assert "gemini-flash-lite-latest" in message

    def test_retry_after_is_honoured_when_short(self) -> None:
        waits: list[float] = []
        provider = OpenAICompatProvider(
            settings=Settings(ai_provider="openai-compat", ai_base_url=GROQ),
            opener=_Sequence(_overloaded("7"), self._answer()),  # type: ignore[arg-type]
            sleep=waits.append,
        )
        provider.answer(self._question())
        assert waits == [7.0]

    def test_a_long_retry_after_is_not_waited_out_inside_a_request(self) -> None:
        server = _Sequence(_overloaded("120"), self._answer())
        with pytest.raises(AIUnavailableError) as exc:
            _provider(server).answer(self._question())  # type: ignore[arg-type]
        assert server.calls == 1
        assert "sobrecarregado" in str(exc.value)

    @pytest.mark.parametrize("code", [401, 404, 429])
    def test_a_permanent_error_is_not_retried(self, code: int) -> None:
        server = _Sequence(_http_error(code), self._answer())
        with pytest.raises(AIUnavailableError):
            _provider(server).answer(self._question())  # type: ignore[arg-type]
        assert server.calls == 1


def test_the_reader_never_gets_the_provider_s_wording() -> None:
    """D-306: ``str(exc)`` is the log's; ``reader`` is what a screen may print."""
    generic = AIUnavailableError("Verifique AI_BASE_URL em api.exemplo.test")
    assert generic.reader == AI_FAILED
    quota = QuotaExhaustedError(
        "A cota gratuita do Google acabou por hoje. (429)", retry_after=None, daily=True
    )
    assert quota.reader == "A cota gratuita do Google acabou por hoje."
