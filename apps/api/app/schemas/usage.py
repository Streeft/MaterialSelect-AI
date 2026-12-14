"""Contract of the usage events the browser sends in batches (D-279).

Strict on purpose: the route is a public write, so every field is bounded and
nothing free-form gets in. ``route`` is a path pattern (ids already replaced by
``[id]`` in the browser, no query string), ``name`` a short slug, ``value`` a
finite number. A batch that breaks any rule is refused whole.
"""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.models.usage_event import ANSWER_VALUES, VITAL_NAMES

#: How many bytes one batch may have; the browser sends a few hundred.
MAX_BATCH_BYTES = 8192
MAX_BATCH_EVENTS = 20


class UsageEventIn(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)

    kind: Literal["vital", "info_open", "answer"]
    route: str = Field(min_length=1, max_length=64, pattern=r"^/[A-Za-z0-9/_\-\[\]]*$")
    name: str = Field(min_length=1, max_length=48, pattern=r"^[A-Za-z0-9_.\-]+$")
    value: float | None = Field(default=None, ge=0, le=600_000)

    @model_validator(mode="after")
    def _fits_its_kind(self) -> UsageEventIn:
        if self.kind == "vital":
            if self.name not in VITAL_NAMES or self.value is None:
                raise ValueError("Medição de página sem nome conhecido ou sem valor.")
        elif self.kind == "answer":
            if self.value not in ANSWER_VALUES:
                raise ValueError("Resposta fora de sim, em parte ou não.")
        elif self.value is not None:
            raise ValueError("Abertura de explicação não leva valor.")
        return self


class UsageBatchIn(BaseModel):
    model_config = ConfigDict(extra="forbid")

    events: list[UsageEventIn] = Field(min_length=1, max_length=MAX_BATCH_EVENTS)
