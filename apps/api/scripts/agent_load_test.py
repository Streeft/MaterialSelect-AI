"""Load the conversation agent (D-266) the way a class would, on this machine.

Thirty people send a message to ``AgentService.turn`` at once, each resending
the way the bubble does after a 503 (wait ``Retry-After``, at most three
times). Three scenarios, every one injected here — no production variable:

* ``lento``: a simulated model that takes 5 s per call. Proves the wait for
  the model holds no slot of the heavy-request gate: the runs keep flowing.
* ``minuto``: a simulated model that answers 429 after 15 calls in the same
  minute, like the project's per-minute limit. Proves the rest fall back to
  the rules with the minute's notice instead of an error.
* ``sem-cota``: a model out of the day's quota on every call. Proves every
  request is answered by the rules.

Half the messages are a clear request (the rules answer alone), half a vague
one (the model is asked); in ``minuto`` all are vague. Passing, per scenario: no request ends in error after
the resends, and the 95th percentile of the response time is at most 10 s.

Usage (from ``apps/api``)::

    python -m scripts.agent_load_test --users 30

The database is a fresh SQLite file in a temporary folder, created and seeded
here with the fictitious catalogue; nothing else is touched.
"""

from __future__ import annotations

import argparse
import copy
import statistics
import tempfile
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import NullPool

from app.ai.mock import MockAIProvider
from app.ai.openai_compat import QuotaExhaustedError
from app.db.base import Base, json_serializer
from app.db.seed import seed
from app.domain.errors import ServerBusyError
from app.models.project import Project
from app.models.user import User
from app.schemas.ai import AgentTurnRequest
from app.services import ai_service
from app.services.ai_agent import AgentService
from app.services.heavy_request_gate import reset_gate

CLEAR = "Qual o melhor material para uma viga leve e rígida?"
VAGUE = "Preciso de um material para o projeto número {n} da faculdade"
MAX_RESENDS = 3
P95_LIMIT_SECONDS = 10.0


class _Scripted(MockAIProvider):
    """The simulated provider, slowed down or out of quota on demand."""

    def __init__(self, scenario: str) -> None:
        super().__init__()
        self.scenario = scenario
        self.lock = threading.Lock()
        self.calls_this_minute = 0

    def plan(self, context):
        if self.scenario == "sem-cota":
            raise QuotaExhaustedError("429", retry_after=None, daily=True)
        if self.scenario == "minuto":
            with self.lock:
                self.calls_this_minute += 1
                spent = self.calls_this_minute > 15
            if spent:
                raise QuotaExhaustedError("429", retry_after=37, daily=False)
        if self.scenario == "lento":
            time.sleep(5)
        return copy.deepcopy(super().plan(context))


def _database(folder: Path) -> sessionmaker:
    engine = create_engine(
        f"sqlite:///{folder / 'carga.db'}",
        poolclass=NullPool,
        json_serializer=json_serializer,
        connect_args={"check_same_thread": False, "timeout": 30},
    )
    Base.metadata.create_all(engine)
    factory = sessionmaker(bind=engine, expire_on_commit=False)
    with factory() as db:
        seed(db)
        db.commit()
    return factory


def _users(factory: sessionmaker, count: int) -> list[int]:
    ids = []
    with factory() as db:
        for n in range(count):
            user = User(
                google_sub=f"carga:{n}",
                email=f"aluno{n}@example.com",
                name=f"Aluno {n}",
                avatar_url=None,
            )
            db.add(user)
            db.flush()
            db.add(Project(name="Meu projeto", owner_id=user.id))
            ids.append(user.id)
        db.commit()
    return ids


def _one(factory: sessionmaker, user_id: int, text: str) -> tuple[float, str]:
    started = time.monotonic()
    for attempt in range(MAX_RESENDS + 1):
        with factory() as db:
            user = db.get(User, user_id)
            try:
                body = AgentService(ai_service.AIService(db, user=user)).turn(
                    AgentTurnRequest(text=text)
                )
                return time.monotonic() - started, body.answered_by
            except ServerBusyError as exc:
                if attempt == MAX_RESENDS:
                    return time.monotonic() - started, "erro: servidor ocupado"
                time.sleep(exc.retry_after)
            except Exception as exc:  # the test reports every failure, never hides it
                return time.monotonic() - started, f"erro: {type(exc).__name__}"
    return time.monotonic() - started, "erro"


def run(scenario: str, users: int) -> bool:
    ai_service.reset_ai_caches()
    reset_gate()
    provider = _Scripted(scenario)
    ai_service.get_provider = lambda *_a, **_k: provider  # type: ignore[assignment]
    with tempfile.TemporaryDirectory() as folder:
        factory = _database(Path(folder))
        ids = _users(factory, users)
        # In "minuto" every message asks the model, so the limit is really reached.
        texts = [
            CLEAR if n % 2 == 0 and scenario != "minuto" else VAGUE.format(n=n)
            for n in range(users)
        ]
        with ThreadPoolExecutor(max_workers=users) as pool:
            results = list(
                pool.map(lambda pair: _one(factory, *pair), zip(ids, texts, strict=True))
            )
    times = sorted(seconds for seconds, _ in results)
    p95 = times[max(0, int(round(0.95 * len(times))) - 1)]
    failures = [outcome for _, outcome in results if outcome.startswith("erro")]
    by_rules = sum(1 for _, outcome in results if outcome == "rules")
    passed = not failures and p95 <= P95_LIMIT_SECONDS
    print(
        f"{scenario}: {len(results)} pedidos, {len(failures)} falhas, "
        f"{by_rules} pelas regras, mediana {statistics.median(times):.2f} s, "
        f"p95 {p95:.2f} s -> {'APROVADO' if passed else 'REPROVADO'}"
    )
    for failure in sorted(set(failures)):
        print(f"  {failure}")
    return passed


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--users", type=int, default=30)
    parser.add_argument(
        "--scenario", choices=("lento", "minuto", "sem-cota", "todos"), default="todos"
    )
    args = parser.parse_args()
    scenarios = ("lento", "minuto", "sem-cota") if args.scenario == "todos" else (args.scenario,)
    results = [run(scenario, args.users) for scenario in scenarios]
    raise SystemExit(0 if all(results) else 1)


if __name__ == "__main__":
    main()
