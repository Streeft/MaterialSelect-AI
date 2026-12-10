"""The conversation agent's turn (D-266): one route, routed by a fixed rule.

``POST /ai/agent/turn`` is a screen layer over the AI service, not a new
engine. The gesture decides the route — never a model:

1. ``action``, or a ``plan`` sent without ``text`` (a limit confirmed or
   edited): the adjustment is applied, if any, and the plan runs again by the
   ``/ai/plan/run`` path. No model call, no quota.
2. ``text``: a new study, on any screen. The plan of the conversation does not
   go along (the plan cache keys on the text alone). The rules answer first;
   the model only when they cannot, at most once per request.
3. No ``text`` and a ``tool``: the click on "Sugerir para esta tela", answered
   by the suggestions of that tool, exactly as ``/ai/suggest``.

The sentences of the answer are written here from the data the run returned
(how many passed, which limit cut most, which index ordered). No database
access of its own: everything goes through :class:`AIService`, and the
requests the agent did not resolve go to :class:`AgentLogService` (D-268).
"""

from __future__ import annotations

from app.domain.agent_adjustments import (
    AdjustmentRefused,
    adjustment_by_id,
    apply_adjustment,
)
from app.domain.errors import ValidationError
from app.domain.study_templates import template_by_slug
from app.schemas.ai import (
    AgentPlanIn,
    AgentTurnRequest,
    AgentTurnResponse,
    PlanComponentOut,
    PlanComponentRunIn,
    ProjectPlanOut,
    SuggestRequest,
)
from app.services.agent_log_service import AgentLogService
from app.services.ai_service import RULES_PROVIDER, AIService

#: How the answer says who answered.
MODEL_LINE = "Montado com a IA."
RULES_LINE = "Montado pelas regras do app."


