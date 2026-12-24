"""The boundary the AI layer may not cross.

``AIProvider`` is deliberately narrow. It receives the catalogue and the user's
text, and returns *proposals*. It is given no database session, no expression
evaluator and no access to computed values other than the ones handed to it, so
a provider physically cannot query the catalogue at will, run an expression, or
alter a number the deterministic layers produced.

Adding a real model means implementing this interface and nothing else; the
service, the guardrails and the whole product keep working with it removed.
"""

from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass, field

from app.ai.guardrails import Catalogue
from app.ai.notebook import NotebookDigestContext, NotebookQuestion
from app.ai.studio import StudioRequest
from app.ai.suggest import SuggestContext
from app.config import Settings
from app.knowledge.retrieval import RetrievedChunk

#: What the reader sees when a call to the provider fails (D-306).
AI_FAILED = "A IA não conseguiu responder agora. Tente de novo em alguns minutos."

#: The provider declined this text: asking again unchanged will not help.
AI_REFUSED = "A IA se recusou a responder a este pedido. Reescreva o texto e tente de novo."


class AIUnavailableError(RuntimeError):
    """The layer is disabled, misconfigured, or the provider did not answer.

    ``str(exc)`` is for the log: it can name the host, a setting or a slice of the
    reply. ``reader`` is for the screen, and is generic unless the raiser has
    something the reader can act on (a spent quota, a refusal).
    """

    def __init__(self, message: str, *, reader: str = AI_FAILED) -> None:
        super().__init__(message)
        self.reader = reader


@dataclass(frozen=True)
class PropertyFacts:
    """What a provider is told about one property. No values, only metadata."""

    slug: str
    name: str
    symbol: str | None
    category: str
    canonical_unit: str
    accepted_units: list[str]
    better_direction: str
    keywords: list[str] = field(default_factory=list)


@dataclass(frozen=True)
class IndexFacts:
    """What a provider is told about one catalogued performance index."""

    slug: str
    name: str
    expression: str
    goal: str
    description: str | None
    assumptions: dict | None


@dataclass(frozen=True)
class ClassFacts:
    """What a provider is told about one material class."""

    slug: str
    name: str


@dataclass(frozen=True)
class ProblemContext:
    """Everything a provider may see when reading a problem statement."""

    statement: str
    properties: list[PropertyFacts]
    indices: list[IndexFacts]
    classes: list[ClassFacts]
    retrieved: tuple[RetrievedChunk, ...] = ()

    def catalogue(self) -> Catalogue:
        """The same context expressed as the guardrails' allow-list."""
        return Catalogue(
            properties={p.slug: p.canonical_unit for p in self.properties},
            class_slugs={c.slug for c in self.classes},
            index_slugs={i.slug for i in self.indices},
        )


@dataclass(frozen=True)
class OrdinalFacts:
    """An ordinal material property (D-126): its slug, name and scale, worst first."""

    slug: str
    name: str
    levels: tuple[str, ...]


@dataclass(frozen=True)
class ScenarioFacts:
    """A curated use scenario as the model sees it (D-224): id, name and what it
    asks for in words. **No numbers** — the model picks scenarios by id and the
    server expands them from ``app/domain/use_scenarios.py``."""

    id: str
    name: str
    summary: str


@dataclass(frozen=True)
class PlanContext(ProblemContext):
    """What a provider may see when turning a plain request into a project plan.

    The catalogue of :class:`ProblemContext` plus the ordinal scales (a limit may
    be a level, not a number), the curated scenarios by id and the mode:
    ``project`` asks for the parts of a product, ``single`` for one component.
    """

    mode: str = "project"
    ordinals: tuple[OrdinalFacts, ...] = ()
    scenarios: tuple[ScenarioFacts, ...] = ()


