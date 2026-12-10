"""Optional AI-assistance endpoints.

Every route returns a *proposal* or a *description*. None of them changes stored
data, and none of them returns a number the deterministic layers did not
compute. When the layer is disabled, ``/status`` still answers (saying so) while
the working routes return 400 — the rest of the API is unaffected.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db.base import get_db
from app.dependencies import get_current_project, get_current_user, heavy_request
from app.models.project import Project
from app.models.user import User
from app.schemas.ai import (
    AgentTurnRequest,
    AgentTurnResponse,
    AIDiagnosticoOut,
    AIStatusOut,
    ExplainRequest,
    ExplanationOut,
    PlanRequest,
    PlanRunRequest,
    PlanRunResponse,
    ProjectPlanOut,
    SuggestionsOut,
    SuggestRequest,
)
from app.services.agent_log_service import AgentLogService
from app.services.ai_agent import AgentService
from app.services.ai_service import AIService

router = APIRouter(prefix="/ai", tags=["ai"])


@router.get("/status", response_model=AIStatusOut)
def ai_status(db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> AIStatusOut:
    """Report whether the layer is on, which model and host answer (never the
    key) and each capability configured or not (D-228)."""
    return AIService(db, user=user).status()


@router.post("/diagnostico", response_model=AIDiagnosticoOut)
def diagnose(
    db: Session = Depends(get_db), user: User = Depends(get_current_user)
) -> AIDiagnosticoOut:
    """Try the model (a small JSON), the embedding and the web search once each (D-228).

    Spends no daily quota; limited per person per hour on its own counter.
    """
    return AIService(db, user=user).diagnose()


@router.post("/suggest", response_model=SuggestionsOut)
def suggest(
    payload: SuggestRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> SuggestionsOut:
    """Up to three checked next steps for one tool's screen (D-228). Never applied here."""
    return AIService(db, user=user).suggest(payload)


@router.post("/explain", response_model=ExplanationOut)
def explain(
    payload: ExplainRequest,
    db: Session = Depends(get_db),
    project: Project = Depends(get_current_project),
    user: User = Depends(get_current_user),
) -> ExplanationOut:
    """Describe a saved study's already-computed result in prose."""
    return AIService(db, user=user).explain(payload.study_id, project.id)


@router.post("/plan", response_model=ProjectPlanOut, dependencies=[Depends(heavy_request)])
def plan(
    payload: PlanRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> ProjectPlanOut:
    """Turn a plain-language request into a checked, executed project proposal (D-224)."""
    return AIService(db, user=user).plan(payload)


@router.post("/plan/run", response_model=PlanRunResponse, dependencies=[Depends(heavy_request)])
def run_plan(
    payload: PlanRunRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> PlanRunResponse:
    """Run a plan again with the person's choices; no model call, no quota (D-224)."""
    return AIService(db, user=user).run_plan(payload)


@router.post("/agent/turn", response_model=AgentTurnResponse)
def agent_turn(
    payload: AgentTurnRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> AgentTurnResponse:
    """One message to the conversation agent (D-266).

    Deliberately **without** ``heavy_request``: that dependency would hold a
    slot of the gate for the whole request, the wait for the model included.
    The service takes the slot only around the run of the selection, and a
    full gate still answers 503 with ``Retry-After``.
    """
    return AgentService(AIService(db, user=user), AgentLogService(db)).turn(payload)