class AgentService:
    """Routes one message and words the answer."""

    def __init__(self, ai: AIService, log: AgentLogService | None = None) -> None:
        self.ai = ai
        self.log = log

    def turn(self, request: AgentTurnRequest) -> AgentTurnResponse:
        text = request.text.strip()
        if request.action or (request.plan is not None and not text):
            if request.plan is None:
                raise ValidationError("Um ajuste precisa do plano da conversa.")
            return self._adjust(request.plan, request.action)
        if text:
            return self._plan(text, request.mode, request.force_model, request.tool)
        if request.tool is not None:
            return self._suggest(request)
        raise ValidationError("Escreva o que você quer fazer, ou peça sugestões para a tela.")

    # --- route 2: a typed request ----------------------------------------------

    def _plan(
        self, text: str, mode: str, force_model: bool, tool: str | None = None
    ) -> AgentTurnResponse:
        answer = self.ai.agent_plan(text, mode, force_model)
        plan = answer.plan
        if self.log is not None:
            self.log.record(
                text=text,
                tool=tool,
                answered_by=answer.answered_by,
                plan=plan,
                force_model=force_model,
                provider_failed=answer.provider_failed,
                # The model answered, or the rules read one formulation (no tie)
                # or an archetype of several parts (D-268).
                understood=(
                    answer.answered_by == "model"
                    or answer.template is not None
                    or len(plan.components) > 1
                ),
            )
        if answer.answered_by == "rules":
            # One part: name the formulation the rules read. Several parts (a
            # garment, a building) each carry their own; naming one would mislead.
            template = (
                template_by_slug(answer.template)
                if answer.template and len(plan.components) == 1
                else None
            )
            line = (
                f"{RULES_LINE[:-1]} (formulação: {template.name.lower()})."
                if template
                else RULES_LINE
            )
        else:
            line = MODEL_LINE
        return AgentTurnResponse(
            route="plan",
            answered_by=answer.answered_by,  # type: ignore[arg-type]
            answered_line=line,
            template=answer.template,
            notice=plan.notice,
            lines=plan_lines(plan.components),
            can_ask_model=answer.can_ask_model,
            includes_demo=_includes_demo(plan.components),
            plan=plan,
        )

    # --- route 1: an adjustment or a confirmation -------------------------------

    def _adjust(self, plan_in: AgentPlanIn, action: str | None) -> AgentTurnResponse:
        components = list(plan_in.components)
        said: list[str] = []
        if action:
            adjustment = adjustment_by_id(action)
            if adjustment is None:
                raise ValidationError(f"Ajuste desconhecido: {action}.")
            parents = self.ai.class_parents()
            indices = self.ai.index_slugs()
            adjusted: list[PlanComponentRunIn] = []
            for component in components:
                try:
                    result = apply_adjustment(
                        component.model_dump(),
                        action,
                        class_parents=parents,
                        index_slugs=indices,
                    )
                except AdjustmentRefused as exc:
                    raise ValidationError(str(exc)) from exc
                adjusted.append(PlanComponentRunIn.model_validate(result.component))
                if result.said not in said:
                    said.append(result.said)
            components = adjusted
        ran = self.ai.agent_run(components)
        summary = " ".join(said) if said else "Plano executado de novo com as suas escolhas."
        plan = ProjectPlanOut(
            text=plan_in.text,
            mode="project" if len(ran) > 1 else "single",
            summary=summary,
            components=ran,
            provider=RULES_PROVIDER,
            simulated=True,
            disclaimer="Ajuste aplicado pelo app, sem consultar a IA.",
        )
        return AgentTurnResponse(
            route="adjust",
            answered_by="rules",
            answered_line="Ajustado pelo app, sem consultar a IA.",
            lines=[*said, *plan_lines(ran)],
            includes_demo=_includes_demo(ran),
            plan=plan,
        )

    # --- route 3: a click on "Sugerir para esta tela" ----------------------------

    def _suggest(self, request: AgentTurnRequest) -> AgentTurnResponse:
        assert request.tool is not None
        out = self.ai.suggest(SuggestRequest(tool=request.tool, context=request.context))
        by_rules = out.degraded
        return AgentTurnResponse(
            route="suggest",
            answered_by="rules" if by_rules else "model",
            answered_line="Sugerido pelas regras do app." if by_rules else "Sugerido com a IA.",
            notice=out.notice,
            suggestions=out,
        )


def plan_lines(components: list[PlanComponentOut]) -> list[str]:
    """Sentences written from the run, never by a model: one or two per component.

    How many materials passed, which limit removed the most, which index
    ordered — read off the funnel the selection returned.
    """
    lines: list[str] = []
    several = len(components) > 1
    for component in components:
        prefix = f"{component.name}: " if several else ""
        result = component.result
        if result is None:
            continue
        if result.error:
            lines.append(f"{prefix}a seleção não rodou ({result.error.rstrip('.')}).")
            continue
        passed = (
            "nenhum material passou"
            if result.final_count == 0
            else f"{result.final_count} de {result.initial_count} "
            f"{'material passou' if result.final_count == 1 else 'materiais passaram'}"
        )
        lines.append(f"{prefix}{passed} nos limites.")
        cut = _biggest_cut(result)
        if cut is not None:
            label, removed = cut
            lines.append(
                f"{prefix}o limite que mais eliminou foi “{label}” "
                f"({removed} {'material' if removed == 1 else 'materiais'})."
            )
        if component.index is not None and result.final_count:
            lines.append(f"{prefix}ordenados pelo índice “{component.index.name}”.")
    return lines


def _biggest_cut(result) -> tuple[str, int] | None:
    best: tuple[str, int] | None = None
    previous = result.initial_count
    for step in result.funnel:
        removed = previous - step.remaining
        if removed > 0 and (best is None or removed > best[1]):
            best = (step.label, removed)
        previous = step.remaining
    return best


def _includes_demo(components: list[PlanComponentOut]) -> bool:
    return any(c.result is not None and c.result.includes_demo for c in components)