@dataclass(frozen=True)
class ResultContext:
    """An already-computed selection, for prose only.

    The provider receives the *outcome*, never the inputs needed to recompute
    it: there is nothing here it could recalculate differently.
    """

    study_name: str
    #: Which universe the study returned — "material" or "process" (P0-4).
    #:
    #: The narrative has to name what it counted. Without this the wording was
    #: "Partindo de 13 materiais" for a selection of *processes*, which is the
    #: one thing the AI layer must never do: assert something the deterministic
    #: result does not say. It also reached the prompt of a real provider, which
    #: would then go on writing about materials.
    universe: str
    function_text: str | None
    objective_text: str | None
    constraint_labels: list[str]
    index_name: str | None
    index_expression: str | None
    index_dimension: str | None
    initial_count: int
    final_count: int
    funnel: list[tuple[str, int]]
    ranked: list[tuple[str, int, float]]  # (name, rank, score)
    excluded_for_missing: list[tuple[str, list[str]]]
    sensitivity_changed: bool
    numbers: set[float] = field(default_factory=set)
    retrieved: tuple[RetrievedChunk, ...] = ()


class AIProvider(ABC):
    """Interpretation and wording. Never arithmetic."""

    #: Identifier reported to the user in every response.
    name: str = "abstract"
    #: True when no external service is involved.
    simulated: bool = True

    @property
    def data_note(self) -> str:
        """Where the user's text goes, when that is not evident from the name.

        Empty for the providers whose destination the name already states. It is
        a property rather than a constant because the destination of a
        configurable provider is only known once it is configured — and a notice
        that cannot name the recipient is not a notice.
        """
        return ""

    @classmethod
    def from_settings(cls, settings: Settings) -> AIProvider:
        """Build the provider for a configuration.

        The default ignores it, which is what a provider that needs no
        credential, no model name and no timeout should do. Overriding this is
        the only place configuration is allowed to reach a provider: the
        interface below still receives nothing but the catalogue and the text.
        """
        return cls()

    @abstractmethod
    def interpret(self, context: ProblemContext) -> dict:
        """Read a problem statement into the shape of an :class:`InterpretationOut`.

        Returns a plain dict so the service — not the provider — decides what a
        valid response looks like, validating it against the schema and the
        guardrails before anyone sees it.
        """

    @abstractmethod
    def explain(self, context: ResultContext) -> dict:
        """Write prose about an already-computed result."""

    # --- project assistant (D-224) -----------------------------------------
    #
    # Not abstract, for the reason the notebook methods below give. A provider
    # that cannot plan says so; the service then answers with the rule-based
    # plan instead of an error.

    def plan(self, context: PlanContext) -> dict:
        """Turn a plain-language request into a project plan. See ``app.ai.plan``."""
        raise AIUnavailableError(f"O provedor '{self.name}' não monta propostas de projeto.")

    # --- Cadernos (D-92) ----------------------------------------------------
    #
    # Not abstract: a provider that predates the notebooks — or a test double
    # written for interpretation alone — stays valid, and says plainly that it
    # does not answer notebook questions instead of failing to instantiate.

    def answer(self, context: NotebookQuestion) -> dict:
        """Answer a question from the passages given. See ``app.ai.notebook``."""
        raise AIUnavailableError(f"O provedor '{self.name}' não responde perguntas de cadernos.")

    def digest(self, context: NotebookDigestContext) -> dict:
        """Write a notebook's guide and suggested questions."""
        raise AIUnavailableError(f"O provedor '{self.name}' não escreve o guia de cadernos.")

    def studio(self, request: StudioRequest) -> dict:
        """Make one Studio artifact from the passages given (D-94). See
        ``app.ai.studio``."""
        raise AIUnavailableError(f"O provedor '{self.name}' não gera itens do Estúdio.")

    # --- suggestions and diagnosis (D-228) ----------------------------------

    def suggest(self, context: SuggestContext) -> dict:
        """Up to three next steps for one tool's screen. See ``app.ai.suggest``.

        Not abstract, for the reason above: the service answers a provider
        that cannot suggest with the tool's local rules.
        """
        raise AIUnavailableError(f"O provedor '{self.name}' não sugere próximos passos.")

    def probe(self) -> dict:
        """The smallest call that proves text and JSON work: ``{"ok": true}``."""
        raise AIUnavailableError(f"O provedor '{self.name}' não tem um teste rápido.")
