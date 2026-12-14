"""Application configuration.

Settings are read from environment variables (and an optional local .env file).
No secrets are hard-coded here. See .env.example for the documented variables.
"""

from __future__ import annotations

from typing import Literal

from pydantic import Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime settings for the API.

    Attributes:
        database_url: SQLAlchemy database URL. Defaults to a local SQLite file for
            development; production is expected to point at PostgreSQL.
        cors_origins: Comma-separated list of allowed browser origins for CORS.
        app_name: Human-facing application name.
        environment: Free-form environment label (development, production, ...).
    """

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    database_url: str = "sqlite:///./materialselect.db"
    # D-227: how the API holds connections to a server database. "null" opens one
    # per checkout and closes it on release (no idle connection, so Neon can
    # suspend its compute); "queue" keeps the old pool of 5 + 5.
    db_pool_mode: str = "null"
    cors_origins: str = "http://localhost:3000"
    app_name: str = "MaterialSelect AI"
    environment: str = "development"

    # --- Protection of the public surface (D-223) --------------------------
    # Interactive docs (/docs, /redoc, /openapi.json). ``None`` means "on
    # everywhere except ENVIRONMENT=production"; true/false forces it.
    api_docs_enabled: bool | None = None
    # A simple per-process limit, in memory, on the routes that cost the most
    # (login, AI, exports, notebook writes). Counted per minute and per caller:
    # the session cookie when there is one, the client IP otherwise. One Fly
    # machine means one counter; more machines would each count apart.
    rate_limit_enabled: bool = True
    rate_limit_auth_per_minute: int = 20
    rate_limit_ai_per_minute: int = 30
    rate_limit_exports_per_minute: int = 30
    rate_limit_notebooks_per_minute: int = 60
    # D-279: the browser's batches of usage events (Web Vitals, "i" opened, the
    # one-line question). A page sends a few per visit; this only stops a loop.
    rate_limit_usage_per_minute: int = 30
    # D-242: laudo e-mails per user and per hour (a window of its own, counted by
    # the account and not by the session). Zero or less means no limit.
    rate_limit_email_per_hour: int = 10
    # Lists that change only with a deploy or a curator's edit (properties,
    # classes, processes, glossary, defaults): how long a browser may reuse
    # them before asking again with ``If-None-Match``.
    static_list_max_age_seconds: int = 300
    # How many heavy requests (selection funnel/run, maps, calculators, the AI
    # plan) one process serves at once (D-231); the next waits up to
    # ``heavy_request_wait_seconds`` for a slot, then gets 503 + Retry-After.
    # Each holds tens of MB while it runs; 0 turns the gate off.
    heavy_request_concurrency: int = 2
    heavy_request_wait_seconds: float = 20.0

    # --- Import uploads ---------------------------------------------------
    # Directory where uploaded files are kept while an import job is open.
    upload_dir: str = "var/uploads"
    # Hard limit on uploaded file size (bytes). 5 MiB is generous for the
    # expected property spreadsheets while bounding memory/disk usage.
    max_upload_bytes: int = 5 * 1024 * 1024
    # Hard limit on data rows per import, to bound validation/commit time.
    max_import_rows: int = 5000

    # --- AI layer (optional) ----------------------------------------------
    # "" disables the layer entirely. Four providers exist:
    #   mock          deterministic rules, offline, no key (the default, and the
    #                 only one the reproducibility argument can rest on);
    #   claude-api    Claude through the Anthropic Messages API, with your own key;
    #   claude-cli    Claude through the Claude Code CLI installed on the machine,
    #                 signed in as it already is — no API key needed;
    #   openai-compat any server speaking OpenAI chat-completions, chosen by
    #                 AI_BASE_URL — Groq's free plan, a local Ollama (no
    #                 credential at all), OpenRouter, OpenAI.
    # The product is fully usable with the layer off: nothing numeric depends
    # on it.
    ai_provider: str = "mock"
    # For claude-api it is optional (empty means the SDK reads ANTHROPIC_API_KEY
    # itself, and the key never passes through settings). For openai-compat it
    # is the bearer token, and empty is a valid configuration: a local server
    # wants no Authorization header at all.
    ai_api_key: str = ""
    ai_model: str = "claude-opus-5"
    # Root of an OpenAI-compatible API, ending at /v1. No default on purpose: a
    # default would pick a vendor on the operator's behalf. Only openai-compat
    # reads it.
    ai_base_url: str = ""
    # How openai-compat constrains the answer's shape:
    #   schema  response_format=json_schema, strict — the real guarantee, and
    #           what Groq's gpt-oss models and OpenAI support;
    #   object  response_format=json_object — valid JSON, shape asked in words;
    #   prompt  nothing enforced; the schema travels in the system prompt.
    # Degrading is the operator's decision, never a silent fallback: a provider
    # that quietly stopped enforcing the contract would look identical to one
    # that never had it.
    ai_json_mode: str = "schema"
    # Both real providers are slower than a local rule: the CLI has a process to
    # start before it has a model to ask.
    ai_timeout_seconds: float = 90.0
    # Ceiling for one answer, thinking and text together. These replies are
    # small; the limit exists so a runaway one fails fast and says why.
    ai_max_output_tokens: int = 16000
    # Executable for claude-cli, resolved on PATH.
    ai_cli_command: str = "claude"
    # The project assistant (/ai/plan, D-224) is answered while a person waits
    # on the home page, so it gets a tighter call than the rest: a smaller
    # ceiling, a shorter timeout and at most one extra attempt. When any of
    # them runs out, the answer degrades to the rule-based plan instead of
    # failing — waiting a minute and a half for an error is the worst outcome.
    ai_plan_timeout_seconds: float = 30.0
    ai_plan_max_output_tokens: int = 6000
    ai_plan_max_retries: int = Field(default=1, ge=0, le=1)
    # How long the same request (same text, same mode, same provider) reuses
    # the model's last plan instead of asking again. A reused plan spends no
    # daily quota; 0 turns the cache off.
    ai_plan_cache_seconds: float = 600.0
    # The conversation agent (D-266): ``POST /ai/agent/turn`` always answers;
    # this says whether the browser shows the bubble, read from ``/ai/status``
    # so turning it on or off needs no new build of the frontend. Off until the
    # bubble ships (Bloco 4 of docs/designs/agente-de-conversa.md).
    agent_enabled: bool = False
    # D-268: the requests the agent did not resolve are kept, with no user id,
    # for curation; this is the ceiling on how long a row lives. The purge
    # (``python -m app.admin.purge_agent_requests``) deletes what is older.
    agent_log_retention_days: int = Field(default=180, ge=1, le=3650)
    # D-279: measurement of real use (stage 5 of the UX plan). One table of
    # anonymous events (kind, screen, name, value; never who); off with false,
    # and then the route still answers 204 and writes nothing. The rows live
    # at most this many days (``python -m app.admin.purge_usage_events``).
    usage_events_enabled: bool = True
    usage_events_retention_days: int = Field(default=180, ge=1, le=3650)
    # How long the catalogue summary the prompts carry (properties, indices,
    # classes, ordinal scales) is reused before being read again.
    ai_context_cache_seconds: float = 60.0
    # Suggestions of every tool (/ai/suggest, D-228): a short call — the
    # answer is three cards, not a report — reused for the same screen state
    # within the cache window, which spends no daily quota.
    ai_suggest_timeout_seconds: float = 20.0
    ai_suggest_max_output_tokens: int = 1500
    ai_suggest_cache_seconds: float = 600.0
    # The AI diagnosis (/ai/diagnostico, D-228) calls the model, the embedding
    # and the web search once each. It does not spend the daily quota; it has
    # this own low ceiling per person per hour instead.
    ai_diagnostic_per_hour: int = Field(default=6, ge=0)

    # --- Knowledge base / Cérebro (optional) ------------------------------
    # Root directory of the curated reference corpus, relative to the repo root
    # or absolute. Empty disables the layer entirely: nothing is discovered,
    # nothing is indexed, and the AI layer behaves exactly as it did before —
    # same contract as AI_PROVIDER="" and an unset STRIPE_API_KEY.
    knowledge_dir: str = ""
    # Ceiling on one document's bytes. A textbook runs to ~150 MB, so this is
    # generous by design; it exists to fail loudly on a file that is not what it
    # claims rather than to filter the corpus.
    knowledge_max_document_bytes: int = 200 * 1024 * 1024
    # Ceiling on passages kept per document. A full textbook yields tens of
    # thousands; this bounds one ingestion run and, more importantly, keeps a
    # single enormous source from crowding out every other document at
    # retrieval time.
    knowledge_max_chunks_per_document: int = 4000
    # How many passages retrieval hands to the model. Small on purpose: the
    # prompt already carries the catalogue, and an answer grounded in three
    # relevant passages is more checkable than one drowning in twenty.
    knowledge_retrieval_top_k: int = 5
    # Seconds the AI layer waits for the query's embedding before ranking by
    # the lexical search alone (D-224). The embedding is a network call; the
    # person waiting on an answer should not pay for a slow provider.
    knowledge_retrieval_budget_seconds: float = 2.0
    # The same budget for the Cadernos' retrieval (D-228): past it, a
    # notebook question is ranked by the lexical half alone.
    notebook_retrieval_budget_seconds: float = 2.0

    # Embeddings para busca semântica — estritamente opcional por cima da
    # busca léxica (que não depende de nenhum dos três). Sem padrão de
    # propósito (D-36): um padrão escolheria um fornecedor pelo operador.
    # Receitas prontas em .env.example.
    knowledge_embedding_base_url: str = ""
    knowledge_embedding_model: str = ""
    # Textos por requisição de embedding. A maioria dos provedores tem um
    # teto prático (centenas a milhares); 96 é conservador o bastante para
    # servir a qualquer um sem medir por provedor.
    knowledge_embedding_batch: int = 96
    # Dimensions asked of the embedding model (OpenAI's ``dimensions`` field,
    # which Gemini's OpenAI-compatible endpoint also honours). 0 = do not send
    # it, and the model answers at its native size. Set it and every returned
    # vector must have exactly this length: a server that ignored the request
    # would otherwise fill the table with vectors of another size.
    knowledge_embedding_dimensions: int = Field(default=0, ge=0)
    # Chave dedicada ao provedor de embeddings, opcional por cima de
    # AI_API_KEY. Vazio por padrão e cai para AI_API_KEY — na maioria dos
    # casos o mesmo provedor serve chat e embeddings, e uma segunda chave
    # seria redundante. Mas nem sempre: a receita gratuita recomendada
    # (Groq para chat, que não serve /embeddings) precisa de um provedor
    # de embeddings à parte (Jina, Ollama, OpenAI), e esse provedor tem sua
    # própria credencial — sem este campo, a única chave configurável seria
    # a da Groq, que o servidor de embeddings nem aceitaria.
    knowledge_embedding_api_key: str = ""

    # --- Cadernos (D-92) --------------------------------------------------
    # AI calls one student may make per day (chat answers and notebook guides
    # together). On the free Gemini plan the whole class shares one key's daily
    # limit; this is what keeps one curious student from spending everybody's.
    notebook_daily_requests: int = 60
    # The other AI entry points — /ai/interpret, /ai/explain and the laudo's
    # narrative (D-179) — spend the same key, so they count on the same
    # per-user, per-day ``requests`` counter, stopping at this ceiling instead
    # of the notebooks' one. The simulated provider (``mock``) is never counted.
    ai_daily_requests: int = 100
    # Sources per notebook — NotebookLM's own free-plan number.
    notebook_max_sources: int = 50
    # One upload's bytes and pages. The API machine has 512 MB and the file is
    # read in memory, so these are about the machine, not about the student.
    notebook_max_upload_bytes: int = 15 * 1024 * 1024
    notebook_max_pages: int = 400
    # Characters kept per source after extraction. A 400-page book is about a
    # million; past this the rest is cut and the source says so.
    notebook_max_source_chars: int = 800_000
    # Passages handed to the model per question. Each one is citable; more of
    # them costs tokens on a free plan and makes each citation harder to check.
    notebook_context_passages: int = 8
    # The Studio (D-94). Generations one student may finish per day — counted
    # apart from questions, because one report reads three times the passages
    # a question does. A failed generation is not counted.
    notebook_daily_artifacts: int = 10
    # Passages one generation reads: a report or a quiz has to hear the whole
    # of the sources, not the eight passages that best match one question.
    notebook_studio_passages: int = 24
    # Generations one student may have running at once. The free plan limits
    # requests per minute for the whole class.
    notebook_studio_in_flight: int = 2

    # --- Cadernos: external sources (D-97) ---------------------------------
    # Everything that costs money is off by default; everything free is on,
    # and each switch that is off says why on screen instead of failing.
    #
    # Master switch for sources fetched from outside (a link, a video, a
    # search). Off is said on screen, never hidden.
    notebook_external_sources: bool = True
    # Requests one student may send out per day — a page, a video's title, a
    # search, a result added. Counted when the request leaves the server,
    # success or failure: failing requests are how a fetcher is used to probe
    # a network, so they are not free.
    notebook_daily_fetches: int = 30
    # One fetch: decoded bytes (also what stops a gzip bomb), total seconds
    # from the first byte asked to the last read, and redirects followed —
    # each hop checked again as if it were the first address.
    notebook_fetch_max_bytes: int = 5_000_000
    notebook_fetch_timeout_seconds: float = 10.0
    notebook_fetch_max_redirects: int = 3
    # Which reader turns a fetched web page into text (D-252): ``trafilatura`` (default) reads
    # the page's main content and falls back to the built-in reader whenever it fails or its
    # answer does not pass the checks of ``app/notebooks/page_text.py``; ``builtin`` skips it.
    notebook_html_extractor: str = "trafilatura"
    # Who to write to about this client, sent in the User-Agent (Wikimedia's
    # policy asks for a contact). Empty uses FRONTEND_URL — never the author's
    # personal e-mail by default.
    external_contact: str = ""
    # Wikipedia edition searched and read.
    wikipedia_lang: str = "pt"
    # OpenAlex requires a key. Only the free one, from an account with no
    # payment method: it carries a daily credit, and when that runs out article
    # search stops until the next day with the reason written. Empty turns
    # article search off, reason written too; there is no keyless fallback.
    openalex_api_key: str = ""
    # Optional contact OpenAlex asks for alongside the key.
    openalex_mailto: str = ""
    # Web search through the Gemini API's Google Search grounding. "" is off
    # (the default); "gemini" turns it on. Only the result links are kept —
    # the generated text is discarded — and every link is then fetched like
    # one the student pasted. Only the free AI Studio key, from a project with
    # no billing and no payment method: grounding has its own free allowance,
    # and when it runs out web search stops with the reason written. Billing
    # is never assumed, nor suggested.
    web_search_provider: str = ""
    # Empty falls back to AI_API_KEY only when AI_BASE_URL is the Gemini API
    # (the D-93 setup, where that is already an AI Studio key): a Groq or
    # OpenRouter key is never sent to Google. The one place that rule lives is
    # ``app.integrations.gemini_search.resolve_key``.
    web_search_api_key: str = ""
    web_search_model: str = "gemini-flash-latest"
    # Where a 429 of the search model falls back to (D-234); empty = no fallback.
    web_search_fallback_model: str = "gemini-flash-lite-latest"
    web_search_base_url: str = "https://generativelanguage.googleapis.com/v1beta"
    # A grounded call searches before it answers, so it is slower than a fetch.
    web_search_timeout_seconds: float = 25.0
    web_search_max_results: int = 8

    # --- Auth (A5): login with Google, project-scoped studies -------------
    # Empty client id/secret means OAuth is off: the login endpoint answers
    # 503 with a clear reason instead of crashing into Google with bad
    # credentials. There is no "default" client id, same reasoning as
    # AI_BASE_URL having none — it would pick whose Google Cloud project logs
    # everyone in.
    google_client_id: str = ""
    google_client_secret: str = ""
    # Empty allows any Google account. Set to restrict logins to one email
    # domain (e.g. a university) before hosting for a class.
    google_allowed_domain: str = ""
    # --- E-mail (D-242) -----------------------------------------------------
    # ``mock`` (default, and what every test uses) only records the delivery as
    # "simulado"; ``smtp`` talks to ``SMTP_HOST`` with the standard library. There
    # is no default host, sender or password: a default would pick whose mail
    # server carries an engineer's laudo. ``SMTP_PASSWORD`` is a secret (Fly
    # secrets, never the repository).
    email_provider: str = "mock"
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_username: str = ""
    smtp_password: str = ""
    # STARTTLS after connecting (port 587). Port 465 is implicit TLS and ignores it.
    smtp_starttls: bool = True
    # One socket timeout for connect, login and send, in seconds. Short on purpose.
    smtp_timeout_seconds: float = 10.0
    email_from: str = ""
    email_from_name: str = "MaterialSelect AI"
    email_reply_to: str = ""
    # How many e-mails one process hands to the mail server at once; the next
    # waits briefly and is then refused, so a slow server cannot take every thread.
    email_send_concurrency: int = 2
    # --- Resending a laudo e-mail that failed for a passing reason (D-252) ------
    # A send that failed with a *transient* error (the mail server down, a timeout, a 4xx
    # answer) goes into the queue (status ``na_fila``) instead of being lost: the process
    # tries again after ``EMAIL_RETRY_BASE_SECONDS``, then three times that, then nine times…
    # (capped at six hours) until ``EMAIL_RETRY_MAX_ATTEMPTS`` attempts in all, counting the
    # first. A permanent failure (wrong password, refused address) is never retried. 1 turns the
    # queue off: the first failure is final, as before. The queue is a loop of the API process
    # (one Fly machine) and it only runs with ``EMAIL_PROVIDER=smtp``.
    email_retry_max_attempts: int = Field(default=5, ge=1, le=20)
    email_retry_base_seconds: int = Field(default=300, ge=1, le=86400)
    # How often the loop looks for a send that is due. Short enough for the base delay above,
    # long enough to cost nothing while the queue is empty (one indexed query).
    email_retry_poll_seconds: int = Field(default=30, ge=1, le=3600)

    # --- Client link and signed PDF of an issued laudo (D-243) -----------------
    # How long the link in the e-mail keeps opening the laudo, counted from the
    # send. Each delivery stores its own ``expires_at`` when it is written, so a
    # later change here does not move links already sent. 1 to 3650 days.
    report_link_ttl_days: int = Field(default=90, ge=1, le=3650)
    # The signed PDF the engineer uploads for an issued version: stored in the
    # database, so it is bounded (the bytes are read in memory once).
    signed_pdf_max_bytes: int = 10 * 1024 * 1024

    # Used to build the exact redirect_uri Google requires pre-registered, and
    # the issued laudo's verification URL and QR code (D-241).
    backend_base_url: str = "http://localhost:8000"
    # Where the browser lands after a successful login.
    frontend_url: str = "http://localhost:3000"
    # Secure by default (the cookie is only sent over HTTPS); local dev over
    # plain HTTP must opt out explicitly rather than the reverse, so a
    # deployment can never silently forget to turn this on.
    session_cookie_secure: bool = True
    # `lax` assumes the browser treats the frontend and the API as one site,
    # which holds while both are on localhost and stops holding the moment they
    # are deployed to different registrable domains (say `…vercel.app` calling
    # `…fly.dev`). Lax cookies ride along with a top-level navigation but not
    # with a cross-site `fetch`, so the API would answer every request as
    # anonymous: the login appears to work, writes the cookie, and `/auth/me`
    # keeps returning 401 — a loop with nothing in the logs to explain it.
    #
    # `none` fixes that and costs something real: the cookie becomes a
    # third-party cookie, which Safari blocks outright and Chrome is winding
    # down. The setup that avoids the trade entirely is one registrable domain
    # for both halves (`app.exemplo.com` + `api.exemplo.com`), where `lax` is
    # both correct and safer. See docs/13-deploy.md.
    #
    # Only the session cookie reads this. The OAuth `state` cookie stays `lax`
    # deliberately: it is only ever returned by Google's top-level redirect, so
    # `lax` reaches it, and a CSRF token has no business being sent cross-site.
    session_cookie_samesite: Literal["lax", "none", "strict"] = "lax"
    # 14 days, fixed at creation — no sliding renewal, so a session's
    # lifetime is exactly what it says, nothing to keep alive by polling.
    session_ttl_hours: int = 336
    # How long the CSRF `state` cookie survives between the redirect to
    # Google and the callback coming back.
    oauth_state_ttl_seconds: int = 600

    # --- Billing (Stripe) --------------------------------------------------
    # Vazio desliga a cobrança: toda rota de /billing responde 503, mesmo
    # padrão do Google OAuth quando faltam as credenciais. Sem default por
    # propósito, mesma razão de AI_BASE_URL — não existe chave que sirva
    # para o Stripe de outra pessoa.
    stripe_api_key: str = ""
    # Verifica a assinatura HMAC do cabeçalho Stripe-Signature no webhook;
    # sem ele, o endpoint recusa todo evento em vez de confiar num payload
    # não verificado.
    stripe_webhook_secret: str = ""
    # O preço/plano que o checkout usa — um único plano no v1, sem seletor
    # na interface.
    stripe_price_id: str = ""

    # --- Access mode (D-83) -----------------------------------------------
    # subscription  the D-46 gate: every product route needs an active
    #               subscription. The default, so a deployment that never set
    #               the variable stays closed.
    # open          any Google login uses the tool (a class testing it), while
    #               writes to the shared catalogue stay with subscribers — a
    #               student's own records and studies are theirs, the catalogue
    #               everyone reads is not.
    # Switched in production by .github/workflows/modo-acesso.yml, never by
    # editing code: reverting is one dispatch, not a PR.
    access_mode: Literal["subscription", "open"] = "subscription"

    @property
    def google_oauth_enabled(self) -> bool:
        """True when a Google OAuth client is configured."""
        return bool(self.google_client_id.strip() and self.google_client_secret.strip())

    @property
    def stripe_enabled(self) -> bool:
        """True when Stripe is fully configured (key, webhook secret, and price)."""
        return bool(
            self.stripe_api_key.strip()
            and self.stripe_webhook_secret.strip()
            and self.stripe_price_id.strip()
        )

    @property
    def email_provider_name(self) -> str:
        """The provider, trimmed and lower-cased (``mock`` when blank)."""
        return self.email_provider.strip().lower() or "mock"

    @property
    def email_configured(self) -> bool:
        """True when laudos really leave the server: SMTP with a host and a sender."""
        return bool(
            self.email_provider_name == "smtp"
            and self.smtp_host.strip()
            and self.email_from.strip()
        )

    @property
    def ai_enabled(self) -> bool:
        """True when an AI provider is configured."""
        return bool(self.ai_provider.strip())

    @property
    def docs_enabled(self) -> bool:
        """Whether /docs, /redoc and /openapi.json are served (D-223)."""
        if self.api_docs_enabled is not None:
            return self.api_docs_enabled
        return self.environment.strip().lower() != "production"

    @property
    def knowledge_enabled(self) -> bool:
        """True when a knowledge-base root is configured."""
        return bool(self.knowledge_dir.strip())

    @model_validator(mode="after")
    def _samesite_none_requires_secure(self) -> Settings:
        """A browser drops `SameSite=None` without `Secure` — quietly.

        Catching it here turns a login that mysteriously never sticks into a
        refusal to boot, with the reason written out.
        """
        if self.session_cookie_samesite == "none" and not self.session_cookie_secure:
            raise ValueError(
                "SESSION_COOKIE_SAMESITE=none exige SESSION_COOKIE_SECURE=true: "
                "o navegador descarta um cookie SameSite=None sem Secure, e o "
                "login nunca se firmaria."
            )
        return self

    @property
    def cors_origins_list(self) -> list[str]:
        """Return the configured CORS origins as a clean list."""
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


settings = Settings()
