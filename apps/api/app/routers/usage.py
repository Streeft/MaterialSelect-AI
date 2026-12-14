"""Usage events from the browser (D-279): Web Vitals, "i" opened, one-line answer.

Public on purpose (a page load is measured before and after login) and
deliberately narrow: a bounded body, a strict contract, its own rate bucket,
no cookie read beyond the limiter's key, and an empty 204 either way. The body
is read raw because ``navigator.sendBeacon`` sends ``text/plain`` (a JSON
content type would need a CORS preflight a beacon cannot make).
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.config import settings
from app.db.base import get_db
from app.dependencies import rate_limit
from app.schemas.usage import MAX_BATCH_BYTES, UsageBatchIn
from app.services.usage_service import UsageService

router = APIRouter(prefix="/usage", tags=["usage"])


@router.post("/events", status_code=204, dependencies=[Depends(rate_limit("usage"))])
async def post_usage_events(request: Request, db: Session = Depends(get_db)) -> Response:
    """Keep a batch of anonymous usage events; 204 with no body."""
    raw = await request.body()
    if len(raw) > MAX_BATCH_BYTES:
        raise HTTPException(status_code=413, detail="Lote de medições grande demais.")
    try:
        batch = UsageBatchIn.model_validate_json(raw)
    except ValidationError:
        # Never echo the body back: it is whatever the caller sent.
        raise HTTPException(status_code=422, detail="Lote de medições inválido.") from None
    if settings.usage_events_enabled:
        UsageService(db).record(batch)
    return Response(status_code=204)
